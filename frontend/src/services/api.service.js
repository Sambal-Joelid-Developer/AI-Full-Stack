const API_BASE_URL = import.meta.env.VITE_API_URL || '/api/v1';

// Tanpa store, server memakai cabang pertama yang tampil di website dan mengembalikan ID-nya.
export async function fetchMenu({ signal, store } = {}) {
    const query = store ? `?store=${encodeURIComponent(store)}` : '';
    const response = await fetch(`${API_BASE_URL}/menu${query}`, { signal });
    if (!response.ok) throw new Error('Gagal memuat menu.');
    const data = await response.json();
    if (!Array.isArray(data.data)) throw new Error('Gagal memuat menu.');
    return { items: data.data, store: data.store ?? store ?? '' };
}

export async function loginUser(payload) {
    const response = await fetch(`${API_BASE_URL}/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
    });

    const data = await response.json();
    if (!response.ok) throw new Error(data.message || 'Failed to login');
    return data;
}

export async function registerUser(payload) {
    const response = await fetch(`${API_BASE_URL}/auth/register`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
    });

    const data = await response.json();
    if (!response.ok) {
        const err = new Error(data.message || 'Failed to register');
        err.fieldErrors = data.errors || {};
        throw err;
    }
    return data;
}

export async function fetchStores({ signal } = {}) {
    const response = await fetch(`${API_BASE_URL}/stores`, { signal });
    if (!response.ok) throw new Error('Gagal memuat daftar cabang.');
    const data = await response.json();
    if (!Array.isArray(data.data)) throw new Error('Gagal memuat daftar cabang.');
    return data.data;
}
