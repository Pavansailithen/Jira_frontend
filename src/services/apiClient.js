import axios from 'axios';

// In production (Vercel), VITE_API_URL = https://jira-backend-hs0z.onrender.com
// In local dev, falls back to '' so Vite proxy handles routing
const BASE_URL = import.meta.env.VITE_API_URL || '';

const api = axios.create({
    baseURL: BASE_URL,
    headers: {
        'Content-Type': 'application/json',
    },
});

// --------------------------------------------------
// REQUEST INTERCEPTOR (JWT)
// --------------------------------------------------
api.interceptors.request.use(
    (config) => {
        const token = localStorage.getItem('token');
        if (token) {
            config.headers.Authorization = `Bearer ${token}`;
        }
        console.log(
            `[API Request] ${config.method.toUpperCase()} ${config.url}`,
            config.headers.Authorization ? 'Token present' : 'No token'
        );
        return config;
    },
    (error) => Promise.reject(error)
);

// --------------------------------------------------
// RESPONSE INTERCEPTOR (ERROR HANDLING)
// --------------------------------------------------
api.interceptors.response.use(
    (response) => response,
    (error) => {
        console.error('API Error:', error.response?.data || error.message);

        if (error.response?.status === 401) {
            localStorage.removeItem('token');
            // Broadcast event for AuthContext to handle logout
            window.dispatchEvent(new CustomEvent('auth-unauthorized'));
        }

        if (error.response?.status === 403) {
            const message = error.response?.data?.detail;
            const displayMessage =
                typeof message === 'string'
                    ? message
                    : 'Permission Denied: You do not have access to perform this action.';

            window.dispatchEvent(
                new CustomEvent('api-forbidden', { detail: displayMessage })
            );
        }

        return Promise.reject(error);
    }
);

export default api;