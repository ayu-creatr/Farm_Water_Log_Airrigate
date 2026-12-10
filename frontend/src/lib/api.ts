export type FarmInput = {
    name: string;
    owner_name: string;
    area_hectares: number;
    crop: string;
    irrigation_type: 'flood' | 'drip' | 'sprinkler';
    automation_installed_on: string;
};
export type Farm = FarmInput & {
    id: number;
};
export type Reading = {
    id: number;
    farm_id: number;
    reading_date: string;
    volume_m3: number;
    source: 'manual' | 'csv';
    is_flagged: boolean;
    flag_reason: string | null;
};
export type Summary = {
    status: 'ok' | 'insufficient_data';
    baseline_count: number;
    post_count: number;
    baseline_daily?: number;
    post_daily?: number;
    reduction_percent?: number;
    water_saved_m3?: number;
    credits?: number;
};
export type UploadReport = {
    saved: number;
    flagged: number;
    rejected: {
        row: number;
        reason: string;
    }[];
};
const base = import.meta.env.VITE_API_URL ?? '/api';
async function request<T>(path: string, init?: RequestInit): Promise<T> {
    let response: Response;
    try {
        response = await fetch(`${base}${path}`, { ...init, headers: init?.body instanceof FormData ? init.headers : { 'Content-Type': 'application/json', ...init?.headers } });
    }
    catch {
        throw new Error('Cannot reach the server. Check that the backend is running and try again.');
    }
    if (response.status === 204) return undefined as T;
    const data = await response.json().catch(() => null);
    if (!response.ok) {
        const detail = data?.detail;
        throw new Error(typeof detail === 'string' ? detail : Array.isArray(detail) ? detail.map((item: {
            loc: (string | number)[];
            msg: string;
        }) => `${item.loc.slice(1).join(' ')}: ${item.msg}`).join('; ') : `Request failed (${response.status})`);
    }
    if (data === null)
        throw new Error('The server returned an unexpected response.');
    return data as T;
}
const json = (method: string, body: unknown): RequestInit => ({ method, body: JSON.stringify(body) });
export const api = { deleteFarm: (id: string) => request<void>(`/farms/${id}`, { method: 'DELETE' }), farms: (crop = '') => request<Farm[]>(`/farms${crop ? `?crop=${encodeURIComponent(crop)}` : ''}`), farm: (id: string) => request<Farm>(`/farms/${id}`), createFarm: (data: FarmInput) => request<Farm>('/farms', json('POST', data)), updateFarm: (id: string, data: FarmInput) => request<Farm>(`/farms/${id}`, json('PATCH', data)), readings: (id: string, from = '', to = '') => { const params = new URLSearchParams(); if (from)
        params.set('from', from); if (to)
        params.set('to', to); return request<Reading[]>(`/farms/${id}/readings?${params}`); }, summary: (id: string) => request<Summary>(`/farms/${id}/summary`), addReading: (id: string, data: {
        reading_date: string;
        volume_m3: number;
    }) => request<Reading>(`/farms/${id}/readings`, json('POST', data)), upload: (id: string, file: File) => { const body = new FormData(); body.append('file', file); return request<UploadReport>(`/farms/${id}/readings/upload`, { method: 'POST', body }); }, exportUrl: (id: string) => `${base}/farms/${id}/export` };
