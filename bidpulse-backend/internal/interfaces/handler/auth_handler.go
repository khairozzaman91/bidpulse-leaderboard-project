package handler

import (
	"context"
	"net/http"
	"strings"
	"time"

	"bidpulse-backend/internal/auth"
	"bidpulse-backend/internal/infrastructure/persistence"
	"bidpulse-backend/internal/interfaces/middleware"

	"github.com/gin-gonic/gin"
)

type UserRepository interface {
	Create(ctx context.Context, email, passwordHash, role string) (*persistence.User, error)
	FindByEmail(ctx context.Context, email string) (*persistence.User, error)
}

type AuthHandler struct {
	repo      UserRepository
	jwtSecret string
}

func NewAuthHandler(repo UserRepository, jwtSecret string) *AuthHandler {
	return &AuthHandler{
		repo:      repo,
		jwtSecret: jwtSecret,
	}
}

type authCredentialsRequest struct {
	Email    string `json:"email"`
	Password string `json:"password"`
}

func (h *AuthHandler) Register(c *gin.Context) {
	var req authCredentialsRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "invalid request body"})
		return
	}

	req.Email = strings.TrimSpace(strings.ToLower(req.Email))
	if req.Email == "" || !strings.Contains(req.Email, "@") || len(req.Password) < 6 {
		c.JSON(http.StatusBadRequest, gin.H{"error": "valid email and password (min 6 chars) required"})
		return
	}

	hash, err := auth.HashPassword(req.Password)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "failed to hash password"})
		return
	}

	user, err := h.repo.Create(c.Request.Context(), req.Email, hash, "user")
	if err != nil {
		c.JSON(http.StatusConflict, gin.H{"error": "could not create user (email may already exist)"})
		return
	}

	token, err := auth.GenerateJWT(h.jwtSecret, user.ID, user.Email, user.Role, 24*time.Hour)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "failed to generate token"})
		return
	}

	c.JSON(http.StatusCreated, gin.H{
		"token": token,
		"user":  user,
	})
}

func (h *AuthHandler) Login(c *gin.Context) {
	var req authCredentialsRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "invalid request body"})
		return
	}

	req.Email = strings.TrimSpace(strings.ToLower(req.Email))
	user, err := h.repo.FindByEmail(c.Request.Context(), req.Email)
	if err != nil || user == nil || !auth.CheckPassword(req.Password, user.PasswordHash) {
		c.JSON(http.StatusUnauthorized, gin.H{"error": "invalid email or password"})
		return
	}

	token, err := auth.GenerateJWT(h.jwtSecret, user.ID, user.Email, user.Role, 24*time.Hour)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "failed to generate token"})
		return
	}

	c.JSON(http.StatusOK, gin.H{
		"token": token,
		"user":  user,
	})
}

func (h *AuthHandler) Me(c *gin.Context) {
	val, exists := c.Get(middleware.AuthClaimsKey)
	if !exists {
		c.JSON(http.StatusUnauthorized, gin.H{"error": "unauthorized"})
		return
	}

	claims, ok := val.(*auth.Claims)
	if !ok {
		c.JSON(http.StatusUnauthorized, gin.H{"error": "invalid auth context"})
		return
	}

	c.JSON(http.StatusOK, gin.H{
		"user": claims,
	})
}