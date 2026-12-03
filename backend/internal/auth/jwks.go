package auth

import (
    "context"
    "fmt"
    "sync"
    "time"

    "github.com/lestrrat-go/jwx/v2/jwk"
)

type JWKSCache struct {
    mu      sync.RWMutex
    set     jwk.Set
    expires time.Time

    jwksURL string
    ttl     time.Duration
}


func NewJWKSCache(internalURL, realm string) *JWKSCache {
    return &JWKSCache{
        jwksURL: fmt.Sprintf("%s/realms/%s/protocol/openid-connect/certs", internalURL, realm),
        ttl:     5 * time.Minute,
    }
}

func (c *JWKSCache) Get(ctx context.Context) (jwk.Set, error) {
    c.mu.RLock()
    if c.set != nil && time.Now().Before(c.expires) {
        defer c.mu.RUnlock()
        return c.set, nil
    }
    c.mu.RUnlock()

    c.mu.Lock()
    defer c.mu.Unlock()

    if c.set != nil && time.Now().Before(c.expires) {
        return c.set, nil
    }

    set, err := jwk.Fetch(ctx, c.jwksURL) 
    if err != nil {
        return nil, fmt.Errorf("failed to fetch jwks: %w", err)
    }

    c.set = set
    c.expires = time.Now().Add(c.ttl)
    return c.set, nil
}