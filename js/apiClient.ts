// Paddy Pet Shop - API client: gắn token đăng nhập vào mọi request tới /api
const AUTH_TOKEN_KEY = 'authToken';

function getAuthToken(): string | null {
    return localStorage.getItem(AUTH_TOKEN_KEY);
}

function setAuthToken(token: string): void {
    localStorage.setItem(AUTH_TOKEN_KEY, token);
}

function clearAuthToken(): void {
    localStorage.removeItem(AUTH_TOKEN_KEY);
}

// Chỉ gửi token tới API của chính ứng dụng (tránh rò rỉ token sang host khác)
function isApiRequest(url: string): boolean {
    try {
        const target = new URL(url, window.location.href);
        const sameHost = target.origin === window.location.origin
            || target.hostname === 'localhost'
            || target.hostname === '127.0.0.1';
        return sameHost && target.pathname.startsWith('/api/');
    } catch (e) {
        return false;
    }
}

// Wrap fetch một lần duy nhất để tất cả trang tự động gửi Authorization header
(function installAuthorizedFetch(): void {
    const originalFetch = window.fetch.bind(window);

    window.fetch = function authorizedFetch(input: RequestInfo | URL, init?: RequestInit): Promise<Response> {
        const url = typeof input === 'string' ? input : input instanceof URL ? input.href : input.url;
        const token = getAuthToken();

        if (token && isApiRequest(url)) {
            const headers = new Headers((init && init.headers) || (input instanceof Request ? input.headers : undefined));
            if (!headers.has('Authorization')) {
                headers.set('Authorization', `Bearer ${token}`);
            }
            return originalFetch(input, { ...(init || {}), headers });
        }

        return originalFetch(input, init);
    } as typeof window.fetch;
})();

(window as any).authToken = { get: getAuthToken, set: setAuthToken, clear: clearAuthToken };
