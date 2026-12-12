import { StatusCard } from "../components/StatusCard";
import { itemArtUrl } from "../utils/item-art";
import { useEffect, useState } from "react";

import type { CaravanApi, InventoryEntry } from "../types/marketplace";
import { isAbortError, marketplaceErrorMessage } from "../utils/api-errors";

type Props = {
  api: CaravanApi | null;
  apiOrigin: string;
  sessionError: string | null;
  selectedItemId: string | null;
  onRetrySession: () => void;
  onSelectItem: (entry: InventoryEntry | null) => void;
  onStartRegistration: () => void;
  onOpenHistory: () => void;
};

export function WardrobeScreen({
  api,
  apiOrigin,
  sessionError,
  selectedItemId,
  onRetrySession,
  onSelectItem,
  onStartRegistration,
  onOpenHistory,
}: Props) {
  const [inventory, setInventory] = useState<InventoryEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    if (!api) return;
    const controller = new AbortController();
    setLoading(true);
    setError(null);
    api
      .inventory({ signal: controller.signal })
      .then(setInventory)
      .catch((reason: unknown) => {
        if (isAbortError(reason)) return;
        setError(marketplaceErrorMessage(reason, "옷장을 불러오지 못했어요."));
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, [api, reloadKey]);

  const retry = () =>
    sessionError ? onRetrySession() : setReloadKey((key) => key + 1);

  return (
    <section className="screen wardrobe-screen">
      <div className="surface-card wardrobe-heading">
        <h1>내 취향이 모이는 곳</h1>
        <p>상품 등록은 보유 수량이 2개 이상인 물건만 가능합니다.</p>
      </div>
      {!api && !sessionError && (
        <StatusCard title="옷장을 여는 중이에요" busy />
      )}
      {(sessionError || error) && (
        <StatusCard
          title="옷장을 불러오지 못했어요"
          description={sessionError ?? error ?? undefined}
          onRetry={retry}
        />
      )}
      {api && loading && (
        <StatusCard title="보유 아이템을 확인하는 중이에요" busy />
      )}
      {api && !loading && !error && inventory.length === 0 && (
        <StatusCard
          title="아직 옷장이 비어 있어요"
          description="거래로 얻은 물건이 이곳에 차곡차곡 쌓일 거예요."
        />
      )}
      {api && !loading && !error && inventory.length > 0 && (
        <div className="wardrobe-grid">
          {inventory.map((entry) => {
            const available = Math.max(
              0,
              entry.quantity - entry.reservedQuantity,
            );
            const canRegister = entry.item.transferable && available >= 2;
            const selected = selectedItemId === entry.item.id;
            const imageUrl = itemArtUrl(entry.item, apiOrigin);
            return (
              <button
                className={`wardrobe-card${selected ? " selected" : ""}`}
                type="button"
                key={entry.item.id}
                disabled={!canRegister}
                title={
                  canRegister
                    ? "등록할 아이템 선택"
                    : "사용 가능한 수량이 2개 이상 필요해요"
                }
                onClick={() => onSelectItem(selected ? null : entry)}
              >
                <div className="wardrobe-image">
                  {imageUrl ? <img src={imageUrl} alt="" /> : <span>🎁</span>}
                </div>
                <strong>{entry.item.name}</strong>
                <small>
                  보유 {entry.quantity}개
                  {entry.reservedQuantity > 0
                    ? ` · 예약 ${entry.reservedQuantity}개`
                    : ""}
                </small>
                {selected && (
                  <span className="wardrobe-check" aria-label="선택됨">
                    ✓
                  </span>
                )}
              </button>
            );
          })}
        </div>
      )}
      {api && !loading && !error && inventory.length > 0 && (
        <div className="wardrobe-actions">
          <button
            className="wardrobe-cta wardrobe-register"
            type="button"
            onClick={onStartRegistration}
          >
            중복 아이템에 취향 담기
          </button>
          <button
            className="wardrobe-cta wardrobe-history"
            type="button"
            onClick={onOpenHistory}
          >
            거래 내역
          </button>
        </div>
      )}
    </section>
  );
}
