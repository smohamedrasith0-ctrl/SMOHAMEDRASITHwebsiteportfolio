import {
  defaultProjects,
  defaultServices,
  defaultSettings,
  defaultSkills,
  defaultSocialLinks,
  defaultTestimonials,
} from './shared/defaultData';
import {
  getContentTypeForKey,
  hashPassword,
  parseAndValidateUpload,
  randomSecretHex,
  signAdminToken,
  timingSafeEqual,
  verifyAdminToken,
  verifyPassword,
} from './shared/security';

interface D1Result<T = Record<string, unknown>> {
  results?: T[];
  success: boolean;
  meta?: { last_row_id?: number; changes?: number };
}

interface D1PreparedStatement {
  bind(...values: unknown[]): D1PreparedStatement;
  first<T = Record<string, unknown>>(colName?: string): Promise<T | null>;
  all<T = Record<string, unknown>>(): Promise<D1Result<T>>;
  run(): Promise<D1Result>;
}

interface D1Database {
  prepare(query: string): D1PreparedStatement;
  batch<T = unknown>(statements: D1PreparedStatement[]): Promise<D1Result<T>[]>;
}

interface R2ObjectBody {
  body: ReadableStream;
  size: number;
  etag: string;
  httpMetadata?: { contentType?: string };
}

interface R2Bucket {
  get(key: string, options?: { range?: { offset?: number; length?: number; suffix?: number } }): Promise<R2ObjectBody | null>;
  put(key: string, value: ArrayBuffer | ArrayBufferView | ReadableStream | string, options?: { httpMetadata?: { contentType?: string } }): Promise<unknown>;
  delete(key: string): Promise<void>;
}

interface Fetcher {
  fetch(request: Request | string, init?: RequestInit): Promise<Response>;
}

interface WorkerExecutionContext {
  waitUntil(promise: Promise<unknown>): void;
  passThroughOnException(): void;
}

export interface Env {
  DB: D1Database;
  MEDIA_BUCKET?: R2Bucket;
  ASSETS: Fetcher;
  SESSION_SECRET?: string;
  ADMIN_PASSCODE?: string;
  PORTFOLIO_PASSCODE?: string;
}

const SCHEMA_STATEMENTS = [
  `CREATE TABLE IF NOT EXISTS settings (key TEXT PRIMARY KEY, value TEXT NOT NULL)`,
  `CREATE TABLE IF NOT EXISTS projects (id INTEGER PRIMARY KEY AUTOINCREMENT, title TEXT NOT NULL, category TEXT NOT NULL, description TEXT NOT NULL, imageUrl TEXT NOT NULL DEFAULT '', projectUrl TEXT DEFAULT '', completionDate TEXT DEFAULT '', orderIndex INTEGER NOT NULL DEFAULT 1, published INTEGER NOT NULL DEFAULT 1, created_at TEXT NOT NULL)`,
  `CREATE TABLE IF NOT EXISTS videos (id INTEGER PRIMARY KEY AUTOINCREMENT, title TEXT NOT NULL, description TEXT DEFAULT '', videoUrl TEXT NOT NULL, thumbnailUrl TEXT DEFAULT '', orderIndex INTEGER NOT NULL DEFAULT 1, published INTEGER NOT NULL DEFAULT 1, created_at TEXT NOT NULL)`,
  `CREATE TABLE IF NOT EXISTS enquiries (id INTEGER PRIMARY KEY AUTOINCREMENT, name TEXT NOT NULL, email TEXT NOT NULL, phone TEXT DEFAULT '', message TEXT NOT NULL, status TEXT NOT NULL DEFAULT 'pending', created_at TEXT NOT NULL)`,
  `CREATE TABLE IF NOT EXISTS services (id INTEGER PRIMARY KEY AUTOINCREMENT, title TEXT NOT NULL, description TEXT NOT NULL, icon TEXT NOT NULL DEFAULT 'Code', orderIndex INTEGER NOT NULL DEFAULT 1)`,
  `CREATE TABLE IF NOT EXISTS testimonials (id INTEGER PRIMARY KEY AUTOINCREMENT, clientName TEXT NOT NULL, clientRole TEXT NOT NULL, clientCompany TEXT NOT NULL, content TEXT NOT NULL, avatarUrl TEXT DEFAULT '', rating INTEGER NOT NULL DEFAULT 5, orderIndex INTEGER NOT NULL DEFAULT 1)`,
  `CREATE TABLE IF NOT EXISTS social_links (id INTEGER PRIMARY KEY AUTOINCREMENT, platform TEXT NOT NULL, url TEXT NOT NULL, icon TEXT NOT NULL, enabled INTEGER NOT NULL DEFAULT 1)`,
  `CREATE TABLE IF NOT EXISTS skills (id INTEGER PRIMARY KEY AUTOINCREMENT, name TEXT NOT NULL, category TEXT NOT NULL, level INTEGER NOT NULL DEFAULT 90, icon TEXT NOT NULL DEFAULT 'Code', orderIndex INTEGER NOT NULL DEFAULT 1)`,
  `CREATE TABLE IF NOT EXISTS admins (id INTEGER PRIMARY KEY AUTOINCREMENT, username TEXT NOT NULL UNIQUE, passwordHash TEXT NOT NULL, fullName TEXT NOT NULL DEFAULT 'Alex Morgan', email TEXT NOT NULL DEFAULT 'contact@alexdev.pro', avatarUrl TEXT NOT NULL DEFAULT 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=400')`,
  `CREATE TABLE IF NOT EXISTS media_files (key TEXT PRIMARY KEY, contentType TEXT NOT NULL, data BLOB NOT NULL, created_at TEXT NOT NULL)`,
];

