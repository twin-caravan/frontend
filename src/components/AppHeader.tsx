type AppHeaderProps = {
  title: string;
  balance: number;
};

export function AppHeader({ title, balance }: AppHeaderProps) {
  return (
    <header className="app-header">
      <button className="icon-button" type="button" aria-label="이전 화면">‹</button>
      <strong>{title}</strong>
      <span className="balance">✿ {balance.toLocaleString("ko-KR")}</span>
    </header>
  );
}
