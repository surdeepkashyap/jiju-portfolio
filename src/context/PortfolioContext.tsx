import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { DEFAULT_PORTFOLIO_DATA } from '../data/cvData';
import type { PortfolioData } from '../types/cv';

const STORAGE_KEY = 'ssm_portfolio_data_v1';
const SAVE_DEBOUNCE_MS = 400;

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

function mergePortfolioData(parsed: Partial<PortfolioData> | null | undefined): PortfolioData {
  if (!parsed) return DEFAULT_PORTFOLIO_DATA;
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
}

function loadCachedData(): PortfolioData {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_PORTFOLIO_DATA;
    return mergePortfolioData(JSON.parse(raw) as Partial<PortfolioData>);
  } catch {
    return DEFAULT_PORTFOLIO_DATA;
  }
}

function formatTimeNow(): string {
  return new Date().toLocaleTimeString([], {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  });
}

export type SaveState = 'idle' | 'saving' | 'saved' | 'error';

interface PortfolioContextValue {
  data: PortfolioData;
  isDevAuthenticated: boolean;
  isEditing: boolean;
  showDevLogin: boolean;
  lastSavedAt: string | null;
  saveState: SaveState;
  saveError: string | null;
  setIsEditing: (editing: boolean) => void;
  closeDevLogin: () => void;
  login: (id: string, password: string) => Promise<{ ok: boolean; error?: string }>;
  logout: () => Promise<void>;
  updateData: (updater: (prev: PortfolioData) => PortfolioData) => void;
  resetToDefaults: () => Promise<void>;
  exportJson: () => void;
  importJson: (jsonText: string) => { ok: boolean; error?: string };
}

const PortfolioContext = createContext<PortfolioContextValue | null>(null);

