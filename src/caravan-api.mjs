/** Create a browser API client. Recreate it when switching demo users. */
export function createCaravanApi({
  origin = "http://127.0.0.1:8080",
  token,
} = {}) {
  async function request(path, { body, key, signal } = {}) {
    const headers = new Headers();
    if (token) headers.set("Authorization", `Bearer ${token}`);
    if (body !== undefined) headers.set("Content-Type", "application/json");
    if (key) headers.set("Idempotency-Key", key);

    const response = await fetch(new URL(`/api/v1${path}`, origin), {
      method: body === undefined ? "GET" : "POST",
      headers,
      signal,
      body: body === undefined ? undefined : JSON.stringify(body),
    });
    if (!response.ok) {
      const data = await response.json().catch(() => {
        signal?.throwIfAborted();
        return null;
      });
      throw Object.assign(new Error(data?.error?.message ?? "API 요청 실패"), {
        status: response.status,
        code: data?.error?.code,
        requestId: data?.error?.requestId,
      });
    }
    return response.json();
  }

  function requestPage(path, { cursor, limit, signal } = {}) {
    const query = new URLSearchParams();
    if (cursor !== undefined && cursor !== null) query.set("cursor", cursor);
    if (limit !== undefined) query.set("limit", limit);

    return request(query.size ? `${path}?${query}` : path, { signal });
  }

  const listingPath = (id) => `/listings/${encodeURIComponent(id)}`;

  return {
    session: (userId) => request("/demo/session", { body: { userId } }),
    me: () => request("/me"),
    inventory: () => request("/me/inventory"),
    outfits: () => request("/me/outfits"),
    listings: (options) => requestPage("/listings", options),
    myListings: (options) => requestPage("/me/listings", options),
    catalog: () => request("/items"),
    trades: (options) => requestPage("/me/trades", options),
    listing: (id) => request(listingPath(id)),
    analyze: (assetId) => request("/outfits/analyze", { body: { assetId } }),
    register: (body) => request("/listings", { body }),
    draft: (id, body) => request(`${listingPath(id)}/story-drafts`, { body }),
    publish: (id, body) => request(`${listingPath(id)}/publish`, { body }),
    connection: (id, body) =>
      request(`${listingPath(id)}/connection`, { body }),
    withdraw: (id, expectedRevision) =>
      request(`${listingPath(id)}/withdraw`, { body: { expectedRevision } }),
    withdrawStory: (id, expectedRevision) =>
      request(`${listingPath(id)}/story/withdraw`, {
        body: { expectedRevision },
      }),
    trade: (body, key) => {
      if (!key) throw new TypeError("거래 재시도에 사용할 키가 필요합니다.");
      return request("/trades", { body, key });
    },
    assetUrl: (path) => (path ? new URL(path, origin).href : null),
  };
}
