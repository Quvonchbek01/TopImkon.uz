# End-to-end tests (Playwright)

The two MVP flows from `ARCHITECTURE.md` section 15:

- `guest-search.spec.ts`: a guest filters the catalogue on a 360px screen and a
  shared URL reproduces the same results.
- `admin-import.spec.ts`: an editor uploads a 100-row CSV, sees the row errors
  and commits only the valid rows as drafts.

## Run them

```powershell
npm run supabase:start        # local stack + seed data
npm run build                 # the tests run against `next start`
npx playwright install chromium
npm run test:e2e
```

`playwright.config.ts` starts `next start` on port 3000 by itself (and reuses a
server already running there). The CSV test uploads the sample with a unique slug
prefix (`e2e-<timestamp>-listing-…`), so it can run again without cleaning the
database; those drafts are harmless and disappear with `npm run db:reset`.

## The editor account

The admin flow needs a real editor. Create one on the local stack and export the
credentials before running:

```powershell
node --env-file=.env.local scripts/e2e-admin.mjs
$env:E2E_EDITOR_EMAIL    = 'e2e-editor@topimkon.test'
$env:E2E_EDITOR_PASSWORD = 'E2e-pass-123!'
```

The script creates (or re-creates) that user and its `editor` role. Without
`E2E_EDITOR_EMAIL` the admin spec is skipped, so the suite still passes on a
machine without a database.
