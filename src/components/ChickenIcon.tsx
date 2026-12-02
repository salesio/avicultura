interface Props {
  className?: string;
}

/**
 * Custom broiler chicken icon matching Lucide 24x24 stroke style.
 */
export function ChickenIcon({ className = 'w-5 h-5' }: Props) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      {/* Comb */}
      <path d="M13 5c0-1.4 1-2.5 2-2.5.7 0 1.2.4 1.5 1 .4-.5 1-.7 1.6-.5.8.2 1.2 1 1 1.8" />
      {/* Head, beak, chest, plump broiler body & tail */}
      <path d="M19 7l2.5 1-2.2 1.4c-.3 1.4-1.2 2.4-2.3 3 0 3.4-2.6 5.6-6.2 5.6-3.2 0-5.8-2.1-6.3-5.2L3 9.5c1.5-.3 3 .2 4 1.2 1-.7 2.4-1 4-1 1.5 0 2.7-.5 3.3-1.4.4-.7.7-1.6 1.2-2.1.6-.7 1.6-1 2.5-.6.6.3 1 .8 1 1.4z" />
      {/* Eye */}
      <circle cx="17.2" cy="7.5" r="0.5" fill="currentColor" stroke="none" />
      {/* Legs */}
      <path d="M9.5 18v3M8 21h3M13.5 18v3M12 21h3" />
    </svg>
  );
}
