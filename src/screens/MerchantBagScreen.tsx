import { ItemCard } from "../components/ItemCard";

export function MerchantBagScreen({ onSelectItem }: { onSelectItem: () => void }) {
  return (
    <section className="screen">
      <div className="surface-card">
        <h2>루미의 한마디</h2>
        <p>각기 다른 여행자의 취향을 가방에 담아왔어. 마음이 닿는 물건을 골라봐.</p>
      </div>
      <div className="item-grid">
        <ItemCard onSelect={onSelectItem} />
        <ItemCard onSelect={onSelectItem} />
      </div>
    </section>
  );
}
