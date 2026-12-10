import { SegmentedTabs } from "../components/SegmentedTabs";

export function TradeConfirmScreen({ onComplete }: { onComplete: () => void }) {
  return (
    <section className="screen">
      <SegmentedTabs labels={["교환", "구매"]} active={1} />
      <article className="surface-card">
        <h2>거래 내용을 확인해줘</h2>
        <p>보내기: <strong>300 데모 재화</strong></p>
        <div className="trade-visual">✿ ⇄ 👒</div>
        <p>받기: <strong>별빛 리본 모자 1개</strong></p>
        <label className="agreement"><input type="checkbox" /> 품목과 수량을 확인했어요.</label>
        <button className="primary-button" type="button" onClick={onComplete}>모의 구매 확정하기</button>
      </article>
    </section>
  );
}
