# Hosting on Cloudflare

This application is configured for **Cloudflare Workers with Static Assets**, **Cloudflare D1** (SQLite database), and **Cloudflare R2** (uploaded photos and videos).

## 1. Prerequisites
- A Cloudflare account
- Node.js 20+ installed locally (or Git connected in the Cloudflare Dashboard)

## 2. Create Cloudflare D1 & R2 Resources

```bash
# Log in to Cloudflare
npx wrangler login

# 1) Create the D1 database
npx wrangler d1 create devport-db

# 2) Create the R2 bucket for uploaded photos and videos
npx wrangler r2 bucket create devport-media
```

Copy the `database_id` printed by `wrangler d1 create devport-db` into `wrangler.jsonc` (`REPLACE_WITH_YOUR_D1_DATABASE_ID`).

*(Optional)* Apply the schema manually right away (the Worker also auto-initializes tables on first request):
```bash
npx wrangler d1 execute devport-db --remote --file=./cloudflare/schema.sql
```

## 3. Configure Secrets (Recommended)

Set a strong session signing secret in Cloudflare (so admin sessions stay valid across deployments):
```bash
npx wrangler secret put SESSION_SECRET
```

Optionally, set an emergency/override admin passcode (otherwise you will be prompted to create your admin password on your first visit to `/admin`):
```bash
npx wrangler secret put ADMIN_PASSCODE
```

## 4. Build & Deploy

```bash
npm install
npm run build
npx wrangler deploy
```

Or connect your Git repository in **Cloudflare Dashboard → Workers & Pages → Create**:
- **Build command**: `npm run build`
- **Deploy command**: `npx wrangler deploy`
- Bind your **D1 database** as `DB` and your **R2 bucket** as `MEDIA_BUCKET`.
