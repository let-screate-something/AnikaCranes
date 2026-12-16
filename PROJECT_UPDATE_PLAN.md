# Three-app architecture update plan

## Intended architecture

- `public/` owns the customer-facing Next.js website.
- `admin/` owns the separate React/Vite administration panel.
- `backend/` owns the Express API and all PostgreSQL/Neon access.
- All three apps remain in this single Git repository and use the root npm workspace and lockfile.

## Audit baseline

- Audited the tracked project files and local-only fixtures outside dependencies, Git internals, and generated output. The worktree was clean on `main` at audit start.
- The three workspaces and their production domains are already configured, but some code and documentation still follow older or combined-app paths.
- Confirmed issues to address:
  - Backend exposes duplicate `machine` and `vehicle` API shapes and contains optional Admin static-serving code despite Admin being its own app.
  - `SEED_SAMPLE_DATA=false` is documented, but development startup seeds whenever `NODE_ENV` is not production.
  - Every backend startup reads image blobs from all rental and sale rows to find defaults; measured Neon reads took about 5–7 seconds per table.
  - Admin keeps relative image URLs from the API, which can point at the Admin host when the apps are deployed separately; there is no thumbnail error fallback.
  - Public Services refers to `img2.jpeg`, `img6.jpeg`, and `img9.jpeg`, which are absent from `public/public/images`.
  - Public vehicle detail fetches the whole inventory; its legacy `new`/`used`, year, and branch fields are not backed by the current database model.
  - Image upload limits allow a larger aggregate payload than the backend's JSON body limit can accept.
  - Admin's API failure message recommends a combined-server URL that does not match the documented split local development setup.
  - `backend/db.txt` and a few sample-data helpers retain old schema or image assumptions.
- Keep `AnikaCraneslogo.png`, app logo copies needed for each app's deployment, actual user-uploaded vehicle photos, and the six local files in ignored `test/` untouched.

## Steps

### 1. Repository and architecture audit — complete

- Inventory files and folders outside dependencies and generated output.
- Record app ownership, API paths, database access, environment settings, deployment commands, asset references, and known runtime delays.
- No product code changed in this step.

### 2. Define the shared app contract — complete

- Add one shared vehicle/API contract used by Public, Admin, and backend.
- Resolve legacy field semantics (`condition`, `year`, and `branch`) so the UI does not display invented values.
- Keep the database as the backend's private implementation detail.

### 3. Make the backend API the only data service — complete

- Keep database access and migrations in `backend/` only.
- Align clients around canonical vehicle endpoints; remove obsolete combined-Admin serving and duplicate endpoint behavior after checking consumers.
- Make local sample seeding obey `SEED_SAMPLE_DATA` explicitly.
- Narrow default-image migration queries to only rows that need replacement, preserving uploaded photos.
- Align upload limits, database design notes, and query diagnostics with actual behavior.

### 4. Align Admin with the API contract — complete

- Use canonical vehicle responses and resolve API-host image URLs correctly for local and split-domain deployments.
- Show the approved logo when a vehicle image URL fails.
- Correct API-unavailable guidance and keep fleet, enquiry, and history actions on backend endpoints.

### 5. Align the public website — complete

- Use the canonical API contract and fetch a single vehicle for detail pages.
- Replace missing service-image references with suitable existing production assets; add graceful vehicle-image fallback to the approved logo.
- Review dynamic inventory fetching and caching to avoid repeated slow Neon reads while keeping Admin updates visible promptly.

### 6. Align repository and deployment documentation — complete

- Make root scripts, environment templates, deployment guides, schema documentation, and ignore rules describe the same three-app setup.
- Retain useful tests, docs, and required assets; remove only code/assets proven obsolete by the audit and migration state.

### 7. Final review and handoff — complete

- Review the diff and repository status; no tests or builds are run unless requested.
- Committed as `f56d36b` and pushed to `origin/main` per the earlier request.
- Do not deploy; this task covers repository alignment and deployment documentation only.

## Implementation notes

- Public and Admin now consume the shared `VehicleDto` contract and canonical `/api/vehicles` endpoints; no backend route serves the Admin frontend.
- Vehicle `condition` is persisted in additive PostgreSQL columns and is editable in Admin. Existing rows default to `used`; year and branch are no longer fabricated in API/UI data.
- Backend sample seeding is now opt-in, image-default startup only returns matching row IDs, and request timing diagnostics remain available.
- Public inventory data is cached for 15 seconds while pages remain request-rendered, so independent builds do not need the API online. Detail pages request only the selected vehicle. This keeps Admin changes visible promptly while avoiding repeated full inventory reads.
- Admin and public vehicle images resolve from the API origin and fall back to the approved logo. The Services page now uses existing images.
- Admin multipart-equivalent JSON body limit now accommodates the documented maximum set of 12 photos and one PDF after base64 encoding.
- Deployment and schema docs now describe the three-app boundaries and canonical vehicle route.
- Removed the combined Admin hosting/build switches and the legacy Admin-origin exception; the backend now permits the configured separate Admin origin.

## Change log

- Step 1: completed; audit only, no application-code changes.
- Steps 2–7: implemented and reviewed. Tests and builds were not run, per `rules.txt`.
