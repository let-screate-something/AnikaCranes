# Backend API

This folder contains the Express API and its PostgreSQL data access. It is the only application that connects to the database. Admin and public pages use the API over HTTPS.

Vehicle APIs use `/api/vehicles` for public listings and `/api/admin/vehicles` for authenticated administration. The backend serves API and file responses only; the Admin and public apps are deployed separately. Local sample fleet data is opt-in with `SEED_SAMPLE_DATA=true`.

Authenticated Admin endpoints under `/api/admin/history/rentals` and `/api/admin/history/sales` record and list rental and sale history. Sale records snapshot the listing, decrement available quantity transactionally, and mark the listing sold when stock reaches zero.

For local setup, environment variables, Hostinger configuration, and API checks, see the repository [README](../README.md) and [Hostinger deployment guide](./HOSTINGER_DEPLOYMENT.md).
# backendCraneService
