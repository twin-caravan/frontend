type SegmentedTabsProps = {
  labels: [string, string];
  active?: number;
  disabled?: [boolean, boolean];
  onChange?: (index: number) => void;
};

export function SegmentedTabs({
  labels,
  active = 0,
  disabled = [false, false],
  onChange,
}: SegmentedTabsProps) {
  return (
    <div className="segmented-tabs">
      {labels.map((label, index) => (
        <button
          className={index === active ? "active" : ""}
          type="button"
          key={label}
          disabled={disabled[index]}
          onClick={() => onChange?.(index)}
        >
          {label}
        </button>
      ))}
    </div>
  );
}
