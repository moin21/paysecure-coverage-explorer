const BASE = '/api';

export async function fetchCountries(filters = {}) {
  const params = new URLSearchParams();
  if (filters.regions?.length) {
    filters.regions.forEach((r) => params.append('region', r));
  }
  if (filters.methods?.length) {
    filters.methods.forEach((m) => params.append('method', m));
  }
  if (filters.status && filters.status !== 'Both') {
    params.set('status', filters.status);
  }
  const res = await fetch(`${BASE}/coverage/countries?${params}`);
  if (!res.ok) throw new Error('Failed to fetch countries');
  return res.json();
}

export async function fetchCountryDetail(countryCode) {
  const res = await fetch(`${BASE}/coverage/${countryCode}`);
  if (!res.ok) throw new Error('Failed to fetch country detail');
  return res.json();
}

export async function fetchGroupedCoverage() {
  const res = await fetch(`${BASE}/coverage/grouped`);
  if (!res.ok) throw new Error('Failed to fetch grouped coverage');
  return res.json();
}

export async function fetchMethods() {
  const res = await fetch(`${BASE}/coverage/methods`);
  if (!res.ok) throw new Error('Failed to fetch methods');
  return res.json();
}

export async function fetchRegions() {
  const res = await fetch(`${BASE}/coverage/regions`);
  if (!res.ok) throw new Error('Failed to fetch regions');
  return res.json();
}

export async function submitInquiry(data) {
  const res = await fetch(`${BASE}/inquiry`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  const result = await res.json();
  if (!res.ok) throw result;
  return result;
}
