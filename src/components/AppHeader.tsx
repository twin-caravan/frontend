type AppHeaderProps = {
  title: string;
  balance: number;
  onBack?: () => void;
};

export function AppHeader({ title, balance, onBack }: AppHeaderProps) {
  return (
    <header className="app-header">
      <button
        className="icon-button"
        type="button"
        aria-label="이전 화면"
        onClick={onBack}
        disabled={!onBack}
      >
        ←
      </button>
      <strong>{title}</strong>
      <output className="balance" aria-label="보유 재화">
        <span className="coin-emblem" aria-hidden="true">
          ✿
        </span>
        <span>{balance.toLocaleString("ko-KR")}</span>
      </output>
    </header>
  );
}
