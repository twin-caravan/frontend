type StatusCardProps = {
  title: string;
  description?: string;
  /** Show a spinner while the screen is waiting on a request. */
  busy?: boolean;
  /** Render a retry button and announce the card as an alert. */
  onRetry?: () => void;
  retryStyle?: "primary" | "secondary";
  /** Use when the card is the only content of the screen. */
  centered?: boolean;
};

export function StatusCard({
  title,
  description,
  busy = false,
  onRetry,
  retryStyle = "primary",
  centered = false,
}: StatusCardProps) {
  const card = (
    <div
      className="surface-card status-card"
      role={onRetry ? "alert" : "status"}
      aria-live="polite"
    >
      {busy && <span className="spinner" aria-hidden="true" />}
      <h2>{title}</h2>
      {description && <p>{description}</p>}
      {onRetry && (
        <button
          className={`${retryStyle}-button`}
          type="button"
          onClick={onRetry}
        >
          다시 시도
        </button>
      )}
    </div>
  );
  return centered ? (
    <section className="screen centered-screen">{card}</section>
  ) : (
    card
  );
}
