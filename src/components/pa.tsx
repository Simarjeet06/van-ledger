// Punjabi (Gurmukhi) text shown beside the English label.
export function Pa({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return (
    <span lang="pa" className={`font-pa font-medium ${className}`}>
      {children}
    </span>
  );
}

// An English label with its Punjabi beside it (or under it with `stacked`).
export function Bi({
  en,
  pa,
  stacked = false,
  paClassName = "text-muted",
}: {
  en: React.ReactNode;
  pa: string;
  stacked?: boolean;
  paClassName?: string;
}) {
  return stacked ? (
    <span>
      <span className="block">{en}</span>
      <Pa className={`block ${paClassName}`}>{pa}</Pa>
    </span>
  ) : (
    <span>
      {en} <Pa className={paClassName}>{pa}</Pa>
    </span>
  );
}
