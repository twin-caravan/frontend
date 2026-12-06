import assert from "node:assert/strict";
import { once } from "node:events";
import { createServer } from "node:http";

import { createCaravanApi } from "../src/caravan-api.mjs";

const server = createServer((_request, response) => {
  response.writeHead(502, { "Content-Type": "text/html" });
  response.end("<h1>Bad Gateway</h1>");
});
server.listen(0, "127.0.0.1");
await once(server, "listening");
try {
  const { port } = server.address();
  const api = createCaravanApi({ origin: `http://127.0.0.1:${port}` });
  const controller = new AbortController();
  controller.abort();
  for (const list of [api.listings, api.myListings, api.trades]) {
    await assert.rejects(list({ signal: controller.signal }), {
      name: "AbortError",
    });
  }

  const options = { signal: controller.signal };
  for (const request of [
    () => api.me(options),
    () => api.inventory(options),
    () => api.outfits(options),
    () => api.catalog(options),
    () => api.listing("sample", options),
    () => api.analyze("sample", options),
    () => api.connection("sample", { buyerTags: [], request: "" }, options),
  ]) {
    await assert.rejects(request(), { name: "AbortError" });
  }

  await assert.rejects(api.listings(), {
    status: 502,
    message: "API 요청 실패",
  });
} finally {
  server.close();
}
