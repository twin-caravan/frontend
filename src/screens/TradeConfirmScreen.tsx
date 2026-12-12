import { StatusCard } from "../components/StatusCard";
import { itemArtUrl } from "../utils/item-art";
import { outfitArtUrl } from "../utils/outfit-art";
import { useEffect, useMemo, useRef, useState } from "react";

import { SegmentedTabs } from "../components/SegmentedTabs";
import type {
  CaravanApi,
  Item,
  InventoryEntry,
  Listing,
  Trade,
  TradeMode,
  User,
} from "../types/marketplace";
import {
  apiErrorCode,
  isAbortError,
  marketplaceErrorMessage,
} from "../utils/api-errors";
import { createIdempotencyKey } from "../utils/idempotency-key";

export type TradeCompletion = {
  trade: Trade;
  listing: Listing;
  sentItem: Item | null;
};

type Props = {
  api: CaravanApi;
  apiOrigin: string;
  initialMode: TradeMode;
  listing: Listing;
  onBack: () => void;
  onComplete: (result: TradeCompletion) => void;
};

export function TradeConfirmScreen({
  api,
  apiOrigin,
  initialMode,
  listing,
  onBack,
  onComplete,
}: Props) {
  const [mode, setMode] = useState<TradeMode>(initialMode);
  const [agreed, setAgreed] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [inventory, setInventory] = useState<InventoryEntry[]>([]);
  const [accountLoading, setAccountLoading] = useState(true);
  const [accountError, setAccountError] = useState<string | null>(null);
  const [accountReloadKey, setAccountReloadKey] = useState(0);
  const [submitting, setSubmitting] = useState(false);
  const [tradeError, setTradeError] = useState<string | null>(null);
  // One key per listing and mode, so a retry after a lost response is not charged twice.
  const idempotencyKey = useRef<string | null>(null);
  const requestInFlight = useRef(false);

  useEffect(() => {
    const controller = new AbortController();
    setAccountLoading(true);
    setAccountError(null);
    Promise.all([
      api.me({ signal: controller.signal }),
      api.inventory({ signal: controller.signal }),
    ])
      .then(([nextUser, nextInventory]) => {
        setUser(nextUser);
        setInventory(nextInventory);
      })
      .catch((reason: unknown) => {
        if (!isAbortError(reason))
          setAccountError(
            marketplaceErrorMessage(
              reason,
              "거래에 필요한 정보를 불러오지 못했어요.",
            ),
          );
      })
      .finally(() => {
        if (!controller.signal.aborted) setAccountLoading(false);
      });
    return () => controller.abort();
  }, [api, accountReloadKey]);

  const exchangeEntry = useMemo(
    () =>
      inventory.find(
        (entry) => entry.item.id === listing.exchangeCondition?.itemId,
      ),
    [inventory, listing.exchangeCondition?.itemId],
  );
  const availableExchangeQuantity = exchangeEntry
    ? exchangeEntry.quantity - exchangeEntry.reservedQuantity
    : 0;
  const canPurchase =
    listing.purchasePrice !== null &&
    user !== null &&
    user.balance >= listing.purchasePrice;
  const canExchange =
    listing.exchangeCondition !== null &&
    availableExchangeQuantity >= listing.exchangeCondition.quantity;

  useEffect(() => {
    idempotencyKey.current = null;
    setAgreed(false);
    setTradeError(null);
  }, [listing.id, mode]);

  const submit = async () => {
    if (!agreed || submitting || requestInFlight.current) return;
    requestInFlight.current = true;
    setSubmitting(true);
    setTradeError(null);
    try {
      idempotencyKey.current ??= createIdempotencyKey();
      const trade = await api.trade(
        { listingId: listing.id, mode },
        idempotencyKey.current,
      );
      onComplete({
        trade,
        listing,
        sentItem: mode === "EXCHANGE" ? (exchangeEntry?.item ?? null) : null,
      });
    } catch (reason: unknown) {
      setTradeError(tradeErrorMessage(reason));
    } finally {
      requestInFlight.current = false;
      setSubmitting(false);
    }
  };

  const selectedAvailable = mode === "PURCHASE" ? canPurchase : canExchange;
  const imageUrl = itemArtUrl(listing.item, apiOrigin);
  const exchangeImageUrl = exchangeEntry
    ? itemArtUrl(exchangeEntry.item, apiOrigin)
    : null;
  const sellerAvatarUrl = outfitArtUrl(listing.seller.avatarUrl, apiOrigin);

  return (
    <section className="screen trade-confirm-screen">
      <SegmentedTabs
        labels={["교환", "구매"]}
        active={mode === "EXCHANGE" ? 0 : 1}
        disabled={[submitting || !canExchange, submitting || !canPurchase]}
        onChange={(index) => setMode(index === 0 ? "EXCHANGE" : "PURCHASE")}
      />
      {accountLoading && (
        <StatusCard
          retryStyle="secondary"
          title="거래 조건을 확인하는 중이에요"
          busy
        />
      )}
      {accountError && (
        <StatusCard
          retryStyle="secondary"
          title="거래 정보를 불러오지 못했어요"
          description={accountError}
          onRetry={() => setAccountReloadKey((key) => key + 1)}
        />
      )}
      {!accountLoading && !accountError && (
        <>
          <article className="surface-card trade-confirm-card">
            <h2>거래 내용을 확인해줘</h2>
            <div className="trade-visual">
              <div className="trade-item">
                <div className="trade-item-art">
                  {mode === "PURCHASE" ? (
                    <span className="coin-symbol">✿</span>
                  ) : exchangeImageUrl ? (
                    <img src={exchangeImageUrl} alt="" />
                  ) : (
                    <span>🎁</span>
                  )}
                </div>
                <span className="trade-item-label">보내는 물건</span>
                <strong>
                  {mode === "PURCHASE"
                    ? `${listing.purchasePrice?.toLocaleString("ko-KR")} 데모 재화`
                    : `${exchangeEntry?.item.name ?? listing.exchangeCondition?.itemId} ${listing.exchangeCondition?.quantity}개`}
                </strong>
              </div>
              <span className="exchange-symbol" aria-hidden="true">
                ⇄
              </span>
              <div className="trade-item">
                <div className="trade-item-art">
                  {imageUrl ? <img src={imageUrl} alt="" /> : <span>🎁</span>}
                </div>
                <span className="trade-item-label">받는 물건</span>
                <strong>{listing.item.name} 1개</strong>
              </div>
            </div>
            <small className="trade-footnote">
              거래 후 보낸 금액·아이템은 변경할 수 없어요.
            </small>
          </article>

          <article className="previous-owner-card">
            <div className="owner-avatar">
              {sellerAvatarUrl ? (
                <img src={sellerAvatarUrl} alt="" />
              ) : (
                <span>✦</span>
              )}
            </div>
            <div>
              <strong>이전 주인의 취향</strong>
              <span>{listing.seller.nickname}</span>
              {listing.seller.tags.length > 0 && (
                <div className="owner-tags">
                  {listing.seller.tags.map((tag) => (
                    <small key={tag}>{tag}</small>
                  ))}
                </div>
              )}
            </div>
          </article>

          <article className="surface-card merchant-trade-note">
            <strong>루미 &amp; 로아</strong>
            <p>
              {mode === "EXCHANGE"
                ? "이제 네 코디에서 새로운 이야기가 시작될 거야. 마음에 들 때만 선택해도 괜찮아."
                : "이 물건이 네 여행에 새로운 이야기를 더해줄 거야. 내용을 천천히 확인해줘."}
            </p>
          </article>

          {!canPurchase &&
            listing.purchasePrice !== null &&
            mode === "PURCHASE" && (
              <p className="trade-warning">데모 재화가 부족해요.</p>
            )}
          {!canExchange &&
            listing.exchangeCondition !== null &&
            mode === "EXCHANGE" && (
              <p className="trade-warning">
                교환에 필요한 아이템 수량이 부족해요.
              </p>
            )}
          {!canPurchase && !canExchange && (
            <p className="trade-warning">
              현재 이용할 수 있는 거래 방식이 없어요.
            </p>
          )}
          {tradeError && (
            <p className="trade-error" role="alert">
              {tradeError}
            </p>
          )}
          <label className="agreement">
            <input
              type="checkbox"
              checked={agreed}
              disabled={!selectedAvailable || submitting}
              onChange={(event) => setAgreed(event.target.checked)}
            />{" "}
            품목과 수량을 확인했어요.
          </label>
          <button
            className="primary-button"
            type="button"
            onClick={submit}
            disabled={!agreed || !selectedAvailable || submitting}
          >
            {submitting
              ? "거래를 확정하는 중…"
              : mode === "PURCHASE"
                ? "모의 구매 확정하기"
                : "교환 확정하기"}
          </button>
          {tradeError && (
            <button
              className="secondary-button trade-retry"
              type="button"
              onClick={submit}
              disabled={!agreed || submitting}
            >
              같은 요청 다시 시도
            </button>
          )}
          <button
            className="secondary-button trade-back"
            type="button"
            onClick={onBack}
            disabled={submitting}
          >
            돌아가기
          </button>
        </>
      )}
    </section>
  );
}

function tradeErrorMessage(reason: unknown) {
  if (apiErrorCode(reason) === "INVALID_STATE")
    return "선택한 방식으로는 거래할 수 없어요.";
  return marketplaceErrorMessage(
    reason,
    "거래를 완료하지 못했어요. 같은 요청으로 다시 시도해 주세요.",
  );
}
