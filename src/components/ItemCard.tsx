import { itemArtUrl } from "../utils/item-art";
import type { Listing } from "../types/marketplace";

type ItemCardProps = {
  apiOrigin: string;
  listing: Listing;
  revealed: boolean;
  locked: boolean;
  onReveal: () => void;
  onSelect: () => void;
};

export function ItemCard({
  apiOrigin,
  listing,
  revealed,
  locked,
  onReveal,
  onSelect,
}: ItemCardProps) {
  const imageUrl = itemArtUrl(listing.item, apiOrigin);
  const price =
    listing.purchasePrice !== null
      ? `${listing.purchasePrice.toLocaleString("ko-KR")} 데모 재화`
      : "교환 상품";

  return (
    <button
      className={`item-card reveal-card${revealed ? " is-revealed" : ""}`}
      type="button"
      disabled={locked}
      aria-label={
        revealed
          ? `${listing.item.name}, ${price}, 상세 보기`
          : locked
            ? "열기 기회를 모두 사용한 카드"
            : "가방 속 물건 열기"
      }
      onClick={revealed ? onSelect : onReveal}
    >
      <span className="reveal-card-rotor" aria-hidden="true">
        <span className="reveal-card-face reveal-card-curtain">
          <span className="reveal-card-seal">✦</span>
          <strong>가방 속 물건</strong>
          <small>{locked ? "열기 기회 소진" : "눌러서 열기"}</small>
        </span>
        <span className="reveal-card-face reveal-card-item">
          <span className="item-placeholder">
            {imageUrl ? <img src={imageUrl} alt="" /> : <span>🎁</span>}
          </span>
          <strong>{listing.item.name}</strong>
          <span>{price}</span>
          <small>상세 보기 →</small>
        </span>
      </span>
    </button>
  );
}
