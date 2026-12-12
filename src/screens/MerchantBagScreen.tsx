import { StatusCard } from "../components/StatusCard";
import { useEffect, useRef, useState } from "react";

import { ItemCard } from "../components/ItemCard";
import type { CaravanApi, Listing } from "../types/marketplace";
import { isAbortError, marketplaceErrorMessage } from "../utils/api-errors";

type MerchantBagScreenProps = {
  api: CaravanApi | null;
  apiOrigin: string;
  sessionError: string | null;
  onRetrySession: () => void;
  remainingReveals: number;
  revealedListings: ReadonlySet<string>;
  onRevealItem: (id: string) => void;
  onSelectItem: (listing: Listing) => void;
};

export function MerchantBagScreen({
  api,
  apiOrigin,
  sessionError,
  onRetrySession,
  remainingReveals,
  revealedListings,
  onRevealItem,
  onSelectItem,
}: MerchantBagScreenProps) {
  const [listings, setListings] = useState<Listing[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);
  const [nextCursor, setNextCursor] = useState<string | null>(null);
  const [loadingMore, setLoadingMore] = useState(false);
  const [moreError, setMoreError] = useState<string | null>(null);
  const pageRequest = useRef<AbortController | null>(null);

  useEffect(() => () => pageRequest.current?.abort(), [api]);

  useEffect(() => {
    if (!api) return;

    const controller = new AbortController();
    setLoading(true);
    setError(null);
    setNextCursor(null);
    setLoadingMore(false);
    setMoreError(null);
    api
      .listings({ limit: 20, signal: controller.signal })
      .then(({ items, nextCursor }) => {
        if (controller.signal.aborted) return;
        setListings(items);
        setNextCursor(nextCursor);
      })
      .catch((reason: unknown) => {
        if (isAbortError(reason)) return;
        setError(marketplaceErrorMessage(reason, "상품을 불러오지 못했어요."));
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });

    return () => controller.abort();
  }, [api, reloadKey]);

  const retry = () => {
    if (sessionError) onRetrySession();
    else setReloadKey((key) => key + 1);
  };

  const loadMore = async () => {
    if (!api || nextCursor === null || pageRequest.current) return;
    const controller = new AbortController();
    pageRequest.current = controller;
    setLoadingMore(true);
    setMoreError(null);
    try {
      const page = await api.listings({
        limit: 20,
        cursor: nextCursor,
        signal: controller.signal,
      });
      if (controller.signal.aborted) return;
      setListings((current) => {
        const byId = new Map(current.map((listing) => [listing.id, listing]));
        for (const listing of page.items) byId.set(listing.id, listing);
        return [...byId.values()];
      });
      setNextCursor(page.nextCursor);
    } catch (reason: unknown) {
      if (!controller.signal.aborted)
        setMoreError(
          marketplaceErrorMessage(reason, "다음 상품을 불러오지 못했어요."),
        );
    } finally {
      pageRequest.current = null;
      if (!controller.signal.aborted) setLoadingMore(false);
    }
  };

  return (
    <section className="screen">
      <section
        className="surface-card lumi-dialogue"
        aria-labelledby="lumi-dialogue-title"
      >
        <img className="lumi-portrait" src="/images/lumi-dialogue.png" alt="" />
        <div className="lumi-dialogue-content">
          <div className="lumi-speech">
            <h2 id="lumi-dialogue-title">루미의 한마디</h2>
            <p>
              {remainingReveals === 0
                ? "오늘의 발견은 여기까지야. 열어 본 물건은 다시 살펴볼 수 있어!"
                : revealedListings.size > 0
                  ? "첫 물건을 찾았네! 다른 카드에는 어떤 취향이 숨어 있을까?"
                  : "각기 다른 여행자의 취향을 가방에 담아왔어. 마음이 닿는 카드를 골라봐."}
            </p>
          </div>
          <p className="bag-reveal-count" role="status">
            {remainingReveals > 0
              ? `남은 열기 기회 ${remainingReveals}회`
              : "남은 열기 기회 0회"}
          </p>
        </div>
      </section>
      {!api && !sessionError && (
        <StatusCard
          title="가방을 여는 중이에요"
          description="잠시만 기다려 주세요."
          busy
        />
      )}
      {(sessionError || error) && (
        <StatusCard
          title="가방을 열지 못했어요"
          description={sessionError ?? error ?? "잠시 후 다시 시도해 주세요."}
          onRetry={retry}
        />
      )}
      {api && loading && (
        <StatusCard
          title="상품을 불러오는 중이에요"
          description="상인의 가방을 살펴보고 있어요."
          busy
        />
      )}
      {api && !loading && !error && listings.length === 0 && (
        <StatusCard
          title="가방이 비어 있어요"
          description="상인이 새 상품을 가져오면 이곳에 보여드릴게요."
        />
      )}
      {api && !loading && !error && listings.length > 0 && (
        <div className="item-grid">
          {listings.map((listing) => (
            <ItemCard
              apiOrigin={apiOrigin}
              key={listing.id}
              listing={listing}
              revealed={revealedListings.has(listing.id)}
              locked={
                remainingReveals === 0 && !revealedListings.has(listing.id)
              }
              onReveal={() => onRevealItem(listing.id)}
              onSelect={() => onSelectItem(listing)}
            />
          ))}
        </div>
      )}
      {moreError && <p role="alert">{moreError}</p>}
      {api && !loading && !error && nextCursor !== null && (
        <button
          className="secondary-button"
          type="button"
          disabled={loadingMore}
          onClick={loadMore}
        >
          {loadingMore ? "불러오는 중…" : moreError ? "다시 시도" : "더 보기"}
        </button>
      )}
    </section>
  );
}
