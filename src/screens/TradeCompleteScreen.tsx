export function TradeCompleteScreen({ onReturn }: { onReturn: () => void }) {
  return (
    <section className="screen centered-screen">
      <div className="surface-card">
        <div className="complete-icon">✦</div>
        <h1>새로운 이야기가 시작됐어!</h1>
        <p>별빛 리본 모자 1개를 받았어요.</p>
        <button className="primary-button" type="button" onClick={onReturn}>가방으로 돌아가기</button>
      </div>
    </section>
  );
}
