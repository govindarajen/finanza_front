import axios from 'axios';
import { startApiLoading, stopApiLoading } from './apiLoading';
import { getAuthToken, setAuthToken, clearAuthToken } from './authToken';

// Session token lives in cookies (first-party JS cookie + backend httpOnly
// cookie), never in localStorage. Remove any legacy token from old versions.
try {
    localStorage.removeItem('token');
} catch {
    // ignore storage errors
}

const apiClient = axios.create({
    baseURL: import.meta.env.VITE_API_URL || 'http://localhost:3001/api',
    timeout: 30000, // 30 seconds timeout
    withCredentials: true, // send/receive the backend auth cookie when allowed
    headers: {
        'Content-Type': 'application/json',
        'Accept': 'application/json',
    }
});

apiClient.interceptors.request.use(
    config => {
        const token = getAuthToken();
        if (token) {
            config.headers = config.headers || {};
            config.headers.Authorization = `Bearer ${token}`;
        }
        config.__apiLoadingTracked = true;
        startApiLoading();
        return config;
    },
    error => {
        return Promise.reject(error);
    }
);

function releaseApiLoading(config) {
    if (config?.__apiLoadingTracked) {
        config.__apiLoadingTracked = false;
        stopApiLoading();
    }
}

apiClient.interceptors.response.use(
    response => {
        releaseApiLoading(response.config);
        const url = response.config?.url || '';
        // Keep the cookie in sync with the sliding token returned by the API.
        // Admin-created users via /users/register must not replace the admin's token.
        if (response?.data?.token && !/\/users\/register\b/.test(url)) {
            setAuthToken(response.data.token);
        }
        return response;
    },
    error => {
        releaseApiLoading(error.config);
        const url = error.config?.url || '';
        const isAuthEndpoint = /\/users\/(login|register|forgot-password|reset-password|logout)\b/.test(url);
        if (error.response && error.response.status === 401 && !isAuthEndpoint) {
            // Session expired or cookie missing/invalid: clear persisted app
            // state and send the user back to the login page.
            localStorage.removeItem('token');
            localStorage.removeItem('persist:root');
            clearAuthToken();
            if (window.location.pathname !== '/login') {
                window.location.replace('/login');
            }
        }
        return Promise.reject(error);
    }
)

export { apiClient };
