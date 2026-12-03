import Keycloak from 'keycloak-js';

const config = {
  url: import.meta.env.VITE_KEYCLOAK_URL || 'http://localhost:8080',
  realm: import.meta.env.VITE_KEYCLOAK_REALM || 'claimdesk',
  clientId: import.meta.env.VITE_KEYCLOAK_CLIENT_ID || 'claimdesk-api',
};

const keycloak = new Keycloak(config);

if (!keycloak.clientId) {
    keycloak.clientId = config.clientId;
    keycloak.realm = config.realm;
    keycloak.authServerUrl = config.url;
}

export default keycloak;