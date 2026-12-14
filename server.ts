import express from 'express';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';
import { createServer as createViteServer } from 'vite';
import {
  defaultProjects,
  defaultServices,
  defaultSettings,
  defaultSkills,
  defaultSocialLinks,
  defaultTestimonials,
} from './shared/defaultData';
import {
  hashPassword,
  parseAndValidateUpload,
  randomSecretHex,
  signAdminToken,
  timingSafeEqual,
  verifyAdminToken,
  verifyPassword,
} from './shared/security';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const dbFile = path.resolve(__dirname, 'data.json');
const uploadsDir = path.resolve(__dirname, 'uploads');
if (!fs.existsSync(uploadsDir)) {
  fs.mkdirSync(uploadsDir, { recursive: true });
}

const runtimeFallbackSecret = randomSecretHex(32);

function getSessionSecret(): string {
  const configured = process.env.SESSION_SECRET?.trim();
  return configured && configured.length >= 16 ? configured : runtimeFallbackSecret;
}

function constantTimeStringMatch(a: string, b: string): boolean {
  const enc = new TextEncoder();
  const bufA = enc.encode(a);
  const bufB = enc.encode(b);
  if (bufA.length !== bufB.length) return false;
  return timingSafeEqual(bufA, bufB);
}

interface DatabaseSchema {
  settings: Record<string, string>;
  projects: any[];
  videos: any[];
  enquiries: any[];
  services: any[];
  testimonials: any[];
  social_links: any[];
  skills: any[];
  admins: any[];
}

const defaultData: DatabaseSchema = {
  settings: { ...defaultSettings },
  videos: [],
  projects: defaultProjects.map((p) => ({ ...p, created_at: new Date().toISOString() })),
  enquiries: [],
  services: defaultServices.map((s) => ({ ...s })),
  testimonials: defaultTestimonials.map((t) => ({ ...t })),
  social_links: defaultSocialLinks.map((sl) => ({ ...sl })),
  skills: defaultSkills.map((sk) => ({ ...sk })),
  admins: [],
};

function readDb(): DatabaseSchema {
  if (!fs.existsSync(dbFile)) {
    fs.writeFileSync(dbFile, JSON.stringify(defaultData, null, 2));
    return structuredClone(defaultData);
  }
  try {
    const raw = fs.readFileSync(dbFile, 'utf-8');
    const parsed = JSON.parse(raw);
    parsed.settings = { ...defaultData.settings, ...(parsed.settings || {}) };
    if (parsed.settings.seoTitle === 'Alex Morgan - Professional Website Developer & Portfolio') {
      parsed.settings.seoTitle = defaultSettings.seoTitle;
    }
    if (parsed.settings.seoDescription === 'Hire expert full-stack website developer specializing in high-performance business websites, e-commerce stores, and custom web applications.') {
      parsed.settings.seoDescription = defaultSettings.seoDescription;
    }
    if (parsed.settings.siteName === 'DevPort Pro') {
      parsed.settings.siteName = defaultSettings.siteName;
    }
    if (parsed.settings.logoText === 'Alex.Dev') {
      parsed.settings.logoText = defaultSettings.logoText;
    }
    if (!Array.isArray(parsed.videos)) parsed.videos = [];
    if (!Array.isArray(parsed.projects)) parsed.projects = [];
    if (!Array.isArray(parsed.enquiries)) parsed.enquiries = [];
    if (!Array.isArray(parsed.services)) parsed.services = defaultData.services;
    if (!Array.isArray(parsed.testimonials)) parsed.testimonials = defaultData.testimonials;
    if (!Array.isArray(parsed.social_links)) parsed.social_links = defaultData.social_links;
    if (!Array.isArray(parsed.skills)) parsed.skills = defaultData.skills;
    if (!Array.isArray(parsed.admins)) parsed.admins = [];
    return parsed;
  } catch {
    return structuredClone(defaultData);
  }
}

