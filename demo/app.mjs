import { createCaravanApi } from "../src/caravan-api.ts";
import { createIdempotencyKey } from "../src/utils/idempotency-key.ts";

const element = (id) => document.getElementById(id);
const show = (id, visible) => (element(id).hidden = !visible);
const write = (id, value) => (element(id).textContent = value);

let api;
let catalog;
let selected;
let detailRequest;
let pendingTrade;
const tradeKeys = new Map();

async function openBag() {
  detailRequest?.abort();
  show("detail", false);
  show("receipt", false);
  show("reload", false);
  write("status", "상인의 가방을 여는 중…");

  try {
    if (!api) {
      const { accessToken } = await createCaravanApi().session("u_buyer");
      api = createCaravanApi({ token: accessToken });
    }
    const [buyer, items, page] = await Promise.all([
      api.me(),
      api.catalog(),
      api.listings(),
    ]);
    catalog = new Map(items.map((item) => [item.id, item]));
    write("balance", `✿ ${buyer.balance.toLocaleString("ko-KR")}`);
    element("items").replaceChildren(
      ...page.items.map((listing) => {
        const button = document.createElement("button");
        button.textContent = listing.item.name;
        button.addEventListener("click", () => openDetail(listing.id));
        return button;
      }),
    );
    show("bag", true);
    write("status", page.items.length ? "" : "가방이 비었어요.");
  } catch (error) {
    if (error.status === 401) api = undefined;
    write("status", "가방을 불러오지 못했어요.");
    show("reload", true);
  }
}

async function openDetail(id) {
  detailRequest?.abort();
  detailRequest = new AbortController();
  const { signal } = detailRequest;
  write("status", "물건을 살펴보는 중…");
  try {
    const listing = await api.listing(id, { signal });
    signal.throwIfAborted();
    selected = listing;
    pendingTrade = undefined;
    write("item-name", listing.item.name);
    element("item-image").src = api.assetUrl(listing.item.imageUrl);
    write("intro", listing.story?.intro ?? "상인이 가져온 물건이야.");
    const avatarUrl = api.assetUrl(listing.seller.avatarUrl);
    if (avatarUrl) element("avatar").src = avatarUrl;
    else element("avatar").removeAttribute("src");
    write(
      "seller-caption",
      [listing.seller.nickname, ...listing.seller.tags].join(" · "),
    );
    show("avatar", Boolean(avatarUrl));
    show("seller", Boolean(avatarUrl) || listing.seller.tags.length > 0);
    show("exchange", listing.exchangeCondition !== null);
    show("purchase", listing.purchasePrice !== null);
    show("confirm", false);
    show("bag", false);
    show("detail", true);
    write("status", "");
    write("connection", "네 코디와 어울리는 점을 찾는 중…");

    try {
      const [outfit] = await api.outfits({ signal });
      const buyerTags = outfit
        ? (await api.analyze(outfit.assetId, { signal })).tags
        : [];
      const result = await api.connection(
        id,
        { buyerTags, request: "내 코디와 어울릴까?" },
        { signal },
      );
      if (!signal.aborted) write("connection", result.connection);
    } catch {
      if (!signal.aborted)
        write("connection", "지금은 상인 멘트를 가져올 수 없어요.");
    }
  } catch {
    if (!signal.aborted) write("status", "물건 정보를 불러오지 못했어요.");
  }
}

function confirmTrade(mode) {
  if (element("commit").disabled) return;
  const selection = `${selected.id}:${mode}`;
  if (!tradeKeys.has(selection))
    tradeKeys.set(selection, createIdempotencyKey());
  pendingTrade = { mode, key: tradeKeys.get(selection) };
  const condition = selected.exchangeCondition;
  const cost =
    mode === "PURCHASE"
      ? `${selected.purchasePrice} 데모 코인`
      : `${catalog.get(condition.itemId)?.name ?? condition.itemId} ${condition.quantity}개`;
  write("terms", `${cost} → ${selected.item.name} 1개`);
  write("status", "");
  show("confirm", true);
}

async function commitTrade(event) {
  event.preventDefault();
  const commit = element("commit");
  if (!pendingTrade || commit.disabled) return;
  const { mode, key } = pendingTrade;
  commit.disabled = true;
  element("back").disabled = true;
  write("status", "거래 처리 중…");
  try {
    const receipt = await api.trade({ listingId: selected.id, mode }, key);
    detailRequest?.abort();
    write("received", `${selected.item.name} ${receipt.receivedQuantity}개`);
    show("detail", false);
    show("receipt", true);
    write("status", "");
    const buyer = await api.me().catch(() => null);
    if (buyer && !element("receipt").hidden) {
      write("balance", `✿ ${buyer.balance.toLocaleString("ko-KR")}`);
    }
  } catch (error) {
    write(
      "status",
      error.status
        ? `거래 오류 (${error.code ?? error.status})`
        : "응답을 확인하지 못했어요. 같은 거래를 다시 확정해 주세요.",
    );
  } finally {
    commit.disabled = false;
    element("back").disabled = false;
  }
}

element("back").addEventListener("click", openBag);
element("continue").addEventListener("click", openBag);
element("reload").addEventListener("click", openBag);
element("exchange").addEventListener("click", () => confirmTrade("EXCHANGE"));
element("purchase").addEventListener("click", () => confirmTrade("PURCHASE"));
element("confirm").addEventListener("submit", commitTrade);
await openBag();
