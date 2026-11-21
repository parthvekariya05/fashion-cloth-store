// localStorage can be blocked (private mode), so every call is guarded
const RECENT_KEY = 'fcs_recent_searches';

export function readRecentSearches() {
  try {
    const list = JSON.parse(localStorage.getItem(RECENT_KEY) || '[]');
    return Array.isArray(list) ? list.slice(0, 5) : [];
  } catch {
    return [];
  }
}

export function saveRecentSearch(term) {
  try {
    const next = [term, ...readRecentSearches().filter((t) => t !== term)].slice(0, 5);
    localStorage.setItem(RECENT_KEY, JSON.stringify(next));
  } catch {
    // ignore
  }
}

export function clearRecentSearches() {
  try {
    localStorage.removeItem(RECENT_KEY);
  } catch {
    // ignore
  }
}
