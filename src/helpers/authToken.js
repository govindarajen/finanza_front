const COOKIE_NAME = 'auth_token';
const DEFAULT_MAX_AGE = 24 * 60 * 60; // 1 day, in seconds

function isSecureContext() {
    return typeof window !== 'undefined' && window.location.protocol === 'https:';
}

function tokenMaxAgeSeconds(token) {
    try {
        const payloadPart = String(token).split('.')[1];
        if (!payloadPart) return DEFAULT_MAX_AGE;
        const base64 = payloadPart.replace(/-/g, '+').replace(/_/g, '/');
        const padded = base64 + '='.repeat((4 - (base64.length % 4)) % 4);
        const payload = JSON.parse(atob(padded));
        if (payload?.exp) {
            return Math.max(0, Number(payload.exp) - Math.floor(Date.now() / 1000));
        }
    } catch {
        // fall through to default
    }
    return DEFAULT_MAX_AGE;
}

/**
 * First-party cookie holding the session token for the frontend origin.
 * Mobile browsers often block third-party cookies, so this cookie is read
 * by JS and sent as an Authorization Bearer header to the API.
 */
export function getAuthToken() {
    if (typeof document === 'undefined') return '';
    const prefix = `${COOKIE_NAME}=`;
    const entry = document.cookie
        .split('; ')
        .find((row) => row.startsWith(prefix));
    if (!entry) return '';
    try {
        return decodeURIComponent(entry.slice(prefix.length));
    } catch {
        return '';
    }
}

export function setAuthToken(token) {
    if (typeof document === 'undefined' || !token) return;
    const maxAge = tokenMaxAgeSeconds(token);
    const parts = [
        `${COOKIE_NAME}=${encodeURIComponent(token)}`,
        'Path=/',
        `Max-Age=${maxAge}`,
        'SameSite=Lax',
    ];
    if (isSecureContext()) parts.push('Secure');
    document.cookie = parts.join('; ');
}

export function clearAuthToken() {
    if (typeof document === 'undefined') return;
    const parts = [`${COOKIE_NAME}=`, 'Path=/', 'Max-Age=0', 'SameSite=Lax'];
    if (isSecureContext()) parts.push('Secure');
    document.cookie = parts.join('; ');
}
