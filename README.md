# Job board starter

A small job board for an insiderOne work sample. It is made up: the jobs and
companies are not real.

## Run it

You need Node 20 or newer. There are no packages to install.

```
npm start      # then open http://localhost:3000
npm test       # runs the tests in test/
```

## What is here

- `server.js`: the web server. `GET /api/jobs?q=` lists jobs, `GET /` serves the page.
- `lib/jobs.js`: reading and searching the jobs. Pure functions.
- `jobs.json`: the jobs.
- `public/`: the page and its script.
- `test/`: tests, using Node's built-in test runner.

## Your task

See the work sample brief on insiderOne: add saved jobs (save, list, remove),
with tests, and add a short section to this README about what you built.

## Saved jobs feature

### What was built
- **Persistence (`lib/saved.js`)**: Stores saved `jobId`s in `saved-jobs.json` using atomic temp-file writes (`writeFile` + `rename`) to prevent file corruption.
- **API (`server.js`)**:
  - `GET /api/saved`: Returns full job objects for all saved IDs.
  - `POST /api/saved`: Accepts `{ "jobId": "..." }`, validates the payload and job existence (`400` / `404` on invalid input), deduplicates repeats (`201` on first save, `200` if already saved).
  - `DELETE /api/saved/:jobId`: Removes a saved job (`200` on success, `404` if not saved).
- **UI (`public/index.html`, `public/app.js`)**: Added a Save button (disables to "Saved" once saved) on each job, a Saved jobs section with a live count and empty state, and a Remove button per saved job. State persists across page reloads.
- **Tests (`test/saved.test.js`)**: Unit and HTTP integration tests using `node:test` and `node:assert/strict` against an isolated temporary file.

### How to run and test
```bash
npm start      # opens at http://localhost:3000
npm test       # runs starter tests and saved-jobs tests

```

### One decision and why
**Storing only `jobId`s instead of full job objects in `saved-jobs.json`.**
Saving IDs keeps `jobs.json` as the single source of truth. If a job's title, location, or stipend changes later, `GET /api/saved` automatically returns the updated details instead of stale copies. The tradeoff is one extra in-memory lookup per request, which is negligible at this scale.

### What I would do next
- Add user accounts/sessions and migrate storage from a JSON file to SQLite so different students have separate saved lists and concurrent writes are handled safely by a database.
- Add optimistic UI updates with error rollback so saving and removing feel instant even on slower connections.

### Tools used
- Used an AI coding assistant to draft the initial implementation of `lib/saved.js`, the `/api/saved` route handlers, the frontend state sync in `public/app.js`, and the test suite in `test/saved.test.js`.
- Reviewed all generated code, verified every requirement and edge case locally via `npm test` and manual browser testing, and finalized the error handling and documentation.