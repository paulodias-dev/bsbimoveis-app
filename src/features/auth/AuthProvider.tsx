import { router } from 'expo-router';
import { useQueryClient } from '@tanstack/react-query';
import { ApiRequestError } from '@/types/api';
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type PropsWithChildren,
} from 'react';
import { apiClient, configureApiClient } from '@/services/apiClient';
import { signOutGoogle } from '@/features/auth/googleSignIn';
import { usePainelStore } from '@/stores/usePainelStore';
import {
  clearLocalAccountData,
  readSecureSession,
  writeSecureSession,
} from '@/services/authStorage';
import type { AuthResponse, AuthUser, MessageResponse, ResourceResponse } from '@/types/api';

interface StoredSession {
  accessToken: string;
  user: AuthUser;
}

interface RegisterPayload {
  name: string;
  email: string;
  password: string;
  terms_accepted: boolean;
  document_version: number;
  role?: string;
  referral_code?: string;
}

interface AuthContextValue {
  user: AuthUser | null;
  accessToken: string | null;
  isAuthenticated: boolean;
  isBootstrapping: boolean;
  sessionWarning: string | null;
  retrySession: () => void;
  login: (email: string, password: string) => Promise<AuthResponse>;
  socialLogin: (provider: 'google', socialAccessToken: string) => Promise<AuthResponse>;
  registerAccount: (payload: RegisterPayload) => Promise<AuthResponse>;
  forgotPassword: (email: string) => Promise<MessageResponse>;
  logout: () => Promise<void>;
  refreshProfile: () => Promise<AuthUser>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: PropsWithChildren) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [accessToken, setAccessToken] = useState<string | null>(null);
  const [isBootstrapping, setIsBootstrapping] = useState(true);
  const tokenRef = useRef<string | null>(null);
  const refreshPromiseRef = useRef<Promise<string | null> | null>(null);

  const generation = useRef(0);
  const client = useQueryClient();
  const [sessionWarning, setWarning] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);
  const retrySession = useCallback(() => {
    setIsBootstrapping(true);
    setAttempt((n) => n + 1);
  }, []);
  const reset = useCallback(() => {
    generation.current++;
    refreshPromiseRef.current = null;
    tokenRef.current = null;
    setAccessToken(null);
    setUser(null);
    setWarning(null);
    usePainelStore.getState().reset();
    client.clear();
  }, [client]);

  const persistSession = useCallback(
    async (response: AuthResponse, renew = false) => {
      if (!response.access_token || !response.user?.id)
        throw new Error('Sessão inválida. Tente entrar novamente.');
      if (!renew) reset();
      const version = generation.current;
      tokenRef.current = response.access_token;
      setAccessToken(response.access_token);
      setUser(response.user);
      setIsBootstrapping(false);
      try {
        await writeSecureSession({ accessToken: response.access_token, user: response.user });
      } catch {
        if (version === generation.current)
          setWarning('Não foi possível salvar a sessão neste aparelho.');
      }
    },
    [reset],
  );

  const clearSession = useCallback(async (ownerId?: number | null) => {
    const stored = await readSecureSession<StoredSession>();
    const localOwnerId = ownerId ?? stored?.user?.id ?? null;
    reset();
    setIsBootstrapping(false);
    await Promise.all([
      writeSecureSession(null).catch(() =>
        setWarning('Falha ao apagar a sessão salva. Tente sair novamente.'),
      ),
      clearLocalAccountData(localOwnerId).catch(() =>
        setWarning('Falha ao apagar os dados locais da conta. Tente sair novamente.'),
      ),
    ]);
  }, [reset]);

  const refreshAccessToken = useCallback(async () => {
    if (!tokenRef.current) return null;
    if (!refreshPromiseRef.current) {
      const version = generation.current;
      refreshPromiseRef.current = apiClient
        .post<AuthResponse>('/auth/refresh', undefined, { skipAuthRefresh: true })
        .then(async (result) => {
          if (version !== generation.current) return null;
          await persistSession(result, true);
          return result.access_token;
        })
        .catch(async (error) => {
          if (
            version === generation.current &&
            error instanceof ApiRequestError &&
            [401, 403].includes(error.status)
          ) {
            await clearSession();
            return null;
          }
          throw error;
        })
        .finally(() => {
          if (version === generation.current) refreshPromiseRef.current = null;
        });
    }
    return refreshPromiseRef.current;
  }, [clearSession, persistSession]);

  useEffect(() => {
    configureApiClient({
      getAccessToken: () => tokenRef.current,
      generation: () => generation.current,
      refreshAccessToken,
      clearAuth: clearSession,
    });
  }, [refreshAccessToken, clearSession]);

  useEffect(() => {
    let active = true;
    const version = generation.current;
    const current = () => active && generation.current === version;
    async function bootstrap() {
      const stored = await readSecureSession<StoredSession>();
      if (!current()) return;
      if (!stored?.accessToken) {
        setIsBootstrapping(false);
        return;
      }
      tokenRef.current = stored.accessToken;
      try {
        const { data } = await apiClient.get<ResourceResponse<AuthUser>>('/auth/me');
        if (!current() || !tokenRef.current) return;
        if (!data?.id || data.id !== stored.user?.id) {
          await clearSession();
          return;
        }
        setUser(data);
        setAccessToken(tokenRef.current);
        setWarning(null);
        await writeSecureSession({ accessToken: tokenRef.current, user: data }).catch(() =>
          setWarning('Não foi possível salvar a sessão neste aparelho.'),
        );
      } catch (error) {
        if (!current()) return;
        if (error instanceof ApiRequestError && [401, 403].includes(error.status))
          await clearSession();
        else {
          tokenRef.current = null;
          setAccessToken(null);
          setUser(null);
          setWarning(
            'Não foi possível validar sua sessão. Você pode continuar na área pública.',
          );
        }
      } finally {
        if (current()) setIsBootstrapping(false);
      }
    }
    void bootstrap();
    return () => {
      active = false;
    };
  }, [attempt, clearSession]);

  const login = useCallback(
    async (email: string, password: string) => {
      const started = generation.current;
      const response = await apiClient.post<AuthResponse>(
        '/auth/login',
        { email: email.trim(), password, remember: true },
        { auth: false, skipAuthRefresh: true },
      );
      if (started !== generation.current) throw new Error('A sessão mudou. Tente novamente.');
      await persistSession(response);
      return response;
    },
    [persistSession],
  );

  const socialLogin = useCallback(
    async (provider: 'google', socialAccessToken: string) => {
      const started = generation.current;
      const response = await apiClient.post<AuthResponse>(
        '/auth/social',
        { provider, access_token: socialAccessToken },
        { auth: false, skipAuthRefresh: true },
      );
      if (started !== generation.current) throw new Error('A sessão mudou. Tente novamente.');
      await persistSession(response);
      return response;
    },
    [persistSession],
  );

  const registerAccount = useCallback(
    async (payload: RegisterPayload) => {
      const started = generation.current;
      const response = await apiClient.post<AuthResponse>('/auth/register', payload, {
        auth: false,
        skipAuthRefresh: true,
      });
      if (started !== generation.current) throw new Error('A sessão mudou. Tente novamente.');
      await persistSession(response);
      return response;
    },
    [persistSession],
  );

  const forgotPassword = useCallback(
    (email: string) =>
      apiClient.post<MessageResponse>(
        '/auth/forgot-password',
        { email: email.trim() },
        { auth: false, skipAuthRefresh: true },
      ),
    [],
  );

  const logout = useCallback(async () => {
    // Remove protected history before clearing credentials triggers the account guard.
    router.dismissTo('/');
    const remote = tokenRef.current
      ? apiClient.post('/auth/logout', undefined, { skipAuthRefresh: true, timeoutMs: 6000 })
      : Promise.resolve();
    await Promise.allSettled([remote, clearSession(user?.id), signOutGoogle()]);
  }, [clearSession, user?.id]);

  const refreshProfile = useCallback(async () => {
    const version = generation.current;
    const response = await apiClient.get<ResourceResponse<AuthUser>>('/auth/me');
    if (version !== generation.current || !tokenRef.current)
      throw new Error('Sessão alterada.');
    setUser(response.data);

    if (tokenRef.current) {
      await writeSecureSession({
        accessToken: tokenRef.current,
        user: response.data,
      });
    }

    return response.data;
  }, []);

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      accessToken,
      isAuthenticated: Boolean(user && accessToken),
      isBootstrapping,
      sessionWarning,
      retrySession,
      login,
      socialLogin,
      registerAccount,
      forgotPassword,
      logout,
      refreshProfile,
    }),
    [
      accessToken,
      forgotPassword,
      isBootstrapping,
      sessionWarning,
      retrySession,
      login,
      logout,
      refreshProfile,
      registerAccount,
      socialLogin,
      user,
    ],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth deve ser usado dentro de AuthProvider.');
  return context;
}
