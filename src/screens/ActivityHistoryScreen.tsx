import { statusLabel } from "../utils/listing-status";
import { itemArtUrl } from "../utils/item-art";
import { useEffect, useMemo, useState } from "react";
import type { ReactNode } from "react";

import type { CaravanApi, Item, Listing, Trade } from "../types/marketplace";
import { isAbortError, marketplaceErrorMessage } from "../utils/api-errors";

type PageState<T> = {
  items: T[];
  nextCursor: string | null;
  loading: boolean;
  loadingMore: boolean;
  error: string | null;
};
const emptyPage = <T,>(): PageState<T> => ({
  items: [],
  nextCursor: null,
  loading: true,
  loadingMore: false,
  error: null,
});
type Props = {
  api: CaravanApi;
  apiOrigin: string;
  onSelectListing: (listing: Listing) => void;
  onReturnMerchant: () => void;
};

export function ActivityHistoryScreen({
  api,
  apiOrigin,
  onSelectListing,
  onReturnMerchant,
}: Props) {
  const [catalog, setCatalog] = useState<Item[]>([]);
  const [trades, setTrades] = useState<PageState<Trade>>(emptyPage);
  const [listings, setListings] = useState<PageState<Listing>>(emptyPage);
  const [tradesReloadKey, setTradesReloadKey] = useState(0);
  const [listingsReloadKey, setListingsReloadKey] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    api
      .catalog({ signal: controller.signal })
      .then(setCatalog)
      .catch(() => undefined);
    return () => controller.abort();
  }, [api]);

  useEffect(() => {
    const controller = new AbortController();
    setTrades((state) => ({ ...state, loading: true, error: null }));
    api
      .trades({ limit: 10, signal: controller.signal })
      .then((page) =>
        setTrades({
          items: page.items,
          nextCursor: page.nextCursor,
          loading: false,
          loadingMore: false,
          error: null,
        }),
      )
      .catch((reason: unknown) => {
        if (!isAbortError(reason))
          setTrades((state) => ({
            ...state,
            loading: false,
            error: marketplaceErrorMessage(
              reason,
              "거래 내역을 불러오지 못했어요.",
            ),
          }));
      });
    return () => controller.abort();
  }, [api, tradesReloadKey]);

  useEffect(() => {
    const controller = new AbortController();
    setListings((state) => ({ ...state, loading: true, error: null }));
    api
      .myListings({ limit: 10, signal: controller.signal })
      .then((page) =>
        setListings({
          items: page.items,
          nextCursor: page.nextCursor,
          loading: false,
          loadingMore: false,
          error: null,
        }),
      )
      .catch((reason: unknown) => {
        if (!isAbortError(reason))
          setListings((state) => ({
            ...state,
            loading: false,
            error: marketplaceErrorMessage(
              reason,
              "등록품을 불러오지 못했어요.",
            ),
          }));
      });
    return () => controller.abort();
  }, [api, listingsReloadKey]);

  const itemMap = useMemo(
    () => new Map(catalog.map((item) => [item.id, item])),
    [catalog],
  );

  const loadMoreTrades = async () => {
    if (!trades.nextCursor || trades.loadingMore) return;
    setTrades((state) => ({ ...state, loadingMore: true, error: null }));
    try {
      const page = await api.trades({ cursor: trades.nextCursor, limit: 10 });
      setTrades((state) => ({
        ...state,
        items: mergeById(state.items, page.items),
        nextCursor: page.nextCursor,
        loadingMore: false,
      }));
    } catch (reason: unknown) {
      setTrades((state) => ({
        ...state,
        loadingMore: false,
        error: marketplaceErrorMessage(
          reason,
          "추가 거래 내역을 불러오지 못했어요.",
        ),
      }));
    }
  };

  const loadMoreListings = async () => {
    if (!listings.nextCursor || listings.loadingMore) return;
    setListings((state) => ({ ...state, loadingMore: true, error: null }));
    try {
      const page = await api.myListings({
        cursor: listings.nextCursor,
        limit: 10,
      });
      setListings((state) => ({
        ...state,
        items: mergeById(state.items, page.items),
        nextCursor: page.nextCursor,
        loadingMore: false,
      }));
    } catch (reason: unknown) {
      setListings((state) => ({
        ...state,
        loadingMore: false,
        error: marketplaceErrorMessage(
          reason,
          "추가 등록품을 불러오지 못했어요.",
        ),
      }));
    }
  };

  return (
    <section className="screen activity-screen combined-activity">
      <ActivitySection
        title="거래 내역"
        state={trades}
        emptyText="아직 거래 내역이 없어요."
        onRetry={() => setTradesReloadKey((key) => key + 1)}
        onMore={loadMoreTrades}
      >
        <div className="activity-list">
          {trades.items.map((trade) => (
            <TradeCard
              key={trade.id}
              trade={trade}
              itemMap={itemMap}
              apiOrigin={apiOrigin}
            />
          ))}
        </div>
      </ActivitySection>

      <ActivitySection
        title="내 등록품"
        state={listings}
        emptyText="등록품이 없어요."
        onRetry={() => setListingsReloadKey((key) => key + 1)}
        onMore={loadMoreListings}
      >
        <div className="activity-list">
          {listings.items.map((listing) => (
            <ListingCard
              key={listing.id}
              listing={listing}
              apiOrigin={apiOrigin}
              onSelect={() => onSelectListing(listing)}
            />
          ))}
        </div>
      </ActivitySection>

      <button
        className="merchant-bag-button activity-return"
        type="button"
        onClick={onReturnMerchant}
      >
        상인에게 돌아가기
      </button>
    </section>
  );
}

