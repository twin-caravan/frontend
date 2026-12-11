import type { Screen } from "../types/navigation";

type BottomNavProps = {
  current: Screen;
  onNavigate: (screen: Screen) => void;
};

export function BottomNav({ current, onNavigate }: BottomNavProps) {
  return (
    <nav className="bottom-nav" aria-label="주요 메뉴">
      <button className={current === "merchant" ? "active" : ""} type="button" onClick={() => onNavigate("merchant")}>✦ 상인</button>
      <button className={["bag", "detail", "connection", "trade", "complete"].includes(current) ? "active" : ""} type="button" onClick={() => onNavigate("bag")}>♧ 가방</button>
      <button className={current === "wardrobe" ? "active" : ""} type="button" onClick={() => onNavigate("wardrobe")}>♡ 옷장</button>
      <button className={current === "registration" ? "active" : ""} type="button" onClick={() => onNavigate("registration")}>＋ 등록</button>
    </nav>
  );
}
