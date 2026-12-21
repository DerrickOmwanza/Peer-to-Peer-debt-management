/**
 * SocialRow — "or continue with" divider + 5 circular provider buttons.
 * Inline SVG icons (no icon library). 44px tap targets.
 * Mock behaviour: parent decides what a tap does (pilot: "coming soon").
 */

const PROVIDERS = [
  { name: 'Google', icon: GoogleIcon },
  { name: 'Facebook', icon: FacebookIcon },
  { name: 'Apple', icon: AppleIcon },
  { name: 'Discord', icon: DiscordIcon },
  { name: 'TikTok', icon: TikTokIcon },
];

export default function SocialRow({ onSelect }) {
  return (
    <div className="w-full">
      <div className="flex items-center gap-4" aria-hidden="true">
        <span className="h-px flex-1 bg-line" />
        <span className="text-[13px] text-faint">or continue with</span>
        <span className="h-px flex-1 bg-line" />
      </div>

      <div className="mt-5 flex items-center justify-center gap-4">
        {PROVIDERS.map(({ name, icon: Icon }) => (
          <button
            key={name}
            type="button"
            aria-label={`Continue with ${name}`}
            title={`${name} — coming soon`}
            onClick={() => onSelect?.(name)}
            className="glass flex h-11 w-11 cursor-pointer items-center justify-center rounded-full text-hi transition-all duration-200 hover:-translate-y-0.5 hover:border-line-strong hover:bg-surface-strong"
          >
            <Icon />
          </button>
        ))}
      </div>
    </div>
  );
}

/* ---------- Inline brand marks (simplified, currentColor) ---------- */

function GoogleIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true">
      <path
        fill="#4285F4"
        d="M23.5 12.27c0-.85-.08-1.66-.22-2.45H12v4.64h6.45a5.52 5.52 0 0 1-2.4 3.62v3h3.87c2.27-2.09 3.58-5.17 3.58-8.81Z"
      />
      <path
        fill="#34A853"
        d="M12 24c3.24 0 5.96-1.07 7.94-2.91l-3.87-3c-1.08.72-2.46 1.15-4.07 1.15-3.13 0-5.78-2.11-6.73-4.96H1.29v3.1A12 12 0 0 0 12 24Z"
      />
      <path
        fill="#FBBC05"
        d="M5.27 14.28A7.2 7.2 0 0 1 4.89 12c0-.79.14-1.56.38-2.28v-3.1H1.29a12 12 0 0 0 0 10.76l3.98-3.1Z"
      />
      <path
        fill="#EA4335"
        d="M12 4.77c1.76 0 3.35.61 4.6 1.8l3.43-3.43A11.97 11.97 0 0 0 12 0 12 12 0 0 0 1.29 6.62l3.98 3.1C6.22 6.88 8.87 4.77 12 4.77Z"
      />
    </svg>
  );
}

function FacebookIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M13.5 21v-7h2.4l.36-2.8H13.5V9.4c0-.81.22-1.36 1.39-1.36h1.48V5.55c-.26-.03-1.14-.11-2.16-.11-2.14 0-3.61 1.3-3.61 3.7v2.06H8.2V14h2.4v7h2.9Z" />
    </svg>
  );
}

function AppleIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M16.36 12.79c.03 2.89 2.53 3.85 2.56 3.86-.02.07-.4 1.37-1.32 2.71-.8 1.16-1.62 2.32-2.92 2.34-1.28.03-1.69-.76-3.15-.76-1.46 0-1.92.74-3.13.79-1.26.05-2.21-1.25-3.02-2.4C3.72 16.9 2.44 12.5 4.14 9.6c.84-1.44 2.35-2.35 3.98-2.38 1.23-.02 2.4.83 3.15.83.75 0 2.17-1.03 3.66-.87.62.02 2.37.25 3.5 1.89-.09.06-2.1 1.23-2.07 3.72ZM13.9 4.87c.67-.8 1.12-1.92 1-3.04-.96.04-2.13.64-2.82 1.44-.62.72-1.17 1.86-1.02 2.96 1.07.08 2.17-.55 2.84-1.36Z" />
    </svg>
  );
}

function DiscordIcon() {
  return (
    <svg width="19" height="19" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M19.27 5.33A16.4 16.4 0 0 0 15.06 4c-.2.36-.42.85-.58 1.23a15.3 15.3 0 0 0-4.96 0C9.36 4.85 9.13 4.36 8.94 4a16.3 16.3 0 0 0-4.22 1.33C2.05 9.29 1.33 13.15 1.69 16.96a16.6 16.6 0 0 0 5.07 2.6c.41-.57.78-1.18 1.1-1.82-.6-.23-1.17-.5-1.72-.83.14-.11.29-.22.42-.33 3.32 1.56 6.92 1.56 10.2 0 .14.11.28.22.42.33-.55.32-1.13.6-1.73.83.32.64.7 1.25 1.1 1.82a16.55 16.55 0 0 0 5.08-2.6c.43-4.42-.73-8.24-3.36-11.63ZM8.68 14.61c-1 0-1.82-.94-1.82-2.08 0-1.15.8-2.09 1.82-2.09s1.84.94 1.82 2.09c0 1.14-.8 2.08-1.82 2.08Zm6.72 0c-1 0-1.82-.94-1.82-2.08 0-1.15.8-2.09 1.82-2.09s1.83.94 1.81 2.09c0 1.14-.79 2.08-1.81 2.08Z" />
    </svg>
  );
}

function TikTokIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M16.6 3c.36 2.03 1.62 3.29 3.65 3.47v2.57c-1.28.12-2.4-.26-3.66-1.08v5.63c0 5.4-5.9 7.1-8.27 3.22-1.55-2.54-.6-6.99 4.4-7.18v2.7c-.38.06-.79.16-1.16.29-1.11.38-1.74 1.09-1.57 2.31.33 2.32 4.57 3 4.22-1.53V3h2.39Z" />
    </svg>
  );
}
