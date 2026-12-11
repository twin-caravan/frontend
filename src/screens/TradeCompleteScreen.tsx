import type { Listing, Trade } from "../types/marketplace";

type Props = { listing: Listing; sentItemName: string | null; trade: Trade; onReturn: () => void };

export function TradeCompleteScreen({ listing, sentItemName, trade, onReturn }: Props) {
  return (
    <section className="screen centered-screen">
      <div className="surface-card trade-complete-card">
        <div className="complete-icon">✦</div>
        <p className="eyebrow">{trade.mode === "PURCHASE" ? "구매 완료" : "교환 완료"}</p>
        <h1>새로운 이야기가 시작됐어!</h1>
        <p><strong>{listing.item.name} {trade.receivedQuantity}개</strong>를 받았어요.</p>
        <div className="completion-summary">
          {trade.mode === "PURCHASE" ? <span>{trade.paidCoins.toLocaleString("ko-KR")} 데모 재화 사용</span> : <span>{sentItemName ?? trade.sentItems[0]?.itemId} {trade.sentItems[0]?.quantity}개 전달</span>}
          <small>{new Date(trade.createdAt).toLocaleString("ko-KR")}</small>
        </div>
        <button className="primary-button" type="button" onClick={onReturn}>가방으로 돌아가기</button>
      </div>
    </section>
  );
}
