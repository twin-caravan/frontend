import type { Screen } from "../types/navigation";

type BottomNavProps = {
  current: Screen;
  onNavigate: (screen: Screen) => void;
};

const destinations = [
  { screen: "merchant", label: "상인", symbol: "✦", screens: ["merchant"] },
  {
    screen: "bag",
    label: "가방",
    symbol: "♧",
    screens: ["bag", "detail", "connection", "trade", "complete"],
  },
  {
    screen: "wardrobe",
    label: "옷장",
    symbol: "♡",
    screens: ["wardrobe", "activity-history", "listing-management"],
  },
  {
    screen: "registration",
    label: "등록",
    symbol: "＋",
    screens: ["registration", "story-publishing"],
  },
] as const;

export function BottomNav({ current, onNavigate }: BottomNavProps) {
  return (
    <nav className="bottom-nav" aria-label="주요 메뉴">
      {destinations.map(({ screen, label, symbol, screens }) => {
        const active = screens.some((entry) => entry === current);
        return (
          <button
            key={screen}
            className={active ? "active" : undefined}
            aria-current={active ? "location" : undefined}
            type="button"
            onClick={() => onNavigate(screen)}
          >
            <span className="nav-emblem" aria-hidden="true">
              {symbol}
            </span>
            <span>{label}</span>
          </button>
        );
      })}
    </nav>
  );
}
