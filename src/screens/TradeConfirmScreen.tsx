import { useEffect, useMemo, useRef, useState } from "react";

import { SegmentedTabs } from "../components/SegmentedTabs";
import type { CaravanApi, InventoryEntry, Listing, Trade, TradeMode, User } from "../types/marketplace";

export type TradeCompletion = { trade: Trade; user: User; inventory: InventoryEntry[]; listing: Listing; sentItemName: string | null };

type Props = { api: CaravanApi; apiOrigin: string; initialMode: TradeMode; listing: Listing; onBack: () => void; onComplete: (result: TradeCompletion) => void };

export function TradeConfirmScreen({ api, apiOrigin, initialMode, listing, onBack, onComplete }: Props) {
  const [mode, setMode] = useState<TradeMode>(initialMode);
  const [agreed, setAgreed] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [inventory, setInventory] = useState<InventoryEntry[]>([]);
  const [accountLoading, setAccountLoading] = useState(true);
  const [accountError, setAccountError] = useState<string | null>(null);
  const [accountReloadKey, setAccountReloadKey] = useState(0);
  const [submitting, setSubmitting] = useState(false);
  const [tradeError, setTradeError] = useState<string | null>(null);
  const idempotencyKey = useRef(crypto.randomUUID());
  const requestInFlight = useRef(false);

  useEffect(() => {
    const controller = new AbortController();
    setAccountLoading(true);
    setAccountError(null);
    Promise.all([api.me({ signal: controller.signal }), api.inventory({ signal: controller.signal })])
      .then(([nextUser, nextInventory]) => { setUser(nextUser); setInventory(nextInventory); })
      .catch((reason: unknown) => {
        if (!isAbortError(reason)) setAccountError(messageOf(reason, "거래에 필요한 정보를 불러오지 못했어요."));
      })
      .finally(() => { if (!controller.signal.aborted) setAccountLoading(false); });
    return () => controller.abort();
  }, [api, accountReloadKey]);

  const exchangeEntry = useMemo(
    () => inventory.find((entry) => entry.item.id === listing.exchangeCondition?.itemId),
    [inventory, listing.exchangeCondition?.itemId],
  );
  const availableExchangeQuantity = exchangeEntry ? exchangeEntry.quantity - exchangeEntry.reservedQuantity : 0;
  const canPurchase = listing.purchasePrice !== null && user !== null && user.balance >= listing.purchasePrice;
  const canExchange = listing.exchangeCondition !== null && availableExchangeQuantity >= listing.exchangeCondition.quantity;

  useEffect(() => {
    if (accountLoading || accountError) return;
    if (mode === "PURCHASE" && !canPurchase && canExchange) setMode("EXCHANGE");
    if (mode === "EXCHANGE" && !canExchange && canPurchase) setMode("PURCHASE");
  }, [accountError, accountLoading, canExchange, canPurchase, mode]);

  useEffect(() => {
    idempotencyKey.current = crypto.randomUUID();
    setAgreed(false);
    setTradeError(null);
  }, [listing.id, mode]);

  const submit = async () => {
    if (!agreed || submitting || requestInFlight.current) return;
    requestInFlight.current = true;
    setSubmitting(true);
    setTradeError(null);
    try {
      const trade = await api.trade({ listingId: listing.id, mode }, idempotencyKey.current);
      const [nextUser, nextInventory, nextListing] = await Promise.all([api.me(), api.inventory(), api.listing(listing.id)]);
      onComplete({ trade, user: nextUser, inventory: nextInventory, listing: nextListing, sentItemName: mode === "EXCHANGE" ? exchangeEntry?.item.name ?? null : null });
    } catch (reason: unknown) {
      setTradeError(tradeErrorMessage(reason));
    } finally {
      requestInFlight.current = false;
      setSubmitting(false);
    }
  };

  const selectedAvailable = mode === "PURCHASE" ? canPurchase : canExchange;
  const imageUrl = listing.item.imageUrl ? new URL(listing.item.imageUrl, apiOrigin).href : null;
  const exchangeImageUrl = exchangeEntry?.item.imageUrl ? new URL(exchangeEntry.item.imageUrl, apiOrigin).href : null;
  const sellerAvatarUrl = listing.seller.avatarUrl ? new URL(listing.seller.avatarUrl, apiOrigin).href : null;

  return (
    <section className="screen">
      <SegmentedTabs labels={["교환", "구매"]} active={mode === "EXCHANGE" ? 0 : 1} disabled={[!canExchange, !canPurchase]} onChange={(index) => setMode(index === 0 ? "EXCHANGE" : "PURCHASE")} />
      {accountLoading && <TradeStatus title="거래 조건을 확인하는 중이에요" busy />}
      {accountError && <TradeStatus title="거래 정보를 불러오지 못했어요" description={accountError} onRetry={() => setAccountReloadKey((key) => key + 1)} />}
      {!accountLoading && !accountError && (
        <>
          <article className="surface-card trade-confirm-card">
            <h2>거래 내용을 확인해줘</h2>
            <p className="trade-copy">보내기: <strong>{mode === "PURCHASE" ? `${listing.purchasePrice?.toLocaleString("ko-KR")} 데모 재화` : `${exchangeEntry?.item.name ?? listing.exchangeCondition?.itemId} ${listing.exchangeCondition?.quantity}개`}</strong></p>
            <div className="trade-visual">
              {mode === "PURCHASE" ? <span className="coin-symbol">✿</span> : exchangeImageUrl ? <img src={exchangeImageUrl} alt={exchangeEntry?.item.name ?? "교환 아이템"} /> : <span>🎁</span>}
              <span className="exchange-symbol">⇄</span>
              {imageUrl ? <img src={imageUrl} alt={listing.item.name} /> : <span>🎁</span>}
            </div>
            <p className="trade-copy">받기: <strong>{listing.item.name} 1개</strong></p>
            <small className="trade-footnote">거래 후 보낸 금액·아이템은 변경할 수 없어요.</small>
          </article>

          <article className="previous-owner-card">
            <div className="owner-avatar">{sellerAvatarUrl ? <img src={sellerAvatarUrl} alt="" /> : <span>✦</span>}</div>
            <div>
              <strong>이전 주인의 취향</strong>
              <span>{listing.seller.nickname}</span>
              {listing.seller.tags.length > 0 && <div className="owner-tags">{listing.seller.tags.map((tag) => <small key={tag}>{tag}</small>)}</div>}
            </div>
          </article>

          <article className="surface-card merchant-trade-note">
            <strong>루미 &amp; 로아</strong>
            <p>{mode === "EXCHANGE" ? "이제 네 코디에서 새로운 이야기가 시작될 거야. 마음에 들 때만 선택해도 괜찮아." : "이 물건이 네 여행에 새로운 이야기를 더해줄 거야. 내용을 천천히 확인해줘."}</p>
          </article>

          {!canPurchase && listing.purchasePrice !== null && mode === "PURCHASE" && <p className="trade-warning">데모 재화가 부족해요.</p>}
          {!canExchange && listing.exchangeCondition !== null && mode === "EXCHANGE" && <p className="trade-warning">교환에 필요한 아이템 수량이 부족해요.</p>}
          {!canPurchase && !canExchange && <p className="trade-warning">현재 이용할 수 있는 거래 방식이 없어요.</p>}
          {tradeError && <p className="trade-error" role="alert">{tradeError}</p>}
          <label className="agreement"><input type="checkbox" checked={agreed} disabled={!selectedAvailable || submitting} onChange={(event) => setAgreed(event.target.checked)} /> 품목과 수량을 확인했어요.</label>
          <button className="primary-button" type="button" onClick={submit} disabled={!agreed || !selectedAvailable || submitting}>{submitting ? "거래를 확정하는 중…" : mode === "PURCHASE" ? "모의 구매 확정하기" : "교환 확정하기"}</button>
          {tradeError && <button className="secondary-button trade-retry" type="button" onClick={submit} disabled={!agreed || submitting}>같은 요청 다시 시도</button>}
          <button className="secondary-button trade-back" type="button" onClick={onBack} disabled={submitting}>돌아가기</button>
          <small className="trade-demo-notice">실제 결제·게임 아이템 이전 없음 · 이 브라우저의 데모 데이터만 변경됩니다.</small>
        </>
      )}
    </section>
  );
}

