
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Activity, AlertCircle, ArrowDownToLine, ArrowLeft, ArrowRight, BookOpen, Bot,
  Check, CheckCircle2, Clock3, Code2, Cpu, FileCode2, Filter, Folder,
  FolderGit2, Github, GitBranch, Info, KeyRound, Loader2,
  Plus, RefreshCw, Search, Settings, ShieldCheck, SlidersHorizontal,
  Terminal, Trash2, X, XCircle, CircleAlert,
} from 'lucide-react';
import { del, endpoints, get, post, put } from './api.js';

const SKILL_DOMAINS = [
  'Requirements planning', 'Architecture design', 'Software engineering',
  'Backend', 'Frontend', 'Testing verification', 'Debugging', 'AI / ML',
  'Neuromorphic computing', 'Robotics autonomy', 'Embedded systems',
  'Digital hardware', 'Computer architecture', 'Systems programming',
  'Cybersecurity', 'DevOps infrastructure', 'Research documentation',
  'Engineering tools',
];

const SECTIONS = ['Brief', 'Agents', 'Skills', 'Engine', 'Setup', 'Review'];

const asArray = (value) => Array.isArray(value) ? value : [];

const unwrap = (value, keys = []) => {
  if (Array.isArray(value)) return value;
  for (const key of keys) {
    if (Array.isArray(value?.[key])) return value[key];
  }
  return [];
};

const itemId = (item) => item?.id ?? item?.slug ?? item?.name;

const statusOf = (item) =>
  String(item?.status || item?.state || 'pending')
    .toLowerCase()
    .replaceAll(' ', '_');

const displayStatus = (value) =>
  String(value || 'unknown')
    .replaceAll('_', ' ')
    .replace(/\b\w/g, (c) => c.toUpperCase());

const getProviderId = (provider) =>
  String(provider?.id ?? provider?.provider_id ?? provider?.name ?? '').toLowerCase();

const getModelId = (model) =>
  typeof model === 'string'
    ? model
    : String(model?.id ?? model?.model_id ?? model?.name ?? '');

const getModelLabel = (model) =>
  typeof model === 'string'
    ? model
    : String(model?.display_name ?? model?.name ?? model?.id ?? model?.model_id ?? '');

const getProfileId = (profile) =>
  String(profile?.id ?? profile?.profile_id ?? '');