function writeDb(data: DatabaseSchema) {
  fs.writeFileSync(dbFile, JSON.stringify(data, null, 2));
}

function getSafePublicSettings(settings: Record<string, string>): Record<string, string> {
  const clean: Record<string, string> = {};
  for (const [k, v] of Object.entries(settings)) {
    if (!k.startsWith('_')) {
      clean[k] = v;
    }
  }
  const hasPortfolioPassword = Boolean(settings._portfolio_password_hash) || Boolean(process.env.PORTFOLIO_PASSCODE?.trim());
  clean.portfolioPasswordConfigured = hasPortfolioPassword ? 'true' : 'false';
  return clean;
}

function getPortfolioPwdVer(settings: Record<string, string>): string {
  if (process.env.PORTFOLIO_PASSCODE?.trim()) return 'env';
  return String(settings._portfolio_password_hash || '').slice(0, 16);
}

async function isPortfolioUnlocked(req: express.Request, settings: Record<string, string>): Promise<boolean> {
  if (settings.portfolioPasswordEnabled !== 'true') return true;
  const headerToken = (req.headers['x-portfolio-token'] as string | undefined)?.trim();
  const bearerHeader = req.headers.authorization || '';
  const bearerToken = bearerHeader.startsWith('Bearer ') ? bearerHeader.slice(7).trim() : '';
  const token = headerToken || bearerToken;
  if (!token) return false;

  const payload = await verifyAdminToken(token, getSessionSecret());
  if (!payload) return false;
  if (payload.scope === 'admin') return true;
  if (payload.scope === 'portfolio') {
    const expectedVer = getPortfolioPwdVer(settings);
    return Boolean(expectedVer) && payload.pwdVer === expectedVer;
  }
  return false;
}

