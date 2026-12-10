export function MerchantHomeScreen({ onOpenBag }: { onOpenBag: () => void }) {
  return (
    <section className="screen merchant-home">
      <div className="hero-placeholder">✦ 루미 &amp; 로아 ✦</div>
      <div className="surface-card">
        <p className="eyebrow">✦ 루미 &amp; 로아</p>
        <h1>어서 와, 여행자!</h1>
        <p>누군가의 취향이 담긴 물건을 가져왔어.</p>
        <button className="primary-button" type="button" onClick={onOpenBag}>상인의 가방 열기</button>
      </div>
    </section>
  );
}
