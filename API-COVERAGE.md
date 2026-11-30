# Backend API coverage — `suve2005/one`

Backend source was inspected read-only on `main`. The frontend in this repository is the only code being changed. The original `suve2005/one` repository is not modified.

## Backend routes used by the frontend

| Feature | Backend route(s) | Frontend behavior |
|---|---|---|
| Health | `GET /health` | Backend connectivity check |
| GitHub OAuth | `GET /api/auth/github-url`, `GET /api/auth/github/login` | Starts GitHub authorization |
| GitHub account | `GET /api/github/me`, `GET /api/github/user` | Reads connected GitHub identity |
| GitHub repositories | `GET /api/github/repositories`, `GET /api/github/repositories/{owner}/{name}` | Lists and reads repositories |
| GitHub connection | `GET /api/github/test-connection`, `DELETE /api/github/connection` | Tests and disconnects GitHub |
| Projects | `GET /api/projects/`, `GET /api/projects/{id}`, `GET /api/projects/path/{local_path}`, `DELETE /api/projects/{id}` | Lists, opens, looks up and removes projects |
| Clone | `POST /api/clone/trigger`, `GET /api/clone/status/{job_id}`, `GET /api/clone/progress/{job_id}` | Starts clone and polls progress |
| Agent catalogue | `GET /agents`, `GET /agents/{agent_id}` | Loads agent cards and details |
| Skill catalogue | `GET /skills`, `GET /skills/{skill_id}`, `GET /skills/domains` | Loads skill cards, details and domains |
| Diagnostics | `GET /catalog/diagnostics` | Reads catalogue diagnostics |
| Toolkit library | `GET /api/library/status`, `POST /api/library/initialize`, `POST /api/library/sync` | Reads, initializes and syncs toolkit |
| Agent/skill selections | `GET/PUT /api/projects/{id}/selections/agents`, `GET/PUT /api/projects/{id}/selections/skills` | Loads and persists selections |
| Validation | `GET /api/projects/{id}/configuration/validation` | Reads project configuration validation |
| Integration inventory | `GET /api/projects/{id}/integrations` | Reads integration records |
| Integration status/conflicts | `GET /api/projects/{id}/integration/status`, `GET /api/projects/{id}/integration/conflicts` | Reads status and conflict details |
| Integration preview | `GET /api/projects/{id}/integrations/{source_path}/preview?lines=...` | Reads file preview |
| Toolkit location | `GET /api/settings/toolkit-location`, `POST /api/settings/toolkit-location/reset`, `POST /api/settings/toolkit-location?new_path=...` | Reads/resets/sets toolkit location |

## Important request and behavior notes

- The catalogue router is registered without an `/api` prefix. Its routes begin at `/agents`, `/skills`, and `/catalog`.
- Selection replacement requires `{ "item_ids": [...], "expected_version": 1 }`. The frontend keeps a separate version for agents and skills and uses the returned `version`.
- Clone trigger requires `repository_id`, `repository_full_name`, `destination`, and `folder_name`.
- The integrations list returns a bare array. Each item includes source and destination paths, integration type and status.
- A single integration can be installed through `POST /api/projects/{id}/integrations/{source_path}/install?destination_path=...&integration_type=...`. The UI does not guess a destination path from incomplete inventory data; therefore bulk installation is intentionally not triggered.
- Project integrations also support remove, rollback, status update, preview and batch-install routes. These are not all exposed as active UI actions.
- Toolkit location update sends `new_path` as a query parameter, matching the backend route.

## Backend routes not available

- **Engine configuration:** the inspected `backend/app/main.py` does not register engine provider, model, credential, profile, or project-engine routes. The Engine section remains visible as a disabled design preview. It makes no engine API requests and cannot save or test configuration.
- **Project brief persistence/generation:** no brief or requirements API is registered. Brief fields remain local to the browser.
- **Open in VS Code:** no endpoint to open a project in the user's editor is registered.
- **Automatic integration installation:** the UI does not invent destination paths or install files without a confirmed mapping.

## Repository boundary

Only files in `hedwig-05/Aksh` are being edited. `suve2005/one` is the read-only backend reference and is not being changed.
