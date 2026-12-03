package auth

import "strings"

type Claims struct {
	Sub               string `json:"sub"`
	Name              string `json:"name"`
	PreferredUsername string `json:"preferred_username"`
	Email             string `json:"email"`
	OfficeName        string `json:"office_name"`

	RealmAccess struct {
		Roles []string `json:"roles"`
	} `json:"realm_access"`

	ResourceAccess map[string]struct {
		Roles []string `json:"roles"`
	} `json:"resource_access"`
}

func (c Claims) Roles() []string {
	seen := make(map[string]struct{})
	roles := make([]string, 0, len(c.RealmAccess.Roles))

	appendRole := func(role string) {
		role = strings.ToLower(strings.TrimSpace(role))
		if role == "" {
			return
		}
		if _, ok := seen[role]; ok {
			return
		}
		seen[role] = struct{}{}
		roles = append(roles, role)
	}

	for _, role := range c.RealmAccess.Roles {
		appendRole(role)
	}
	for _, resource := range c.ResourceAccess {
		for _, role := range resource.Roles {
			appendRole(role)
		}
	}

	return roles
}

func (c Claims) HasRole(role string) bool {
	role = strings.ToLower(strings.TrimSpace(role))
	if role == "" {
		return false
	}

	for _, current := range c.Roles() {
		if current == role {
			return true
		}
	}

	return false
}

func (c Claims) IsStaff() bool {
	for _, role := range c.Roles() {
		switch role {
		case "chief", "lawyer", "consultant", "admin":
			return true
		}
	}
	return false
}
