const PORTFOLIO_KEY = 'portfolio:data';
const SESSION_PREFIX = 'session:';
const RATE_PREFIX = 'rl:login:';
const SESSION_COOKIE = 'ssm_session';
const SESSION_TTL_SECONDS = 60 * 60 * 24 * 7; // 7 days
const RATE_WINDOW_SECONDS = 60 * 15; // 15 minutes
const MAX_LOGIN_FAILURES = 10;
const MAX_PORTFOLIO_BYTES = 512 * 1024; // 512 KB
const PBKDF2_ITERATIONS = 100_000;

interface StoredPortfolio {
  data: Record<string, unknown>;
  updatedAt: string;
}

interface StoredSession {
  userId: string;
  createdAt: string;
}

interface RateLimitState {
  count: number;
  resetAt: number;
}

function apiHeaders(extra: Record<string, string> = {}): Headers {
  const headers = new Headers({
    'Cache-Control': 'no-store',
    'X-Content-Type-Options': 'nosniff',
    'X-Frame-Options': 'SAMEORIGIN',
    'Referrer-Policy': 'strict-origin-when-cross-origin',
    ...extra,
  });
  return headers;
}

function jsonResponse(
  body: unknown,
  status = 200,
  extraHeaders: Record<string, string> = {}
): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: apiHeaders({
      'Content-Type': 'application/json; charset=utf-8',
      ...extraHeaders,
    }),
  });
}

function parseCookie(cookieHeader: string | null, name: string): string | null {
  if (!cookieHeader) return null;
  for (const part of cookieHeader.split(';')) {
    const eq = part.indexOf('=');
    if (eq === -1) continue;
    const key = part.slice(0, eq).trim();
    if (key === name) {
      return decodeURIComponent(part.slice(eq + 1).trim());
    }
  }
  return null;
}

function buildSessionCookie(token: string, isHttps: boolean, maxAgeSeconds: number): string {
  const parts = [
    `${SESSION_COOKIE}=${encodeURIComponent(token)}`,
    'Path=/',
    'HttpOnly',
    'SameSite=Strict',
    `Max-Age=${maxAgeSeconds}`,
  ];
  if (isHttps) parts.push('Secure');
  return parts.join('; ');
}

function hexToBytes(hex: string): Uint8Array {
  const clean = hex.trim().toLowerCase();
  if (clean.length === 0 || clean.length % 2 !== 0 || !/^[0-9a-f]+$/.test(clean)) {
    return new Uint8Array(0);
  }
  const out = new Uint8Array(clean.length / 2);
  for (let i = 0; i < out.length; i++) {
    out[i] = parseInt(clean.slice(i * 2, i * 2 + 2), 16);
  }
  return out;
}

function bytesToHex(bytes: Uint8Array): string {
  return Array.from(bytes)
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

async function constantTimeEqualString(provided: string, expected: string): Promise<boolean> {
  const enc = new TextEncoder();
  const [a, b] = await Promise.all([
    crypto.subtle.digest('SHA-256', enc.encode(provided)),
    crypto.subtle.digest('SHA-256', enc.encode(expected)),
  ]);
  return crypto.subtle.timingSafeEqual(a, b);
}

async function verifyPasswordPbkdf2(
  password: string,
  saltHex: string,
  expectedHashHex: string
): Promise<boolean> {
  const salt = hexToBytes(saltHex);
  const expected = hexToBytes(expectedHashHex);
  if (salt.length === 0 || expected.length !== 32) return false;

  const keyMaterial = await crypto.subtle.importKey(
    'raw',
    new TextEncoder().encode(password),
    'PBKDF2',
    false,
    ['deriveBits']
  );

  const derivedBits = await crypto.subtle.deriveBits(
    {
      name: 'PBKDF2',
      hash: 'SHA-256',
      salt: salt as unknown as BufferSource,
      iterations: PBKDF2_ITERATIONS,
    },
    keyMaterial,
    256
  );

  return crypto.subtle.timingSafeEqual(derivedBits, expected as unknown as BufferSource);
}

function isSameOrigin(request: Request, url: URL): boolean {
  const origin = request.headers.get('Origin');
  if (!origin) return true;
  return origin === url.origin;
}

async function getActiveSession(request: Request, env: Env): Promise<{ token: string; session: StoredSession } | null> {
  const token = parseCookie(request.headers.get('Cookie'), SESSION_COOKIE);
  if (!token || token.length < 32) return null;
  const raw = await env.PORTFOLIO_KV.get(`${SESSION_PREFIX}${token}`);
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw) as StoredSession;
    if (!parsed?.userId) return null;
    return { token, session: parsed };
  } catch {
    return null;
  }
}

