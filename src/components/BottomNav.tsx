import type { Screen } from "../types/navigation";

type BottomNavProps = {
  current: Screen;
  onNavigate: (screen: Screen) => void;
};

export function BottomNav({ onNavigate }: BottomNavProps) {
  return (
    <nav className="bottom-nav" aria-label="주요 메뉴">
      <button type="button" onClick={() => onNavigate("merchant")}>✦ 상인</button>
      <button type="button" onClick={() => onNavigate("bag")}>♧ 가방</button>
      <button type="button" disabled>♡ 옷장</button>
      <button type="button" disabled>＋ 등록</button>
    </nav>
  );
}
