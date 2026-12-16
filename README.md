# Anika Enterprises — Hostinger monorepo

This single GitHub repository contains three independently deployable applications, coordinated by the root npm workspace:

| Folder | Application | Production address |
| --- | --- | --- |
| `public/` | Next.js public website | `https://anikacranes.com` |
| `admin/` | React + Vite Admin panel | `https://admin.anikacranes.com` |
| `backend/` | Express API and PostgreSQL access | `https://server.anikacranes.com` |

The API is the only app that connects to PostgreSQL. Admin and the public website call it over HTTPS. Each app has its own `package.json`; the repository root has one `package-lock.json` to keep dependency installs consistent.

## Local development

Use the machine's installed Node.js (22.12 or later); do not install Node.js in the app folders. Install all app dependencies once from the repository root with `npm ci`.

| App | Start command | Local address |
| --- | --- | --- |
| Public | `npm run dev:public` | `http://localhost:3000` |
| Admin | `npm run dev:admin` | `http://localhost:5173` |
| Backend API | `npm run dev:backend` | `http://localhost:4000` |

Create a private `backend/.env` from `backend/.env.example` and set the database and admin credentials there. Never place live credentials in a tracked example file.
Sample fleet records are inserted only when `SEED_SAMPLE_DATA=true`; leave it `false` when using the existing Neon database.

## Hostinger deployment settings

Deploy each app from the same repository with these per-app settings:

| App | Root directory | Build command | Start command / entry file |
| --- | --- | --- | --- |
| Public | `public` | `npm run build:public` | `npm run start` |
| Admin | `admin` | `npm run build:admin` | Entry file: `hostinger-server.mjs` |
| Backend | `backend` | `npm run build:backend` | Entry file: `dist/backend/src/server.js` |

Create three separate Hostinger Node.js apps from the same GitHub repository and `main` branch. Each app has its own root directory. Select Node.js 22.x (22.12 or later). Hostinger installs dependencies from the repository's npm workspace lockfile. Configure secrets in the Backend app settings, never in Git. Set `ANIKA_API_URL` for Public and `VITE_API_URL` for Admin to `https://server.anikacranes.com`.

Detailed domain, environment, cross-account DNS, and smoke-check instructions are in each app's `HOSTINGER_DEPLOYMENT.md`.

## Tests and builds

The Admin Vite development server proxies API requests to `http://localhost:4000`. Vehicle data uses the canonical `/api/vehicles` and `/api/admin/vehicles` endpoints. The public site revalidates inventory reads after 15 seconds so recent Admin edits appear promptly without fetching every time. Run `npm test`, `npm run lint`, or `npm run build` from the root when you want to check the complete workspace. Backend unit tests use an isolated in-memory PostgreSQL emulator and do not connect to `DATABASE_URL`.
