import axios from 'axios';
import { startApiLoading, stopApiLoading } from './apiLoading';

// Auth token now lives in an httpOnly cookie set by the backend.
// Remove any legacy token stored by older versions of the app.
try {
    localStorage.removeItem('token');
} catch {
    // ignore storage errors
}

const apiClient = axios.create({
    baseURL: import.meta.env.VITE_API_URL || 'http://localhost:3001/api',
    timeout: 30000, // 30 seconds timeout
    withCredentials: true, // send/receive the auth cookie
    headers: {
        'Content-Type': 'application/json',
        'Accept': 'application/json',
    }
});

apiClient.interceptors.request.use(
    config => {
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
            if (window.location.pathname !== '/login') {
                window.location.replace('/login');
            }
        }
        return Promise.reject(error);
    }
)

export { apiClient };
