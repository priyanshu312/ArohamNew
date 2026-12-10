// The agency's text stars: filled ★ for the rounded rating, the rest faded.
export function Stars({ value, className = "stars-txt" }: { value: number; className?: string }) {
  const n = Math.max(0, Math.min(5, Math.round(value)));
  return (
    <span className={className} aria-label={`${value.toFixed(1)} out of 5`}>
      {"★★★★★".slice(0, n)}<span className="off">{"★★★★★".slice(n)}</span>
    </span>
  );
}