async function requireAdmin(req: express.Request, res: express.Response, next: express.NextFunction) {
  const authHeader = req.headers.authorization || '';
  if (!authHeader.startsWith('Bearer ')) {
    return res.status(401).json({ success: false, error: 'Unauthorized. Please sign in.' });
  }
  const token = authHeader.slice(7).trim();
  const payload = await verifyAdminToken(token, getSessionSecret());
  if (!payload || payload.scope === 'portfolio') {
    return res.status(401).json({ success: false, error: 'Session expired or invalid. Please sign in again.' });
  }
  (req as any).adminAuth = payload;
  next();
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '60mb' }));
  app.use(express.urlencoded({ extended: true, limit: '60mb' }));

  app.use('/uploads', express.static(uploadsDir));

  // --- SEO Crawl Endpoints ---
  app.get('/robots.txt', (req, res) => {
    const db = readDb();
    const baseUrl = (db.settings.seoCanonicalUrl || `${req.protocol}://${req.get('host')}/`).replace(/\/+$/, '');
    res.type('text/plain').send(
      `User-agent: *\nAllow: /\nDisallow: /admin\nDisallow: /api/\n\nSitemap: ${baseUrl}/sitemap.xml\n`
    );
  });

  app.get('/sitemap.xml', (req, res) => {
    const db = readDb();
    let canonical = `${req.protocol}://${req.get('host')}/`;
    if (db.settings.seoCanonicalUrl) {
      try {
        const parsed = new URL(db.settings.seoCanonicalUrl);
        if (parsed.protocol === 'http:' || parsed.protocol === 'https:') {
          canonical = parsed.toString();
        }
      } catch {
        // fallback to request origin
      }
    }
    const safeLoc = canonical.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
    const lastmod = new Date().toISOString().split('T')[0];
    res.type('application/xml').send(
      `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n  <url>\n    <loc>${safeLoc}</loc>\n    <lastmod>${lastmod}</lastmod>\n    <changefreq>weekly</changefreq>\n    <priority>1.0</priority>\n  </url>\n</urlset>\n`
    );
  });

  // --- Public API Routes ---
  app.get('/api/public/data', async (req, res) => {
    try {
      const db = readDb();
      const settings = getSafePublicSettings(db.settings);
      const unlocked = await isPortfolioUnlocked(req, db.settings);
      const lockSite = !unlocked && settings.portfolioLockScope === 'site';

      const projects = unlocked
        ? db.projects
            .filter((p) => p.published === 1)
            .sort((a, b) => (a.orderIndex || 0) - (b.orderIndex || 0) || b.id - a.id)
        : [];
      const videos = lockSite
        ? []
        : (db.videos || [])
            .filter((v) => v.published === 1)
            .sort((a, b) => (a.orderIndex || 0) - (b.orderIndex || 0) || b.id - a.id);
      const services = lockSite ? [] : db.services.sort((a, b) => (a.orderIndex || 0) - (b.orderIndex || 0));
      const testimonials = lockSite ? [] : db.testimonials.sort((a, b) => (a.orderIndex || 0) - (b.orderIndex || 0));
      const socialLinks = db.social_links.filter((s) => s.enabled === 1);
      const skills = lockSite ? [] : db.skills.sort((a, b) => (a.orderIndex || 0) - (b.orderIndex || 0));

      res.json({
        success: true,
        portfolioUnlocked: unlocked,
        settings,
        projects,
        videos,
        services,
        testimonials,
        socialLinks,
        skills,
      });
    } catch (err: any) {
      res.status(500).json({ success: false, error: err.message });
    }
  });

  app.post('/api/public/unlock-portfolio', async (req, res) => {
    try {
      const password = String(req.body.password || '');
      if (!password) {
        return res.status(400).json({ success: false, error: 'Please enter the portfolio password.' });
      }
      const db = readDb();
      const envPasscode = process.env.PORTFOLIO_PASSCODE?.trim();
      const storedHash = db.settings._portfolio_password_hash;

      if (!envPasscode && !storedHash) {
        return res.status(400).json({ success: false, error: 'Portfolio viewing password has not been set by the owner yet.' });
      }

      let valid = false;
      if (envPasscode && constantTimeStringMatch(password, envPasscode)) {
        valid = true;
      } else if (storedHash) {
        valid = await verifyPassword(password, storedHash);
      }

      if (!valid) {
        return res.status(401).json({ success: false, error: 'Incorrect password. Please try again.' });
      }

      const token = await signAdminToken(
        {
          sub: 0,
          username: 'portfolio-viewer',
          scope: 'portfolio',
          pwdVer: getPortfolioPwdVer(db.settings),
        },
        getSessionSecret()
      );
      res.json({ success: true, token });
    } catch (err: any) {
      res.status(500).json({ success: false, error: err.message });
    }
  });

  app.post('/api/enquiries', (req, res) => {
    try {
      const { name, email, phone, message } = req.body;
      if (!name || !email || !message) {
        return res.status(400).json({ success: false, error: 'Name, email and message are required.' });
      }
      const db = readDb();
      const newEnquiry = {
        id: Date.now(),
        name: String(name).trim(),
        email: String(email).trim(),
        phone: phone ? String(phone).trim() : '',
        message: String(message).trim(),
        status: 'pending',
        created_at: new Date().toISOString(),
      };
      db.enquiries.unshift(newEnquiry);
      writeDb(db);

      res.json({ success: true, id: newEnquiry.id, message: 'Enquiry submitted successfully.' });
    } catch (err: any) {
      res.status(500).json({ success: false, error: err.message });
    }
  });

  // --- Auth Routes ---
  app.get('/api/auth/status', (req, res) => {
    try {
      const db = readDb();
      const hasAdmin = db.admins.some((a) => Boolean(a.passwordHash || a.password));
      const envConfigured = Boolean(process.env.ADMIN_PASSCODE?.trim());
      res.json({
        success: true,
        needsSetup: !hasAdmin && !envConfigured,
        envConfigured,
      });
    } catch (err: any) {
      res.status(500).json({ success: false, error: err.message });
    }
  });

  app.post('/api/auth/setup', async (req, res) => {
    try {
      const db = readDb();
      const hasAdmin = db.admins.some((a) => Boolean(a.passwordHash || a.password));
      const envConfigured = Boolean(process.env.ADMIN_PASSCODE?.trim());
      if (hasAdmin || envConfigured) {
        return res.status(403).json({ success: false, error: 'Administrator account is already configured.' });
      }

      const username = String(req.body.username || 'admin').trim() || 'admin';
      const password = String(req.body.password || '');
      const fullName = String(req.body.fullName || 'Alex Morgan').trim() || 'Alex Morgan';
      const email = String(req.body.email || 'contact@alexdev.pro').trim() || 'contact@alexdev.pro';

      if (password.length < 6) {
        return res.status(400).json({ success: false, error: 'Password must be at least 6 characters.' });
      }

      const passwordHash = await hashPassword(password);
      const newAdmin = {
        id: 1,
        username,
        passwordHash,
        fullName,
        email,
        avatarUrl: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=400',
      };
      db.admins.push(newAdmin);
      writeDb(db);

      const token = await signAdminToken({ sub: newAdmin.id, username: newAdmin.username }, getSessionSecret());
      res.json({
        success: true,
        token,
        admin: {
          id: newAdmin.id,
          username: newAdmin.username,
          fullName: newAdmin.fullName,
          email: newAdmin.email,
          avatarUrl: newAdmin.avatarUrl,
        },
      });
    } catch (err: any) {
      res.status(500).json({ success: false, error: err.message });
    }
  });

  app.post('/api/auth/login', async (req, res) => {
    try {
      const username = String(req.body.username || '').trim();
      const password = String(req.body.password || '');
      if (!username || !password) {
        return res.status(400).json({ success: false, error: 'Username and password are required.' });
      }

      const db = readDb();
      const envPasscode = process.env.ADMIN_PASSCODE?.trim();
      let admin = db.admins.find((a) => a.username === username);

      if (envPasscode && constantTimeStringMatch(password, envPasscode)) {
        if (!admin) {
          admin = db.admins[0] || {
            id: 1,
            username,
            passwordHash: await hashPassword(envPasscode),
            fullName: 'Alex Morgan',
            email: 'contact@alexdev.pro',
            avatarUrl: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=400',
          };
          if (db.admins.length === 0) {
            db.admins.push(admin);
            writeDb(db);
          }
        }
        const token = await signAdminToken({ sub: admin.id, username: admin.username }, getSessionSecret());
        return res.json({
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

      if (!admin) {
        return res.status(401).json({ success: false, error: 'Invalid username or password.' });
      }

      let valid = false;
      if (admin.passwordHash) {
        valid = await verifyPassword(password, admin.passwordHash);
      } else if (admin.password) {
        valid = constantTimeStringMatch(password, String(admin.password));
        if (valid) {
          admin.passwordHash = await hashPassword(password);
          delete admin.password;
          writeDb(db);
        }
      }

      if (!valid) {
        return res.status(401).json({ success: false, error: 'Invalid username or password.' });
      }

      const token = await signAdminToken({ sub: admin.id, username: admin.username }, getSessionSecret());
      res.json({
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
    } catch (err: any) {
      res.status(500).json({ success: false, error: err.message });
    }
  });

  // --- Protected Admin Routes ---
  app.use('/api/admin', requireAdmin);

  app.post('/api/admin/upload', (req, res) => {
    try {
      const { image, fileData, filename } = req.body;
      const payload = fileData || image;
      if (!payload || typeof payload !== 'string') {
        return res.status(400).json({ success: false, error: 'No file provided.' });
      }

      let parsed;
      try {
        parsed = parseAndValidateUpload(payload, typeof filename === 'string' ? filename : undefined);
      } catch (err: any) {
        return res.status(400).json({ success: false, error: err.message });
      }

      const filePath = path.resolve(uploadsDir, parsed.uniqueName);
      if (!filePath.startsWith(uploadsDir + path.sep)) {
        return res.status(400).json({ success: false, error: 'Invalid upload path.' });
      }

      fs.writeFileSync(filePath, parsed.bytes);
      res.json({ success: true, url: `/uploads/${parsed.uniqueName}` });
    } catch (err: any) {
      res.status(500).json({ success: false, error: err.message });
    }
  });

  app.get('/api/admin/stats', (req, res) => {
    try {
      const db = readDb();
      const totalProjects = db.projects.length;
      const publishedProjects = db.projects.filter((p) => p.published === 1).length;
      const unpublishedProjects = totalProjects - publishedProjects;
      const totalEnquiries = db.enquiries.length;
      const pendingEnquiries = db.enquiries.filter((e) => e.status === 'pending').length;

      res.json({
        success: true,
        stats: {
          totalProjects,
          publishedProjects,
          unpublishedProjects,
          totalEnquiries,
          pendingEnquiries,
        },
        recentEnquiries: db.enquiries.slice(0, 5),
        recentProjects: db.projects.slice(0, 5),
      });
    } catch (err: any) {
      res.status(500).json({ success: false, error: err.message });
    }
  });

  app.get('/api/admin/settings', (req, res) => {
    try {
      const db = readDb();
      res.json({ success: true, settings: getSafePublicSettings(db.settings) });
    } catch (err: any) {
      res.status(500).json({ success: false, error: err.message });
    }
  });

  app.put('/api/admin/settings', async (req, res) => {
    try {
      const db = readDb();
      const body = req.body || {};

      if (body.clearPortfolioPassword === true) {
        delete db.settings._portfolio_password_hash;
      } else if (typeof body.newPortfolioPassword === 'string' && body.newPortfolioPassword.length > 0) {
        if (body.newPortfolioPassword.length < 4) {
          return res.status(400).json({ success: false, error: 'Portfolio password must be at least 4 characters.' });
        }
        db.settings._portfolio_password_hash = await hashPassword(body.newPortfolioPassword);
      }

      for (const [k, v] of Object.entries(body)) {
        if (!k.startsWith('_') && k !== 'newPortfolioPassword' && k !== 'clearPortfolioPassword' && k !== 'portfolioPasswordConfigured' && typeof v === 'string') {
          db.settings[k] = v;
        }
      }
      writeDb(db);
      res.json({
        success: true,
        message: 'Settings updated successfully.',
        settings: getSafePublicSettings(db.settings),
      });
    } catch (err: any) {
      res.status(500).json({ success: false, error: err.message });
    }
  });

  app.get('/api/admin/projects', (req, res) => {
    try {
      const db = readDb();
      const projects = [...db.projects].sort((a, b) => (a.orderIndex || 0) - (b.orderIndex || 0) || b.id - a.id);
      res.json({ success: true, projects });
    } catch (err: any) {
      res.status(500).json({ success: false, error: err.message });
    }
  });

  app.post('/api/admin/projects', (req, res) => {
    try {
      const db = readDb();
      const newProj = {
        id: Date.now(),
        title: String(req.body.title || ''),
        category: String(req.body.category || 'Business Websites'),
        description: String(req.body.description || ''),
        imageUrl: String(req.body.imageUrl || ''),
        projectUrl: String(req.body.projectUrl || ''),
        completionDate: String(req.body.completionDate || ''),
        orderIndex: req.body.orderIndex || db.projects.length + 1,
        published: req.body.published !== undefined ? req.body.published : 1,
        created_at: new Date().toISOString(),
      };
      db.projects.unshift(newProj);
      writeDb(db);
      res.json({ success: true, id: newProj.id, message: 'Project created successfully.' });
    } catch (err: any) {
      res.status(500).json({ success: false, error: err.message });
    }
  });

  app.put('/api/admin/projects/:id', (req, res) => {
    try {
      const { id } = req.params;
      const db = readDb();
      db.projects = db.projects.map((p) => (String(p.id) === String(id) ? { ...p, ...req.body, id: p.id } : p));
      writeDb(db);
      res.json({ success: true, message: 'Project updated successfully.' });
    } catch (err: any) {
      res.status(500).json({ success: false, error: err.message });
    }
  });

  app.delete('/api/admin/projects/:id', (req, res) => {
    try {
      const { id } = req.params;
      const db = readDb();
      db.projects = db.projects.filter((p) => String(p.id) !== String(id));
      writeDb(db);
      res.json({ success: true, message: 'Project deleted successfully.' });
    } catch (err: any) {
      res.status(500).json({ success: false, error: err.message });
    }
  });

  app.get('/api/admin/videos', (req, res) => {
    try {
      const db = readDb();
      const videos = [...(db.videos || [])].sort((a, b) => (a.orderIndex || 0) - (b.orderIndex || 0) || b.id - a.id);
      res.json({ success: true, videos });
    } catch (err: any) {
      res.status(500).json({ success: false, error: err.message });
    }
  });

  app.post('/api/admin/videos', (req, res) => {
    try {
      const db = readDb();
      if (!Array.isArray(db.videos)) db.videos = [];
      const newVideo = {
        id: Date.now(),
        title: String(req.body.title || ''),
        description: String(req.body.description || ''),
        videoUrl: String(req.body.videoUrl || ''),
        thumbnailUrl: String(req.body.thumbnailUrl || ''),
        orderIndex: req.body.orderIndex || db.videos.length + 1,
        published: req.body.published !== undefined ? req.body.published : 1,
        created_at: new Date().toISOString(),
      };
      db.videos.unshift(newVideo);
      writeDb(db);
      res.json({ success: true, id: newVideo.id, message: 'Video added successfully.' });
    } catch (err: any) {
      res.status(500).json({ success: false, error: err.message });
    }
  });

  app.put('/api/admin/videos/:id', (req, res) => {
    try {
      const { id } = req.params;
      const db = readDb();
      db.videos = (db.videos || []).map((v) => (String(v.id) === String(id) ? { ...v, ...req.body, id: v.id } : v));
      writeDb(db);
      res.json({ success: true, message: 'Video updated successfully.' });
    } catch (err: any) {
      res.status(500).json({ success: false, error: err.message });
    }
  });

  app.delete('/api/admin/videos/:id', (req, res) => {
    try {
      const { id } = req.params;
      const db = readDb();
      db.videos = (db.videos || []).filter((v) => String(v.id) !== String(id));
      writeDb(db);
      res.json({ success: true, message: 'Video deleted successfully.' });
    } catch (err: any) {
      res.status(500).json({ success: false, error: err.message });
    }
  });

  app.get('/api/admin/enquiries', (req, res) => {
    try {
      const db = readDb();
      res.json({ success: true, enquiries: db.enquiries });
    } catch (err: any) {
      res.status(500).json({ success: false, error: err.message });
    }
  });

  app.put('/api/admin/enquiries/:id', (req, res) => {
    try {
      const { id } = req.params;
      const status = req.body.status === 'completed' ? 'completed' : 'pending';
      const db = readDb();
      db.enquiries = db.enquiries.map((e) => (String(e.id) === String(id) ? { ...e, status } : e));
      writeDb(db);
      res.json({ success: true });
    } catch (err: any) {
      res.status(500).json({ success: false, error: err.message });
    }
  });

  app.delete('/api/admin/enquiries/:id', (req, res) => {
    try {
      const { id } = req.params;
      const db = readDb();
      db.enquiries = db.enquiries.filter((e) => String(e.id) !== String(id));
      writeDb(db);
      res.json({ success: true });
    } catch (err: any) {
      res.status(500).json({ success: false, error: err.message });
    }
  });

  app.get('/api/admin/services', (req, res) => {
    try {
      const db = readDb();
      res.json({ success: true, services: db.services });
    } catch (err: any) {
      res.status(500).json({ success: false, error: err.message });
    }
  });

  app.get('/api/admin/testimonials', (req, res) => {
    try {
      const db = readDb();
      res.json({ success: true, testimonials: db.testimonials });
    } catch (err: any) {
      res.status(500).json({ success: false, error: err.message });
    }
  });

  app.get('/api/admin/social_links', (req, res) => {
    try {
      const db = readDb();
      res.json({ success: true, socialLinks: db.social_links });
    } catch (err: any) {
      res.status(500).json({ success: false, error: err.message });
    }
  });

  app.put('/api/admin/social_links/:id', (req, res) => {
    try {
      const { id } = req.params;
      const db = readDb();
      db.social_links = db.social_links.map((s) => (String(s.id) === String(id) ? { ...s, ...req.body, id: s.id } : s));
      writeDb(db);
      res.json({ success: true });
    } catch (err: any) {
      res.status(500).json({ success: false, error: err.message });
    }
  });

  app.get('/api/admin/skills', (req, res) => {
    try {
      const db = readDb();
      res.json({ success: true, skills: db.skills });
    } catch (err: any) {
      res.status(500).json({ success: false, error: err.message });
    }
  });

  app.get('/api/admin/profile', (req, res) => {
    try {
      const db = readDb();
      const adminAuth = (req as any).adminAuth;
      const admin = db.admins.find((a) => a.id === adminAuth?.sub) || db.admins[0];
      if (!admin) {
        return res.status(404).json({ success: false, error: 'Admin not found.' });
      }
      res.json({
        success: true,
        admin: {
          id: admin.id,
          username: admin.username,
          fullName: admin.fullName,
          email: admin.email,
          avatarUrl: admin.avatarUrl,
        },
      });
    } catch (err: any) {
      res.status(500).json({ success: false, error: err.message });
    }
  });

  app.put('/api/admin/profile', async (req, res) => {
    try {
      const { username, password, fullName, email, avatarUrl } = req.body;
      const db = readDb();
      const adminAuth = (req as any).adminAuth;
      const targetId = adminAuth?.sub || db.admins[0]?.id || 1;
      const passwordHash = password ? await hashPassword(String(password)) : null;

      db.admins = db.admins.map((a) => {
        if (a.id !== targetId) return a;
        const updated = {
          ...a,
          username: username ? String(username).trim() : a.username,
          fullName: fullName !== undefined ? String(fullName).trim() : a.fullName,
          email: email !== undefined ? String(email).trim() : a.email,
          avatarUrl: avatarUrl !== undefined ? String(avatarUrl).trim() : a.avatarUrl,
          passwordHash: passwordHash || a.passwordHash,
        };
        delete updated.password;
        return updated;
      });
      writeDb(db);
      const updated = db.admins.find((a) => a.id === targetId);
      res.json({
        success: true,
        message: 'Admin profile updated successfully.',
        admin: updated
          ? {
              id: updated.id,
              username: updated.username,
              fullName: updated.fullName,
              email: updated.email,
              avatarUrl: updated.avatarUrl,
            }
          : null,
      });
    } catch (err: any) {
      res.status(500).json({ success: false, error: err.message });
    }
  });

  // Setup Vite middleware in development synchronously
  const isProduction = process.env.NODE_ENV === 'production';
  if (!isProduction) {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  const port = process.env.PORT ? Number(process.env.PORT) : 3000;
  app.listen(port, '0.0.0.0', () => {
    console.log(`Server running on http://0.0.0.0:${port}`);
  });
}

process.on('uncaughtException', (err) => {
  console.error('Uncaught Exception:', err);
});
process.on('unhandledRejection', (reason) => {
  console.error('Unhandled Rejection:', reason);
});

startServer();
