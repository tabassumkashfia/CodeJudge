
const API_BASE = 'http://localhost:5245/api';

/**
 * Core fetch wrapper — handles auth headers, JSON parse, errors
 */
async function apiFetch(endpoint, options = {}) {
  const token = localStorage.getItem('token');

  const headers = {
    'Content-Type': 'application/json',
    ...(token ? { 'Authorization': `Bearer ${token}` } : {}),
    ...(options.headers || {})
  };

  const config = {
    ...options,
    headers
  };

  try {
    const response = await fetch(`${API_BASE}${endpoint}`, config);

    // Handle 401 globally — token expired or invalid
    if (response.status === 401) {
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      window.location.href = '/login.html';
      return null;
    }

    const contentType = response.headers.get('content-type');
    let data;

    if (contentType && contentType.includes('application/json')) {
      data = await response.json();
    } else {
      data = await response.text();
    }

    if (!response.ok) {
      const message = typeof data === 'string' ? data
        : data?.message || data?.title || `Error ${response.status}`;
      throw new ApiError(message, response.status, data);
    }

    return data;

  } catch (err) {
    if (err instanceof ApiError) throw err;
    throw new ApiError(err.message || 'Network error', 0);
  }
}

class ApiError extends Error {
  constructor(message, status, data) {
    super(message);
    this.status = status;
    this.data = data;
  }
}

/* AUTH endpoints
   */
const AuthAPI = {
  login: (dto) =>
    apiFetch('/auth/login', { method: 'POST', body: JSON.stringify(dto) }),

  register: (dto) =>
    apiFetch('/auth/register', { method: 'POST', body: JSON.stringify(dto) }),
};

/* 
   TOPICS endpoints
*/
const TopicsAPI = {
  getAll: () => apiFetch('/topics'),

  getProblemsByTopic: (topicId) =>
    apiFetch(`/topics/${topicId}/problems`),
};

/* 
   PROBLEMS endpoints
 */
const ProblemsAPI = {
  getAll: () => apiFetch('/problems'),

  getBySlug: (slug) => apiFetch(`/problems/${slug}`),

  getSolved: () => apiFetch('/problems/solved'),

  markSolved: (id) =>
    apiFetch(`/problems/${id}/solve`, { method: 'POST' }),

  create: (dto) =>
    apiFetch('/problems', { method: 'POST', body: JSON.stringify(dto) }),

  delete: (id) =>
    apiFetch(`/problems/${id}`, { method: 'DELETE' }),
};

/*
   SUBMISSIONS endpoints
*/
const SubmissionsAPI = {
  getAll: () => apiFetch('/submission'),

  getById: (id) => apiFetch(`/submission/${id}`),

  getByProblem: (problemId) =>
    apiFetch(`/submission/problem/${problemId}`),

  submit: (dto) =>
    apiFetch('/submission', { method: 'POST', body: JSON.stringify(dto) }),
};

/* =========================================================
   JUDGE0 endpoints (run + submit via judge0 controller)
   ========================================================= */
const Judge0API = {
  runCode: (dto) =>
    apiFetch('/judge0/run', { method: 'POST', body: JSON.stringify(dto) }),

  submitCode: (dto) =>
    apiFetch('/judge0/submit', { method: 'POST', body: JSON.stringify(dto) }),
};

/* =========================================================
   HINTS endpoint
   ========================================================= */
const HintsAPI = {
  getByProblem: (problemId) =>
    apiFetch(`/hint/problem/${problemId}`),
};

/* =========================================================
   TEST CASES endpoint
   ========================================================= */
const TestCasesAPI = {
  getByProblem: (problemId) =>
    apiFetch(`/problems/${problemId}/testcases`),
};

export {
  AuthAPI,
  TopicsAPI,
  ProblemsAPI,
  SubmissionsAPI,
  Judge0API,
  HintsAPI,
  TestCasesAPI,
  ApiError
};


export { apiFetch };
