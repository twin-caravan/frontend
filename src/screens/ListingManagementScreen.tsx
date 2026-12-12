import { statusLabel } from "../utils/listing-status";
import { StatusCard } from "../components/StatusCard";
import { itemArtUrl } from "../utils/item-art";
import { clearDraftSession } from "../utils/draft-session";
import { useEffect, useState } from "react";

import { Tag } from "../components/Tag";
import type { CaravanApi, Listing } from "../types/marketplace";
import {
  isAbortError,
  marketplaceErrorMessage,
  needsLatestListing,
} from "../utils/api-errors";

type Action = "withdraw" | "withdraw-story";
type Props = {
  api: CaravanApi;
  apiOrigin: string;
  initialListing: Listing;
  onChange: (listing: Listing) => void;
  onReturn: () => void;
  onResume: (listing: Listing) => void;
};

export function ListingManagementScreen({
  api,
  apiOrigin,
  initialListing,
  onChange,
  onReturn,
  onResume,
}: Props) {
  const [listing, setListing] = useState(initialListing);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);
  const [action, setAction] = useState<Action | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setLoadError(null);
    api
      .listing(initialListing.id, { signal: controller.signal })
      .then((result) => {
        setListing(result);
        onChange(result);
      })
      .catch((reason: unknown) => {
        if (isAbortError(reason)) return;
        setLoadError(
          marketplaceErrorMessage(
            reason,
            "상품의 최신 상태를 불러오지 못했어요.",
          ),
        );
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, [api, initialListing.id, onChange, reloadKey]);

  const canWithdraw = listing.status === "DRAFT" || listing.status === "ACTIVE";
  const hasPublicInfo = Boolean(
    listing.story || listing.seller.avatarUrl || listing.seller.tags.length,
  );
  const canWithdrawStory =
    (listing.status === "ACTIVE" || listing.status === "SOLD") && hasPublicInfo;
  const imageUrl = itemArtUrl(listing.item, apiOrigin);

  const confirmAction = async () => {
    if (!action || submitting) return;
    setSubmitting(true);
    setActionError(null);
    try {
      if (action === "withdraw") {
        await api.withdraw(listing.id, listing.revision);
        clearDraftSession(listing.id);
      } else await api.withdrawStory(listing.id, listing.revision);
      const latest = await api.listing(listing.id);
      setListing(latest);
      onChange(latest);
      setSuccessMessage(
        action === "withdraw"
          ? "등록을 취소하고 예약 수량을 해제했어요."
          : "소개와 아바타 공개를 철회했어요.",
      );
      setAction(null);
    } catch (reason: unknown) {
      setActionError(
        marketplaceErrorMessage(
          reason,
          "요청을 처리하지 못했어요. 최신 상태를 확인해 주세요.",
        ),
      );
      if (needsLatestListing(reason)) setReloadKey((key) => key + 1);
    } finally {
      setSubmitting(false);
    }
  };

  if (loading)
    return <StatusCard centered title="상품 상태를 확인하는 중이에요" busy />;
  if (loadError)
    return (
      <StatusCard
        centered
        title="상품을 불러오지 못했어요"
        description={loadError}
        onRetry={() => setReloadKey((key) => key + 1)}
      />
    );

  return (
    <section className="screen management-screen">
      <article className="surface-card management-summary">
        <div className="management-product">
          {imageUrl ? <img src={imageUrl} alt="" /> : <span>🎁</span>}
          <div>
            <span className={`listing-status ${listing.status.toLowerCase()}`}>
              {statusLabel(listing.status)}
            </span>
            <h1>{listing.item.name}</h1>
            <small>
              revision {listing.revision} · {formatDate(listing.createdAt)}
            </small>
          </div>
        </div>
        <dl>
          <div>
            <dt>판매 가격</dt>
            <dd>
              {listing.purchasePrice !== null
                ? `${listing.purchasePrice.toLocaleString("ko-KR")} 데모 재화`
                : "없음"}
            </dd>
          </div>
          <div>
            <dt>교환 조건</dt>
            <dd>
              {listing.exchangeCondition
                ? `${listing.exchangeCondition.itemId} ${listing.exchangeCondition.quantity}개`
                : "없음"}
            </dd>
          </div>
        </dl>
      </article>

      <article className="surface-card management-public-info">
        <h2>현재 공개 정보</h2>
        <p>{listing.story?.intro ?? "공개된 소개가 없어요."}</p>
        <div className="management-seller">
          <span>
            {listing.seller.avatarUrl ? "아바타 공개" : "아바타 비공개"}
          </span>
          <span>{listing.seller.nickname}</span>
        </div>
        {listing.seller.tags.length > 0 && (
          <div className="tag-row">
            {listing.seller.tags.map((tag) => (
              <Tag key={tag}>{tag}</Tag>
            ))}
          </div>
        )}
        {listing.story?.sellerStory && (
          <blockquote>“{listing.story.sellerStory}”</blockquote>
        )}
      </article>

      {successMessage && (
        <p className="management-success" role="status">
          {successMessage}
        </p>
      )}
      {actionError && (
        <div className="management-error" role="alert">
          <span>{actionError}</span>
          <button type="button" onClick={() => setReloadKey((key) => key + 1)}>
            최신 상태 불러오기
          </button>
        </div>
      )}

      {!action && (
        <div className="management-actions">
          {listing.status === "DRAFT" && (
            <button
              className="primary-button"
              type="button"
              onClick={() => onResume(listing)}
            >
              작성 이어가기
            </button>
          )}
          <button
            className="secondary-button"
            type="button"
            disabled={!canWithdraw}
            onClick={() => {
              setAction("withdraw");
              setActionError(null);
            }}
          >
            등록 취소
          </button>
          <button
            className="secondary-button"
            type="button"
            disabled={!canWithdrawStory}
            onClick={() => {
              setAction("withdraw-story");
              setActionError(null);
            }}
          >
            소개·아바타 공개 철회
          </button>
        </div>
      )}

      {action && (
        <div
          className={`surface-card management-confirm ${action === "withdraw" ? "danger" : "privacy"}`}
          role="alertdialog"
          aria-labelledby="management-confirm-title"
        >
          <h2 id="management-confirm-title">
            {action === "withdraw"
              ? "등록을 취소할까요?"
              : "공개 정보를 철회할까요?"}
          </h2>
          <p>
            {action === "withdraw"
              ? "등록을 취소하면 예약된 아이템이 옷장으로 돌아갑니다."
              : "소개와 아바타가 비공개 처리됩니다. 거래 기록과 상품 상태는 유지됩니다."}
          </p>
          <div>
            <button
              className="secondary-button"
              type="button"
              onClick={() => setAction(null)}
              disabled={submitting}
            >
              돌아가기
            </button>
            <button
              className="primary-button"
              type="button"
              onClick={confirmAction}
              disabled={submitting}
            >
              {submitting ? "처리하는 중…" : "확인"}
            </button>
          </div>
        </div>
      )}

      <button
        className="merchant-bag-button"
        type="button"
        onClick={onReturn}
        disabled={submitting}
      >
        내 등록품으로 돌아가기
      </button>
    </section>
  );
}

function formatDate(value: string) {
  return new Date(value).toLocaleDateString("ko-KR");
}
