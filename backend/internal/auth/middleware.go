package auth

import (
	"context"
	"encoding/json"
	"errors"
	"net/http"
	"strings"

	"claimdesk/internal/profile"

	"github.com/golang-jwt/jwt/v5"
	"github.com/jackc/pgx/v5/pgxpool"
)

type AuthMiddleware struct {
	jwks     *JWKSCache
	realm    string
	clientID string
	issuer   string
	db       *pgxpool.Pool
}

// Фикс: теперь конструктор ПРИНИМАЕТ db
func NewAuthMiddleware(keycloakURL, realm, clientID string, jwks *JWKSCache, db *pgxpool.Pool) *AuthMiddleware {
	return &AuthMiddleware{
		jwks:     jwks,
		realm:    realm,
		clientID: clientID,
		issuer:   keycloakURL + "/realms/" + realm,
		db:       db,
	}
}

func (a *AuthMiddleware) RequireAuth(next http.Handler) http.Handler {
	return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {

		if r.Method == http.MethodOptions {
			next.ServeHTTP(w, r)
			return
		}

		tokenStr, err := bearerToken(r)
		if err != nil {
			http.Error(w, "missing bearer token", http.StatusUnauthorized)
			return
		}

		claims := jwt.MapClaims{}
		token, err := jwt.ParseWithClaims(tokenStr, claims, func(t *jwt.Token) (any, error) {
			if t.Method.Alg() != jwt.SigningMethodRS256.Alg() {
				return nil, errors.New("unexpected signing method")
			}

			set, err := a.jwks.Get(r.Context())
			if err != nil {
				return nil, err
			}

			kid, _ := t.Header["kid"].(string)
			if kid == "" {
				return nil, errors.New("missing kid")
			}

			key, ok := set.LookupKeyID(kid)
			if !ok {
				return nil, errors.New("kid not found in jwks")
			}

			var pubKey any
			if err := key.Raw(&pubKey); err != nil {
				return nil, err
			}
			return pubKey, nil
		},
			jwt.WithIssuer(a.issuer),
			jwt.WithValidMethods([]string{"RS256"}),
		)

		if err != nil || token == nil || !token.Valid {
			http.Error(w, "invalid token", http.StatusUnauthorized)
			return
		}

		if !audContains(claims["aud"], a.clientID) {
			http.Error(w, "invalid audience", http.StatusUnauthorized)
			return
		}

		c := Claims{}
		if err := mapClaimsToStruct(claims, &c); err != nil {
			http.Error(w, "bad claims", http.StatusUnauthorized)
			return
		}

		// СИНХРОНИЗАЦИЯ
		if err := a.syncUser(r.Context(), c); err != nil {

			http.Error(w, "failed to sync user: "+err.Error(), http.StatusInternalServerError)
			return
		}

		ctx := WithClaims(r.Context(), c)
		next.ServeHTTP(w, r.WithContext(ctx))
	})
}

func (a *AuthMiddleware) syncUser(ctx context.Context, c Claims) error {
	if a.db == nil {
		return nil
	}

	_, err := profile.Ensure(ctx, a.db, profile.Claims{
		Sub:        c.Sub,
		Email:      c.Email,
		Username:   c.PreferredUsername,
		FullName:   c.Name,
		Roles:      c.Roles(),
		OfficeName: c.OfficeName,
	})
	return err
}

func RequireRole(role string) func(http.Handler) http.Handler {
	return func(next http.Handler) http.Handler {
		return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
			c, ok := ClaimsFromContext(r.Context())
			if !ok {
				http.Error(w, "no claims", http.StatusUnauthorized)
				return
			}
			if !c.HasRole(role) {
				http.Error(w, "forbidden", http.StatusForbidden)
				return
			}
			next.ServeHTTP(w, r)
		})
	}
}

func RequireAnyRole(roles ...string) func(http.Handler) http.Handler {
	return func(next http.Handler) http.Handler {
		return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
			c, ok := ClaimsFromContext(r.Context())
			if !ok {
				http.Error(w, "no claims", http.StatusUnauthorized)
				return
			}
			for _, role := range roles {
				if c.HasRole(role) {
					next.ServeHTTP(w, r)
					return
				}
			}
			http.Error(w, "forbidden", http.StatusForbidden)
		})
	}
}

// Вспомогательные функции ниже
func bearerToken(r *http.Request) (string, error) {
	h := r.Header.Get("Authorization")
	if h == "" {
		return "", errors.New("no header")
	}
	parts := strings.SplitN(h, " ", 2)
	if len(parts) != 2 || !strings.EqualFold(parts[0], "Bearer") {
		return "", errors.New("bad auth header")
	}
	return strings.TrimSpace(parts[1]), nil
}

func audContains(aud any, clientID string) bool {
	switch v := aud.(type) {
	case string:
		return v == clientID
	case []any:
		for _, item := range v {
			if s, ok := item.(string); ok && s == clientID {
				return true
			}
		}
	}
	return false
}

func mapClaimsToStruct(m jwt.MapClaims, out *Claims) error {
	b, err := json.Marshal(m)
	if err != nil {
		return err
	}
	return json.Unmarshal(b, out)
}
