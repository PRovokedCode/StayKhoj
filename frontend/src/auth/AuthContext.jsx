import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import { login as loginRequest } from '../api/auth.js';
import { setTokenGetter, setUnauthorizedHandler } from '../api/client.js';
import { getMe } from '../api/users.js';
import { ERROR_CODES, ROLES } from '../constants/enums.js';
import { clearToken, getToken, setToken } from './tokenStore.js';

setTokenGetter(getToken);

const AuthContext = createContext(null);

export function getHomePathForRole(role) {
  switch (role) {
    case ROLES.OWNER:
      return '/owner/listings';
    case ROLES.ADMIN:
      return '/admin';
    case ROLES.SEEKER:
    default:
      return '/';
  }
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [isBootstrapping, setIsBootstrapping] = useState(() =>
    Boolean(getToken()),
  );
  const [authNotice, setAuthNotice] = useState(null);

  const clearAuthNotice = useCallback(() => {
    setAuthNotice(null);
  }, []);

  const logout = useCallback((notice = null) => {
    clearToken();
    setUser(null);
    setAuthNotice(notice);
  }, []);

  useEffect(() => {
    setUnauthorizedHandler((error) => {
      if (!getToken() && error?.code !== ERROR_CODES.ACCOUNT_DEACTIVATED) {
        return;
      }
      const message =
        error?.code === ERROR_CODES.ACCOUNT_DEACTIVATED
          ? error.message ||
            'Your account has been deactivated. Contact an administrator.'
          : 'Your session has expired. Please log in again.';
      logout(message);
    });

    return () => {
      setUnauthorizedHandler(null);
    };
  }, [logout]);

  useEffect(() => {
    const existingToken = getToken();
    if (!existingToken) {
      return undefined;
    }

    let cancelled = false;

    async function hydrateUser() {
      try {
        const { data } = await getMe();
        if (!cancelled) {
          setUser(data);
        }
      } catch (error) {
        if (!cancelled) {
          clearToken();
          setUser(null);
          if (error?.code === ERROR_CODES.ACCOUNT_DEACTIVATED) {
            setAuthNotice(
              error.message ||
                'Your account has been deactivated. Contact an administrator.',
            );
          }
        }
      } finally {
        if (!cancelled) {
          setIsBootstrapping(false);
        }
      }
    }

    hydrateUser();

    return () => {
      cancelled = true;
    };
  }, []);

  const login = useCallback(async (credentials) => {
    const { data } = await loginRequest(credentials);
    setToken(data.token);
    setUser(data.user);
    setAuthNotice(null);
    return data.user;
  }, []);

  const updateUserProfile = useCallback((updatedUser) => {
    setUser(updatedUser);
  }, []);

  const value = useMemo(
    () => ({
      user,
      isAuthenticated: Boolean(user),
      isBootstrapping,
      authNotice,
      clearAuthNotice,
      login,
      logout,
      updateUserProfile,
    }),
    [
      user,
      isBootstrapping,
      authNotice,
      clearAuthNotice,
      login,
      logout,
      updateUserProfile,
    ],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside AuthProvider');
  }
  return ctx;
}
