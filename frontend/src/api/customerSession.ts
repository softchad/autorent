type Session = { token: string };

let session: Session | null = null;
const listeners = new Set<(token: string) => void>();

export function setCustomerSession(token: string | null) {
  session = token ? { token } : null;
}

export function onCustomerSessionExpired(listener: (token: string) => void) {
  listeners.add(listener);
  return () => { listeners.delete(listener); };
}

export function isExpiredCustomerResponse(status: number, current: Session | null, sent: Session | null): boolean {
  return status === 401 && sent !== null && sent === current;
}

export async function customerFetch(token: string, url: string, init?: RequestInit): Promise<Response> {
  const sent = session?.token === token ? session : null;
  const headers = new Headers(init?.headers);
  headers.set("Authorization", `Bearer ${token}`);
  const response = await fetch(url, { ...init, headers });
  if (!init?.signal?.aborted && isExpiredCustomerResponse(response.status, session, sent)) {
    setCustomerSession(null);
    listeners.forEach((listener) => listener(token));
  }
  return response;
}
