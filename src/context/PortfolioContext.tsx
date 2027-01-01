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
const DIRTY_KEY = 'ssm_portfolio_draft_dirty_v1';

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

function loadDirtyFlag(): boolean {
  try {
    return localStorage.getItem(DIRTY_KEY) === 'true';
  } catch {
    return false;
  }
}

function setDirtyStorage(dirty: boolean): void {
  try {
    if (dirty) localStorage.setItem(DIRTY_KEY, 'true');
    else localStorage.removeItem(DIRTY_KEY);
  } catch {
    // Ignore storage errors
  }
}

function formatTime(iso?: string): string {
  const d = iso ? new Date(iso) : new Date();
  return d.toLocaleTimeString([], {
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
  hasUnpublishedChanges: boolean;
  setIsEditing: (editing: boolean) => void;
  closeDevLogin: () => void;
  login: (id: string, password: string) => Promise<{ ok: boolean; error?: string }>;
  logout: () => Promise<void>;
  updateData: (updater: (prev: PortfolioData) => PortfolioData) => void;
  publishChanges: () => Promise<{ ok: boolean; error?: string }>;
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
  const [hasUnpublishedChanges, setHasUnpublishedChanges] = useState<boolean>(() => loadDirtyFlag());

  // Always holds the newest draft synchronously so clicking Publish right after blurring
  // an inline-edited field never sends stale React closure state.
  const latestDataRef = useRef<PortfolioData>(data);

  useEffect(() => {
    latestDataRef.current = data;
  }, [data]);

  // Hydrate latest published data + server-verified session from Cloudflare Worker API
  useEffect(() => {
    let cancelled = false;

    const hydrate = async () => {
      try {
        const [portfolioRes, sessionRes] = await Promise.all([
          fetch('/api/portfolio', { cache: 'no-store', credentials: 'same-origin' }),
          fetch('/api/auth/session', { cache: 'no-store', credentials: 'same-origin' }),
        ]);

        if (cancelled) return;

        let authed = false;
        if (sessionRes.ok) {
          const session = (await sessionRes.json()) as { authenticated?: boolean };
          authed = Boolean(session.authenticated);
          setIsDevAuthenticated(authed);
        }

        if (portfolioRes.ok) {
          const payload = (await portfolioRes.json()) as {
            data: Partial<PortfolioData> | null;
            updatedAt: string | null;
          };
          if (payload.updatedAt) {
            setLastSavedAt(formatTime(payload.updatedAt));
          }

          // Preserve local unpublished draft ONLY for an authenticated editor
          const keepDraft = authed && loadDirtyFlag();
          if (!keepDraft) {
            if (payload.data) {
              const merged = mergePortfolioData(payload.data);
              latestDataRef.current = merged;
              setData(merged);
              try {
                localStorage.setItem(STORAGE_KEY, JSON.stringify(merged));
              } catch {
                // Ignore quota errors
              }
            } else {
              latestDataRef.current = DEFAULT_PORTFOLIO_DATA;
              setData(DEFAULT_PORTFOLIO_DATA);
              try {
                localStorage.removeItem(STORAGE_KEY);
              } catch {
                // Ignore
              }
            }
            setDirtyStorage(false);
            setHasUnpublishedChanges(false);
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

  const saveDraftLocally = useCallback((next: PortfolioData) => {
    latestDataRef.current = next;
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    } catch {
      // Ignore quota errors
    }
    setDirtyStorage(true);
    setHasUnpublishedChanges(true);
    setSaveError(null);
    setSaveState('idle');
  }, []);

  const updateData = useCallback(
    (updater: (prev: PortfolioData) => PortfolioData) => {
      setData((prev) => {
        const next = updater(prev);
        saveDraftLocally(next);
        return next;
      });
    },
    [saveDraftLocally]
  );

  const publishChanges = useCallback(async () => {
    setSaveState('saving');
    setSaveError(null);
    const snapshot = latestDataRef.current;
    try {
      const res = await fetch('/api/portfolio', {
        method: 'PUT',
        credentials: 'same-origin',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ data: snapshot }),
      });

      if (res.status === 401) {
        setIsDevAuthenticated(false);
        setIsEditing(false);
        const msg = 'Session expired — please sign in at /dev again.';
        setSaveState('error');
        setSaveError(msg);
        return { ok: false, error: msg };
      }

      if (!res.ok) {
        const errPayload = (await res.json().catch(() => ({}))) as { error?: string };
        const msg = errPayload.error ?? 'Failed to publish changes.';
        setSaveState('error');
        setSaveError(msg);
        return { ok: false, error: msg };
      }

      const okPayload = (await res.json().catch(() => ({}))) as { updatedAt?: string };
      setDirtyStorage(false);
      setHasUnpublishedChanges(false);
      setSaveState('saved');
      setLastSavedAt(formatTime(okPayload.updatedAt));
      return { ok: true };
    } catch {
      const msg = 'Network error — could not publish right now.';
      setSaveState('error');
      setSaveError(msg);
      return { ok: false, error: msg };
    }
  }, []);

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
    setSaveState('saving');
    setSaveError(null);
    latestDataRef.current = DEFAULT_PORTFOLIO_DATA;
    setData(DEFAULT_PORTFOLIO_DATA);
    try {
      localStorage.removeItem(STORAGE_KEY);
    } catch {
      // Ignore
    }
    setDirtyStorage(false);
    setHasUnpublishedChanges(false);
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
        saveDraftLocally(merged);
        return { ok: true };
      } catch (err) {
        return { ok: false, error: err instanceof Error ? err.message : 'Invalid JSON file' };
      }
    },
    [saveDraftLocally]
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
        hasUnpublishedChanges,
        setIsEditing,
        closeDevLogin,
        login,
        logout,
        updateData,
        publishChanges,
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
