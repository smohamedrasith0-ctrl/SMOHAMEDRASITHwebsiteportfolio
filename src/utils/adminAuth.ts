let adminToken: string | null = null;
let onUnauthorizedCallback: (() => void) | null = null;

export function setAdminToken(token: string | null) {
  adminToken = token;
}

export function getAdminToken(): string | null {
  return adminToken;
}

export function clearAdminToken() {
  adminToken = null;
}

export function setUnauthorizedHandler(handler: (() => void) | null) {
  onUnauthorizedCallback = handler;
}

export async function adminFetch(input: string, init: RequestInit = {}): Promise<Response> {
  const headers = new Headers(init.headers || {});
  if (adminToken) {
    headers.set('Authorization', `Bearer ${adminToken}`);
  }
  const response = await fetch(input, {
    ...init,
    headers,
  });
  if (response.status === 401 && onUnauthorizedCallback) {
    clearAdminToken();
    onUnauthorizedCallback();
  }
  return response;
}
