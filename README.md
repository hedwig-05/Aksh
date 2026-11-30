# AI Engineering Workspace frontend

A dark-only, Cursor-inspired React + JavaScript + Vite frontend built from the supplied 16-page functional specification and 15 screen references. This package is standalone and does not modify `suve2005/one` or any other repository.

## Run locally

Requirements: Node.js 20+ and npm.

```powershell
# Extract this ZIP, then open the extracted folder in VS Code
npm install
Copy-Item .env.example .env
npm run dev
```

Open http://localhost:5173. Start the backend separately at http://localhost:8000. Change `VITE_API_BASE_URL` in `.env` if needed. The backend must allow credentialed CORS from the Vite origin and set the GitHub OAuth session cookie appropriately.

## Source language

All application source files are plain JavaScript (`.jsx` / `.js`), not TypeScript.

## Included

- Home / recent projects
- GitHub OAuth entry and repository browser
- Clone & configure flow and clone status polling
- Single-page project configuration with Brief, Agents, Skills, Engine, Setup and Review sections
- Agent/skill full-set selection persistence with expected configuration version
- Toolkit status, initialize/sync, diagnostics and location settings
- Integration inventory, conflict view and file preview where supported; unsupported install/editor actions are not falsely reported as complete
- Dark-only theme matching the supplied reference screenshots

## API integration notes

The frontend uses the backend routes documented in the supplied specification and the repository README. See `API-COVERAGE.md` for implemented routes, expected-but-missing routes and limitations. Some backend response fields may differ from the specification; `src/lib/api.ts` centralizes the base URL and endpoint paths, while the UI normalizes common list response shapes. The Engine section is a disabled preview because the inspected backend does not register engine endpoints.

No backend endpoints are mocked as successful. Controls whose APIs are absent are visibly disabled or labelled as pending.
