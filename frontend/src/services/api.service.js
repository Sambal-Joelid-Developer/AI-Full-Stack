const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:9000/api/v1';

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

export async function fetchStores() {
    const response = await fetch(`${API_BASE_URL}/stores`);
    const data = await response.json();
    return data.data || [];
}