# Backend API coverage — `suve2005/one`

Frontend source: `aksh-frontend (2).zip`. Backend source inspected read-only on `main` on 30 Nov 2026. The frontend layout and CSS are preserved; API calls are separated into domain modules in the single file `src/api.js` (as requested).

## Connected routes

| Feature | Backend route | Frontend module |
|---|---|---|
| Health | `GET /health` | `client.js` |
| GitHub OAuth URL/login | `GET /api/auth/github-url`, `GET /api/auth/github/login` | `auth.api.js` |
| GitHub identity/repos | `GET /api/github/me`, `GET /api/github/repositories` | `github.api.js` |
| GitHub connection test/disconnect | `GET /api/github/test-connection`, `DELETE /api/github/connection` | `github.api.js` |
| Projects | `GET /api/projects/`, `GET /api/projects/{id}`, `GET /api/projects/path/{local_path}`, `DELETE /api/projects/{id}` | `projects.api.js` |
| Clone | `POST /api/clone/trigger`, `GET /api/clone/status/{job_id}`, `GET /api/clone/progress/{job_id}` | `clone.api.js` |
| Agent catalogue | `GET /agents`, `GET /agents/{agent_id}` | `catalog.api.js` |
| Skill catalogue/domains | `GET /skills`, `GET /skills/{skill_id}`, `GET /skills/domains` | `catalog.api.js` |
| Catalog diagnostics | `GET /catalog/diagnostics` | `catalog.api.js` |
| Toolkit library | `GET /api/library/status`, `POST /api/library/initialize`, `POST /api/library/sync` | `library.api.js` |
| Selection load/save | `GET/PUT /api/projects/{id}/selections/agents`, `GET/PUT /api/projects/{id}/selections/skills` | `selections.api.js` |
| Configuration validation | `GET /api/projects/{id}/configuration/validation` | `validation.api.js` |
| Project integrations | `GET /api/projects/{id}/integrations`, `GET /api/projects/{id}/integration/status`, `GET /api/projects/{id}/integration/conflicts`, `GET /api/projects/{id}/integrations/{source_path}/preview` | `integrations.api.js` |
| Toolkit location | `GET /api/settings/toolkit-location`, `POST /api/settings/toolkit-location/reset`, `POST /api/settings/toolkit-location?new_path=...` | `settings.api.js` |

## Important verified corrections

- The registered catalogue router in `backend/app/main.py` has **no prefix**. Its routes are `/agents`, `/skills`, `/skills/domains`, and `/catalog/diagnostics`; they are not `/api/agents` or `/api/skills`.
- Agent/skill selection is persisted through the project-scoped selection router. Its PUT request requires `{ "item_ids": [...], "expected_version": 1 }` (version must be at least 1). The response field is `version`; the frontend now tracks it independently for agents and skills.
- Project integration listing returns a bare array of integration records with `source_toolkit_path` and `destination_project_path`.

## Backend-supported but not yet safely enabled in the UI

- **Engine configuration:** no engine provider/model/credential/project-engine routes are registered in `main.py`. Engine controls remain preview-only and saving/testing remains disabled.
- **Brief generation/persistence:** no brief, requirements, or orchestrator conversation routes are registered in `main.py`; the brief editor remains local-only.
- **Open in VS Code:** no `/api/projects/{id}/open-editor` route is registered. The UI does not send this unsupported request.
- **Batch integration install:** backend schema requires `integrations: [{source_path, destination_path, integration_type, force?}]`. The old UI sent `{source_paths: [...]}`, which does not match the schema. Installation is therefore not triggered until a verified destination mapping is available.
- **Agent and skill detail:** backend catalog detail routes exist; the cards use the list endpoints.

## Not changed

No backend files, GitHub files, branches, commits, or remote settings were modified. The visual CSS and page layout were retained.
