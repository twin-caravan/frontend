type AppHeaderProps = {
  title: string;
  balance: number;
  onBack?: () => void;
};

export function AppHeader({ title, balance, onBack }: AppHeaderProps) {
  return (
    <header className="app-header">
      <button className="icon-button" type="button" aria-label="이전 화면" onClick={onBack} disabled={!onBack}>‹</button>
      <strong>{title}</strong>
      <span className="balance">✿ {balance.toLocaleString("ko-KR")}</span>
    </header>
  );
}