function TradeStatus({ title, description, busy = false, onRetry }: { title: string; description?: string; busy?: boolean; onRetry?: () => void }) {
  return <div className="surface-card status-card" role={onRetry ? "alert" : "status"}>{busy && <span className="spinner" aria-hidden="true" />}<h2>{title}</h2>{description && <p>{description}</p>}{onRetry && <button className="secondary-button" type="button" onClick={onRetry}>다시 시도</button>}</div>;
}

function tradeErrorMessage(reason: unknown) {
  const code = typeof reason === "object" && reason !== null && "code" in reason ? String(reason.code) : null;
  const messages: Record<string, string> = {
    INSUFFICIENT_BALANCE: "데모 재화가 부족해요.", INSUFFICIENT_ITEMS: "교환에 필요한 아이템 수량이 부족해요.",
    LISTING_UNAVAILABLE: "이미 거래되었거나 더 이상 이용할 수 없는 상품이에요.", INVALID_STATE: "선택한 방식으로는 거래할 수 없어요.",
    SELF_TRADE: "내가 등록한 상품은 거래할 수 없어요.", UNAUTHENTICATED: "세션이 만료됐어요. 화면을 새로고침해 주세요.",
    IDEMPOTENCY_CONFLICT: "이전 요청과 거래 내용이 달라 다시 시작해야 해요.",
  };
  return (code && messages[code]) || messageOf(reason, "거래를 완료하지 못했어요. 같은 요청으로 다시 시도해 주세요.");
}
function isAbortError(reason: unknown) { return reason instanceof DOMException && reason.name === "AbortError"; }
function messageOf(reason: unknown, fallback: string) { return reason instanceof Error ? reason.message : fallback; }
