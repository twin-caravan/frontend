import { StatusCard } from "../components/StatusCard";
import { itemArtUrl } from "../utils/item-art";
import { outfitArtUrl } from "../utils/outfit-art";
import { useEffect, useState } from "react";

import { Tag } from "../components/Tag";
import { GenerationFallbackNotice } from "../components/GenerationFallbackNotice";
import type {
  CaravanApi,
  ConnectionResponse,
  Listing,
  Outfit,
  OutfitAnalysis,
} from "../types/marketplace";
import { isAbortError, marketplaceErrorMessage } from "../utils/api-errors";

type ConnectionMessageScreenProps = {
  api: CaravanApi;
  apiOrigin: string;
  listing: Listing;
  onContinue: () => void;
};

export function ConnectionMessageScreen({
  api,
  apiOrigin,
  listing,
  onContinue,
}: ConnectionMessageScreenProps) {
  const [outfits, setOutfits] = useState<Outfit[]>([]);
  const [selectedAssetId, setSelectedAssetId] = useState<string | null>(null);
  const [outfitsLoading, setOutfitsLoading] = useState(true);
  const [outfitsError, setOutfitsError] = useState<string | null>(null);
  const [outfitsReloadKey, setOutfitsReloadKey] = useState(0);
  const [analysis, setAnalysis] = useState<OutfitAnalysis | null>(null);
  const [result, setResult] = useState<{
    connection: ConnectionResponse;
    sellerAvatarUrl: string | null;
  } | null>(null);
  const connection = result?.connection;
  const [connecting, setConnecting] = useState(false);
  const [connectionError, setConnectionError] = useState<string | null>(null);
  const [connectionReloadKey, setConnectionReloadKey] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    setOutfitsLoading(true);
    setOutfitsError(null);
    api
      .outfits({ signal: controller.signal })
      .then((items) => {
        setOutfits(items);
        setSelectedAssetId((current) =>
          current && items.some((item) => item.assetId === current)
            ? current
            : (items[0]?.assetId ?? null),
        );
      })
      .catch((reason: unknown) => {
        if (isAbortError(reason)) return;
        setOutfitsError(
          marketplaceErrorMessage(reason, "코디를 불러오지 못했어요."),
        );
      })
      .finally(() => {
        if (!controller.signal.aborted) setOutfitsLoading(false);
      });
    return () => controller.abort();
  }, [api, outfitsReloadKey]);

  useEffect(() => {
    if (!selectedAssetId) {
      setAnalysis(null);
      setResult(null);
      return;
    }

    const controller = new AbortController();
    setAnalysis(null);
    setResult(null);
    setConnectionError(null);
    setConnecting(true);

    api
      .analyze(selectedAssetId, { signal: controller.signal })
      .then((result) => {
        if (controller.signal.aborted) return null;
        setAnalysis(result);
        return api.connection(
          listing.id,
          {
            buyerTags: result.tags,
            request: "내 코디와 이 물건이 어떻게 어울릴까?",
          },
          { signal: controller.signal },
        );
      })
      .then(async (connection) => {
        if (!connection || controller.signal.aborted) return;
        // A seller can withdraw their portrait after the buyer opens the bag.
        const latest = await api.listing(listing.id, {
          signal: controller.signal,
        });
        if (!controller.signal.aborted)
          setResult({ connection, sellerAvatarUrl: latest.seller.avatarUrl });
      })
      .catch((reason: unknown) => {
        if (isAbortError(reason)) return;
        setConnectionError(
          marketplaceErrorMessage(reason, "취향 연결 멘트를 만들지 못했어요."),
        );
      })
      .finally(() => {
        if (!controller.signal.aborted) setConnecting(false);
      });

    return () => controller.abort();
  }, [api, listing.id, selectedAssetId, connectionReloadKey]);

  const imageUrl = itemArtUrl(listing.item, apiOrigin);
  const selectedOutfit = outfits.find(
    (outfit) => outfit.assetId === selectedAssetId,
  );
  const myOutfitUrl = outfitArtUrl(selectedOutfit?.imageUrl ?? null, apiOrigin);
  const ownerOutfitUrl = outfitArtUrl(
    result?.sellerAvatarUrl ?? null,
    apiOrigin,
  );

  return (
    <section className="screen connection-screen">
      <div className="surface-card connection-heading">
        <p className="eyebrow">✦ 루미 &amp; 로아의 취향 연결</p>
        <h1>네 코디와 이어볼게</h1>
        <p>지금 입고 있는 분위기와 이 물건이 어떻게 어울리는지 살펴보자.</p>
      </div>

      {outfitsLoading && (
        <StatusCard
          retryStyle="secondary"
          title="코디를 불러오는 중이에요"
          busy
        />
      )}
      {outfitsError && (
        <StatusCard
          retryStyle="secondary"
          title="코디를 불러오지 못했어요"
          description={outfitsError}
          onRetry={() => setOutfitsReloadKey((key) => key + 1)}
        />
      )}
      {!outfitsLoading && !outfitsError && outfits.length === 0 && (
        <StatusCard
          retryStyle="secondary"
          title="연결할 코디가 없어요"
          description="코디를 등록하면 루미와 로아가 어울리는 점을 찾아줄게요."
        />
      )}

      {outfits.length > 0 && (
        <div className="surface-card">
          <h2>내 코디 선택</h2>
          <div
            className="outfit-picker"
            role="radiogroup"
            aria-label="분석할 코디"
          >
            {outfits.map((outfit) => {
              const selected = selectedAssetId === outfit.assetId;
              return (
                <button
                  className={`outfit-option${selected ? " selected" : ""}`}
                  type="button"
                  role="radio"
                  aria-checked={selected}
                  key={outfit.assetId}
                  onClick={() => setSelectedAssetId(outfit.assetId)}
                >
                  <img
                    src={outfitArtUrl(outfit.imageUrl, apiOrigin) ?? undefined}
                    alt="구매자의 코디"
                  />
                  <span>{selected ? "선택됨" : "이 코디 선택"}</span>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {connecting && (
        <StatusCard
          retryStyle="secondary"
          title={
            analysis
              ? "어울리는 이야기를 만드는 중이에요"
              : "코디의 분위기를 살펴보는 중이에요"
          }
          description="루미와 로아가 취향의 연결점을 찾고 있어요."
          busy
        />
      )}

      {connectionError && (
        <StatusCard
          retryStyle="secondary"
          title="연결 멘트를 가져오지 못했어요"
          description={connectionError}
          onRetry={() => setConnectionReloadKey((key) => key + 1)}
        />
      )}

      {analysis && connection && !connecting && !connectionError && (
        <article className="surface-card connection-result">
          <div className="connection-pair">
            <figure>
              <div className="connection-pair-art">
                {myOutfitUrl && <img src={myOutfitUrl} alt="" />}
              </div>
              <figcaption>내 코디</figcaption>
            </figure>
            <figure>
              <div className="connection-pair-art">
                {ownerOutfitUrl || imageUrl ? (
                  <img src={ownerOutfitUrl ?? imageUrl ?? undefined} alt="" />
                ) : (
                  <span aria-hidden="true">🎁</span>
                )}
              </div>
              <figcaption>
                {ownerOutfitUrl ? "이전 주인의 코디" : listing.item.name}
              </figcaption>
            </figure>
          </div>
          <div className="tag-row">
            {analysis.tags.map((tag) => (
              <Tag key={tag}>{tag}</Tag>
            ))}
          </div>
          <blockquote aria-live="polite">“{connection.connection}”</blockquote>
          {connection.generationMode === "TEMPLATE" && (
            <GenerationFallbackNotice />
          )}
        </article>
      )}

      <button
        className="primary-button"
        type="button"
        onClick={onContinue}
        disabled={
          outfitsLoading ||
          connecting ||
          (!connection &&
            !outfitsError &&
            !connectionError &&
            outfits.length > 0)
        }
      >
        {connection ? "거래 방식 선택하기" : "연결 멘트 없이 계속"}
      </button>
    </section>
  );
}
