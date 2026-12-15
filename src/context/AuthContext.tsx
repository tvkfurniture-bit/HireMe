import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import {
  getStoredToken,
  hiremeApi,
  onUnauthorizedResponse,
  setStoredToken,
} from '../services/apiClient';
import type { AppNotification, SessionUser } from '../types/hireme';

interface AuthContextValue {
  user: SessionUser | null;
  isLoading: boolean;
  isAuthenticated: boolean;
  notifications: AppNotification[];
  unreadCount: number;
  login: (email: string, password: string, rememberMe?: boolean) => Promise<SessionUser>;
  register: (payload: Record<string, unknown>) => Promise<SessionUser>;
  logout: () => void;
  refreshUser: () => Promise<void>;
  refreshNotifications: () => Promise<void>;
  markNotificationRead: (notificationId: string) => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const [user, setUser] = useState<SessionUser | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [notifications, setNotifications] = useState<AppNotification[]>([]);

  const logout = useCallback(() => {
    setStoredToken('');
    setUser(null);
    setNotifications([]);
  }, []);

  const refreshNotifications = useCallback(async () => {
    if (!getStoredToken()) return;
    try {
      const res = await hiremeApi.getNotifications();
      setNotifications(res.notifications || []);
    } catch {
      // Do not break UI if background notification poll fails
    }
  }, []);

  const refreshUser = useCallback(async () => {
    const token = getStoredToken();
    if (!token) {
      setUser(null);
      setIsLoading(false);
      return;
    }
    try {
      const res = await hiremeApi.getMe();
      setUser(res.user);
      await refreshNotifications();
    } catch {
      setStoredToken('');
      setUser(null);
    } finally {
      setIsLoading(false);
    }
  }, [refreshNotifications]);

  useEffect(() => {
    onUnauthorizedResponse(() => {
      setUser(null);
      setNotifications([]);
    });
    void refreshUser();
  }, [refreshUser]);

  // Quota-respecting 45-second notification poll while signed in
  useEffect(() => {
    if (!user) return;
    const timer = window.setInterval(() => {
      void refreshNotifications();
    }, 45000);
    return () => window.clearInterval(timer);
  }, [user, refreshNotifications]);

  const login = useCallback(
    async (email: string, password: string, rememberMe = false): Promise<SessionUser> => {
      const res = await hiremeApi.login({ email, password, rememberMe });
      setStoredToken(res.token);
      setUser(res.user);
      await refreshNotifications();
      return res.user;
    },
    [refreshNotifications]
  );

  const register = useCallback(
    async (payload: Record<string, unknown>): Promise<SessionUser> => {
      const res = await hiremeApi.register(payload);
      setStoredToken(res.token);
      setUser(res.user);
      await refreshNotifications();
      return res.user;
    },
    [refreshNotifications]
  );

  const markNotificationRead = useCallback(async (notificationId: string) => {
    setNotifications((prev) =>
      prev.map((n) =>
        n.notificationId === notificationId ? { ...n, isRead: true } : n
      )
    );
    try {
      await hiremeApi.markNotificationRead(notificationId);
    } catch {
      // Non-blocking
    }
  }, []);

  const unreadCount = useMemo(
    () =>
      notifications.filter(
        (n) => n.isRead !== true && String(n.isRead).toUpperCase() !== 'TRUE'
      ).length,
    [notifications]
  );

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      isLoading,
      isAuthenticated: Boolean(user),
      notifications,
      unreadCount,
      login,
      register,
      logout,
      refreshUser,
      refreshNotifications,
      markNotificationRead,
    }),
    [
      user,
      isLoading,
      notifications,
      unreadCount,
      login,
      register,
      logout,
      refreshUser,
      refreshNotifications,
      markNotificationRead,
    ]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside AuthProvider');
  }
  return ctx;
}