let dbInitPromise: Promise<void> | null = null;

async function ensureDbInitialized(db: D1Database): Promise<void> {
  if (!dbInitPromise) {
    dbInitPromise = (async () => {
      await db.batch(SCHEMA_STATEMENTS.map((sql) => db.prepare(sql)));

      const existingSettings = await db.prepare("SELECT COUNT(*) as cnt FROM settings WHERE substr(key, 1, 1) != '_'").first<{ cnt: number }>();
      if (!existingSettings || Number(existingSettings.cnt) === 0) {
        const stmts: D1PreparedStatement[] = [];
        for (const [k, v] of Object.entries(defaultSettings)) {
          stmts.push(db.prepare('INSERT OR IGNORE INTO settings (key, value) VALUES (?, ?)').bind(k, String(v)));
        }
        const now = new Date().toISOString();
        for (const p of defaultProjects) {
          stmts.push(
            db.prepare('INSERT INTO projects (title, category, description, imageUrl, projectUrl, completionDate, orderIndex, published, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)')
              .bind(p.title, p.category, p.description, p.imageUrl, p.projectUrl, p.completionDate, p.orderIndex, p.published, now)
          );
        }
        for (const s of defaultServices) {
          stmts.push(
            db.prepare('INSERT INTO services (title, description, icon, orderIndex) VALUES (?, ?, ?, ?)')
              .bind(s.title, s.description, s.icon, s.orderIndex)
          );
        }
        for (const t of defaultTestimonials) {
          stmts.push(
            db.prepare('INSERT INTO testimonials (clientName, clientRole, clientCompany, content, avatarUrl, rating, orderIndex) VALUES (?, ?, ?, ?, ?, ?, ?)')
              .bind(t.clientName, t.clientRole, t.clientCompany, t.content, t.avatarUrl, t.rating, t.orderIndex)
          );
        }
        for (const sl of defaultSocialLinks) {
          stmts.push(
            db.prepare('INSERT INTO social_links (platform, url, icon, enabled) VALUES (?, ?, ?, ?)')
              .bind(sl.platform, sl.url, sl.icon, sl.enabled)
          );
        }
        for (const sk of defaultSkills) {
          stmts.push(
            db.prepare('INSERT INTO skills (name, category, level, icon, orderIndex) VALUES (?, ?, ?, ?, ?)')
              .bind(sk.name, sk.category, sk.level, sk.icon, sk.orderIndex)
          );
        }
        if (stmts.length > 0) {
          await db.batch(stmts);
        }
      }
    })().catch((err) => {
      dbInitPromise = null;
      throw err;
    });
  }
  return dbInitPromise;
}

function jsonResponse(data: unknown, status = 200): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

async function readJsonBody(request: Request): Promise<Record<string, unknown>> {
  return (await request.json()) as Record<string, unknown>;
}

async function getSessionSecret(env: Env): Promise<string> {
  if (env.SESSION_SECRET && env.SESSION_SECRET.trim().length >= 16) {
    return env.SESSION_SECRET.trim();
  }
  const existing = await env.DB.prepare('SELECT value FROM settings WHERE key = ?').bind('_internal_session_secret').first<{ value: string }>();
  if (existing?.value) {
    return existing.value;
  }
  const generated = randomSecretHex(32);
  await env.DB.prepare('INSERT OR IGNORE INTO settings (key, value) VALUES (?, ?)').bind('_internal_session_secret', generated).run();
  const persisted = await env.DB.prepare('SELECT value FROM settings WHERE key = ?').bind('_internal_session_secret').first<{ value: string }>();
  return persisted?.value || generated;
}

async function getRawSettings(db: D1Database): Promise<Record<string, string>> {
  const { results } = await db.prepare('SELECT key, value FROM settings').all<{ key: string; value: string }>();
  const merged: Record<string, string> = { ...defaultSettings };
  for (const row of results || []) {
    merged[row.key] = row.value;
  }
  if (merged.seoTitle === 'Alex Morgan - Professional Website Developer & Portfolio') {
    merged.seoTitle = defaultSettings.seoTitle;
  }
  if (merged.seoDescription === 'Hire expert full-stack website developer specializing in high-performance business websites, e-commerce stores, and custom web applications.') {
    merged.seoDescription = defaultSettings.seoDescription;
  }
  if (merged.siteName === 'DevPort Pro') {
    merged.siteName = defaultSettings.siteName;
  }
  if (merged.logoText === 'Alex.Dev') {
    merged.logoText = defaultSettings.logoText;
  }
  return merged;
}

