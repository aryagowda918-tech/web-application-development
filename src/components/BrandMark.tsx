interface BrandMarkProps {
  className?: string;
}

export function BrandMark({ className = 'w-8 h-8' }: BrandMarkProps) {
  return (
    <svg
      viewBox="0 0 36 36"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="examinex-grad" x1="4" y1="4" x2="32" y2="32" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#3B82F6" />
          <stop offset="100%" stopColor="#8B5CF6" />
        </linearGradient>
        <linearGradient id="examinex-facet" x1="18" y1="6" x2="30" y2="28" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#93C5FD" stopOpacity="0.95" />
          <stop offset="100%" stopColor="#C4B5FD" stopOpacity="0.6" />
        </linearGradient>
      </defs>
      <rect x="2" y="2" width="32" height="32" rx="8" fill="#0D1831" stroke="url(#examinex-grad)" strokeWidth="1.5" />
      <path d="M11 11L25 25" stroke="url(#examinex-grad)" strokeWidth="2.6" strokeLinecap="round" />
      <path d="M25 11L11 25" stroke="url(#examinex-facet)" strokeWidth="2.6" strokeLinecap="round" />
      <rect x="15.5" y="15.5" width="5" height="5" rx="1" fill="#060B18" stroke="#60A5FA" strokeWidth="1.2" />
    </svg>
  );
}