function isValidPortfolioPayload(data: unknown): data is Record<string, unknown> {
  if (!data || typeof data !== 'object' || Array.isArray(data)) return false;
  const record = data as Record<string, unknown>;
  if (!record.profile || typeof record.profile !== 'object') return false;
  if (!record.headings || typeof record.headings !== 'object') return false;
  if (!Array.isArray(record.publications)) return false;
  if (!Array.isArray(record.projects)) return false;
  return true;
}

async function handleApi(request: Request, env: Env, url: URL): Promise<Response> {
  const { pathname } = url;
  const method = request.method.toUpperCase();
  const isHttps = url.protocol === 'https:';

  if (pathname === '/api/health' && method === 'GET') {
    return jsonResponse({ ok: true });
  }

  // Public read: latest portfolio data stored in KV (null means use built-in CV defaults)
  if (pathname === '/api/portfolio' && method === 'GET') {
    const raw = await env.PORTFOLIO_KV.get(PORTFOLIO_KEY);
    if (!raw) {
      return jsonResponse({ data: null, updatedAt: null });
    }
    try {
      const stored = JSON.parse(raw) as StoredPortfolio;
      return jsonResponse({
        data: stored.data ?? null,
        updatedAt: stored.updatedAt ?? null,
      });
    } catch {
      return jsonResponse({ data: null, updatedAt: null });
    }
  }

  // Check current authenticated session
  if (pathname === '/api/auth/session' && method === 'GET') {
    const active = await getActiveSession(request, env);
    if (!active) {
      return jsonResponse({ authenticated: false });
    }
    return jsonResponse({ authenticated: true, userId: active.session.userId });
  }

  // CSRF check for all mutating endpoints
  if (method === 'POST' || method === 'PUT' || method === 'DELETE') {
    if (!isSameOrigin(request, url)) {
      return jsonResponse({ error: 'Cross-origin request rejected.' }, 403);
    }
  }

  // Login endpoint (PBKDF2-SHA-256 + timing-safe compare + IP rate limit + HttpOnly session cookie)
  if (pathname === '/api/auth/login' && method === 'POST') {
    const ip = request.headers.get('CF-Connecting-IP') ?? 'unknown';
    const rateKey = `${RATE_PREFIX}${ip}`;
    const now = Date.now();
    const existingRateRaw = await env.PORTFOLIO_KV.get(rateKey);
    let rateState: RateLimitState | null = null;
    if (existingRateRaw) {
      try {
        rateState = JSON.parse(existingRateRaw) as RateLimitState;
      } catch {
        rateState = null;
      }
    }
    if (rateState && rateState.count >= MAX_LOGIN_FAILURES && rateState.resetAt > now) {
      const retrySec = Math.ceil((rateState.resetAt - now) / 1000);
      return jsonResponse(
        { error: `Too many failed attempts. Try again in ${Math.ceil(retrySec / 60)} min.` },
        429,
        { 'Retry-After': String(retrySec) }
      );
    }

    let body: { id?: unknown; password?: unknown };
    try {
      body = (await request.json()) as { id?: unknown; password?: unknown };
    } catch {
      return jsonResponse({ error: 'Invalid JSON request body.' }, 400);
    }

    const id = typeof body.id === 'string' ? body.id.trim() : '';
    const password = typeof body.password === 'string' ? body.password : '';
    if (!id || !password) {
      return jsonResponse({ error: 'Login ID and password are required.' }, 400);
    }

    if (!env.DEV_LOGIN_ID || !env.DEV_PASSWORD_SALT || !env.DEV_PASSWORD_HASH) {
      console.error(JSON.stringify({ message: 'missing dev auth secrets' }));
      return jsonResponse({ error: 'Server auth is not configured.' }, 500);
    }

    const [idOk, pwOk] = await Promise.all([
      constantTimeEqualString(id, env.DEV_LOGIN_ID),
      verifyPasswordPbkdf2(password, env.DEV_PASSWORD_SALT, env.DEV_PASSWORD_HASH),
    ]);

    if (!idOk || !pwOk) {
      const nextCount = rateState && rateState.resetAt > now ? rateState.count + 1 : 1;
      const nextReset =
        rateState && rateState.resetAt > now ? rateState.resetAt : now + RATE_WINDOW_SECONDS * 1000;
      await env.PORTFOLIO_KV.put(
        rateKey,
        JSON.stringify({ count: nextCount, resetAt: nextReset }),
        { expirationTtl: RATE_WINDOW_SECONDS }
      );
      console.log(JSON.stringify({ message: 'failed login attempt', ip, count: nextCount }));
      return jsonResponse({ error: 'Invalid Login ID or password.' }, 401);
    }

    if (existingRateRaw) {
      await env.PORTFOLIO_KV.delete(rateKey);
    }

    const tokenBytes = new Uint8Array(32);
    crypto.getRandomValues(tokenBytes);
    const token = bytesToHex(tokenBytes);
    const session: StoredSession = {
      userId: env.DEV_LOGIN_ID,
      createdAt: new Date().toISOString(),
    };
    await env.PORTFOLIO_KV.put(`${SESSION_PREFIX}${token}`, JSON.stringify(session), {
      expirationTtl: SESSION_TTL_SECONDS,
    });

    console.log(JSON.stringify({ message: 'dev login succeeded', userId: session.userId }));
    return jsonResponse(
      { authenticated: true, userId: session.userId },
      200,
      { 'Set-Cookie': buildSessionCookie(token, isHttps, SESSION_TTL_SECONDS) }
    );
  }

  // Logout endpoint
  if (pathname === '/api/auth/logout' && method === 'POST') {
    const token = parseCookie(request.headers.get('Cookie'), SESSION_COOKIE);
    if (token) {
      await env.PORTFOLIO_KV.delete(`${SESSION_PREFIX}${token}`);
    }
    return jsonResponse(
      { authenticated: false },
      200,
      { 'Set-Cookie': buildSessionCookie('', isHttps, 0) }
    );
  }

  // Save portfolio globally to KV (requires valid session)
  if (pathname === '/api/portfolio' && method === 'PUT') {
    const active = await getActiveSession(request, env);
    if (!active) {
      return jsonResponse({ error: 'Authentication required. Please sign in at /dev.' }, 401);
    }

    const contentLength = Number(request.headers.get('Content-Length') ?? '0');
    if (contentLength > MAX_PORTFOLIO_BYTES) {
      return jsonResponse({ error: 'Portfolio payload is too large (max 512 KB).' }, 413);
    }

    const rawText = await request.text();
    if (new TextEncoder().encode(rawText).byteLength > MAX_PORTFOLIO_BYTES) {
      return jsonResponse({ error: 'Portfolio payload is too large (max 512 KB).' }, 413);
    }

    let payload: unknown;
    try {
      payload = JSON.parse(rawText);
    } catch {
      return jsonResponse({ error: 'Invalid JSON payload.' }, 400);
    }

    const candidate =
      payload && typeof payload === 'object' && 'data' in payload
        ? (payload as { data: unknown }).data
        : payload;

    if (!isValidPortfolioPayload(candidate)) {
      return jsonResponse({ error: 'Invalid portfolio data structure.' }, 400);
    }

    const updatedAt = new Date().toISOString();
    const record: StoredPortfolio = { data: candidate, updatedAt };
    await env.PORTFOLIO_KV.put(PORTFOLIO_KEY, JSON.stringify(record));

    console.log(JSON.stringify({ message: 'portfolio updated', userId: active.session.userId, updatedAt }));
    return jsonResponse({ ok: true, updatedAt });
  }

  // Reset portfolio back to built-in CV defaults globally (requires valid session)
  if (pathname === '/api/portfolio' && method === 'DELETE') {
    const active = await getActiveSession(request, env);
    if (!active) {
      return jsonResponse({ error: 'Authentication required. Please sign in at /dev.' }, 401);
    }
    await env.PORTFOLIO_KV.delete(PORTFOLIO_KEY);
    console.log(JSON.stringify({ message: 'portfolio reset to defaults', userId: active.session.userId }));
    return jsonResponse({ ok: true, updatedAt: null });
  }

  return jsonResponse({ error: 'Not found' }, 404);
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);
    if (url.pathname.startsWith('/api/')) {
      try {
        return await handleApi(request, env, url);
      } catch (error) {
        const message = error instanceof Error ? error.message : String(error);
        console.error(JSON.stringify({ message: 'api error', path: url.pathname, error: message }));
        return jsonResponse({ error: 'Internal server error' }, 500);
      }
    }
    return env.ASSETS.fetch(request);
  },
} satisfies ExportedHandler<Env>;
