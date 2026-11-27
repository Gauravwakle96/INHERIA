export function Logo() {
  return <div className="brand">
    <svg width="30" height="32" viewBox="0 0 32 34" aria-hidden="true">
      <path d="M5 27V7h7v20M20 7h7v20M12 17h8" fill="none" stroke="currentColor" strokeWidth="3.5" strokeLinecap="round" />
      <circle cx="16" cy="17" r="2" fill="#b5abff" />
    </svg>
    <span>INHERIA<span className="brand-dot">.</span></span>
  </div>;
}
