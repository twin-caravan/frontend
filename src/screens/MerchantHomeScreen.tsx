export function MerchantHomeScreen({ onOpenBag }: { onOpenBag: () => void }) {
	return (
		<section className="screen merchant-home">
			<div className="merchant-hero">
				<img
					src="/images/merchants-hero.png"
					alt="꽃이 만발한 마차 앞에서 여행자를 반기는 루미와 로아"
				/>
			</div>
			<div className="surface-card merchant-welcome-card">
				<p className="merchant-name">✦ 루미 &amp; 로아</p>
				<h1>어서 와, 여행자!</h1>
				<p>
					누군가의 취향이 담긴 물건을 가져왔어.
					<br />
					어떤 여행자에게서 왔는지 들어볼래?
				</p>
				<span className="merchant-whisper">
					✧ 누군가의 취향이 담긴 물건 ✧
				</span>
			</div>
			<button
				className="merchant-bag-button"
				type="button"
				onClick={onOpenBag}>
				상인의 가방 열기
			</button>
			<small className="demo-notice">
				데모 환경 · 실제 결제는 진행되지 않아요
			</small>
		</section>
	);
}
