import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";

import { createCaravanApi } from "../src/caravan-api.mjs";

const guest = createCaravanApi();
const browserOrigin = "http://localhost:5173";
const preflight = await fetch(guest.assetUrl("/api/v1/trades"), {
  method: "OPTIONS",
  headers: {
    Origin: browserOrigin,
    "Access-Control-Request-Method": "POST",
    "Access-Control-Request-Headers":
      "authorization, content-type, idempotency-key",
  },
});
assert.ok(preflight.ok);
assert.equal(
  preflight.headers.get("Access-Control-Allow-Origin"),
  browserOrigin,
);
assert.match(
  preflight.headers.get("Access-Control-Allow-Headers"),
  /Idempotency-Key/i,
);
await assert.rejects(guest.inventory(), {
  status: 401,
  code: "UNAUTHENTICATED",
});

async function signIn(userId) {
  const { accessToken } = await guest.session(userId);
  return createCaravanApi({ token: accessToken });
}

const seller = await signIn("u_seller");
const buyer = await signIn("u_buyer");
assert.ok((await buyer.catalog()).some(({ id }) => id === "hat"));
await assert.rejects(seller.register(), { status: 400, code: "INVALID_JSON" });
const [outfit] = await seller.outfits();
assert.ok((await fetch(seller.assetUrl(outfit.imageUrl))).ok);
const { tags } = await seller.analyze(outfit.assetId);
const { id, revision } = await seller.register({
  itemId: "hat",
  outfitAssetId: outfit.assetId,
  sellerTags: tags,
  sellerStory: "공개하지 않는 판매자 메모",
  purchasePrice: 300,
  exchangeCondition: { itemId: "brooch", quantity: 1 },
});
await assert.rejects(buyer.listing(id), { status: 403 });

const [buyerOutfit] = await buyer.outfits();
const { tags: buyerTags } = await buyer.analyze(buyerOutfit.assetId);
const connectionRequest = { buyerTags, request: "내 코디와 어울릴까?" };
await assert.rejects(buyer.connection(id, connectionRequest), {
  status: 403,
  code: "FORBIDDEN",
});

const draft = await seller.draft(id, {
  expectedRevision: revision,
  includeSellerStory: false,
});
await seller.publish(id, {
  draftId: draft.draftId,
  expectedRevision: revision,
  intro: draft.intro,
  consent: {
    publishIntro: true,
    publishAvatar: true,
    publishSellerStory: false,
  },
});
const published = await buyer.listing(id);
assert.equal(published.story.intro, draft.intro);
assert.equal(published.story.sourceType, "OUTFIT_ONLY");
assert.equal(published.story.sellerStory, null);
assert.deepEqual(published.seller.tags, tags);
assert.ok((await fetch(buyer.assetUrl(published.seller.avatarUrl))).ok);

const connection = await buyer.connection(id, connectionRequest);
assert.match(connection.connection, /별 장식/);
assert.doesNotMatch(connection.connection, /초록색/);
assert.equal(connection.generationMode, "TEMPLATE");
assert.equal((await buyer.listing(id)).story.intro, draft.intro);

await assert.rejects(buyer.withdrawStory(id, published.revision), {
  status: 403,
  code: "FORBIDDEN",
});
await seller.withdrawStory(id, published.revision);
const withdrawn = await buyer.listing(id);
assert.equal(withdrawn.status, "ACTIVE");
assert.equal(withdrawn.story, null);
assert.equal(withdrawn.seller.nickname, "여행자");
assert.equal(withdrawn.seller.avatarUrl, null);
assert.deepEqual(withdrawn.seller.tags, []);

const connectionAfterWithdrawal = await buyer.connection(id, connectionRequest);
assert.equal(connectionAfterWithdrawal.generationMode, "TEMPLATE");
assert.match(connectionAfterWithdrawal.connection, /초록색/);
assert.doesNotMatch(connectionAfterWithdrawal.connection, /별 장식/);

const trade = { listingId: id, mode: "EXCHANGE" };
const key = randomUUID();
assert.deepEqual(await buyer.trade(trade, key), await buyer.trade(trade, key));
await assert.rejects(buyer.trade(trade, randomUUID()), {
  status: 409,
  code: "LISTING_UNAVAILABLE",
});
assert.equal((await buyer.trades()).items.length, 1);
assert.equal((await buyer.listing(id)).status, "SOLD");
assert.equal((await buyer.me()).balance, 1000);
const inventory = await buyer.inventory();
assert.equal(inventory.find(({ item }) => item.id === "hat").quantity, 1);
assert.equal(inventory.find(({ item }) => item.id === "brooch").quantity, 1);

const { items: availableListings } = await buyer.listings();
const purchaseListing = availableListings.find(
  ({ purchasePrice }) => purchasePrice !== null,
);
assert.ok(purchaseListing);
const buyerBeforePurchase = await buyer.me();
const sellerBeforePurchase = await seller.me();

const purchase = { listingId: purchaseListing.id, mode: "PURCHASE" };
const purchaseKey = randomUUID();
const receipt = await buyer.trade(purchase, purchaseKey);
assert.equal(receipt.mode, "PURCHASE");
assert.equal(receipt.status, "COMPLETED");
assert.equal(receipt.paidCoins, purchaseListing.purchasePrice);
assert.deepEqual(receipt.sentItems, []);
assert.deepEqual(await buyer.trade(purchase, purchaseKey), receipt);
assert.equal((await buyer.listing(purchaseListing.id)).status, "SOLD");

const [buyerAfterPurchase, sellerAfterPurchase, purchasedInventory, history] =
  await Promise.all([
    buyer.me(),
    seller.me(),
    buyer.inventory(),
    buyer.trades(),
  ]);
assert.equal(
  buyerAfterPurchase.balance,
  buyerBeforePurchase.balance - receipt.paidCoins,
);
assert.equal(
  sellerAfterPurchase.balance,
  sellerBeforePurchase.balance + receipt.paidCoins,
);
assert.equal(receipt.receivedItemId, "hat");
assert.equal(
  purchasedInventory.find(({ item }) => item.id === "hat").quantity,
  2,
);
assert.equal(history.items.filter(({ id }) => id === receipt.id).length, 1);

for (const list of [buyer.listings, seller.myListings, buyer.trades]) {
  const { items } = await list();
  const first = await list({ limit: 1 });
  assert.deepEqual(first.items, items.slice(0, 1));

  const second = await list({ cursor: first.nextCursor ?? "1", limit: 1 });
  assert.deepEqual(second.items, items.slice(1, 2));
  await assert.rejects(list({ limit: 0 }), {
    status: 422,
    code: "INVALID_PAGINATION",
  });
  await assert.rejects(list({ cursor: "invalid" }), {
    status: 422,
    code: "INVALID_PAGINATION",
  });
}
const draftToWithdraw = await buyer.register({
  itemId: "hat",
  outfitAssetId: buyerOutfit.assetId,
  sellerTags: buyerTags,
  sellerStory: null,
  purchasePrice: 300,
  exchangeCondition: null,
});
const cancelled = await buyer.withdraw(
  draftToWithdraw.id,
  draftToWithdraw.revision,
);
assert.equal(cancelled.status, "CANCELLED");
const hatStock = (await buyer.inventory()).find(
  ({ item }) => item.id === "hat",
);
assert.equal(hatStock.quantity, 2);
assert.equal(hatStock.reservedQuantity, 0);

console.log("Frontend client integration passed");
