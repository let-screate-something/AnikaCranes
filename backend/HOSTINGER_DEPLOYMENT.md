# Hostinger deployment: API

Deploy the backend workspace as a Node.js web app at `https://server.anikacranes.com`.

## App settings

- Repository: the new Anika monorepo
- Root directory: `backend`
- Build command: `None`
- Output directory: `None`
- Entry file: `dist/backend/src/server.js`
- Framework: Other (the API starts from the compiled Node.js entry file)
- Runtime: Node.js 22.x (22.12 or later)
- Health check: `GET /health`

Build the backend locally with `npm run build:backend` from the repository root, then commit the generated `backend/dist` output. The build bundles the runtime packages into `dist/backend/src/server.js`, so Hostinger does not need a build command or a runtime `node_modules` directory. Rebuild and commit `backend/dist` after backend source changes. Hostinger can keep its normal dependency-install step enabled.

Set these server-side variables in Hostinger:

| Variable | Value |
| --- | --- |
| `NODE_ENV` | `production` |
| `DATABASE_URL` | Existing PostgreSQL connection string |
| `ADMIN_EMAIL` | Admin login email |
| `ADMIN_PASSWORD` | Strong admin password |
| `SESSION_SECRET` | Unique random secret, minimum 32 characters |
| `ADMIN_ORIGIN` | `https://admin.anikacranes.com` |
| `PUBLIC_ORIGIN` | `https://anikacranes.com` |

Allow Hostinger to provide `PORT`. Do not expose secrets as `VITE_*` or `NEXT_PUBLIC_*` variables. Keep PostgreSQL external for this first move; Hostinger Web Hosting does not provide PostgreSQL directly. Use a VPS only if you later decide to move PostgreSQL into Hostinger.

Keep `backend/assets/AnikaCraneslogo.png` in the deployed API app. It is served as the fallback vehicle photo when a listing has no uploaded photo. On startup, the API also replaces empty photo arrays and the exact previous bundled JPEG placeholder; uploaded vehicle photos are preserved.

Keep `backend/assets/default-vehicle.jpeg` through at least one successful API startup against the existing database. The API uses that file to identify old bundled placeholders safely. It can be removed after those records have been migrated.

## Domain

Connect `server.anikacranes.com` to this app using the DNS record Hostinger displays. Because the domain is in another Hostinger account, follow its domain ownership verification flow. Do not change nameservers or remove mail records unless Hostinger's setup specifically requires it and you understand the email impact.

## Verify

After HTTPS is active, confirm `/health`, `/api/vehicles`, public image and brochure URLs, Admin login from the Admin origin, and enquiry submission from the public site.
