import { SegmentedTabs } from "../components/SegmentedTabs";
import { Tag } from "../components/Tag";

export function ItemDetailScreen({ onTrade }: { onTrade: () => void }) {
  return (
    <section className="screen">
      <SegmentedTabs labels={["물건 소개", "이전 주인의 코디"]} />
      <div className="detail-image">👒</div>
      <article className="surface-card">
        <h2>루미 &amp; 로아가 전하는 분위기</h2>
        <p>고요한 밤하늘 같은 코디를 즐기던 여행자에게서 온 모자야.</p>
        <div className="tag-row"><Tag>푸른빛</Tag><Tag>별 장식</Tag><Tag>차분함</Tag></div>
      </article>
      <div className="action-row">
        <button className="secondary-button" type="button" onClick={onTrade}>교환하기</button>
        <button className="primary-button" type="button" onClick={onTrade}>구매하기</button>
      </div>
    </section>
  );
}
