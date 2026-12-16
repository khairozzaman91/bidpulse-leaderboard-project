package middleware

import (
	"bidpulse-backend/pkg/utils"
	"net/http"
	"sync"
	"time"

	"github.com/gin-gonic/gin"
)

type visitor struct {
	count    int
	lastSeen time.Time
}

func RateLimit(maxRequests int, window time.Duration) gin.HandlerFunc {
	var mu sync.Mutex
	visitors := make(map[string]*visitor)

	return func(c *gin.Context) {
		ip := c.ClientIP()
		now := time.Now()

		mu.Lock()
		v, exists := visitors[ip]
		if !exists || now.Sub(v.lastSeen) > window {
			visitors[ip] = &visitor{count: 1, lastSeen: now}
			mu.Unlock()
			c.Next()
			return
		}

		if v.count >= maxRequests {
			mu.Unlock()
			utils.JSONError(c, http.StatusTooManyRequests, "Too many requests, please slow down", "rate_limit_exceeded")
			c.Abort()
			return
		}

		v.count++
		v.lastSeen = now
		mu.Unlock()
		c.Next()
	}
}
