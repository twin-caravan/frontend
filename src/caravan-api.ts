import type {
  CaravanApi,
  DemoSession,
  PageOptions,
  RequestOptions,
} from "./types/marketplace";

type ClientOptions = {
  origin?: string;
  token?: string;
  onUnauthorized?: () => void;
};

type HttpOptions = RequestOptions & {
  method?: "GET" | "POST";
  body?: unknown;
  key?: string;
};

/** Create a browser API client. Recreate it when switching demo users. */
export function createCaravanApi({
  origin = "http://127.0.0.1:8080",
  token,
  onUnauthorized,
}: ClientOptions = {}): CaravanApi {
  async function request<T>(
    path: string,
    { method = "GET", body, key, signal }: HttpOptions = {},
  ): Promise<T> {
    const headers = new Headers();
    if (token) headers.set("Authorization", `Bearer ${token}`);
    if (body !== undefined) headers.set("Content-Type", "application/json");
    if (key) headers.set("Idempotency-Key", key);

    const response = await fetch(new URL(`/api/v1${path}`, origin), {
      method,
      headers,
      signal,
      body: body === undefined ? undefined : JSON.stringify(body),
    });
    if (!response.ok) {
      const data = await response.json().catch(() => {
        signal?.throwIfAborted();
        return null;
      });
      if (response.status === 401) onUnauthorized?.();
      throw Object.assign(new Error(data?.error?.message ?? "API 요청 실패"), {
        status: response.status,
        code: data?.error?.code,
        requestId: data?.error?.requestId,
      });
    }
    // Endpoint contracts define the response shape after the HTTP status check.
    return response.json() as Promise<T>;
  }

  function post<T>(
    path: string,
    body: unknown,
    { key, signal }: HttpOptions = {},
  ) {
    return request<T>(path, { method: "POST", body, key, signal });
  }

  function requestPage<T>(
    path: string,
    { cursor, limit, signal }: PageOptions = {},
  ) {
    const query = new URLSearchParams();
    if (cursor !== undefined && cursor !== null) query.set("cursor", cursor);
    if (limit !== undefined) query.set("limit", String(limit));

    return request<T>(query.size ? `${path}?${query}` : path, { signal });
  }

  const listingPath = (id: string) => `/listings/${encodeURIComponent(id)}`;

  return {
    session: (userId, options) =>
      post<DemoSession>("/demo/session", { userId }, options),
    me: ({ signal } = {}) => request("/me", { signal }),
    inventory: ({ signal } = {}) => request("/me/inventory", { signal }),
    outfits: ({ signal } = {}) => request("/me/outfits", { signal }),
    listings: (options) => requestPage("/listings", options),
    myListings: (options) => requestPage("/me/listings", options),
    catalog: ({ signal } = {}) => request("/items", { signal }),
    trades: (options) => requestPage("/me/trades", options),
    listing: (id, { signal } = {}) => request(listingPath(id), { signal }),
    analyze: (assetId, options) =>
      post("/outfits/analyze", { assetId }, options),
    register: (body) => post("/listings", body),
    draft: (id, body) => post(`${listingPath(id)}/story-drafts`, body),
    publish: (id, body) => post(`${listingPath(id)}/publish`, body),
    connection: (id, body, options) =>
      post(`${listingPath(id)}/connection`, body, options),
    withdraw: (id, expectedRevision) =>
      post(`${listingPath(id)}/withdraw`, { expectedRevision }),
    withdrawStory: (id, expectedRevision) =>
      post(`${listingPath(id)}/story/withdraw`, { expectedRevision }),
    trade: (body, key) => {
      if (!key) throw new TypeError("거래 재시도에 사용할 키가 필요합니다.");
      return post("/trades", body, { key });
    },
    assetUrl: (path) => (path ? new URL(path, origin).href : null),
  };
}
