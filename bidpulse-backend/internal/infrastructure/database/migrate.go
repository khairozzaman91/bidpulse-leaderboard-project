package database

import (
	"context"
	"fmt"
	"log"
	"os"
	"path/filepath"
	"sort"
	"strings"

	"github.com/jmoiron/sqlx"
)

func RunMigrations(db *sqlx.DB, migrationsDir string) error {
	return RunMigrationsContext(context.Background(), db, migrationsDir)
}

func RunMigrationsContext(ctx context.Context, db *sqlx.DB, migrationsDir string) error {
	// 1. Track which migrations have already been applied
	_, err := db.ExecContext(ctx, `
		CREATE TABLE IF NOT EXISTS schema_migrations (
			filename   TEXT        PRIMARY KEY,
			applied_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
		);
	`)
	if err != nil {
		return fmt.Errorf("failed to create schema_migrations table: %w", err)
	}

	// 2. Read all .up.sql files (skip .down.sql so rollback SQL never runs as forward migration)
	entries, err := os.ReadDir(migrationsDir)
	if err != nil {
		return fmt.Errorf("failed to read migrations dir %q: %w", migrationsDir, err)
	}

	var files []string
	for _, entry := range entries {
		if entry.IsDir() {
			continue
		}
		name := entry.Name()
		if strings.HasSuffix(name, ".down.sql") {
			continue
		}
		if strings.HasSuffix(name, ".up.sql") || filepath.Ext(name) == ".sql" {
			files = append(files, name)
		}
	}
	sort.Strings(files)

	// 3. Apply each migration once inside a transaction
	for _, filename := range files {
		var exists bool
		if err := db.GetContext(ctx, &exists, `SELECT EXISTS(SELECT 1 FROM schema_migrations WHERE filename = $1)`, filename); err != nil {
			return fmt.Errorf("failed checking migration %q: %w", filename, err)
		}
		if exists {
			continue
		}

		fullPath := filepath.Join(migrationsDir, filename)
		content, err := os.ReadFile(fullPath)
		if err != nil {
			return fmt.Errorf("failed reading migration %q: %w", filename, err)
		}

		tx, err := db.BeginTxx(ctx, nil)
		if err != nil {
			return fmt.Errorf("failed starting tx for %q: %w", filename, err)
		}

		if _, err := tx.ExecContext(ctx, string(content)); err != nil {
			_ = tx.Rollback()
			return fmt.Errorf("migration %q failed: %w", filename, err)
		}

		if _, err := tx.ExecContext(ctx, `INSERT INTO schema_migrations (filename) VALUES ($1)`, filename); err != nil {
			_ = tx.Rollback()
			return fmt.Errorf("failed recording migration %q: %w", filename, err)
		}

		if err := tx.Commit(); err != nil {
			return fmt.Errorf("failed committing migration %q: %w", filename, err)
		}

		log.Printf("applied migration: %s", filename)
	}

	return nil
}