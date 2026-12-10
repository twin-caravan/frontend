type ItemCardProps = {
  onSelect: () => void;
};

export function ItemCard({ onSelect }: ItemCardProps) {
  return (
    <button className="item-card" type="button" onClick={onSelect}>
      <div className="item-placeholder">👒</div>
      <strong>별빛 리본 모자</strong>
      <span>300 데모 재화</span>
      <small>여행자의 취향</small>
    </button>
  );
}
