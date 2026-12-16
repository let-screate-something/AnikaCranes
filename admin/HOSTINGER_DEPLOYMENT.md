# Hostinger deployment: Admin panel

Deploy the `admin/` workspace as a separate Node.js app at `https://admin.anikacranes.com`.

## App settings

- Repository: the new Anika monorepo
- Root directory: `.` (repository root)
- Runtime: Node.js 22.12 or newer; choose Node.js / Other if asked for a preset
- Build: `npm ci --include=dev && npm run build:admin`
- Start: `npm run start:admin`
- Domain: `admin.anikacranes.com`

Set these **build-time** variables in the Admin app settings. Vite embeds them in the browser bundle, so redeploy after changing them:

| Variable | Value |
| --- | --- |
| `VITE_COLOCATED_ADMIN` | `false` |
| `VITE_API_URL` | `https://server.anikacranes.com` |

The Admin panel uses a signed, expiring HttpOnly session cookie issued by the API. Both sites use HTTPS and are subdomains of the same domain; the Admin app sends credentialed requests to the API. The API's `ADMIN_ORIGIN` must exactly match `https://admin.anikacranes.com`.

The Admin panel logo is bundled as `admin/public/anika-logo.png`; keep that asset in the deployment source bundle.

## Verify

After DNS and HTTPS are active, confirm the Admin page loads, login works, and the panel can list and edit inventory. Test logout and then verify that protected screens require sign-in again.
