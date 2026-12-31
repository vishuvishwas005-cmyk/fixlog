// All calls to the server live here, so components never use fetch directly.
async function request(path, options = {}) {
  let response;
  try {
    response = await fetch(`/api${path}`, {
      ...options,
      headers: { 'Content-Type': 'application/json' },
    });
  } catch {
    throw new Error('Cannot reach the server. Check that it is running.');
  }

  if (response.status === 204) return null;

  // If the server is off, the answer is not JSON.
  const data = await response.json().catch(() => null);

  if (!response.ok || data === null) {
    const error = new Error(data?.message || 'Cannot reach the server. Check that it is running.');
    error.fields = data?.errors || {};
    throw error;
  }
  return data;
}

// filters can have search, status and severity. With no filters, all bugs come back.
export const getBugs = (filters = {}) => request(`/bugs?${new URLSearchParams(filters)}`);

export const getSimilarBugs = (title) =>
  request(`/bugs/similar?title=${encodeURIComponent(title)}`);

export const getStats = () => request('/stats');

export const createBug = (bug) =>
  request('/bugs', { method: 'POST', body: JSON.stringify(bug) });

export const updateBug = (id, bug) =>
  request(`/bugs/${id}`, { method: 'PUT', body: JSON.stringify(bug) });

export const deleteBug = (id) => request(`/bugs/${id}`, { method: 'DELETE' });
