import { Navigate } from 'react-router-dom';
import keycloak from '../keycloak';
import { getAuthorizedHomePath } from '../auth/roles';
import { resolvePostLoginPath } from './route-guards.js';

export default function PostLoginRedirect() {
  return (
    <Navigate
      to={resolvePostLoginPath({
        authenticated: Boolean(keycloak.authenticated),
        homePath: getAuthorizedHomePath(),
      })}
      replace
    />
  );
}
