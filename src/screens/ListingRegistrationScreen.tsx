import { StatusCard } from "../components/StatusCard";
import { FormEvent, useEffect, useMemo, useRef, useState } from "react";

import type {
  CaravanApi,
  CreateListingRequest,
  InventoryEntry,
  Item,
  Listing,
  Outfit,
  OutfitAnalysis,
} from "../types/marketplace";
import {
  apiErrorCode,
  isAbortError,
  marketplaceErrorMessage,
} from "../utils/api-errors";

import { itemArtUrl } from "../utils/item-art";
import { outfitArtUrl } from "../utils/outfit-art";

type Props = {
  api: CaravanApi | null;
  apiOrigin: string;
  initialItem: InventoryEntry | null;
  sessionError: string | null;
  onCreated: (result: RegistrationResult) => void;
  onRetrySession: () => void;
};

export type RegistrationResult = {
  listing: Listing;
  outfitAssetId: string | null;
  sellerStory: string | null;
  analyzeOutfit: boolean;
  outfitAnalysis: OutfitAnalysis | null;
};

export function ListingRegistrationScreen({
  api,
  apiOrigin,
  initialItem,
  sessionError,
  onCreated,
  onRetrySession,
}: Props) {
  const [inventory, setInventory] = useState<InventoryEntry[]>([]);
  const [outfits, setOutfits] = useState<Outfit[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);
  const [itemId, setItemId] = useState(initialItem?.item.id ?? "");
  const [outfitAssetId, setOutfitAssetId] = useState("");
  const [story, setStory] = useState("");
  const [purchasePrice, setPurchasePrice] = useState("200");
  const [catalog, setCatalog] = useState<Item[]>([]);
  const [exchangeItemId, setExchangeItemId] = useState("");
  const [exchangeQuantity, setExchangeQuantity] = useState("1");
  const [includeOutfitTraits, setIncludeOutfitTraits] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [createdListing, setCreatedListing] = useState<Listing | null>(null);

  const submission = useRef<AbortController | null>(null);

  useEffect(() => () => submission.current?.abort(), []);

  useEffect(() => {
    if (!api) return;
    const controller = new AbortController();
    setLoading(true);
    setLoadError(null);
    Promise.all([
      api.inventory({ signal: controller.signal }),
      api.outfits({ signal: controller.signal }),
      api.catalog({ signal: controller.signal }),
    ])
      .then(([nextInventory, nextOutfits, nextCatalog]) => {
        if (controller.signal.aborted) return;
        setCatalog(nextCatalog.filter((item) => item.transferable));
        setInventory(nextInventory);
        setOutfits(nextOutfits);
        const eligible = nextInventory.filter(canRegister);
        setItemId((current) =>
          eligible.some((entry) => entry.item.id === current)
            ? current
            : (eligible[0]?.item.id ?? ""),
        );
        setOutfitAssetId((current) =>
          nextOutfits.some((outfit) => outfit.assetId === current)
            ? current
            : (nextOutfits[0]?.assetId ?? ""),
        );
      })
      .catch((reason: unknown) => {
        if (isAbortError(reason)) return;
        setLoadError(
          marketplaceErrorMessage(reason, "등록 정보를 불러오지 못했어요."),
        );
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, [api, reloadKey]);

  const eligibleInventory = useMemo(
    () => inventory.filter(canRegister),
    [inventory],
  );
  const selectedEntry =
    eligibleInventory.find((entry) => entry.item.id === itemId) ?? null;

  const selectedOutfitIndex = outfits.findIndex(
    (outfit) => outfit.assetId === outfitAssetId,
  );
  const itemImage = selectedEntry
    ? itemArtUrl(selectedEntry.item, apiOrigin)
    : null;
  const outfitImage = outfitArtUrl(
    outfits[selectedOutfitIndex]?.imageUrl ?? null,
    apiOrigin,
  );
  const exchangeItem = catalog.find((item) => item.id === exchangeItemId);

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (!api || submission.current) return;
    if (!selectedEntry)
      return setFormError("등록할 수 있는 물건을 선택해 주세요.");
    const price = purchasePrice === "" ? null : Number(purchasePrice);
    if (
      price !== null &&
      (!Number.isInteger(price) || price < 1 || price > 9999)
    )
      return setFormError("판매 가격은 1~9,999 사이의 정수로 입력해 주세요.");
    const quantity = Number(exchangeQuantity);
    if (exchangeItemId && (!Number.isSafeInteger(quantity) || quantity < 1))
      return setFormError("교환 수량은 1개 이상의 정수로 입력해 주세요.");
    if (price === null && !exchangeItemId)
      return setFormError("판매 가격이나 교환할 물건을 설정해 주세요.");
    if (story.trim().length > 120)
      return setFormError("사연은 120자 이하로 입력해 주세요.");

    const controller = new AbortController();
    submission.current = controller;
    setSubmitting(true);
    setFormError(null);
    try {
      const outfitAnalysis =
        includeOutfitTraits && outfitAssetId
          ? await api.analyze(outfitAssetId, { signal: controller.signal })
          : null;
      controller.signal.throwIfAborted();
      const body: CreateListingRequest = {
        itemId: selectedEntry.item.id,
        outfitAssetId: outfitAssetId || null,
        sellerTags: outfitAnalysis?.tags.slice(0, 8) ?? [],
        sellerStory: story.trim() || null,
        purchasePrice: price,
        exchangeCondition: exchangeItemId
          ? { itemId: exchangeItemId, quantity }
          : null,
      };
      const listing = await api.register(body);
      if (controller.signal.aborted) return;
      setCreatedListing(listing);
      onCreated({
        listing,
        outfitAssetId: outfitAssetId || null,
        sellerStory: story.trim() || null,
        analyzeOutfit: includeOutfitTraits,
        outfitAnalysis,
      });
    } catch (reason: unknown) {
      if (!controller.signal.aborted)
        setFormError(registerErrorMessage(reason));
    } finally {
      submission.current = null;
      if (!controller.signal.aborted) setSubmitting(false);
    }
  };

  if (!api && !sessionError)
    return <StatusCard centered title="등록 화면을 준비하는 중이에요" busy />;
  if (sessionError || loadError)
    return (
      <StatusCard
        centered
        title="등록 정보를 불러오지 못했어요"
        description={sessionError ?? loadError ?? undefined}
        onRetry={() =>
          sessionError ? onRetrySession() : setReloadKey((key) => key + 1)
        }
      />
    );
  if (loading)
    return <StatusCard centered title="등록할 물건을 확인하는 중이에요" busy />;
  if (createdListing)
    return (
      <section className="screen">
        <div className="surface-card registration-success">
          <div className="complete-icon">✦</div>
          <p className="eyebrow">등록 초안 생성 완료</p>
          <h1>{createdListing.item.name}</h1>
          <p>상인의 소개를 만들 준비가 됐어요.</p>
          <small>
            상품 ID {createdListing.id} · revision {createdListing.revision}
          </small>
        </div>
      </section>
    );

  return (
    <form
      className="screen registration-form compact-registration"
      onSubmit={submit}
    >
      <section className="surface-card lumi-dialogue registration-guide">
        <img className="lumi-portrait" src="/images/lumi-dialogue.png" alt="" />
        <div className="lumi-speech">
          <h1>루미</h1>
          <p>
            어떤 물건을 맡겨볼래? 코디나 사연도 들려주면 다음 여행자에게 소개해
            줄게.
          </p>
        </div>
      </section>

      <fieldset className="registration-panel">
        <legend>✦ 가방에 맡길 물건</legend>
        <div className="registration-item-field">
          <RegistrationPreview imageUrl={itemImage} />
          <label className="field-label">
            맡길 물건 (1개)
            <select
              value={itemId}
              onChange={(event) => setItemId(event.target.value)}
              disabled={eligibleInventory.length === 0}
            >
              {eligibleInventory.length === 0 ? (
                <option value="">등록 가능한 물건 없음</option>
              ) : (
                eligibleInventory.map((entry) => (
                  <option value={entry.item.id} key={entry.item.id}>
                    {entry.item.name} · 보유 {entry.quantity}개
                  </option>
                ))
              )}
            </select>
          </label>
        </div>
      </fieldset>

      <fieldset className="registration-panel">
        <legend>✦ 물건에 담을 이야기</legend>
        <div className="registration-item-field">
          <RegistrationPreview imageUrl={outfitImage} outfit />
          <label className="field-label">
            소개에 사용할 코디
            <select
              value={outfitAssetId}
              onChange={(event) => {
                setOutfitAssetId(event.target.value);
                if (!event.target.value) setIncludeOutfitTraits(false);
              }}
            >
              <option value="">코디 선택 안 함</option>
              {outfits.map((outfit, index) => (
                <option value={outfit.assetId} key={outfit.assetId}>
                  코디 {index + 1}
                </option>
              ))}
            </select>
          </label>
        </div>
        <label className="registration-consent">
          <input
            type="checkbox"
            checked={includeOutfitTraits}
            disabled={!outfitAssetId}
            onChange={(event) => setIncludeOutfitTraits(event.target.checked)}
          />
          선택한 코디 특징으로 소개 초안 만들기
        </label>
        <label className="field-label">
          <span className="registration-field-heading">
            한 줄 사연 (선택)
            <span aria-hidden="true">{story.length}/120</span>
          </span>
          <textarea
            value={story}
            maxLength={120}
            rows={3}
            placeholder="이 물건을 어떤 코디에 즐겨 썼어?"
            onChange={(event) => setStory(event.target.value)}
          />
        </label>
      </fieldset>

      <fieldset className="registration-panel">
        <legend>✦ 거래 조건</legend>
        <label className="field-label">
          판매 가격 (선택)
          <span className="registration-price">
            <input
              type="number"
              min="1"
              max="9999"
              inputMode="numeric"
              value={purchasePrice}
              onChange={(event) => setPurchasePrice(event.target.value)}
            />
            <span>재화</span>
          </span>
        </label>
        <div className="registration-item-field">
          <RegistrationPreview
            imageUrl={exchangeItem ? itemArtUrl(exchangeItem, apiOrigin) : null}
          />
          <label className="field-label">
            교환으로 받을 물건
            <select
              value={exchangeItemId}
              onChange={(event) => setExchangeItemId(event.target.value)}
            >
              <option value="">교환 없이 등록</option>
              {catalog.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.name}
                </option>
              ))}
            </select>
          </label>
        </div>
        {exchangeItemId && (
          <label className="field-label">
            교환으로 받을 수량
            <input
              type="number"
              min="1"
              step="1"
              inputMode="numeric"
              required
              value={exchangeQuantity}
              onChange={(event) => setExchangeQuantity(event.target.value)}
            />
          </label>
        )}
      </fieldset>
      {formError && (
        <p className="form-error" role="alert">
          {formError}
        </p>
      )}
      <button
        className="merchant-bag-button registration-create-button"
        type="submit"
        disabled={submitting || eligibleInventory.length === 0}
      >
        {submitting ? "등록 초안을 만드는 중…" : "상인의 소개 만들어보기"}
      </button>
      <small className="registration-notice">
        소개와 공개 범위는 다음 화면에서 다시 확인할 수 있어요.
      </small>
    </form>
  );
}

function RegistrationPreview({
  imageUrl,
  outfit = false,
}: {
  imageUrl: string | null;
  outfit?: boolean;
}) {
  return (
    <span
      className={`registration-preview${outfit ? " outfit" : ""}`}
      aria-hidden="true"
    >
      {imageUrl ? <img src={imageUrl} alt="" /> : "✧"}
    </span>
  );
}

function canRegister(entry: InventoryEntry) {
  return (
    entry.item.transferable && entry.quantity - entry.reservedQuantity >= 2
  );
}

function registerErrorMessage(reason: unknown) {
  if (apiErrorCode(reason) === "INVALID_TERMS")
    return "판매 가격과 교환 조건을 다시 확인해 주세요.";
  return marketplaceErrorMessage(reason, "등록 초안을 만들지 못했어요.");
}
