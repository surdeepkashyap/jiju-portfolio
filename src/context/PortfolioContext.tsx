import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from 'react';
import { DEFAULT_PORTFOLIO_DATA } from '../data/cvData';
import type { PortfolioData } from '../types/cv';

const STORAGE_KEY = 'ssm_portfolio_data_v1';
const AUTH_KEY = 'ssm_dev_session_v1';

// SHA-256 hashes of default starter developer credentials.
// Change these hashes (via sha256) to update your login ID & password.
// Starter ID: saiswagat | Starter Password: cosmos-ustc-2026
// Note: client-side auth on static GitHub Pages is a convenience lock (no backend DB).
const DEV_ID_HASH = 'f7ead5bff70d06bff89949ab0ad177e0577a9db5f3d5ca4e6a1f6c298607ed01';
const DEV_PW_HASH = '9fc91082ea95cbac26fee93bf8b09ab881f75a8ab785236a2ca742003e986a8b';

async function sha256Hex(input: string): Promise<string> {
  const data = new TextEncoder().encode(input);
  const hashBuffer = await crypto.subtle.digest('SHA-256', data);
  return Array.from(new Uint8Array(hashBuffer))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

function isDevUrl(): boolean {
  const path = window.location.pathname.replace(/\/+$/, '');
  const hash = window.location.hash;
  const params = new URLSearchParams(window.location.search);
  return (
    path.endsWith('/dev') ||
    hash === '#/dev' ||
    hash === '#dev' ||
    params.get('route') === 'dev' ||
    params.has('dev')
  );
}

function loadSavedData(): PortfolioData {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_PORTFOLIO_DATA;
    const parsed = JSON.parse(raw) as Partial<PortfolioData>;
    return {
      ...DEFAULT_PORTFOLIO_DATA,
      ...parsed,
      profile: {
        ...DEFAULT_PORTFOLIO_DATA.profile,
        ...(parsed.profile ?? {}),
      },
      headings: {
        ...DEFAULT_PORTFOLIO_DATA.headings,
        ...(parsed.headings ?? {}),
      },
    };
  } catch {
    return DEFAULT_PORTFOLIO_DATA;
  }
}

interface PortfolioContextValue {
  data: PortfolioData;
  isDevAuthenticated: boolean;
  isEditing: boolean;
  showDevLogin: boolean;
  lastSavedAt: string | null;
  setIsEditing: (editing: boolean) => void;
  closeDevLogin: () => void;
  login: (id: string, password: string) => Promise<boolean>;
  logout: () => void;
  updateData: (updater: (prev: PortfolioData) => PortfolioData) => void;
  resetToDefaults: () => void;
  exportJson: () => void;
  importJson: (jsonText: string) => { ok: boolean; error?: string };
}

const PortfolioContext = createContext<PortfolioContextValue | null>(null);

export function PortfolioProvider({ children }: { children: ReactNode }) {
  const [data, setData] = useState<PortfolioData>(() => loadSavedData());
  const [isDevAuthenticated, setIsDevAuthenticated] = useState<boolean>(() => {
    try {
      return sessionStorage.getItem(AUTH_KEY) === 'true';
    } catch {
      return false;
    }
  });
  const [isEditing, setIsEditing] = useState(false);
  const [showDevLogin, setShowDevLogin] = useState<boolean>(() => isDevUrl());
  const [lastSavedAt, setLastSavedAt] = useState<string | null>(null);

  // Also respond if user navigates via hash `#/dev` or browser back/forward
  useEffect(() => {
    const checkRoute = () => {
      if (isDevUrl()) {
        setShowDevLogin(true);
      }
    };
    window.addEventListener('hashchange', checkRoute);
    window.addEventListener('popstate', checkRoute);
    return () => {
      window.removeEventListener('hashchange', checkRoute);
      window.removeEventListener('popstate', checkRoute);
    };
  }, []);

  const persist = useCallback((next: PortfolioData) => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
      setLastSavedAt(
        new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })
      );
    } catch {
      // Ignore quota errors
    }
  }, []);

  const updateData = useCallback(
    (updater: (prev: PortfolioData) => PortfolioData) => {
      setData((prev) => {
        const next = updater(prev);
        persist(next);
        return next;
      });
    },
    [persist]
  );

  const login = useCallback(async (id: string, password: string) => {
    const [idHash, pwHash] = await Promise.all([
      sha256Hex(id.trim()),
      sha256Hex(password),
    ]);
    const valid = idHash === DEV_ID_HASH && pwHash === DEV_PW_HASH;
    if (valid) {
      setIsDevAuthenticated(true);
      setIsEditing(true);
      setShowDevLogin(false);
      try {
        sessionStorage.setItem(AUTH_KEY, 'true');
      } catch {
        // Ignore storage errors
      }
      // Clean `/dev` or `?route=dev` out of address bar back to the portfolio root
      const cleanPath = window.location.pathname.replace(/\/dev\/?$/, '/');
      window.history.replaceState({}, '', cleanPath);
    }
    return valid;
  }, []);

  const logout = useCallback(() => {
    setIsDevAuthenticated(false);
    setIsEditing(false);
    try {
      sessionStorage.removeItem(AUTH_KEY);
    } catch {
      // Ignore
    }
  }, []);

  const closeDevLogin = useCallback(() => {
    setShowDevLogin(false);
    const cleanPath = window.location.pathname.replace(/\/dev\/?$/, '/');
    window.history.replaceState({}, '', cleanPath);
  }, []);

  const resetToDefaults = useCallback(() => {
    setData(DEFAULT_PORTFOLIO_DATA);
    try {
      localStorage.removeItem(STORAGE_KEY);
      setLastSavedAt(null);
    } catch {
      // Ignore
    }
  }, []);

  const exportJson = useCallback(() => {
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'portfolio-data.json';
    a.click();
    URL.revokeObjectURL(url);
  }, [data]);

  const importJson = useCallback(
    (jsonText: string) => {
      try {
        const parsed = JSON.parse(jsonText) as Partial<PortfolioData>;
        const merged: PortfolioData = {
          ...DEFAULT_PORTFOLIO_DATA,
          ...parsed,
          profile: {
            ...DEFAULT_PORTFOLIO_DATA.profile,
            ...(parsed.profile ?? {}),
          },
          headings: {
            ...DEFAULT_PORTFOLIO_DATA.headings,
            ...(parsed.headings ?? {}),
          },
        };
        setData(merged);
        persist(merged);
        return { ok: true };
      } catch (err) {
        return { ok: false, error: err instanceof Error ? err.message : 'Invalid JSON file' };
      }
    },
    [persist]
  );

  return (
    <PortfolioContext.Provider
      value={{
        data,
        isDevAuthenticated,
        isEditing,
        showDevLogin,
        lastSavedAt,
        setIsEditing,
        closeDevLogin,
        login,
        logout,
        updateData,
        resetToDefaults,
        exportJson,
        importJson,
      }}
    >
      {children}
    </PortfolioContext.Provider>
  );
}

export function usePortfolio(): PortfolioContextValue {
  const ctx = useContext(PortfolioContext);
  if (!ctx) throw new Error('usePortfolio must be used inside PortfolioProvider');
  return ctx;
}
