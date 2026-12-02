/** Logo Synona: huruf S di dalam kotak membulat */
export function SynonaMark({ className = "size-9" }: { className?: string }) {
  return (
    <svg viewBox="0 0 36 36" className={className} role="img" aria-label="Synona">
      <rect width="36" height="36" rx="10" fill="var(--mark)" />
      <text
        x="18"
        y="26.5"
        textAnchor="middle"
        fontFamily="var(--font-display)"
        fontWeight="800"
        fontSize="25"
        fill="var(--rail)"
      >
        S
      </text>
    </svg>
  );
}
