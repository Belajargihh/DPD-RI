import { OFFICE_INFO } from '@/lib/constants';

function SocialIcon({ platform, className }: { platform: 'instagram' | 'tiktok' | 'facebook'; className?: string }) {
  if (platform === 'instagram') {
    return (
      <svg
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="round"
        strokeLinejoin="round"
        className={className}
        aria-hidden="true"
      >
        <rect width="20" height="20" x="2" y="2" rx="5" ry="5" />
        <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
        <line x1="17.5" x2="17.51" y1="6.5" y2="6.5" />
      </svg>
    );
  }
  if (platform === 'tiktok') {
    return (
      <svg
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="round"
        strokeLinejoin="round"
        className={className}
        aria-hidden="true"
      >
        <path d="M9 12a4 4 0 1 0 4 4V4a5 5 0 0 0 5 5" />
      </svg>
    );
  }
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <path d="M18 2h-3a5 5 0 0 0-5 5v3H7v4h3v8h4v-8h3l1-4h-4V7a1 1 0 0 1 1-1h3z" />
    </svg>
  );
}

export function SocialLinks({
  variant = 'dark',
  compact = false,
}: {
  variant?: 'dark' | 'light';
  compact?: boolean;
}) {
  return (
    <div className={`flex flex-wrap items-center ${compact ? 'gap-2.5' : 'gap-2.5'}`}>
      {OFFICE_INFO.socials.map((item) => (
        <a
          key={item.platform}
          href={item.url}
          target="_blank"
          rel="noopener noreferrer"
          aria-label={`${item.label} resmi DPD RI Papua Barat Daya`}
          className={
            compact
              ? 'inline-flex items-center gap-1.5 text-white/90 hover:text-white transition-colors'
              : variant === 'dark'
              ? 'inline-flex items-center gap-2 px-3 py-2 rounded-lg bg-navy-dark hover:bg-navy-light text-xs font-semibold text-stone-100 transition-colors'
              : 'inline-flex items-center gap-2 px-3.5 py-2 rounded-lg bg-surface-muted hover:bg-navy hover:text-white border border-surface-border text-xs font-semibold text-navy transition-colors'
          }
        >
          <SocialIcon platform={item.platform} className={compact ? 'w-3.5 h-3.5' : 'w-4 h-4'} />
          <span>{item.label}</span>
        </a>
      ))}
    </div>
  );
}