function sanitizeSettings(raw: Record<string, string>, env: Env): Record<string, string> {
  const clean: Record<string, string> = {};
  for (const [key, value] of Object.entries(raw)) {
    if (!key.startsWith('_')) {
      clean[key] = value;
    }
  }
  clean.portfolioPasswordConfigured =
    Boolean(raw._portfolio_password_hash) || Boolean(env.PORTFOLIO_PASSCODE?.trim()) ? 'true' : 'false';
  return clean;
}

async function getPublicSettings(db: D1Database, env: Env): Promise<Record<string, string>> {
  const raw = await getRawSettings(db);
  return sanitizeSettings(raw, env);
}

function getPortfolioPwdVer(raw: Record<string, string>, env: Env): string {
  if (env.PORTFOLIO_PASSCODE?.trim()) return 'env';
  return String(raw._portfolio_password_hash || '').slice(0, 16);
}

async function isPortfolioUnlocked(request: Request, raw: Record<string, string>, env: Env): Promise<boolean> {
  if (raw.portfolioPasswordEnabled !== 'true') return true;
  const headerToken = request.headers.get('X-Portfolio-Token')?.trim();
  const authHeader = request.headers.get('Authorization') || '';
  const bearerToken = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';
  const token = headerToken || bearerToken;
  if (!token) return false;

  const secret = await getSessionSecret(env);
  const payload = await verifyAdminToken(token, secret);
  if (!payload) return false;
  if (payload.scope === 'admin') return true;
  if (payload.scope === 'portfolio') {
    const expectedVer = getPortfolioPwdVer(raw, env);
    return Boolean(expectedVer) && payload.pwdVer === expectedVer;
  }
  return false;
}

async function requireAdmin(request: Request, env: Env): Promise<{ sub: number; username: string } | Response> {
  const authHeader = request.headers.get('Authorization') || '';
  if (!authHeader.startsWith('Bearer ')) {
    return jsonResponse({ success: false, error: 'Unauthorized. Please sign in.' }, 401);
  }
  const token = authHeader.slice(7).trim();
  const secret = await getSessionSecret(env);
  const payload = await verifyAdminToken(token, secret);
  if (!payload || payload.scope === 'portfolio') {
    return jsonResponse({ success: false, error: 'Session expired or invalid. Please sign in again.' }, 401);
  }
  return { sub: payload.sub, username: payload.username };
}

function constantTimeStringMatch(a: string, b: string): boolean {
  const enc = new TextEncoder();
  const bufA = enc.encode(a);
  const bufB = enc.encode(b);
  if (bufA.length !== bufB.length) return false;
  return timingSafeEqual(bufA, bufB);
}