export function PortfolioProvider({ children }: { children: ReactNode }) {
  const [data, setData] = useState<PortfolioData>(() => loadCachedData());
  const [isDevAuthenticated, setIsDevAuthenticated] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [showDevLogin, setShowDevLogin] = useState<boolean>(() => isDevUrl());
  const [lastSavedAt, setLastSavedAt] = useState<string | null>(null);
  const [saveState, setSaveState] = useState<SaveState>('idle');
  const [saveError, setSaveError] = useState<string | null>(null);

  const saveTimerRef = useRef<number | null>(null);
  const pendingDataRef = useRef<PortfolioData | null>(null);

  // Cleanly load latest published data + server-verified session from Cloudflare Worker API
  useEffect(() => {
    let cancelled = false;

    const hydrate = async () => {
      try {
        const [portfolioRes, sessionRes] = await Promise.all([
          fetch('/api/portfolio', { cache: 'no-store', credentials: 'same-origin' }),
          fetch('/api/auth/session', { cache: 'no-store', credentials: 'same-origin' }),
        ]);

        if (cancelled) return;

        if (portfolioRes.ok) {
          const payload = (await portfolioRes.json()) as {
            data: Partial<PortfolioData> | null;
            updatedAt: string | null;
          };
          if (payload.data) {
            const merged = mergePortfolioData(payload.data);
            setData(merged);
            try {
              localStorage.setItem(STORAGE_KEY, JSON.stringify(merged));
            } catch {
              // Ignore quota errors
            }
          } else {
            // KV has no custom edits — keep source CV defaults everywhere
            setData(DEFAULT_PORTFOLIO_DATA);
            try {
              localStorage.removeItem(STORAGE_KEY);
            } catch {
              // Ignore
            }
          }
          if (payload.updatedAt) {
            setLastSavedAt(
              new Date(payload.updatedAt).toLocaleTimeString([], {
                hour: '2-digit',
                minute: '2-digit',
                second: '2-digit',
              })
            );
          }
        }

        if (sessionRes.ok) {
          const session = (await sessionRes.json()) as { authenticated?: boolean };
          if (session.authenticated) {
            setIsDevAuthenticated(true);
          }
        }
      } catch {
        // Offline / static fallback (localStorage / DEFAULT_PORTFOLIO_DATA stays active)
      }
    };

    void hydrate();

    return () => {
      cancelled = true;
    };
  }, []);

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

  useEffect(() => {
    return () => {
      if (saveTimerRef.current !== null) {
        window.clearTimeout(saveTimerRef.current);
      }
    };
  }, []);

  const pushToCloud = useCallback(async (next: PortfolioData) => {
    setSaveState('saving');
    setSaveError(null);
    try {
      const res = await fetch('/api/portfolio', {
        method: 'PUT',
        credentials: 'same-origin',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ data: next }),
      });

      if (res.status === 401) {
        setIsDevAuthenticated(false);
        setIsEditing(false);
        setSaveState('error');
        setSaveError('Session expired — please sign in at /dev again.');
        return;
      }

      if (!res.ok) {
        const errPayload = (await res.json().catch(() => ({}))) as { error?: string };
        setSaveState('error');
        setSaveError(errPayload.error ?? 'Failed to publish changes.');
        return;
      }

      const okPayload = (await res.json().catch(() => ({}))) as { updatedAt?: string };
      setSaveState('saved');
      setLastSavedAt(
        okPayload.updatedAt
          ? new Date(okPayload.updatedAt).toLocaleTimeString([], {
              hour: '2-digit',
              minute: '2-digit',
              second: '2-digit',
            })
          : formatTimeNow()
      );
    } catch {
      setSaveState('error');
      setSaveError('Network error — saved locally in this browser only.');
    }
  }, []);

  const schedulePersist = useCallback(
    (next: PortfolioData) => {
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
      } catch {
        // Ignore quota errors
      }
      pendingDataRef.current = next;
      if (saveTimerRef.current !== null) {
        window.clearTimeout(saveTimerRef.current);
      }
      setSaveState('saving');
      saveTimerRef.current = window.setTimeout(() => {
        const toSave = pendingDataRef.current;
        pendingDataRef.current = null;
        if (toSave) void pushToCloud(toSave);
      }, SAVE_DEBOUNCE_MS);
    },
    [pushToCloud]
  );

  const updateData = useCallback(
    (updater: (prev: PortfolioData) => PortfolioData) => {
      setData((prev) => {
        const next = updater(prev);
        schedulePersist(next);
        return next;
      });
    },
    [schedulePersist]
  );

  const login = useCallback(async (id: string, password: string) => {
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        credentials: 'same-origin',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: id.trim(), password }),
      });

      const payload = (await res.json().catch(() => ({}))) as {
        authenticated?: boolean;
        error?: string;
      };

      if (!res.ok || !payload.authenticated) {
        return { ok: false, error: payload.error ?? 'Invalid Login ID or password.' };
      }

      setIsDevAuthenticated(true);
      setIsEditing(true);
      setShowDevLogin(false);
      setSaveError(null);
      const cleanPath = window.location.pathname.replace(/\/dev\/?$/, '/');
      window.history.replaceState({}, '', cleanPath);
      return { ok: true };
    } catch {
      return { ok: false, error: 'Unable to reach server. Please try again.' };
    }
  }, []);

  const logout = useCallback(async () => {
    try {
      await fetch('/api/auth/logout', {
        method: 'POST',
        credentials: 'same-origin',
      });
    } catch {
      // Proceed with local sign-out even if network drops
    }
    setIsDevAuthenticated(false);
    setIsEditing(false);
    setSaveState('idle');
    setSaveError(null);
  }, []);

  const closeDevLogin = useCallback(() => {
    setShowDevLogin(false);
    const cleanPath = window.location.pathname.replace(/\/dev\/?$/, '/');
    window.history.replaceState({}, '', cleanPath);
  }, []);

  const resetToDefaults = useCallback(async () => {
    if (saveTimerRef.current !== null) {
      window.clearTimeout(saveTimerRef.current);
      pendingDataRef.current = null;
    }
    setSaveState('saving');
    setSaveError(null);
    setData(DEFAULT_PORTFOLIO_DATA);
    try {
      localStorage.removeItem(STORAGE_KEY);
    } catch {
      // Ignore
    }
    try {
      const res = await fetch('/api/portfolio', {
        method: 'DELETE',
        credentials: 'same-origin',
      });
      if (!res.ok) {
        const errPayload = (await res.json().catch(() => ({}))) as { error?: string };
        setSaveState('error');
        setSaveError(errPayload.error ?? 'Failed to reset cloud data.');
        return;
      }
      setLastSavedAt(null);
      setSaveState('saved');
    } catch {
      setSaveState('error');
      setSaveError('Reset locally, but could not reach Cloudflare KV.');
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
        const merged = mergePortfolioData(parsed);
        setData(merged);
        schedulePersist(merged);
        return { ok: true };
      } catch (err) {
        return { ok: false, error: err instanceof Error ? err.message : 'Invalid JSON file' };
      }
    },
    [schedulePersist]
  );

  return (
    <PortfolioContext.Provider
      value={{
        data,
        isDevAuthenticated,
        isEditing,
        showDevLogin,
        lastSavedAt,
        saveState,
        saveError,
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
