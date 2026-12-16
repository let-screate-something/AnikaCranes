# Anika Enterprises — Hostinger monorepo

# Project Structure 
AnikaCranes/
├── public/
│   ├── package.json
│   ├── next.config.js
│   └── src/
├── admin/
│   ├── package.json
│   ├── vite.config.ts
│   └── src/
├── backend/
│   ├── package.json
│   ├── tsconfig.json
│   └── src/
│       └── server.ts
├── package.json
└── README.md

This repository separates the product into three independently deployable applications, coordinated by the root npm workspace:

| Folder | Application | Production address |
| --- | --- | --- |
| `public/` | Next.js public website | `https://anikacranes.com` |
| `admin/` | React + Vite Admin panel | `https://admin.anikacranes.com` |
| `backend/` | Express API and PostgreSQL access | `https://server.anikacranes.com` |

The API is the only app that connects to PostgreSQL. Admin and the public website call it over HTTPS. Each app has its own `package.json`; the repository root has one `package-lock.json` to keep dependency installs consistent.

## Hostinger deployment settings

Deploy each app from the same repository with these per-app settings:

| App | Root directory | Build command | Start command |
| --- | --- | --- | --- |
| Public | `.` (repository root) | `npm ci --include=dev && npm run build:public` | `npm run start:public` |
| Admin | `.` (repository root) | `npm ci --include=dev && npm run build:admin` | `npm run start:admin` |
| Backend | `.` (repository root) | `npm ci --include=dev && npm run build:backend` | `npm run start:backend` |

Use Node.js 22.12 or newer. Configure secrets in Hostinger's app settings, never in Git. The public and Admin apps must use `https://server.anikacranes.com` as their API address.

Detailed domain, environment, cross-account DNS, and smoke-check instructions are in each app's `HOSTINGER_DEPLOYMENT.md`.

## Local development and tests

Install dependencies from the repository root with `npm ci`. The API requires a local `backend/.env` based on `backend/.env.example`. The Admin Vite development server proxies API requests to `http://localhost:4000`. Run `npm test` and `npm run build` from the root to check the complete workspace.