function ActivitySection<T>({
  title,
  state,
  emptyText,
  onRetry,
  onMore,
  children,
}: {
  title: string;
  state: PageState<T>;
  emptyText: string;
  onRetry: () => void;
  onMore: () => void;
  children: ReactNode;
}) {
  return (
    <section className="activity-section">
      <h2>{title}</h2>
      {state.loading && (
        <div className="activity-inline-state" role="status" aria-live="polite">
          <span className="spinner" />
          <span>불러오는 중…</span>
        </div>
      )}
      {!state.loading && state.error && state.items.length === 0 && (
        <div className="activity-inline-state error" role="alert">
          <span>{state.error}</span>
          <button type="button" onClick={onRetry}>
            다시 시도
          </button>
        </div>
      )}
      {!state.loading && !state.error && state.items.length === 0 && (
        <p className="activity-empty">{emptyText}</p>
      )}
      {state.items.length > 0 && children}
      {state.error && state.items.length > 0 && (
        <div className="activity-inline-state error" role="alert">
          <span>{state.error}</span>
          <button type="button" onClick={onMore}>
            다시 시도
          </button>
        </div>
      )}
      {state.nextCursor && (
        <button
          className="activity-more-link"
          type="button"
          onClick={onMore}
          disabled={state.loadingMore}
        >
          {state.loadingMore ? "불러오는 중…" : "더 보기"}
        </button>
      )}
    </section>
  );
}

function TradeCard({
  trade,
  itemMap,
  apiOrigin,
}: {
  trade: Trade;
  itemMap: Map<string, Item>;
  apiOrigin: string;
}) {
  const received = itemMap.get(trade.receivedItemId);
  const sent = trade.sentItems[0]
    ? itemMap.get(trade.sentItems[0].itemId)
    : null;
  return (
    <article className="surface-card activity-card">
      <div className="activity-card-head">
        <span className={`activity-badge ${trade.mode.toLowerCase()}`}>
          {trade.mode === "PURCHASE" ? "구매" : "교환"}
        </span>
        <time>{formatDate(trade.createdAt)}</time>
      </div>
      <div className="activity-item">
        {received?.imageUrl ? (
          <img src={new URL(received.imageUrl, apiOrigin).href} alt="" />
        ) : (
          <span className="activity-placeholder">🎁</span>
        )}
        <div>
          <strong>
            {received?.name ?? trade.receivedItemId} {trade.receivedQuantity}개
          </strong>
          <small>
            {trade.mode === "PURCHASE"
              ? `${trade.paidCoins.toLocaleString("ko-KR")} 데모 재화 사용`
              : `${sent?.name ?? trade.sentItems[0]?.itemId} ${trade.sentItems[0]?.quantity}개 전달`}
          </small>
        </div>
      </div>
    </article>
  );
}
function ListingCard({
  listing,
  apiOrigin,
  onSelect,
}: {
  listing: Listing;
  apiOrigin: string;
  onSelect: () => void;
}) {
  const imageUrl = itemArtUrl(listing.item, apiOrigin);
  return (
    <button
      className="surface-card activity-card listing-activity-card"
      type="button"
      onClick={onSelect}
    >
      <div className="activity-card-head">
        <span className={`listing-status ${listing.status.toLowerCase()}`}>
          {statusLabel(listing.status)}
        </span>
        <time>{formatDate(listing.createdAt)}</time>
      </div>
      <div className="activity-item">
        {imageUrl ? (
          <img src={imageUrl} alt="" />
        ) : (
          <span className="activity-placeholder">🎁</span>
        )}
        <div>
          <strong>{listing.item.name}</strong>
          <small>
            {listing.purchasePrice !== null
              ? `${listing.purchasePrice.toLocaleString("ko-KR")} 데모 재화`
              : "교환 상품"}
          </small>
        </div>
      </div>
    </button>
  );
}
function mergeById<T extends { id: string }>(current: T[], next: T[]) {
  const map = new Map(current.map((item) => [item.id, item]));
  next.forEach((item) => map.set(item.id, item));
  return [...map.values()];
}

function formatDate(value: string) {
  return new Date(value).toLocaleString("ko-KR", {
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}
