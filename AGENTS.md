# YaadChitra — agent notes

No monorepo tooling, CI, formatter, or `opencode.json`. Work in the
subproject you touch; paths below are relative to its directory.

## Layout

- `backend/` — Django + DRF API (`core/` project). Apps: `accounts`
  (custom `AUTH_USER_MODEL`), `events`, `uploads`, `subcriptions` [sic].
- `frontend/` — React 19 + Vite 8 + TS + Tailwind v4/DaisyUI 5.
  Still the stock Vite counter template: no router, API client, or
  backend calls yet. Don't assume it's wired up.
- `models/` — blur/duplicate-detection notebooks (pHash, CNN). Not
  imported by the backend; `UploadAnalysis` is a model + read-only
  list endpoint, no inference runs from Django.

## Commands

Frontend (from `frontend/`):
- `npm run dev` | `npm run preview`
- `npm run lint` — oxlint only (no ESLint/Prettier/test runner)
- `npm run build` — `tsc -b && vite build`; this is the typecheck,
  there is no separate typecheck/test script

Backend (from `backend/`):
- `pip install -r requirements.txt` (unpinned; pulls torch etc.
  for the notebooks, unused by Django code)
- `python manage.py migrate|runserver|check`
- `python manage.py test` / `python manage.py test <app>.tests.<Class>.<method>`
  (tests are currently empty stubs)

Verify frontend changes with `npm run lint && npm run build`.

## Backend gotchas

- Postgres only (sqlite is commented out in `core/settings.py`).
  Settings load `backend/.env` via dotenv; required keys:
  `DB_NAME, DB_USER, DB_PASSWORD, DB_HOST, DB_PORT`. No `.env.example`
  exists — create it locally, never commit it (already gitignored).
  `migrate`/`test` need a reachable Postgres.
- Dev-only settings: `DEBUG=True`, hardcoded `SECRET_KEY`,
  `ALLOWED_HOSTS=["*"]`, CORS all-origins + credentials.
- DRF defaults to `IsAuthenticated` + SimpleJWT (30 min / 1 day);
  public/guest views opt out per-view with `AllowAny`.
- Two auth schemes: organizer `Authorization: Bearer <JWT>` and
  guest `Authorization: Guest <EventGuest.access_token>` which
  returns an `EventGuest` as `request.user`. Upload/caption views
  accept both — branch on `isinstance(user, EventGuest)`.
- Routes: `api/auth/` → accounts, `api/events/` → events,
  `api/uploads/` → uploads. Media is served in `core/urls.py` only
  when `DEBUG`. `subcriptions` has no urls/views and is not routed.
- Event URLs key on `public_id` (UUID), not the PK — except upload
  detail/analysis, which nest the upload PK under `public_id`.
- Organizer querysets always filter `organizer=request.user`;
  guest gallery shows only `approved`, `is_deleted=False` uploads
  on `public`/`link` events. Deletes are soft (`is_deleted`).
- Upload validation in `uploads/views.py`: images ≤10 MB
  (jpg/jpeg/png/webp, Pillow-verified), videos ≤100 MB (mp4/mov/webm).
- Keep the `subcriptions` [sic] spelling — it's in `INSTALLED_APPS`;
  renaming needs migrations and touches imports everywhere.

## Frontend gotchas

- Tailwind v4 is CSS-first: `@import "tailwindcss"` +
  `@plugin "daisyui"` in `src/index.css`, `@tailwindcss/vite` in
  `vite.config.ts`. No `tailwind.config.js` — don't add a v3 config.
- TS is strict: `verbatimModuleSyntax` (use `import type`),
  `noUnusedLocals/Parameters`, `erasableSyntaxOnly`. The build
  fails on unused imports/vars.
