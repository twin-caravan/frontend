import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";

import { createCaravanApi } from "../src/caravan-api.mjs";

const guest = createCaravanApi();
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
const [outfit] = await seller.outfits();
assert.ok((await fetch(seller.assetUrl(outfit.imageUrl))).ok);
const { tags } = await seller.analyze(outfit.assetId);
const { id, revision } = await seller.register({
  itemId: "hat",
  outfitAssetId: outfit.assetId,
  sellerTags: tags,
  sellerStory: null,
  purchasePrice: 300,
  exchangeCondition: { itemId: "brooch", quantity: 1 },
});
await assert.rejects(buyer.listing(id), { status: 403 });

const draft = await seller.draft(id, { expectedRevision: revision });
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
assert.ok(published.seller.avatarUrl);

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
console.log("Frontend client integration passed");
