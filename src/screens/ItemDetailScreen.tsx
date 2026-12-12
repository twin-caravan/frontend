import { StatusCard } from "../components/StatusCard";
import { itemArtUrl } from "../utils/item-art";
import { outfitArtUrl } from "../utils/outfit-art";
import { useEffect, useState } from "react";

import { Tag } from "../components/Tag";
import type { CaravanApi, Listing, TradeMode } from "../types/marketplace";
import { isAbortError, marketplaceErrorMessage } from "../utils/api-errors";

type ItemDetailScreenProps = {
  api: CaravanApi;
  apiOrigin: string;
  listingId: string;
  initialListing: Listing | null;
  onTrade: (mode: TradeMode) => void;
};

export function ItemDetailScreen({
  api,
  apiOrigin,
  listingId,
  initialListing,
  onTrade,
}: ItemDetailScreenProps) {
  const [listing, setListing] = useState<Listing | null>(initialListing);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setError(null);
    api
      .listing(listingId, { signal: controller.signal })
      .then(setListing)
      .catch((reason: unknown) => {
        if (isAbortError(reason)) return;
        setError(
          marketplaceErrorMessage(reason, "상품 상세를 불러오지 못했어요."),
        );
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, [api, listingId, reloadKey]);

  if (loading && !listing) {
    return (
      <StatusCard
        centered
        title="상품을 불러오는 중이에요"
        description="잠시만 기다려 주세요."
        busy
      />
    );
  }
  if (error) {
    return (
      <StatusCard
        centered
        title="상품을 불러오지 못했어요"
        description={error}
        onRetry={() => setReloadKey((key) => key + 1)}
      />
    );
  }
  if (!listing) {
    return (
      <StatusCard
        centered
        title="상품을 찾을 수 없어요"
        description="판매가 종료되었거나 존재하지 않는 상품이에요."
      />
    );
  }

  const imageUrl = itemArtUrl(listing.item, apiOrigin);
  const sellerAvatarUrl = outfitArtUrl(listing.seller.avatarUrl, apiOrigin);

  return (
    <section className="screen item-detail-screen">
      <div className="detail-image">
        <span className="stage-sparkle stage-sparkle-left" aria-hidden="true">
          ✦
        </span>
        <span className="stage-sparkle stage-sparkle-right" aria-hidden="true">
          ✧
        </span>
        {imageUrl ? (
          <img src={imageUrl} alt={listing.item.name} />
        ) : (
          <span aria-hidden="true">🎁</span>
        )}
      </div>
      <article className="surface-card item-introduction">
        <h2>이 물건이 지나온 이야기</h2>
        <div
          className={
            sellerAvatarUrl
              ? "owner-story-layout with-outfit"
              : "owner-story-layout"
          }
        >
          {sellerAvatarUrl && (
            <figure className="owner-story-outfit">
              <img src={sellerAvatarUrl} alt="이전 주인의 공개 코디" />
              <figcaption>이전 주인의 코디</figcaption>
            </figure>
          )}
          <div className="owner-story-copy">
            <h3>루미 &amp; 로아의 소개</h3>
            <p>
              {listing.story?.intro ?? "아직 이 물건에 담긴 이야기가 없어요."}
            </p>
            {listing.story?.sellerStory && (
              <section className="owner-story-note">
                <h3>이전 주인이 남긴 사연</h3>
                <blockquote>{listing.story.sellerStory}</blockquote>
              </section>
            )}
          </div>
        </div>
        {listing.seller.tags.length > 0 && (
          <div className="tag-row">
            {listing.seller.tags.map((tag) => (
              <Tag key={tag}>{tag}</Tag>
            ))}
          </div>
        )}
      </article>
      <div className="action-row">
        <button
          className="secondary-button"
          type="button"
          onClick={() => onTrade("EXCHANGE")}
          disabled={!listing.exchangeCondition}
        >
          교환하기
        </button>
        <button
          className="primary-button"
          type="button"
          onClick={() => onTrade("PURCHASE")}
          disabled={listing.purchasePrice === null}
        >
          구매하기
        </button>
      </div>
    </section>
  );
}
