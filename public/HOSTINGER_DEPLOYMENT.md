# Hostinger deployment: public website

Deploy this repository as the public Next.js app at `https://anikacranes.com`.

## Hostinger app settings

- Repository: the new Anika monorepo
- Root directory: `.` (repository root)
- Framework: Next.js
- Build command: `npm ci --include=dev && npm run build:public`
- Start command: `npm run start:public`
- Node.js: 22.12 or later (24 is also supported by Hostinger's current Node.js runtime list)
- Domain: `anikacranes.com`; connect `www.anikacranes.com` as an alias or redirect to the main domain

Set this environment variable in the app settings (available to the Next.js server):

| Variable | Value |
| --- | --- |
| `ANIKA_API_URL` | `https://server.anikacranes.com` |

The API URL is used by the server-rendered inventory pages and enquiry proxy. Vehicle images and brochures returned as relative API paths are resolved against this URL. The public app makes server-to-server API requests, so it does not need browser CORS access.

The public logo and favicon are served from `public/images/anika-logo.png`. Keep that asset in the deployment source bundle.

## Domain and DNS

Add the domain to the Hostinger website first. Since the domain is held in another Hostinger account, follow Hostinger's cross-account verification flow, then point the domain to the hosting website using the exact DNS records shown in hPanel. Do not remove existing mail records unless you intend to move email too.

## Before launch

Wait for Hostinger to issue HTTPS, then verify the home page, `/rent`, `/buy`, machine detail pages, image/brochure URLs, and enquiry submission against the production API.