function App() {
  const [projects, setProjects] = useState([]);
  const [project, setProject] = useState(null);
  const [github, setGithub] = useState(null);
  const [agents, setAgents] = useState([]);
  const [skills, setSkills] = useState([]);
  const [domains, setDomains] = useState([]);
  const [selectedAgents, setSelectedAgents] = useState([]);
  const [selectedSkills, setSelectedSkills] = useState([]);
  const [selectionVersions, setSelectionVersions] = useState({
    agents: 1,
    skills: 1,
  });

  const [active, setActive] = useState('home');
  const [step, setStep] = useState(0);
  const mainRef = useRef(null);
  const [modal, setModal] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const [agentQuery, setAgentQuery] = useState('');
  const [skillQuery, setSkillQuery] = useState('');
  const [repoQuery, setRepoQuery] = useState('');
  const [domain, setDomain] = useState('All');

  const [repos, setRepos] = useState([]);
  const [repo, setRepo] = useState(null);
  const [destination, setDestination] = useState('');
  const [folder, setFolder] = useState('');
  const [cloneJob, setCloneJob] = useState(null);

  const [library, setLibrary] = useState(null);
  const [validation, setValidation] = useState(null);
  const [brief, setBrief] = useState({ name: '', description: '' });
  const [requirements, setRequirements] = useState('');

  // ENGINE STATE
  const [engineMode, setEngineMode] = useState('shared');
  const [engineProviders, setEngineProviders] = useState([]);
  const [engineProvider, setEngineProvider] = useState('');
  const [engineModels, setEngineModels] = useState([]);
  const [engineModel, setEngineModel] = useState('');
  const [engineCredentials, setEngineCredentials] = useState([]);
  const [engineProfiles, setEngineProfiles] = useState([]);
  const [engineConfig, setEngineConfig] = useState(null);
  const [selectedSharedProfileId, setSelectedSharedProfileId] = useState('');

  const [apiKey, setApiKey] = useState('');
  const [credentialLabel, setCredentialLabel] = useState('');
  const [selectedCredentialId, setSelectedCredentialId] = useState('');
  const [showApiKey, setShowApiKey] = useState(false);

  const [profileName, setProfileName] = useState('Default engine profile');
  const [profileScope, setProfileScope] = useState('project');
  const [baseUrl, setBaseUrl] = useState('');
  const [temperature, setTemperature] = useState('0.7');
  const [topP, setTopP] = useState('1');
  const [maxTokens, setMaxTokens] = useState('4096');

  const [assignedModels, setAssignedModels] = useState({});
  const [engineBusy, setEngineBusy] = useState(false);
  const [engineTestResult, setEngineTestResult] = useState(null);

  const [skillPreview, setSkillPreview] = useState(null);
  const [integrations, setIntegrations] = useState([]);
  const [settings, setSettings] = useState(null);
  const [cloneAutoOpen, setCloneAutoOpen] = useState(true);

  const flash = useCallback((message) => {
    setNotice(message);
    window.setTimeout(() => setNotice(''), 3500);
  }, []);

  const fail = useCallback((err) => {
    setError(err?.message || 'Something went wrong');
  }, []);

  // GENERAL WORKSPACE DATA

  const loadHome = useCallback(async () => {
    try {
      const [p, g] = await Promise.all([
        get(endpoints.projects),
        get(endpoints.githubMe),
      ]);

      setProjects(unwrap(p, ['items', 'projects']));
      setGithub(g);
    } catch (err) {
      fail(err);
    }
  }, [fail]);

  const loadCatalog = useCallback(async () => {
    try {
      const [a, s, d, l] = await Promise.all([
        get(endpoints.agents),
        get(endpoints.skills),
        get(endpoints.domains),
        get(endpoints.library),
      ]);

      setAgents(unwrap(a, ['items', 'agents']));
      setSkills(unwrap(s, ['items', 'skills']));
      setDomains(unwrap(d, ['domains', 'items']));
      setLibrary(l);
    } catch (err) {
      fail(err);
    }
  }, [fail]);

  const loadIntegrations = useCallback(async (projectId) => {
    if (!projectId) return;

    try {
      const response = await get(endpoints.integrations(projectId));
      setIntegrations(unwrap(response, ['items', 'integrations']));
    } catch (err) {
      setIntegrations([]);
      console.warn('Could not load integration inventory:', err.message);
    }
  }, []);

  // LIVE ENGINE CONFIGURATION API

  const loadEngine = useCallback(async (projectId) => {
    if (!projectId) return;

    setEngineBusy(true);
    setEngineTestResult(null);

    try {
      const [providerResponse, credentialResponse, profileResponse, configResponse] =
        await Promise.all([
          get(endpoints.engineProviders),
          get(endpoints.engineCredentials),
          get(endpoints.projectEngineProfiles(projectId)),
          get(endpoints.projectEngine(projectId)),
        ]);

      const providerRows = unwrap(providerResponse, ['providers', 'items']);
      const credentialRows = unwrap(credentialResponse, ['credentials', 'items']);
      const profileRows = unwrap(profileResponse, ['profiles', 'items']);
      const config = configResponse || {};

      setEngineProviders(providerRows);
      setEngineCredentials(credentialRows);
      setEngineProfiles(profileRows);
      setEngineConfig(config);
      setEngineMode(config.mode || 'shared');
      setSelectedSharedProfileId(config.shared_profile_id || '');

      setAssignedModels(
        Object.fromEntries(
          asArray(config.assignments).map((assignment) => [
            String(assignment.agent_id),
            assignment.engine_profile_id,
          ]),
        ),
      );

      const preferredProfile =
        profileRows.find(
          (profile) => String(profile.id) === String(config.shared_profile_id),
        ) || profileRows[0];

      if (preferredProfile) {
        setEngineProvider(preferredProfile.provider_id || '');
        setEngineModel(preferredProfile.model_id || '');
        setProfileName(preferredProfile.name || 'Default engine profile');
        setProfileScope(preferredProfile.scope || 'project');
        setSelectedCredentialId(preferredProfile.credential_id || '');
        setBaseUrl(preferredProfile.base_url || '');
        setTemperature(String(preferredProfile.temperature ?? 0.7));
        setTopP(String(preferredProfile.top_p ?? 1));
        setMaxTokens(String(preferredProfile.max_tokens ?? 4096));
      } else {
        setEngineProvider('');
        setEngineModel('');
        setSelectedCredentialId('');
        setBaseUrl('');
      }
    } catch (err) {
      fail(err);
    } finally {
      setEngineBusy(false);
    }
  }, [fail]);

  // Load the model catalogue whenever the selected provider changes.
  useEffect(() => {
    if (!engineProvider) {
      setEngineModels([]);
      return undefined;
    }

    let cancelled = false;

    get(endpoints.engineProviderModels(engineProvider))
      .then((response) => {
        if (cancelled) return;
        const rows = unwrap(response, ['models', 'items']);
        setEngineModels(rows);
        setEngineModel((current) =>
          rows.some((model) => getModelId(model) === current) ? current : '',
        );
      })
      .catch((err) => {
        if (!cancelled) fail(err);
      });

    return () => {
      cancelled = true;
    };
  }, [engineProvider, fail]);

  async function saveEngineCredential() {
    if (!engineProvider || !credentialLabel.trim() || !apiKey.trim()) {
      flash('Choose a provider and enter a credential label and API key.');
      return;
    }

    setEngineBusy(true);
    try {
      const credential = await post(endpoints.engineCredentials, {
        provider_id: engineProvider,
        label: credentialLabel.trim(),
        api_key: apiKey.trim(),
      });

      setEngineCredentials((current) => [
        credential,
        ...current.filter((item) => item.id !== credential.id),
      ]);
      setSelectedCredentialId(credential.id);
      setCredentialLabel('');
      setApiKey('');
      setShowApiKey(false);
      flash('API credential saved securely.');
    } catch (err) {
      fail(err);
    } finally {
      setEngineBusy(false);
    }
  }

  async function deleteEngineCredential(credentialId) {
    if (!window.confirm('Delete this saved API credential?')) return;

    setEngineBusy(true);
    try {
      await del(endpoints.engineCredential(credentialId));
      setEngineCredentials((current) =>
        current.filter((item) => item.id !== credentialId),
      );
      if (selectedCredentialId === credentialId) {
        setSelectedCredentialId('');
      }
      flash('Credential deleted.');
    } catch (err) {
      fail(err);
    } finally {
      setEngineBusy(false);
    }
  }

  async function testEngineCredential(credentialId) {
    setEngineBusy(true);
    setEngineTestResult(null);
    try {
      const result = await post(
        endpoints.engineCredentialTest(credentialId),
        {},
      );
      setEngineTestResult(result);
      flash('Credential connection test completed.');
    } catch (err) {
      fail(err);
    } finally {
      setEngineBusy(false);
    }
  }

  async function createEngineProfile() {
    if (!project?.id || !engineProvider || !engineModel) {
      flash('Choose a provider and model before creating a profile.');
      return null;
    }

    if (providerNeedsKey && !selectedCredentialId) {
      flash('Select or save an API credential for this provider first.');
      return null;
    }

    setEngineBusy(true);
    try {
      const payload = {
        name: profileName.trim(),
        scope: profileScope,
        provider_id: engineProvider,
        model_id: engineModel,
        ...(providerNeedsKey ? { credential_id: selectedCredentialId } : {}),
        base_url: selectedProvider?.supports_base_url
          ? (baseUrl.trim() || null)
          : null,
        temperature: temperature.trim() ? Number(temperature) : null,
        top_p: topP.trim() ? Number(topP) : null,
        max_tokens: maxTokens.trim() ? Number(maxTokens) : null,
      };

      const profile = await post(
        endpoints.projectEngineProfiles(project.id),
        payload,
      );

      setEngineProfiles((current) => [
        ...current.filter((item) => item.id !== profile.id),
        profile,
      ]);
      setSelectedSharedProfileId(profile.id);
      setEngineTestResult(null);
      flash('Engine profile created.');
      return profile;
    } catch (err) {
      fail(err);
      return null;
    } finally {
      setEngineBusy(false);
    }
  }

  async function deleteEngineProfile(profileId) {
    if (!project?.id) return;
    if (!window.confirm('Delete this engine profile?')) return;

    setEngineBusy(true);
    try {
      await del(endpoints.projectEngineProfile(project.id, profileId));
      setEngineProfiles((current) =>
        current.filter((profile) => profile.id !== profileId),
      );
      setAssignedModels((current) => {
        const next = { ...current };
        Object.keys(next).forEach((agentId) => {
          if (next[agentId] === profileId) delete next[agentId];
        });
        return next;
      });
      if (selectedSharedProfileId === profileId) {
        setSelectedSharedProfileId('');
      }
      flash('Engine profile deleted.');
    } catch (err) {
      fail(err);
    } finally {
      setEngineBusy(false);
    }
  }

  async function saveEngineConfiguration() {
    if (!project?.id) return;

    const payload = { mode: engineMode };

    if (engineMode === 'shared') {
      if (!selectedSharedProfileId) {
        flash('Choose or create a shared engine profile first.');
        return;
      }
      payload.shared_profile_id = selectedSharedProfileId;
    } else {
      const selected = resolvedAgents.filter((agent) =>
        selectedAgents.includes(itemId(agent)),
      );
      const assignments = selected.map((agent) => {
        const agentId = String(itemId(agent));
        return {
          agent_id: agentId,
          engine_profile_id: assignedModels[agentId] || '',
        };
      });

      if (assignments.some((assignment) => !assignment.engine_profile_id)) {
        flash('Choose an engine profile for every selected agent.');
        return;
      }

      payload.assignments = assignments;
    }

    setEngineBusy(true);
    try {
      const config = await put(endpoints.projectEngine(project.id), payload);
      setEngineConfig(config);
      setEngineMode(config.mode || engineMode);
      setSelectedSharedProfileId(config.shared_profile_id || '');
      setAssignedModels(
        Object.fromEntries(
          asArray(config.assignments).map((assignment) => [
            String(assignment.agent_id),
            assignment.engine_profile_id,
          ]),
        ),
      );
      flash('Engine configuration saved.');
    } catch (err) {
      fail(err);
    } finally {
      setEngineBusy(false);
    }
  }

  async function testEngineProfile(profileId) {
    if (!project?.id || !profileId) return;

    setEngineBusy(true);
    setEngineTestResult(null);
    try {
      const result = await post(
        endpoints.projectEngineTest(project.id),
        { profile_id: profileId },
      );
      setEngineTestResult(result);
      flash('Engine profile connection test completed.');
    } catch (err) {
      fail(err);
    } finally {
      setEngineBusy(false);
    }
  }

  // OPEN PROJECT

  const openProject = useCallback(async (p) => {
    if (!p?.id) return;

    setProject(p);
    setActive('config');
    setStep(0);
    setRequirements('');
    setAgentQuery('');
    setSkillQuery('');
    setDomain('All');
    setSelectedAgents([]);
    setSelectedSkills([]);
    setValidation(null);
    setError('');
    setBrief({
      name: p.name || p.repo_full_name || '',
      description: p.description || '',
    });
    setSkillPreview(null);

    try {
      const [a, s, v] = await Promise.all([
        get(endpoints.agentSelections(p.id)),
        get(endpoints.skillSelections(p.id)),
        get(endpoints.validation(p.id)),
      ]);

      setSelectedAgents(a.item_ids || []);
      setSelectedSkills(s.item_ids || []);

      setSelectionVersions({
        agents: Math.max(1, Number(a.version) || 1),
        skills: Math.max(1, Number(s.version) || 1),
      });

      setValidation(v);
    } catch (err) {
      fail(err);
    }

    await Promise.all([
      loadCatalog(),
      loadIntegrations(p.id),
      loadEngine(p.id),
    ]);
  }, [fail, loadCatalog, loadIntegrations, loadEngine]);

  useEffect(() => {
    loadHome();
    loadCatalog();
  }, [loadHome, loadCatalog]);

  // CLONE JOB POLLING

  useEffect(() => {
    if (!cloneJob?.id) return undefined;

    let cancelled = false;

    const poll = async () => {
      try {
        const [status, progress] = await Promise.all([
          get(endpoints.cloneStatus(cloneJob.id)),
          get(endpoints.cloneProgress(cloneJob.id)),
        ]);

        if (cancelled) return;

        const latest = { ...status, ...progress, id: cloneJob.id };
        setCloneJob(latest);

        if (
          ['completed', 'failed', 'cancelled'].includes(
            String(status.status).toLowerCase(),
          )
        ) {
          window.clearInterval(timer);

          if (String(status.status).toLowerCase() === 'completed') {
            const refreshed = await get(endpoints.projects);
            const rows = unwrap(refreshed, ['items', 'projects']);

            if (!cancelled) setProjects(rows);

            if (cloneAutoOpen) {
              const projectId =
                status.project_id ||
                status.project?.id ||
                latest.project_id ||
                latest.project?.id;

              const created =
                (projectId && rows.find((p) => String(p.id) === String(projectId))) ||
                rows.find((p) =>
                  p.local_path &&
                  destination &&
                  p.local_path.toLowerCase().includes(folder.toLowerCase()),
                ) ||
                rows.find((p) =>
                  (p.repo_full_name || '').toLowerCase() ===
                  (repo?.full_name || '').toLowerCase(),
                );

              if (created) {
                await openProject(created);
                flash('Repository cloned. Project workspace is ready.');
              } else {
                setActive('home');
                flash('Repository cloned. Select it from your projects to configure it.');
              }
            }
          }
        }
      } catch (err) {
        if (!cancelled) setError(err.message);
        window.clearInterval(timer);
      }
    };

    const timer = window.setInterval(poll, 1800);
    poll();

    return () => {
      cancelled = true;
      window.clearInterval(timer);
    };
  }, [
    cloneJob?.id,
    cloneAutoOpen,
    destination,
    folder,
    repo,
    openProject,
    flash,
  ]);

  // FILTERS AND DERIVED DATA

  const resolvedAgents = agents;

  const visibleAgents = useMemo(
    () => resolvedAgents.filter((agent) =>
      `${agent.name || ''} ${agent.description || agent.role || ''} ${agent.id || ''}`
        .toLowerCase()
        .includes(agentQuery.toLowerCase()),
    ),
    [resolvedAgents, agentQuery],
  );

  const availableDomains = useMemo(() => {
    const fromApi = domains
      .map((d) => typeof d === 'string' ? d : d.name || d.domain)
      .filter(Boolean);

    return [...new Set([...SKILL_DOMAINS, ...fromApi])];
  }, [domains]);

  const visibleSkills = useMemo(
    () => skills.filter((skill) => {
      const skillDomain = skill.domain || skill.category || '';
      const matchesDomain =
        domain === 'All' ||
        skillDomain.toLowerCase().includes(domain.toLowerCase());

      const matchesQuery =
        `${skill.name || skill.id || ''} ${skill.description || ''} ${skillDomain}`
          .toLowerCase()
          .includes(skillQuery.toLowerCase());

      return matchesDomain && matchesQuery;
    }),
    [skills, domain, skillQuery],
  );

  const setupCounts = useMemo(
    () => integrations.reduce((counts, item) => {
      const status = statusOf(item);

      if (['installed', 'complete', 'completed', 'active'].includes(status)) {
        counts.installed += 1;
      } else if (['conflict', 'conflicting', 'blocked'].includes(status)) {
        counts.conflicting += 1;
      } else if (['failed', 'error'].includes(status)) {
        counts.failed += 1;
      } else {
        counts.pending += 1;
      }

      return counts;
    }, { installed: 0, pending: 0, conflicting: 0, failed: 0 }),
    [integrations],
  );

  const validationErrors =
    validation?.errors ||
    validation?.issues ||
    validation?.missing_requirements ||
    [];

  const validationWarnings =
    validation?.warnings ||
    validation?.conflicts ||
    [];

  const validationOk =
    validation &&
    (
      validation.valid === true ||
      validation.is_valid === true ||
      validation.status === 'valid' ||
      (validationErrors.length === 0 && validation.success === true)
    );

  const selectedProvider = engineProviders.find(
    (provider) => getProviderId(provider) === engineProvider,
  );

  const providerNeedsKey =
    selectedProvider?.requires_api_key !== false &&
    selectedProvider?.requiresApiKey !== false;

  const compatibleCredentials = engineCredentials.filter(
    (credential) => credential.provider_id === engineProvider,
  );

  // STEP FLOW

  useEffect(() => {
    mainRef.current?.scrollTo(0, 0);
  }, [step, active, project?.id]);

  // Selections change during earlier steps, so re-check on reaching Review.
  const reviewing = active === 'config' && step === SECTIONS.length - 1;

  useEffect(() => {
    if (!reviewing || !project?.id) return undefined;

    let cancelled = false;
    setValidation(null);

    get(endpoints.validation(project.id))
      .then((result) => { if (!cancelled) setValidation(result); })
      .catch((err) => { if (!cancelled) fail(err); });

    return () => { cancelled = true; };
  }, [reviewing, project?.id, fail]);

  const countLabel = (count, noun) =>
    `${count} ${noun}${count === 1 ? '' : 's'} selected`;

  // One entry per item in SECTIONS: when Next unlocks, and the text beside it.
  const briefDone = Boolean(brief.name.trim() && brief.description.trim());

  const stepStates = [
    {
      done: briefDone,
      hint: briefDone ? 'Step finished' : 'Add a project name and description to continue',
    },
    {
      done: selectedAgents.length > 0,
      hint: selectedAgents.length
        ? countLabel(selectedAgents.length, 'agent')
        : 'Select at least one agent to continue',
    },
    {
      done: selectedSkills.length > 0,
      hint: selectedSkills.length
        ? countLabel(selectedSkills.length, 'skill')
        : 'Select at least one skill to continue',
    },
    {
      done: true,
      hint: 'Not available yet, so this step can be skipped',
      nextLabel: 'Skip for now',
    },
    {
      done: true,
      hint: 'Installation is not enabled yet, so you can continue',
    },
    { done: true, hint: '' },
  ];

  const currentStep = stepStates[step];

  const githubName = github?.login || github?.username || '';
  const githubConnected = Boolean(github?.connected || githubName);

  // GENERAL ACTIONS

  async function connectGithub() {
    try {
      const result = await get('/api/auth/github-url');

      if (result.url) {
        window.location.href = result.url;
      } else {
        window.location.href = '/api/auth/github/login';
      }
    } catch {
      const base =
        import.meta.env.VITE_API_BASE_URL || 'http://127.0.0.1:8000';

      window.location.href = `${base}/api/auth/github/login`;
    }
  }

  async function openClone() {
    setModal('clone');
    setRepo(null);
    setRepos([]);
    setRepoQuery('');

    try {
      const response = await get(endpoints.githubRepos);
      setRepos(unwrap(response, ['items', 'repositories']));
    } catch (err) {
      fail(err);
    }
  }

  async function startClone() {
    if (!repo || !destination.trim() || !folder.trim()) return;

    setBusy(true);
    setError('');

    try {
      const result = await post(endpoints.clone, {
        repository_id: repo.id || repo.github_id,
        repository_full_name: repo.full_name || repo.name,
        destination: destination.trim(),
        folder_name: folder.trim(),
      });

      // The trigger endpoint returns job_id; polling uses the normalized id field.
      setCloneJob({ ...result, id: result.job_id });
      setModal('');
      setActive('clone-status');
      flash('Clone job started');
    } catch (err) {
      fail(err);
    } finally {
      setBusy(false);
    }
  }

  async function saveSelection(kind, ids) {
    if (!project) return;

    const setter =
      kind === 'agents' ? setSelectedAgents : setSelectedSkills;

    const previous =
      kind === 'agents' ? selectedAgents : selectedSkills;

    setter(ids);

    try {
      const response = await put(
        kind === 'agents'
          ? endpoints.agentSelections(project.id)
          : endpoints.skillSelections(project.id),
        {
          item_ids: ids,
          expected_version: selectionVersions[kind] || 1,
        },
      );

      if (response.version !== undefined) {
        setSelectionVersions((current) => ({
          ...current,
          [kind]: response.version,
        }));
      }
    } catch (err) {
      setter(previous);
      fail(err);
    }
  }

  async function openSettings() {
    setModal('settings');

    try {
      const [l, d, t] = await Promise.all([
        get(endpoints.library),
        get(endpoints.diagnostics),
        get(endpoints.toolkitLocation),
      ]);

      setSettings({
        library: l,
        diagnostics: d,
        location: t,
      });
    } catch (err) {
      fail(err);
    }
  }

  async function syncLibrary() {
    setBusy(true);

    try {
      await post(endpoints.library.replace('/status', '/sync'), {});
      await loadCatalog();
      flash('Toolkit synchronization completed');
    } catch (err) {
      fail(err);
    } finally {
      setBusy(false);
    }
  }

  async function removeProject(p) {
    if (!window.confirm(
      `Remove ${p.name || p.repo_full_name || 'this project'} from the workspace? The local folder will be kept.`,
    )) return;

    try {
      await del(`/api/projects/${p.id}`);

      setProjects((current) =>
        current.filter((item) => item.id !== p.id),
      );

      if (project?.id === p.id) {
        setProject(null);
        setActive('home');
      }

      flash('Project removed from workspace. Local folder kept.');
    } catch (err) {
      fail(err);
    }
  }

  async function installPending() {
    if (!project) return;

    setBusy(true);

    try {
      const response = await get(endpoints.integrations(project.id));
      const rows = unwrap(response, ['items', 'integrations']);

      const pending = rows.filter((item) =>
        ['pending', 'not_installed', 'missing'].includes(statusOf(item)),
      );

      if (!pending.length) {
        flash('There are no pending integrations to install.');
        return;
      }

      fail(new Error(
        'Installation is not enabled yet: the backend requires a destination_path and integration_type for every integration. The current inventory does not provide a confirmed destination mapping.',
      ));
    } catch (err) {
      fail(err);
    } finally {
      setBusy(false);
    }
  }

  async function detectConflicts() {
    if (!project) return;

    setBusy(true);

    try {
      const response = await get(endpoints.conflicts(project.id));
      setSettings((current) => ({ ...current, conflicts: response }));
      setModal('conflicts');
    } catch (err) {
      fail(err);
    } finally {
      setBusy(false);
    }
  }

  async function validateProject() {
    if (!project) return;

    setBusy(true);

    try {
      setValidation(await get(endpoints.validation(project.id)));
      flash('Configuration validation refreshed');
    } catch (err) {
      fail(err);
    } finally {
      setBusy(false);
    }
  }

  async function openEditor() {
    flash('Opening VS Code is not supported by the current backend API yet.');
  }

  const toggle = (list, id) =>
    list.includes(id)
      ? list.filter((value) => value !== id)
      : [...list, id];

  // RENDER

  return (
    <div className="app-shell">
      <header className="topbar">
        <button
          type="button"
          className="brand"
          onClick={() => setActive('home')}
          title="Go to Home"
        >
          <span className="brand-mark"><GitBranch size={17} /></span>
          <span>AI Workspace</span>
        </button>

        <div className="top-right">
          <button
            type="button"
            className="account"
            onClick={openSettings}
            title="GitHub account settings"
          >
            <span className="account-avatar">
              {githubName ? githubName.slice(0, 1).toUpperCase() : <Github size={13} />}
              {github?.avatar_url && <img src={github.avatar_url} alt="" />}
            </span>
            <span className="account-text">
              <b>{githubName || (githubConnected ? 'GitHub account' : 'Not signed in')}</b>
              <small>{githubConnected ? 'GitHub connected' : 'GitHub not connected'}</small>
            </span>
          </button>

          <button className="icon-btn" onClick={openSettings} title="Settings">
            <Settings size={16} />
          </button>
        </div>
      </header>

      <div className="workspace">
        <main className="main-area" ref={mainRef}>
          {active === 'home' && (
            <section className="home-page">
              <div className="workspace-heading">
                <h1>AI Workspace</h1>
                <p className="subheading">Your engineering projects, in one place.</p>
              </div>

              <div className="home-actions">
                <button
                  className="action-tile"
                  onClick={() => {
                    const path = window.prompt('Enter the local project folder path');
                    if (path) {
                      get(`/api/projects/path/${encodeURIComponent(path)}`)
                        .then(openProject)
                        .catch(fail);
                    }
                  }}
                >
                  <Folder size={18} /><span>Open project</span>
                </button>

                <button className="action-tile" onClick={openClone}>
                  <ArrowDownToLine size={18} /><span>Clone repository</span>
                </button>
              </div>

              <div className="recent-head">
                <span>Recent projects</span>
                <span>{projects.length} projects</span>
              </div>

              <div className="recent-list">
                {projects.map((item) => (
                  <div key={item.id} className="recent-row">
                    <FolderGit2 size={16} />

                    <button
                      onClick={() => openProject(item)}
                      className="recent-name"
                    >
                      {item.name || item.repo_full_name}
                    </button>

                    <span className="path">
                      {item.local_path || item.repo_full_name || ''}
                    </span>

                    <button
                      className="tiny-icon"
                      title="Remove from workspace"
                      onClick={() => removeProject(item)}
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                ))}

                {projects.length === 0 && (
                  <div className="empty-state">
                    Your projects will appear here after cloning a repository.
                  </div>
                )}
              </div>
            </section>
          )}

          {active === 'clone-status' && (
            <section className="content-page narrow">
              <div className="eyebrow">REPOSITORY CLONING</div>
              <h1>Clone status</h1>

              <p className="subheading">
                Your repository will open in its project workspace when cloning completes.
              </p>

              {cloneJob ? (
                <div className="panel status-panel">
                  <div className="row-between">
                    <div>
                      <b>{cloneJob.repository_full_name || cloneJob.project_name || 'Repository'}</b>
                      <p className="muted small">
                        {cloneJob.current_step || 'Preparing clone'}
                      </p>
                    </div>

                    <span className={`status ${String(cloneJob.status || '').toLowerCase()}`}>
                      {displayStatus(cloneJob.status)}
                    </span>
                  </div>

                  <div className="progress">
                    <span style={{
                      width: `${Math.min(100, Number(cloneJob.progress) || 0)}%`,
                    }} />
                  </div>

                  <div className="row-between muted small">
                    <span>{cloneJob.progress || 0}%</span>
                    <span>{displayStatus(cloneJob.status)}</span>
                  </div>

                  {cloneJob.error_message && (
                    <div className="error-inline">{cloneJob.error_message}</div>
                  )}

                  {String(cloneJob.status).toLowerCase() === 'completed' && (
                    <button
                      className="primary"
                      onClick={() => {
                        loadHome();
                        setActive('home');
                      }}
                    >
                      View projects <ArrowRight size={15} />
                    </button>
                  )}
                </div>
              ) : (
                <div className="empty-state">No active clone job.</div>
              )}
            </section>
          )}

          {active === 'config' && project && (
            <div className="config-layout">
              <div className="config-content">
                <div className="project-title">
                  <div>
                    <div className="eyebrow">AGENT CONFIGURATION WORKSPACE</div>
                    <h1>{project.name || project.repo_full_name}</h1>
                    <p>{project.local_path || project.repo_full_name}</p>
                  </div>
                </div>

                {/* PROJECT BRIEF */}

                {step === 0 && (
                  <section id="brief" className="config-section">
                    <div className="section-head">
                      <div><span className="step">01</span><h2>Project brief</h2></div>
                      <span className="muted small">Define what you are building</span>
                    </div>

                    <div className="panel">
                      <label>Project name</label>
                      <input
                        value={brief.name}
                        onChange={(e) => setBrief({ ...brief, name: e.target.value })}
                        placeholder="Project name"
                      />

                      <label>Project description</label>
                      <textarea
                        value={brief.description}
                        onChange={(e) => setBrief({ ...brief, description: e.target.value })}
                        placeholder="Describe the project, its purpose and intended users…"
                        rows={4}
                      />

                      <label>Requirements and constraints</label>
                      <textarea
                        value={requirements}
                        onChange={(e) => setRequirements(e.target.value)}
                        placeholder="Add requirements, technical constraints, objectives and assumptions…"
                        rows={3}
                      />

                      <div className="row-end">
                        <span className="muted tiny">
                          Brief generation and persistence are not available in the current backend.
                        </span>
                        <button className="secondary" disabled title="Requires a project brief API">
                          Generate brief
                        </button>
                      </div>
                    </div>
                  </section>
                )}

                {/* AGENTS */}

                {step === 1 && (
                  <section id="agents" className="config-section">
                    <div className="section-head">
                      <div><span className="step">02</span><h2>AI Agent Workspace</h2></div>
                      <span className="count">{selectedAgents.length} selected</span>
                    </div>

                    <div className="section-tools">
                      <div className="searchbox">
                        <Search size={14} />
                        <input
                          value={agentQuery}
                          onChange={(e) => setAgentQuery(e.target.value)}
                          placeholder="Search agents by name or responsibility"
                        />
                      </div>
                      <span className="muted tiny">
                        Select the specialists assigned to this project
                      </span>
                    </div>

                    <div className="agent-grid">
                      {visibleAgents.map((agent) => {
                        const id = itemId(agent);
                        const chosen = selectedAgents.includes(id);
                        const profileId = assignedModels[String(id)];
                        const assignedProfile = engineProfiles.find(
                          (profile) => getProfileId(profile) === profileId,
                        );

                        const modelLabel = assignedProfile
                          ? `${assignedProfile.provider_id} / ${assignedProfile.model_id}`
                          : engineConfig?.mode === 'shared' && engineConfig?.shared_profile_id
                            ? (() => {
                                const shared = engineProfiles.find(
                                  (profile) => getProfileId(profile) === engineConfig.shared_profile_id,
                                );
                                return shared
                                  ? `${shared.provider_id} / ${shared.model_id}`
                                  : 'Shared engine';
                              })()
                            : 'Not assigned';

                        return (
                          <div
                            key={id}
                            className={`agent-card ${chosen ? 'chosen' : ''}`}
                          >
                            <button
                              className="agent-card-select"
                              onClick={() => saveSelection('agents', toggle(selectedAgents, id))}
                              aria-pressed={chosen}
                            >
                              <div className="agent-top">
                                <div className="agent-icon"><Bot size={17} /></div>
                                <span className={`check ${chosen ? 'checked' : ''}`}>
                                  {chosen && <Check size={12} />}
                                </span>
                              </div>

                              <b>{agent.name || id}</b>
                              <p>{agent.description || agent.role || 'Specialized engineering agent'}</p>
                              <code>agents/{id}.md</code>
                            </button>

                            <div className="agent-model">
                              <Cpu size={12} />
                              <span>{modelLabel}</span>
                              <span className="model-status">
                                {modelLabel === 'Not assigned' ? 'Awaiting engine' : 'Configured'}
                              </span>
                            </div>
                          </div>
                        );
                      })}

                      {visibleAgents.length === 0 && (
                        <div className="empty-state">No agents match your search.</div>
                      )}
                    </div>
                  </section>
                )}

                {/* SKILLS */}

                {step === 2 && (
                  <section id="skills" className="config-section">
                    <div className="section-head">
                      <div><span className="step">03</span><h2>Skills Explorer</h2></div>
                      <span className="count">{selectedSkills.length} selected</span>
                    </div>

                    <div className="section-tools">
                      <div className="searchbox">
                        <Search size={14} />
                        <input
                          value={skillQuery}
                          onChange={(e) => setSkillQuery(e.target.value)}
                          placeholder="Search skills"
                        />
                      </div>
                      <span className="muted tiny">{skills.length} skills available</span>
                    </div>

                    <div className="domain-filters">
                      <button
                        className={domain === 'All' ? 'active' : ''}
                        onClick={() => setDomain('All')}
                      >
                        <Filter size={12} />All domains
                      </button>

                      {availableDomains.map((value) => (
                        <button
                          key={value}
                          className={domain === value ? 'active' : ''}
                          onClick={() => setDomain(value)}
                        >
                          {value}
                        </button>
                      ))}
                    </div>

                    <div className="skills-explorer-list">
                      {visibleSkills.map((skill) => {
                        const id = itemId(skill);
                        const chosen = selectedSkills.includes(id);

                        return (
                          <div
                            key={id}
                            className={`skill-row skill-explorer-row ${chosen ? 'chosen' : ''}`}
                          >
                            <button
                              className={`check ${chosen ? 'checked' : ''}`}
                              onClick={() => saveSelection('skills', toggle(selectedSkills, id))}
                              aria-label={chosen ? 'Deselect skill' : 'Select skill'}
                            >
                              {chosen && <Check size={12} />}
                            </button>

                            <button
                              className="skill-preview-trigger"
                              onClick={() => {
                                setSkillPreview(skill);
                                setModal('skill-preview');
                              }}
                            >
                              <span className="skill-name">
                                {skill.name || skill.title || id}
                              </span>
                              <span className="muted tiny">
                                {skill.description || 'Open to preview skill details'}
                              </span>
                            </button>

                            <span className="skill-domain-label">
                              {skill.domain || skill.category || 'General'}
                            </span>
                          </div>
                        );
                      })}

                      {visibleSkills.length === 0 && (
                        <div className="empty-state">
                          {skills.length
                            ? 'No skills match these filters.'
                            : 'The skill catalogue is not available.'}
                        </div>
                      )}
                    </div>
                  </section>
                )}

                {/* ENGINE CONFIGURATION */}

                {step === 3 && (
                  <section id="engine" className="config-section">
                    <div className="section-head">
                      <div><span className="step">04</span><h2>Engine Configuration</h2></div>
                      <span className="status">
                        Live API
                      </span>
                    </div>

                    <fieldset className="panel engine-panel">
                      <div className="segmented">
                        <button
                          className={engineMode === 'shared' ? 'active' : ''}
                          onClick={() => setEngineMode('shared')}
                        >
                          Shared engine
                        </button>

                        <button
                          className={engineMode === 'individual' ? 'active' : ''}
                          onClick={() => setEngineMode('individual')}
                        >
                          Per-agent assignments
                        </button>
                      </div>

                      {engineBusy && (
                        <div className="engine-notice">
                          <Loader2 className="spin" size={15} />
                          <span>Loading or saving engine information…</span>
                        </div>
                      )}

                      {!engineProviders.length && !engineBusy && (
                        <div className="engine-notice">
                          <Info size={15} />
                          <span>
                            No engine providers were returned by the backend. Check the backend connection and engine provider configuration.
                          </span>
                        </div>
                      )}

                      {/* PROVIDER AND MODEL SELECTION */}

                      <div className="engine-form-grid">
                        <div>
                          <label>Provider</label>
                          <div className="select-wrap">
                            <select
                              value={engineProvider}
                              onChange={(e) => {
                                setEngineProvider(e.target.value);
                                setSelectedCredentialId('');
                                setEngineTestResult(null);
                              }}
                            >
                              <option value="">Choose provider</option>
                              {engineProviders.map((provider) => (
                                <option
                                  key={getProviderId(provider)}
                                  value={getProviderId(provider)}
                                >
                                  {provider.name || provider.display_name || getProviderId(provider)}
                                </option>
                              ))}
                            </select>
                          </div>
                        </div>

                        <div>
                          <label>Model</label>
                          <div className="select-wrap">
                            <select
                              value={engineModel}
                              onChange={(e) => setEngineModel(e.target.value)}
                            >
                              <option value="">Choose model</option>
                              {engineModels.map((model) => (
                                <option key={getModelId(model)} value={getModelId(model)}>
                                  {getModelLabel(model)}
                                </option>
                              ))}
                            </select>
                          </div>
                        </div>

                        <div>
                          <label>Profile name</label>
                          <input
                            value={profileName}
                            onChange={(e) => setProfileName(e.target.value)}
                            placeholder="My engine profile"
                          />
                        </div>

                        <div>
                          <label>Profile scope</label>
                          <div className="select-wrap">
                            <select
                              value={profileScope}
                              onChange={(e) => setProfileScope(e.target.value)}
                            >
                              <option value="project">Project</option>
                              <option value="user">User</option>
                            </select>
                          </div>
                        </div>

                        <div>
                          <label>Temperature</label>
                          <input
                            type="number"
                            min="0"
                            max="2"
                            step="0.1"
                            value={temperature}
                            onChange={(e) => setTemperature(e.target.value)}
                          />
                        </div>

                        <div>
                          <label>Top P</label>
                          <input
                            type="number"
                            min="0"
                            max="1"
                            step="0.05"
                            value={topP}
                            onChange={(e) => setTopP(e.target.value)}
                          />
                        </div>

                        <div>
                          <label>Maximum tokens</label>
                          <input
                            type="number"
                            min="1"
                            value={maxTokens}
                            onChange={(e) => setMaxTokens(e.target.value)}
                          />
                        </div>

                        <div>
                          <label>Custom base URL (optional)</label>
                          <input
                            value={baseUrl}
                            onChange={(e) => setBaseUrl(e.target.value)}
                            placeholder={selectedProvider?.supports_base_url === false
                              ? 'Not supported by this provider'
                              : 'https://...'}
                            disabled={selectedProvider?.supports_base_url === false}
                          />
                        </div>
                      </div>

                      {/* CREDENTIALS */}

                      {providerNeedsKey && (
                        <div className="engine-credentials">
                          <div className="section-head">
                            <div><h3>API credentials</h3></div>
                            <span className="muted tiny">
                              Credentials are stored securely by the backend.
                            </span>
                          </div>

                          <label>Saved credential</label>
                          <div className="select-wrap">
                            <select
                              value={selectedCredentialId}
                              onChange={(e) => setSelectedCredentialId(e.target.value)}
                            >
                              <option value="">No credential selected</option>
                              {compatibleCredentials.map((credential) => (
                                <option
                                  key={credential.id}
                                  value={credential.id}
                                >
                                  {credential.label || credential.provider_id}
                                  {credential.secret_last_four
                                    ? ` · ending ${credential.secret_last_four}`
                                    : ''}
                                </option>
                              ))}
                            </select>
                          </div>

                          <div className="engine-form-grid">
                            <div>
                              <label>Credential label</label>
                              <input
                                value={credentialLabel}
                                onChange={(e) => setCredentialLabel(e.target.value)}
                                placeholder="My API key"
                              />
                            </div>

                            <div className="engine-key-field">
                              <label>New API key</label>
                              <div className="key-input">
                                <KeyRound size={14} />
                                <input
                                  type={showApiKey ? 'text' : 'password'}
                                  value={apiKey}
                                  onChange={(e) => setApiKey(e.target.value)}
                                  placeholder="Enter API key"
                                />
                                <button
                                  type="button"
                                  onClick={() => setShowApiKey((value) => !value)}
                                  title="Show or hide key"
                                >
                                  {showApiKey ? <X size={13} /> : <Info size={13} />}
                                </button>
                              </div>
                            </div>
                          </div>

                          <div className="row-end">
                            <button
                              className="primary"
                              onClick={saveEngineCredential}
                              disabled={engineBusy || !apiKey.trim() || !engineProvider}
                            >
                              {engineBusy ? <Loader2 className="spin" size={14} /> : <Plus size={14} />}
                              Save credential
                            </button>
                          </div>

                          {compatibleCredentials.map((credential) => (
                            <div className="integration-row" key={credential.id}>
                              <div className="integration-icon"><KeyRound size={15} /></div>
                              <div className="integration-info">
                                <b>{credential.label || credential.provider_id}</b>
                                <small>
                                  {credential.secret_last_four
                                    ? `Key ending ${credential.secret_last_four}`
                                    : credential.provider_id}
                                </small>
                              </div>

                              <button
                                className="secondary"
                                onClick={() => testEngineCredential(credential.id)}
                                disabled={engineBusy}
                              >
                                Test
                              </button>

                              <button
                                className="tiny-icon"
                                onClick={() => deleteEngineCredential(credential.id)}
                                disabled={engineBusy}
                                title="Delete credential"
                              >
                                <Trash2 size={14} />
                              </button>
                            </div>
                          ))}
                        </div>
                      )}

                      {!providerNeedsKey && engineProvider && (
                        <div className="engine-notice">
                          <Info size={15} />
                          <span>
                            This provider does not require an API key according to the provider catalogue.
                          </span>
                        </div>
                      )}

                      {/* PROFILE ACTIONS */}

                      <div className="engine-actions">
                        <button
                          className="secondary"
                          onClick={createEngineProfile}
                          disabled={engineBusy || !engineProvider || !engineModel}
                        >
                          {engineBusy ? <Loader2 className="spin" size={14} /> : <Plus size={14} />}
                          Create profile
                        </button>

                        <button
                          className="primary"
                          onClick={saveEngineConfiguration}
                          disabled={engineBusy}
                        >
                          {engineBusy ? <Loader2 className="spin" size={14} /> : <Check size={14} />}
                          Save engine configuration
                        </button>
                      </div>

                      {engineMode === 'shared' && (
                        <div className="engine-form-grid">
                          <div>
                            <label>Shared engine profile</label>
                            <div className="select-wrap">
                              <select
                                value={selectedSharedProfileId}
                                onChange={(e) => setSelectedSharedProfileId(e.target.value)}
                              >
                                <option value="">Choose saved profile</option>
                                {engineProfiles.map((profile) => (
                                  <option key={getProfileId(profile)} value={getProfileId(profile)}>
                                    {profile.name} · {profile.provider_id} / {profile.model_id}
                                  </option>
                                ))}
                              </select>
                            </div>
                          </div>
                        </div>
                      )}

                      {/* SAVED PROFILES */}

                      <div className="engine-profile-list">
                        <div className="row-between">
                          <b>Saved engine profiles</b>
                          <span className="muted tiny">{engineProfiles.length} profiles</span>
                        </div>

                        {engineProfiles.length ? engineProfiles.map((profile) => (
                          <div className="integration-row" key={getProfileId(profile)}>
                            <div className="integration-icon"><Cpu size={15} /></div>

                            <div className="integration-info">
                              <b>{profile.name || 'Engine profile'}</b>
                              <small>
                                {profile.provider_id} / {profile.model_id}
                                {' · '}
                                {profile.scope || 'project'}
                              </small>
                            </div>

                            <button
                              className="secondary"
                              onClick={() => testEngineProfile(getProfileId(profile))}
                              disabled={engineBusy}
                            >
                              Test
                            </button>

                            <button
                              className="tiny-icon"
                              onClick={() => deleteEngineProfile(getProfileId(profile))}
                              disabled={engineBusy}
                              title="Delete profile"
                            >
                              <Trash2 size={14} />
                            </button>
                          </div>
                        )) : (
                          <div className="empty-state">
                            No engine profiles have been created for this project yet.
                          </div>
                        )}
                      </div>

                      {/* INDIVIDUAL AGENT ASSIGNMENTS */}

                      {engineMode === 'individual' && (
                        <div className="agent-assignment-list">
                          <div className="row-between">
                            <b>Agent engine assignments</b>
                            <span className="muted tiny">
                              {selectedAgents.length} selected agents
                            </span>
                          </div>

                          {resolvedAgents
                            .filter((agent) => selectedAgents.includes(itemId(agent)))
                            .map((agent) => {
                              const id = String(itemId(agent));

                              return (
                                <div className="agent-assignment-row" key={id}>
                                  <div>
                                    <b>{agent.name || id}</b>
                                    <small>{agent.description || 'Selected agent'}</small>
                                  </div>

                                  <div className="select-wrap">
                                    <select
                                      value={assignedModels[id] || ''}
                                      onChange={(e) => setAssignedModels((current) => ({
                                        ...current,
                                        [id]: e.target.value,
                                      }))}
                                    >
                                      <option value="">Choose engine profile</option>
                                      {engineProfiles.map((profile) => (
                                        <option
                                          key={getProfileId(profile)}
                                          value={getProfileId(profile)}
                                        >
                                          {profile.name} · {profile.provider_id} / {profile.model_id}
                                        </option>
                                      ))}
                                    </select>
                                  </div>
                                </div>
                              );
                            })}

                          {selectedAgents.length === 0 && (
                            <div className="empty-state">
                              Select agents first to assign engine profiles.
                            </div>
                          )}

                          <div className="row-end">
                            <button
                              className="primary"
                              onClick={saveEngineConfiguration}
                              disabled={engineBusy || selectedAgents.length === 0}
                            >
                              <Check size={14} />Save agent assignments
                            </button>
                          </div>
                        </div>
                      )}

                      {engineConfig && (
                        <div className="engine-notice">
                          <CheckCircle2 size={15} />
                          <span>
                            Current configuration: {displayStatus(engineConfig.mode || engineMode)}
                            {' · '}
                            Version {engineConfig.version ?? '—'}
                          </span>
                        </div>
                      )}

                      {engineTestResult && (
                        <div className="validation-box">
                          {engineTestResult.success === false || engineTestResult.ok === false
                            ? <AlertCircle size={17} />
                            : <CheckCircle2 size={17} />}

                          <div>
                            <b>
                              {engineTestResult.success === false || engineTestResult.ok === false
                                ? 'Connection test reported a problem'
                                : 'Connection test response received'}
                            </b>
                            <p>
                              {engineTestResult.message ||
                                engineTestResult.detail ||
                                JSON.stringify(engineTestResult)}
                            </p>
                          </div>
                        </div>
                      )}

                      <div className="row-end">
                        <button
                          className="secondary"
                          onClick={() => loadEngine(project.id)}
                          disabled={engineBusy}
                        >
                          <RefreshCw size={14} />Refresh engine data
                        </button>
                      </div>
                    </fieldset>
                  </section>
                )}

                {/* SETUP PROGRESS */}

                {step === 4 && (
                  <section id="setup" className="config-section">
                    <div className="section-head">
                      <div><span className="step">05</span><h2>Setup progress</h2></div>
                      <button
                        className="secondary"
                        onClick={() => loadIntegrations(project.id)}
                      >
                        <RefreshCw size={14} />Refresh
                      </button>
                    </div>

                    <div className="panel setup-panel">
                      <div className="setup-progress-grid">
                        <div className="setup-stat">
                          <CheckCircle2 size={16} /><b>{setupCounts.installed}</b><span>Installed</span>
                        </div>
                        <div className="setup-stat">
                          <Clock3 size={16} /><b>{setupCounts.pending}</b><span>Pending</span>
                        </div>
                        <div className="setup-stat">
                          <AlertCircle size={16} /><b>{setupCounts.conflicting}</b><span>Conflicting</span>
                        </div>
                        <div className="setup-stat">
                          <XCircle size={16} /><b>{setupCounts.failed}</b><span>Failed</span>
                        </div>
                      </div>

                      <div className="setup-progress-track">
                        <span style={{
                          width: `${integrations.length
                            ? (setupCounts.installed / integrations.length) * 100
                            : 0}%`,
                        }} />
                      </div>

                      <div className="row-between setup-list-heading">
                        <b>Integrations</b>
                        <span className="muted tiny">{integrations.length} detected</span>
                      </div>

                      {integrations.length ? integrations.map((item, index) => {
                        const state = statusOf(item);

                        const stateClass =
                          ['installed', 'complete', 'completed', 'active'].includes(state)
                            ? 'success'
                            : ['conflict', 'conflicting', 'blocked'].includes(state)
                              ? 'warning'
                              : ['failed', 'error'].includes(state)
                                ? 'danger'
                                : 'pending';

                        return (
                          <div
                            className="integration-row"
                            key={item.id || item.path || index}
                          >
                            <div className="integration-icon"><FileCode2 size={15} /></div>

                            <div className="integration-info">
                              <b>{item.name || item.display_name || item.path || 'Integration'}</b>
                              <small>
                                {item.description || item.source_path || item.path || 'Toolkit integration'}
                              </small>
                            </div>

                            <span className={`integration-status ${stateClass}`}>
                              {displayStatus(state)}
                            </span>
                          </div>
                        );
                      }) : (
                        <div className="empty-state">
                          No integration inventory has been returned. Refresh after selecting agents and skills.
                        </div>
                      )}

                      <div className="setup-actions">
                        <button
                          className="secondary"
                          onClick={detectConflicts}
                          disabled={busy}
                        >
                          <ShieldCheck size={14} />Detect conflicts
                        </button>

                        <button
                          className="primary"
                          onClick={installPending}
                          disabled={busy || setupCounts.pending === 0}
                        >
                          <BookOpen size={14} />Install pending
                        </button>
                      </div>

                      <div className="setup-disabled-row">
                        <div>
                          <Terminal size={15} />
                          <span>
                            <b>Generate runtime configuration</b>
                            <small>Requires backend generation endpoint</small>
                          </span>
                        </div>
                        <button className="secondary" disabled>Generate</button>
                      </div>

                      <div className="setup-disabled-row">
                        <div>
                          <BookOpen size={15} />
                          <span>
                            <b>Generate project documentation</b>
                            <small>Requires backend documentation endpoint</small>
                          </span>
                        </div>
                        <button className="secondary" disabled>Generate</button>
                      </div>
                    </div>
                  </section>
                )}

                {/* REVIEW */}

                {step === 5 && (
                  <section id="review" className="config-section">
                    <div className="section-head">
                      <div><span className="step">06</span><h2>Review configuration</h2></div>
                      <button
                        className="secondary"
                        onClick={validateProject}
                        disabled={busy}
                      >
                        <RefreshCw size={14} />Validate
                      </button>
                    </div>

                    <div className="panel review-panel">
                      <div className="review-summary">
                        <div className={`review-state ${validationOk ? 'valid' : validation ? 'attention' : ''}`}>
                          {validationOk
                            ? <CheckCircle2 size={19} />
                            : <CircleAlert size={19} />}

                          <div>
                            <b>
                              {validationOk
                                ? 'Configuration looks good'
                                : validation
                                  ? 'Review required'
                                  : 'Validation not run'}
                            </b>
                            <small>
                              {validationOk
                                ? 'No blocking issues were reported.'
                                : 'Run validation to identify missing requirements and conflicts.'}
                            </small>
                          </div>
                        </div>
                      </div>

                      <div className="review-metrics">
                        <div><span>Project</span><b>{project.name || project.repo_full_name}</b></div>
                        <div><span>Selected agents</span><b>{selectedAgents.length}</b></div>
                        <div><span>Selected skills</span><b>{selectedSkills.length}</b></div>
                        <div>
                          <span>Configuration version</span>
                          <b>{validation?.configuration_version ?? validation?.version ?? '—'}</b>
                        </div>
                      </div>

                      {!!validationErrors.length && (
                        <div className="review-findings">
                          <h3>
                            <XCircle size={15} />
                            Missing requirements / errors ({validationErrors.length})
                          </h3>

                          {validationErrors.map((item, index) => (
                            <div className="finding-row error" key={index}>
                              {typeof item === 'string'
                                ? item
                                : item.message || item.detail || JSON.stringify(item)}
                            </div>
                          ))}
                        </div>
                      )}

                      {!!validationWarnings.length && (
                        <div className="review-findings">
                          <h3>
                            <AlertCircle size={15} />
                            Warnings ({validationWarnings.length})
                          </h3>

                          {validationWarnings.map((item, index) => (
                            <div className="finding-row warning" key={index}>
                              {typeof item === 'string'
                                ? item
                                : item.message || item.detail || JSON.stringify(item)}
                            </div>
                          ))}
                        </div>
                      )}

                      {validation && !validationErrors.length && !validationWarnings.length && (
                        <div className="validation-box">
                          <ShieldCheck size={17} />
                          <div>
                            <b>Validation response received</b>
                            <p>
                              {validationOk
                                ? 'The backend reports this configuration as valid.'
                                : 'The backend did not report structured errors or warnings. Review the status above.'}
                            </p>
                          </div>
                        </div>
                      )}

                      <div className="row-end">
                        <button className="primary" onClick={openEditor}>
                          <Code2 size={15} />Open in VS Code
                        </button>
                      </div>
                    </div>
                  </section>
                )}

                {/* STEP NAVIGATION */}

                <nav className="step-nav" aria-label="Setup steps">
                  {step > 0 && (
                    <button
                      type="button"
                      className="secondary"
                      onClick={() => setStep(step - 1)}
                    >
                      <ArrowLeft size={15} />Back
                    </button>
                  )}

                  <span className="step-hint" aria-live="polite">
                    {currentStep.hint}
                  </span>

                  {step < SECTIONS.length - 1 && (
                    <button
                      type="button"
                      className="primary"
                      disabled={!currentStep.done}
                      onClick={() => setStep(step + 1)}
                    >
                      {currentStep.nextLabel || 'Next'}
                      {!currentStep.nextLabel && <ArrowRight size={15} />}
                    </button>
                  )}
                </nav>
              </div>

            </div>
          )}
        </main>
      </div>

      {/* CLONE MODAL */}

      {modal === 'clone' && (
        <div
          className="overlay"
          onMouseDown={(event) => event.target === event.currentTarget && setModal('')}
        >
          <div className="dialog clone-dialog">
            <div className="dialog-head">
              <div>
                <div className="eyebrow">GITHUB</div>
                <h2>Clone repository</h2>
              </div>
              <button className="icon-btn" onClick={() => setModal('')}>
                <X size={17} />
              </button>
            </div>

            {!github?.connected && !github?.login && !github?.username ? (
              <div className="connect-prompt">
                <Github size={28} />
                <b>Connect your GitHub account</b>
                <p>Authorize access to browse and clone your repositories.</p>
                <button className="primary" onClick={connectGithub}>
                  Connect GitHub
                </button>
              </div>
            ) : (
              <div className="clone-body">
                <div className="repo-column">
                  <div className="searchbox">
                    <Search size={14} />
                    <input
                      placeholder="Search repositories"
                      value={repoQuery}
                      onChange={(e) => setRepoQuery(e.target.value)}
                    />
                    <button className="tiny-icon" onClick={openClone}>
                      <RefreshCw size={13} />
                    </button>
                  </div>

                  <div className="repo-list">
                    {repos
                      .filter((item) =>
                        (item.full_name || item.name || '')
                          .toLowerCase()
                          .includes(repoQuery.toLowerCase()),
                      )
                      .map((item) => (
                        <button
                          key={item.id || item.full_name}
                          className={`repo-item ${repo?.id === item.id ? 'selected' : ''}`}
                          onClick={() => {
                            setRepo(item);
                            setFolder(
                              (item.name || item.full_name?.split('/').pop() || '')
                                .replace(/[^a-zA-Z0-9._-]/g, ''),
                            );
                          }}
                        >
                          <Github size={15} />
                          <div>
                            <b>{item.full_name || item.name}</b>
                            <small>
                              {item.language || 'Repository'} · {item.private ? 'Private' : 'Public'}
                            </small>
                          </div>
                        </button>
                      ))}

                    {repos.length === 0 && (
                      <div className="empty-state">No repositories returned by the API.</div>
                    )}
                  </div>
                </div>

                <div className="repo-detail">
                  {repo ? (
                    <>
                      <div className="repo-selected">
                        <Github size={20} />
                        <div>
                          <b>{repo.full_name || repo.name}</b>
                          <small>{repo.description || 'No description provided.'}</small>
                        </div>
                      </div>

                      <label>Clone to</label>
                      <input
                        value={destination}
                        onChange={(e) => setDestination(e.target.value)}
                        placeholder="C:\Users\you\Projects"
                      />

                      <label>Folder name</label>
                      <input
                        value={folder}
                        onChange={(e) => setFolder(e.target.value)}
                        placeholder="repository-name"
                      />

                      <div className="path-preview">
                        <Folder size={14} />
                        {destination || 'Choose destination'}\{folder || 'folder-name'}
                      </div>

                      <div className="clone-options">
                        <label>
                          <input
                            type="checkbox"
                            checked={cloneAutoOpen}
                            onChange={(e) => setCloneAutoOpen(e.target.checked)}
                          />
                          Open project configuration when cloning completes
                        </label>
                      </div>

                      <div className="clone-note">
                        After the backend confirms cloning, the workspace will locate the new project and open its configuration.
                      </div>

                      <button
                        className="primary full"
                        disabled={busy || !destination.trim() || !folder.trim()}
                        onClick={startClone}
                      >
                        {busy
                          ? <Loader2 className="spin" size={15} />
                          : <ArrowDownToLine size={15} />}
                        Clone & configure
                      </button>
                    </>
                  ) : (
                    <div className="select-repo">
                      Select a repository to configure its clone destination.
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* SKILL PREVIEW MODAL */}

      {modal === 'skill-preview' && skillPreview && (
        <div
          className="overlay"
          onMouseDown={(event) => event.target === event.currentTarget && setModal('')}
        >
          <div className="dialog skill-dialog">
            <div className="dialog-head">
              <div>
                <div className="eyebrow">SKILL PREVIEW</div>
                <h2>{skillPreview.name || skillPreview.title || skillPreview.id}</h2>
              </div>
              <button className="icon-btn" onClick={() => setModal('')}>
                <X size={17} />
              </button>
            </div>

            <p className="muted">
              {skillPreview.description || 'No description is available for this skill.'}
            </p>

            <div className="skill-detail-meta">
              <span>{skillPreview.domain || skillPreview.category || 'General domain'}</span>
              <span>{skillPreview.id}</span>
            </div>

            {skillPreview.content || skillPreview.instructions ? (
              <pre className="skill-content-preview">
                {skillPreview.content || skillPreview.instructions}
              </pre>
            ) : (
              <div className="engine-notice">
                <Info size={15} />
                Full skill content is not included in the catalogue response.
              </div>
            )}

            <div className="row-end">
              <button
                className="primary"
                onClick={() => {
                  saveSelection(
                    'skills',
                    toggle(selectedSkills, itemId(skillPreview)),
                  );
                  setModal('');
                }}
              >
                {selectedSkills.includes(itemId(skillPreview))
                  ? 'Remove skill'
                  : 'Select skill'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* SETTINGS MODAL */}

      {modal === 'settings' && (
        <div
          className="overlay"
          onMouseDown={(event) => event.target === event.currentTarget && setModal('')}
        >
          <div className="dialog settings-dialog">
            <div className="dialog-head">
              <div>
                <div className="eyebrow">WORKSPACE</div>
                <h2>Settings</h2>
              </div>
              <button className="icon-btn" onClick={() => setModal('')}>
                <X size={17} />
              </button>
            </div>

            <div className="settings-section">
              <h3><Github size={16} />GitHub connection</h3>
              <p>{github?.login || github?.username || 'Not connected'}</p>

              <div className="row-end">
                <button
                  className="secondary"
                  onClick={async () => {
                    try {
                      await get('/api/github/test-connection');
                      flash('GitHub connection successful');
                    } catch (err) {
                      fail(err);
                    }
                  }}
                >
                  Test connection
                </button>

                <button className="secondary" onClick={connectGithub}>
                  Connect / reconnect
                </button>

                <button
                  className="danger-button"
                  onClick={async () => {
                    try {
                      await del('/api/github/connection');
                      setGithub(null);
                      flash('GitHub disconnected');
                    } catch (err) {
                      fail(err);
                    }
                  }}
                >
                  Disconnect
                </button>
              </div>
            </div>

            <div className="settings-section">
              <h3><BookOpen size={16} />Toolkit library</h3>
              <p>
                {settings?.library?.toolkit_name ||
                  library?.toolkit_name ||
                  'personal-agent-toolkit'}
              </p>

              <div className="settings-meta">
                {settings?.library?.current_commit ||
                  library?.current_commit ||
                  'Commit unavailable'}
                {' · '}
                {settings?.library?.last_sync_at || library?.last_sync_at || 'Not synced'}
              </div>

              <div className="row-end">
                <button
                  className="secondary"
                  onClick={syncLibrary}
                  disabled={busy}
                >
                  {busy
                    ? <Loader2 className="spin" size={14} />
                    : <RefreshCw size={14} />}
                  Sync library
                </button>

                <button
                  className="secondary"
                  onClick={async () => {
                    try {
                      await post('/api/library/initialize', {});
                      await loadCatalog();
                      flash('Library initialized');
                    } catch (err) {
                      fail(err);
                    }
                  }}
                >
                  Initialize
                </button>
              </div>
            </div>

            <div className="settings-section">
              <h3><Activity size={16} />Catalog diagnostics</h3>
              <p>
                Agents: {agents.length} · Skills: {skills.length} · Domains: {availableDomains.length}
              </p>
              <pre className="diagnostics">
                {JSON.stringify(
                  settings?.diagnostics ||
                    'Diagnostics load from the catalog diagnostics endpoint.',
                  null,
                  2,
                )}
              </pre>
            </div>

            <div className="settings-section">
              <h3><SlidersHorizontal size={16} />Toolkit location</h3>
              <p>
                {typeof settings?.location === 'string'
                  ? settings.location
                  : JSON.stringify(settings?.location || 'Default platform location')}
              </p>

              <div className="row-end">
                <button className="secondary" disabled>Change location</button>

                <button
                  className="secondary"
                  onClick={async () => {
                    try {
                      await post('/api/settings/toolkit-location/reset', {});
                      flash('Toolkit location reset');
                    } catch (err) {
                      fail(err);
                    }
                  }}
                >
                  Reset
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* CONFLICTS MODAL */}

      {modal === 'conflicts' && (
        <div
          className="overlay"
          onMouseDown={(event) => event.target === event.currentTarget && setModal('')}
        >
          <div className="dialog">
            <div className="dialog-head">
              <h2>Integration conflicts</h2>
              <button className="icon-btn" onClick={() => setModal('')}>
                <X size={17} />
              </button>
            </div>

            <pre className="diagnostics">
              {JSON.stringify(
                settings?.conflicts || 'No conflict details returned.',
                null,
                2,
              )}
            </pre>
          </div>
        </div>
      )}

      {/* NOTIFICATIONS */}

      {error && (
        <div className="toast error-toast">
          <AlertCircle size={15} />
          <span>{error}</span>
          <button onClick={() => setError('')}>
            <X size={14} />
          </button>
        </div>
      )}

      {notice && (
        <div className="toast">
          <Check size={15} />
          <span>{notice}</span>
        </div>
      )}
    </div>
  );
}

export default App;
