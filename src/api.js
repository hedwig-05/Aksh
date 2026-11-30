
import axios from 'axios';

export const API_BASE_URL = (
  import.meta.env.VITE_API_BASE_URL || 'http://127.0.0.1:8000'
).replace(/\/+$/, '');

export const api = axios.create({
  baseURL: API_BASE_URL,
  timeout: 20000,
  withCredentials: true,
  headers: {
    'Content-Type': 'application/json',
    Accept: 'application/json',
  },
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    let message = 'Something went wrong. Please try again.';

    if (error.response) {
      const detail = error.response.data?.detail;
      const serverMessage = error.response.data?.message;

      message =
        typeof detail === 'string'
          ? detail
          : typeof detail?.message === 'string'
            ? detail.message
            : typeof serverMessage === 'string'
              ? serverMessage
              : `Server error: ${error.response.status}`;
    } else if (error.code === 'ECONNABORTED') {
      message = 'The backend request timed out. Check whether the backend is running.';
    } else if (error.code === 'ERR_NETWORK') {
      message = `Cannot connect to the backend at ${API_BASE_URL}. Make sure the backend is running and CORS allows this frontend.`;
    } else if (error.message) {
      message = error.message;
    }

    return Promise.reject(new Error(message));
  }
);

// HTTP helpers
export const get = async (url, config = {}) =>
  (await api.get(url, config)).data;

export const post = async (url, data = {}, config = {}) =>
  (await api.post(url, data, config)).data;

export const put = async (url, data = {}, config = {}) =>
  (await api.put(url, data, config)).data;

export const patch = async (url, data = {}, config = {}) =>
  (await api.patch(url, data, config)).data;

export const del = async (url, config = {}) =>
  (await api.delete(url, config)).data;

// Backend connection
export const checkBackendConnection = async () => {
  try {
    return {
      connected: true,
      data: await get('/health'),
    };
  } catch (error) {
    return {
      connected: false,
      error: error.message,
    };
  }
};

// Authentication and GitHub OAuth
export const authApi = {
  oauthUrl: () => get('/api/auth/github-url'),
  loginUrl: '/api/auth/github/login',
};

// GitHub account and repository operations
export const githubApi = {
  me: () => get('/api/github/me'),

  repositories: () => get('/api/github/repositories'),

  repository: (owner, name) =>
    get(
      `/api/github/repositories/${encodeURIComponent(owner)}/${encodeURIComponent(name)}`
    ),

  testConnection: () => get('/api/github/test-connection'),

  disconnect: () => del('/api/github/connection'),
};

// Projects
export const projectsApi = {
  list: () => get('/api/projects/'),

  get: (id) => get(`/api/projects/${id}`),

  getByPath: (path) =>
    get(`/api/projects/path/${encodeURIComponent(path)}`),

  remove: (id) => del(`/api/projects/${id}`),
};

// Repository cloning
export const cloneApi = {
  start: (payload) => post('/api/clone/trigger', payload),

  status: (jobId) => get(`/api/clone/status/${jobId}`),

  progress: (jobId) => get(`/api/clone/progress/${jobId}`),
};

// Agent and Skill catalogue
export const catalogApi = {
  agents: () => get('/agents'),

  agent: (id) => get(`/agents/${encodeURIComponent(id)}`),

  skills: (domain) =>
    get('/skills', domain ? { params: { domain } } : {}),

  skill: (id) => get(`/skills/${encodeURIComponent(id)}`),

  domains: () => get('/skills/domains'),

  diagnostics: () => get('/catalog/diagnostics'),
};

// Toolkit library
export const libraryApi = {
  status: () => get('/api/library/status'),

  initialize: () => post('/api/library/initialize'),

  sync: () => post('/api/library/sync'),
};

// Versioned project selections
export const selectionsApi = {
  agents: (projectId) =>
    get(`/api/projects/${projectId}/selections/agents`),

  skills: (projectId) =>
    get(`/api/projects/${projectId}/selections/skills`),

  replaceAgents: (projectId, itemIds, expectedVersion) =>
    put(`/api/projects/${projectId}/selections/agents`, {
      item_ids: itemIds,
      expected_version: expectedVersion,
    }),

  replaceSkills: (projectId, itemIds, expectedVersion) =>
    put(`/api/projects/${projectId}/selections/skills`, {
      item_ids: itemIds,
      expected_version: expectedVersion,
    }),
};

// Engine configuration
// Essential endpoints from the engine_con backend branch.
export const engineApi = {
  // AI provider catalogue
  providers: () =>
    get('/api/engine/providers'),

  // Models available for a selected provider
  models: (providerId) =>
    get(
      `/api/engine/providers/${encodeURIComponent(providerId)}/models`
    ),

  // API credentials
  credentials: () =>
    get('/api/engine/credentials'),

  saveCredential: (payload) =>
    post('/api/engine/credentials', payload),

  testCredential: (credentialId) =>
    post(`/api/engine/credentials/${encodeURIComponent(credentialId)}/test`),

  // Project engine configuration and agent assignments
  configuration: (projectId) =>
    get(`/api/projects/${projectId}/engine`),

  saveConfiguration: (projectId, payload) =>
    put(`/api/projects/${projectId}/engine`, payload),

  testConfiguration: (projectId, payload = {}) =>
    post(`/api/projects/${projectId}/engine/test`, payload),
};

// Project integrations
export const integrationsApi = {
  list: (projectId, params = {}) =>
    get(`/api/projects/${projectId}/integrations`, { params }),

  status: (projectId) =>
    get(`/api/projects/${projectId}/integration/status`),

  conflicts: (projectId) =>
    get(`/api/projects/${projectId}/integration/conflicts`),

  preview: (projectId, sourcePath, lines = 50) =>
    get(`/api/projects/${projectId}/integrations/${sourcePath}/preview`, {
      params: { lines },
    }),
};

// Configuration validation
export const validationApi = {
  project: (projectId) =>
    get(`/api/projects/${projectId}/configuration/validation`),
};

// Application settings
export const settingsApi = {
  toolkitLocation: () =>
    get('/api/settings/toolkit-location'),

  resetToolkitLocation: () =>
    post('/api/settings/toolkit-location/reset'),

  setToolkitLocation: (newPath) =>
    post('/api/settings/toolkit-location', null, {
      params: { new_path: newPath },
    }),
};

// Backwards-compatible route map used by the current App.jsx.
export const endpoints = {
  projects: '/api/projects/',
  githubMe: '/api/github/me',
  githubRepos: '/api/github/repositories',

  clone: '/api/clone/trigger',
  cloneStatus: (id) => `/api/clone/status/${id}`,
  cloneProgress: (id) => `/api/clone/progress/${id}`,

  agents: '/agents',
  skills: '/skills',
  domains: '/skills/domains',

  library: '/api/library/status',
  diagnostics: '/catalog/diagnostics',

  toolkitLocation: '/api/settings/toolkit-location',

  validation: (id) =>
    `/api/projects/${id}/configuration/validation`,

  agentSelections: (id) =>
    `/api/projects/${id}/selections/agents`,

  skillSelections: (id) =>
    `/api/projects/${id}/selections/skills`,

  integrations: (id) =>
    `/api/projects/${id}/integrations`,

  integrationStatus: (id) =>
    `/api/projects/${id}/integration/status`,

  conflicts: (id) =>
    `/api/projects/${id}/integration/conflicts`,
};
