type SegmentedTabsProps = {
  labels: [string, string];
  active?: number;
};

export function SegmentedTabs({ labels, active = 0 }: SegmentedTabsProps) {
  return (
    <div className="segmented-tabs">
      {labels.map((label, index) => (
        <button className={index === active ? "active" : ""} type="button" key={label}>{label}</button>
      ))}
    </div>
  );
}