export default {
  async fetch(request: Request, env: Env, _ctx?: WorkerExecutionContext): Promise<Response> {
    const url = new URL(request.url);
    const pathname = url.pathname;
    const method = request.method.toUpperCase();

    // SEO Crawl Endpoints
    if (pathname === '/robots.txt' && (method === 'GET' || method === 'HEAD')) {
      let baseUrl = url.origin;
      if (env.DB) {
        try {
          await ensureDbInitialized(env.DB);
          const raw = await getRawSettings(env.DB);
          if (raw.seoCanonicalUrl) {
            baseUrl = raw.seoCanonicalUrl.replace(/\/+$/, '');
          }
        } catch {
          // fallback to request origin
        }
      }
      return new Response(
        `User-agent: *\nAllow: /\nDisallow: /admin\nDisallow: /api/\n\nSitemap: ${baseUrl}/sitemap.xml\n`,
        { headers: { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'public, max-age=3600' } }
      );
    }

    if (pathname === '/sitemap.xml' && (method === 'GET' || method === 'HEAD')) {
      let canonical = `${url.origin}/`;
      if (env.DB) {
        try {
          await ensureDbInitialized(env.DB);
          const raw = await getRawSettings(env.DB);
          if (raw.seoCanonicalUrl) {
            const parsed = new URL(raw.seoCanonicalUrl);
            if (parsed.protocol === 'http:' || parsed.protocol === 'https:') {
              canonical = parsed.toString();
            }
          }
        } catch {
          // fallback to request origin
        }
      }
      const safeLoc = canonical.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
      const lastmod = new Date().toISOString().split('T')[0];
      return new Response(
        `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n  <url>\n    <loc>${safeLoc}</loc>\n    <lastmod>${lastmod}</lastmod>\n    <changefreq>weekly</changefreq>\n    <priority>1.0</priority>\n  </url>\n</urlset>\n`,
        { headers: { 'Content-Type': 'application/xml; charset=utf-8', 'Cache-Control': 'public, max-age=3600' } }
      );
    }

    // Serve uploaded media from R2 or D1 fallback
    if (pathname.startsWith('/uploads/') && (method === 'GET' || method === 'HEAD')) {
      const key = decodeURIComponent(pathname.slice('/uploads/'.length));
      if (!key || !/^[a-zA-Z0-9._-]+$/.test(key)) {
        return new Response('Not found', { status: 404 });
      }

      if (env.MEDIA_BUCKET) {
        const rangeHeader = request.headers.get('Range');
        if (rangeHeader) {
          const match = rangeHeader.match(/^bytes=(\d+)-(\d*)$/);
          if (match) {
            const start = Number(match[1]);
            const end = match[2] ? Number(match[2]) : undefined;
            const headObj = await env.MEDIA_BUCKET.get(key);
            if (!headObj) return new Response('Not found', { status: 404 });
            const totalSize = headObj.size;
            const finalEnd = end !== undefined && end < totalSize ? end : totalSize - 1;
            const length = finalEnd - start + 1;
            const rangedObj = await env.MEDIA_BUCKET.get(key, { range: { offset: start, length } });
            if (!rangedObj) return new Response('Not found', { status: 404 });
            return new Response(method === 'HEAD' ? null : rangedObj.body, {
              status: 206,
              headers: {
                'Content-Type': rangedObj.httpMetadata?.contentType || getContentTypeForKey(key),
                'Content-Range': `bytes ${start}-${finalEnd}/${totalSize}`,
                'Content-Length': String(length),
                'Accept-Ranges': 'bytes',
                'Cache-Control': 'public, max-age=31536000, immutable',
              },
            });
          }
        }

        const obj = await env.MEDIA_BUCKET.get(key);
        if (obj) {
          return new Response(method === 'HEAD' ? null : obj.body, {
            headers: {
              'Content-Type': obj.httpMetadata?.contentType || getContentTypeForKey(key),
              'Content-Length': String(obj.size),
              'Accept-Ranges': 'bytes',
              'Cache-Control': 'public, max-age=31536000, immutable',
            },
          });
        }
      }

      if (env.DB) {
        await ensureDbInitialized(env.DB);
        const row = await env.DB.prepare('SELECT contentType, data FROM media_files WHERE key = ?')
          .bind(key)
          .first<{ contentType: string; data: ArrayBuffer | number[] }>();
        if (row) {
          const bytes = row.data instanceof ArrayBuffer ? new Uint8Array(row.data) : new Uint8Array(row.data);
          return new Response(method === 'HEAD' ? null : bytes, {
            headers: {
              'Content-Type': row.contentType || getContentTypeForKey(key),
              'Content-Length': String(bytes.byteLength),
              'Accept-Ranges': 'bytes',
              'Cache-Control': 'public, max-age=31536000, immutable',
            },
          });
        }
      }

      return new Response('Not found', { status: 404 });
    }

    // Handle API routes
    if (pathname.startsWith('/api/')) {
      if (!env.DB) {
        return jsonResponse({ success: false, error: 'Cloudflare D1 database binding (DB) is not configured.' }, 500);
      }

      try {
        await ensureDbInitialized(env.DB);

        // --- Public Endpoints ---
        if (pathname === '/api/public/data' && method === 'GET') {
          const rawSettings = await getRawSettings(env.DB);
          const settings = sanitizeSettings(rawSettings, env);
          const unlocked = await isPortfolioUnlocked(request, rawSettings, env);
          const lockSite = !unlocked && settings.portfolioLockScope === 'site';

          const [projectsRes, videosRes, servicesRes, testimonialsRes, socialRes, skillsRes] = await Promise.all([
            unlocked
              ? env.DB.prepare('SELECT * FROM projects WHERE published = 1 ORDER BY orderIndex ASC, id DESC').all()
              : Promise.resolve({ results: [] }),
            !lockSite
              ? env.DB.prepare('SELECT * FROM videos WHERE published = 1 ORDER BY orderIndex ASC, id DESC').all()
              : Promise.resolve({ results: [] }),
            !lockSite
              ? env.DB.prepare('SELECT * FROM services ORDER BY orderIndex ASC').all()
              : Promise.resolve({ results: [] }),
            !lockSite
              ? env.DB.prepare('SELECT * FROM testimonials ORDER BY orderIndex ASC').all()
              : Promise.resolve({ results: [] }),
            env.DB.prepare('SELECT * FROM social_links WHERE enabled = 1').all(),
            !lockSite
              ? env.DB.prepare('SELECT * FROM skills ORDER BY orderIndex ASC').all()
              : Promise.resolve({ results: [] }),
          ]);

          return jsonResponse({
            success: true,
            portfolioUnlocked: unlocked,
            settings,
            projects: projectsRes.results || [],
            videos: videosRes.results || [],
            services: servicesRes.results || [],
            testimonials: testimonialsRes.results || [],
            socialLinks: socialRes.results || [],
            skills: skillsRes.results || [],
          });
        }

        if (pathname === '/api/public/unlock-portfolio' && method === 'POST') {
          const body = await readJsonBody(request);
          const password = String(body.password || '');
          if (!password) {
            return jsonResponse({ success: false, error: 'Please enter the portfolio password.' }, 400);
          }

          const rawSettings = await getRawSettings(env.DB);
          const envPasscode = env.PORTFOLIO_PASSCODE?.trim();
          const storedHash = rawSettings._portfolio_password_hash;

          if (!envPasscode && !storedHash) {
            return jsonResponse({ success: false, error: 'Portfolio viewing password has not been set by the owner yet.' }, 400);
          }

          let valid = false;
          if (envPasscode && constantTimeStringMatch(password, envPasscode)) {
            valid = true;
          } else if (storedHash) {
            valid = await verifyPassword(password, storedHash);
          }

          if (!valid) {
            return jsonResponse({ success: false, error: 'Incorrect password. Please try again.' }, 401);
          }

          const secret = await getSessionSecret(env);
          const token = await signAdminToken(
            {
              sub: 0,
              username: 'portfolio-viewer',
              scope: 'portfolio',
              pwdVer: getPortfolioPwdVer(rawSettings, env),
            },
            secret
          );
          return jsonResponse({ success: true, token });
        }

        if (pathname === '/api/enquiries' && method === 'POST') {
          const body = await readJsonBody(request);
          const name = String(body.name || '').trim();
          const email = String(body.email || '').trim();
          const phone = String(body.phone || '').trim();
          const message = String(body.message || '').trim();
          if (!name || !email || !message) {
            return jsonResponse({ success: false, error: 'Name, email and message are required.' }, 400);
          }
          const createdAt = new Date().toISOString();
          const result = await env.DB.prepare(
            'INSERT INTO enquiries (name, email, phone, message, status, created_at) VALUES (?, ?, ?, ?, ?, ?)'
          ).bind(name, email, phone, message, 'pending', createdAt).run();
          return jsonResponse({
            success: true,
            id: result.meta?.last_row_id || Date.now(),
            message: 'Enquiry submitted successfully.',
          });
        }

        // --- Auth Status / First-Run Setup / Login ---
        if (pathname === '/api/auth/status' && method === 'GET') {
          const adminCountRow = await env.DB.prepare('SELECT COUNT(*) as cnt FROM admins').first<{ cnt: number }>();
          const hasAdmin = Boolean(adminCountRow && Number(adminCountRow.cnt) > 0);
          const envConfigured = Boolean(env.ADMIN_PASSCODE && env.ADMIN_PASSCODE.trim().length > 0);
          return jsonResponse({
            success: true,
            needsSetup: !hasAdmin && !envConfigured,
            envConfigured,
          });
        }

        if (pathname === '/api/auth/setup' && method === 'POST') {
          const adminCountRow = await env.DB.prepare('SELECT COUNT(*) as cnt FROM admins').first<{ cnt: number }>();
          const envConfigured = Boolean(env.ADMIN_PASSCODE && env.ADMIN_PASSCODE.trim().length > 0);
          if ((adminCountRow && Number(adminCountRow.cnt) > 0) || envConfigured) {
            return jsonResponse({ success: false, error: 'Administrator account is already configured.' }, 403);
          }
          const body = await readJsonBody(request);
          const username = String(body.username || 'admin').trim() || 'admin';
          const password = String(body.password || '');
          const fullName = String(body.fullName || 'Alex Morgan').trim() || 'Alex Morgan';
          const email = String(body.email || 'contact@alexdev.pro').trim() || 'contact@alexdev.pro';

          if (password.length < 6) {
            return jsonResponse({ success: false, error: 'Password must be at least 6 characters.' }, 400);
          }

          const passwordHash = await hashPassword(password);
          const insertRes = await env.DB.prepare(
            'INSERT INTO admins (username, passwordHash, fullName, email, avatarUrl) VALUES (?, ?, ?, ?, ?)'
          ).bind(
            username,
            passwordHash,
            fullName,
            email,
            'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=400'
          ).run();

          const adminId = Number(insertRes.meta?.last_row_id || 1);
          const secret = await getSessionSecret(env);
          const token = await signAdminToken({ sub: adminId, username }, secret);

          return jsonResponse({
            success: true,
            token,
            admin: {
              id: adminId,
              username,
              fullName,
              email,
              avatarUrl: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=400',
            },
          });
        }

        if (pathname === '/api/auth/login' && method === 'POST') {
          const body = await readJsonBody(request);
          const username = String(body.username || '').trim();
          const password = String(body.password || '');

          if (!username || !password) {
            return jsonResponse({ success: false, error: 'Username and password are required.' }, 400);
          }

          const envPasscode = env.ADMIN_PASSCODE?.trim();
          let admin = await env.DB.prepare('SELECT * FROM admins WHERE username = ?').bind(username).first<Record<string, unknown>>();

          if (envPasscode && constantTimeStringMatch(password, envPasscode)) {
            if (!admin) {
              const firstAdmin = await env.DB.prepare('SELECT * FROM admins ORDER BY id ASC LIMIT 1').first<Record<string, unknown>>();
              if (firstAdmin) {
                admin = firstAdmin;
              } else {
                const hashed = await hashPassword(envPasscode);
                const ins = await env.DB.prepare(
                  'INSERT INTO admins (username, passwordHash, fullName, email, avatarUrl) VALUES (?, ?, ?, ?, ?)'
                ).bind(username, hashed, 'Alex Morgan', 'contact@alexdev.pro', 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=400').run();
                admin = {
                  id: ins.meta?.last_row_id || 1,
                  username,
                  fullName: 'Alex Morgan',
                  email: 'contact@alexdev.pro',
                  avatarUrl: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=400',
                };
              }
            }
            const secret = await getSessionSecret(env);
            const token = await signAdminToken({ sub: Number(admin.id), username: String(admin.username) }, secret);
            return jsonResponse({
              success: true,
              token,
              admin: {
                id: admin.id,
                username: admin.username,
                fullName: admin.fullName,
                email: admin.email,
                avatarUrl: admin.avatarUrl,
              },
            });
          }

          if (!admin || !(await verifyPassword(password, String(admin.passwordHash || '')))) {
            return jsonResponse({ success: false, error: 'Invalid username or password.' }, 401);
          }

          const secret = await getSessionSecret(env);
          const token = await signAdminToken({ sub: Number(admin.id), username: String(admin.username) }, secret);
          return jsonResponse({
            success: true,
            token,
            admin: {
              id: admin.id,
              username: admin.username,
              fullName: admin.fullName,
              email: admin.email,
              avatarUrl: admin.avatarUrl,
            },
          });
        }

        // --- Protected Admin Endpoints ---
        if (pathname.startsWith('/api/admin/')) {
          const authResult = await requireAdmin(request, env);
          if (authResult instanceof Response) return authResult;

          if (pathname === '/api/admin/upload' && method === 'POST') {
            const body = await readJsonBody(request);
            const payload = String(body.fileData || body.image || '');
            const filename = typeof body.filename === 'string' ? body.filename : undefined;
            if (!payload) {
              return jsonResponse({ success: false, error: 'No file provided.' }, 400);
            }

            let parsed;
            try {
              parsed = parseAndValidateUpload(payload, filename);
            } catch (err: any) {
              return jsonResponse({ success: false, error: err.message }, 400);
            }

            if (env.MEDIA_BUCKET) {
              await env.MEDIA_BUCKET.put(parsed.uniqueName, parsed.bytes, {
                httpMetadata: { contentType: parsed.contentType },
              });
              return jsonResponse({ success: true, url: `/uploads/${parsed.uniqueName}` });
            }

            if (parsed.bytes.byteLength > 1.5 * 1024 * 1024) {
              return jsonResponse(
                {
                  success: false,
                  error: 'Files larger than 1.5MB require a Cloudflare R2 bucket bound as MEDIA_BUCKET.',
                },
                400
              );
            }

            await env.DB.prepare(
              'INSERT INTO media_files (key, contentType, data, created_at) VALUES (?, ?, ?, ?)'
            ).bind(parsed.uniqueName, parsed.contentType, parsed.bytes, new Date().toISOString()).run();

            return jsonResponse({ success: true, url: `/uploads/${parsed.uniqueName}` });
          }

          if (pathname === '/api/admin/stats' && method === 'GET') {
            const [projectsRes, enquiriesRes] = await Promise.all([
              env.DB.prepare('SELECT * FROM projects ORDER BY orderIndex ASC, id DESC').all<Record<string, unknown>>(),
              env.DB.prepare('SELECT * FROM enquiries ORDER BY id DESC').all<Record<string, unknown>>(),
            ]);
            const allProjects = projectsRes.results || [];
            const allEnquiries = enquiriesRes.results || [];
            const totalProjects = allProjects.length;
            const publishedProjects = allProjects.filter((p) => Number(p.published) === 1).length;
            const totalEnquiries = allEnquiries.length;
            const pendingEnquiries = allEnquiries.filter((e) => e.status === 'pending').length;

            return jsonResponse({
              success: true,
              stats: {
                totalProjects,
                publishedProjects,
                unpublishedProjects: totalProjects - publishedProjects,
                totalEnquiries,
                pendingEnquiries,
              },
              recentEnquiries: allEnquiries.slice(0, 5),
              recentProjects: allProjects.slice(0, 5),
            });
          }

          if (pathname === '/api/admin/settings' && method === 'GET') {
            const settings = await getPublicSettings(env.DB, env);
            return jsonResponse({ success: true, settings });
          }

          if (pathname === '/api/admin/settings' && method === 'PUT') {
            const body = await readJsonBody(request);
            const stmts: D1PreparedStatement[] = [];

            if (body.clearPortfolioPassword === true) {
              stmts.push(env.DB.prepare('DELETE FROM settings WHERE key = ?').bind('_portfolio_password_hash'));
            } else if (typeof body.newPortfolioPassword === 'string' && body.newPortfolioPassword.length > 0) {
              if (body.newPortfolioPassword.length < 4) {
                return jsonResponse({ success: false, error: 'Portfolio password must be at least 4 characters.' }, 400);
              }
              const hash = await hashPassword(body.newPortfolioPassword);
              stmts.push(
                env.DB.prepare('INSERT INTO settings (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value')
                  .bind('_portfolio_password_hash', hash)
              );
            }

            for (const [key, val] of Object.entries(body)) {
              if (
                !key.startsWith('_') &&
                key !== 'newPortfolioPassword' &&
                key !== 'clearPortfolioPassword' &&
                key !== 'portfolioPasswordConfigured' &&
                typeof val === 'string'
              ) {
                stmts.push(
                  env.DB.prepare('INSERT INTO settings (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value')
                    .bind(key, val)
                );
              }
            }
            if (stmts.length > 0) {
              await env.DB.batch(stmts);
            }
            const settings = await getPublicSettings(env.DB, env);
            return jsonResponse({ success: true, message: 'Settings updated successfully.', settings });
          }

          // Projects CRUD
          if (pathname === '/api/admin/projects' && method === 'GET') {
            const { results } = await env.DB.prepare('SELECT * FROM projects ORDER BY orderIndex ASC, id DESC').all();
            return jsonResponse({ success: true, projects: results || [] });
          }

          if (pathname === '/api/admin/projects' && method === 'POST') {
            const body = await readJsonBody(request);
            const countRow = await env.DB.prepare('SELECT COUNT(*) as cnt FROM projects').first<{ cnt: number }>();
            const orderIndex = Number(body.orderIndex || (countRow ? Number(countRow.cnt) + 1 : 1));
            const published = body.published !== undefined ? Number(body.published) : 1;
            const res = await env.DB.prepare(
              'INSERT INTO projects (title, category, description, imageUrl, projectUrl, completionDate, orderIndex, published, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)'
            ).bind(
              String(body.title || ''),
              String(body.category || 'Business Websites'),
              String(body.description || ''),
              String(body.imageUrl || ''),
              String(body.projectUrl || ''),
              String(body.completionDate || ''),
              orderIndex,
              published,
              new Date().toISOString()
            ).run();
            return jsonResponse({ success: true, id: res.meta?.last_row_id, message: 'Project created successfully.' });
          }

          const projectMatch = pathname.match(/^\/api\/admin\/projects\/(\d+)$/);
          if (projectMatch) {
            const id = Number(projectMatch[1]);
            if (method === 'PUT') {
              const body = await readJsonBody(request);
              const existing = await env.DB.prepare('SELECT * FROM projects WHERE id = ?').bind(id).first<Record<string, unknown>>();
              if (!existing) return jsonResponse({ success: false, error: 'Project not found.' }, 404);
              await env.DB.prepare(
                'UPDATE projects SET title = ?, category = ?, description = ?, imageUrl = ?, projectUrl = ?, completionDate = ?, orderIndex = ?, published = ? WHERE id = ?'
              ).bind(
                body.title !== undefined ? String(body.title) : String(existing.title),
                body.category !== undefined ? String(body.category) : String(existing.category),
                body.description !== undefined ? String(body.description) : String(existing.description),
                body.imageUrl !== undefined ? String(body.imageUrl) : String(existing.imageUrl),
                body.projectUrl !== undefined ? String(body.projectUrl) : String(existing.projectUrl || ''),
                body.completionDate !== undefined ? String(body.completionDate) : String(existing.completionDate || ''),
                body.orderIndex !== undefined ? Number(body.orderIndex) : Number(existing.orderIndex),
                body.published !== undefined ? Number(body.published) : Number(existing.published),
                id
              ).run();
              return jsonResponse({ success: true, message: 'Project updated successfully.' });
            }
            if (method === 'DELETE') {
              await env.DB.prepare('DELETE FROM projects WHERE id = ?').bind(id).run();
              return jsonResponse({ success: true, message: 'Project deleted successfully.' });
            }
          }

          // Videos CRUD
          if (pathname === '/api/admin/videos' && method === 'GET') {
            const { results } = await env.DB.prepare('SELECT * FROM videos ORDER BY orderIndex ASC, id DESC').all();
            return jsonResponse({ success: true, videos: results || [] });
          }

          if (pathname === '/api/admin/videos' && method === 'POST') {
            const body = await readJsonBody(request);
            const countRow = await env.DB.prepare('SELECT COUNT(*) as cnt FROM videos').first<{ cnt: number }>();
            const orderIndex = Number(body.orderIndex || (countRow ? Number(countRow.cnt) + 1 : 1));
            const published = body.published !== undefined ? Number(body.published) : 1;
            const res = await env.DB.prepare(
              'INSERT INTO videos (title, description, videoUrl, thumbnailUrl, orderIndex, published, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)'
            ).bind(
              String(body.title || ''),
              String(body.description || ''),
              String(body.videoUrl || ''),
              String(body.thumbnailUrl || ''),
              orderIndex,
              published,
              new Date().toISOString()
            ).run();
            return jsonResponse({ success: true, id: res.meta?.last_row_id, message: 'Video added successfully.' });
          }

          const videoMatch = pathname.match(/^\/api\/admin\/videos\/(\d+)$/);
          if (videoMatch) {
            const id = Number(videoMatch[1]);
            if (method === 'PUT') {
              const body = await readJsonBody(request);
              const existing = await env.DB.prepare('SELECT * FROM videos WHERE id = ?').bind(id).first<Record<string, unknown>>();
              if (!existing) return jsonResponse({ success: false, error: 'Video not found.' }, 404);
              await env.DB.prepare(
                'UPDATE videos SET title = ?, description = ?, videoUrl = ?, thumbnailUrl = ?, orderIndex = ?, published = ? WHERE id = ?'
              ).bind(
                body.title !== undefined ? String(body.title) : String(existing.title),
                body.description !== undefined ? String(body.description) : String(existing.description || ''),
                body.videoUrl !== undefined ? String(body.videoUrl) : String(existing.videoUrl),
                body.thumbnailUrl !== undefined ? String(body.thumbnailUrl) : String(existing.thumbnailUrl || ''),
                body.orderIndex !== undefined ? Number(body.orderIndex) : Number(existing.orderIndex),
                body.published !== undefined ? Number(body.published) : Number(existing.published),
                id
              ).run();
              return jsonResponse({ success: true, message: 'Video updated successfully.' });
            }
            if (method === 'DELETE') {
              await env.DB.prepare('DELETE FROM videos WHERE id = ?').bind(id).run();
              return jsonResponse({ success: true, message: 'Video deleted successfully.' });
            }
          }

          // Enquiries
          if (pathname === '/api/admin/enquiries' && method === 'GET') {
            const { results } = await env.DB.prepare('SELECT * FROM enquiries ORDER BY id DESC').all();
            return jsonResponse({ success: true, enquiries: results || [] });
          }

          const enquiryMatch = pathname.match(/^\/api\/admin\/enquiries\/(\d+)$/);
          if (enquiryMatch) {
            const id = Number(enquiryMatch[1]);
            if (method === 'PUT') {
              const body = await readJsonBody(request);
              const status = body.status === 'completed' ? 'completed' : 'pending';
              await env.DB.prepare('UPDATE enquiries SET status = ? WHERE id = ?').bind(status, id).run();
              return jsonResponse({ success: true });
            }
            if (method === 'DELETE') {
              await env.DB.prepare('DELETE FROM enquiries WHERE id = ?').bind(id).run();
              return jsonResponse({ success: true });
            }
          }

          // Services, Testimonials, Social Links, Skills
          if (pathname === '/api/admin/services' && method === 'GET') {
            const { results } = await env.DB.prepare('SELECT * FROM services ORDER BY orderIndex ASC').all();
            return jsonResponse({ success: true, services: results || [] });
          }
          if (pathname === '/api/admin/testimonials' && method === 'GET') {
            const { results } = await env.DB.prepare('SELECT * FROM testimonials ORDER BY orderIndex ASC').all();
            return jsonResponse({ success: true, testimonials: results || [] });
          }
          if (pathname === '/api/admin/social_links' && method === 'GET') {
            const { results } = await env.DB.prepare('SELECT * FROM social_links ORDER BY id ASC').all();
            return jsonResponse({ success: true, socialLinks: results || [] });
          }

          const socialMatch = pathname.match(/^\/api\/admin\/social_links\/(\d+)$/);
          if (socialMatch && method === 'PUT') {
            const id = Number(socialMatch[1]);
            const body = await readJsonBody(request);
            const existing = await env.DB.prepare('SELECT * FROM social_links WHERE id = ?').bind(id).first<Record<string, unknown>>();
            if (!existing) return jsonResponse({ success: false, error: 'Social link not found.' }, 404);
            await env.DB.prepare('UPDATE social_links SET url = ?, enabled = ? WHERE id = ?')
              .bind(
                body.url !== undefined ? String(body.url) : String(existing.url),
                body.enabled !== undefined ? Number(body.enabled) : Number(existing.enabled),
                id
              ).run();
            return jsonResponse({ success: true });
          }

          if (pathname === '/api/admin/skills' && method === 'GET') {
            const { results } = await env.DB.prepare('SELECT * FROM skills ORDER BY orderIndex ASC').all();
            return jsonResponse({ success: true, skills: results || [] });
          }

          // Admin Profile
          if (pathname === '/api/admin/profile' && method === 'GET') {
            const admin = await env.DB.prepare('SELECT id, username, fullName, email, avatarUrl FROM admins WHERE id = ?')
              .bind(authResult.sub)
              .first() || await env.DB.prepare('SELECT id, username, fullName, email, avatarUrl FROM admins ORDER BY id ASC LIMIT 1').first();
            if (!admin) return jsonResponse({ success: false, error: 'Admin not found.' }, 404);
            return jsonResponse({ success: true, admin });
          }

          if (pathname === '/api/admin/profile' && method === 'PUT') {
            const body = await readJsonBody(request);
            const existing = await env.DB.prepare('SELECT * FROM admins WHERE id = ?').bind(authResult.sub).first<Record<string, unknown>>()
              || await env.DB.prepare('SELECT * FROM admins ORDER BY id ASC LIMIT 1').first<Record<string, unknown>>();
            if (!existing) return jsonResponse({ success: false, error: 'Admin not found.' }, 404);

            const username = String(body.username || existing.username).trim();
            const fullName = String(body.fullName || existing.fullName).trim();
            const email = String(body.email || existing.email).trim();
            const avatarUrl = String(body.avatarUrl || existing.avatarUrl).trim();
            const newPassword = typeof body.password === 'string' && body.password.length > 0 ? body.password : null;

            const passwordHash = newPassword ? await hashPassword(newPassword) : String(existing.passwordHash);
            await env.DB.prepare(
              'UPDATE admins SET username = ?, passwordHash = ?, fullName = ?, email = ?, avatarUrl = ? WHERE id = ?'
            ).bind(username, passwordHash, fullName, email, avatarUrl, Number(existing.id)).run();

            return jsonResponse({
              success: true,
              message: 'Admin profile updated successfully.',
              admin: {
                id: Number(existing.id),
                username,
                fullName,
                email,
                avatarUrl,
              },
            });
          }
        }

        return jsonResponse({ success: false, error: 'Endpoint not found.' }, 404);
      } catch (err: any) {
        return jsonResponse({ success: false, error: err?.message || 'Internal server error' }, 500);
      }
    }

    // Serve static assets / SPA via Cloudflare Assets binding
    if (env.ASSETS) {
      return env.ASSETS.fetch(request);
    }

    return new Response('Not found', { status: 404 });
  },
};
