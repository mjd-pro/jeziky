import type { ReactNode } from 'react';

const P = ({ children }: { children: ReactNode }) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    {children}
  </svg>
);

export const IconSpeaker = () => (
  <P>
    <path d="M11 5 6 9H2v6h4l5 4V5z" />
    <path d="M15.5 8.5a5 5 0 0 1 0 7M19 5a10 10 0 0 1 0 14" />
  </P>
);
export const IconHome = () => (
  <P>
    <path d="M3 11 12 3l9 8M5 9.5V20h5v-6h4v6h5V9.5" />
  </P>
);
export const IconBook = () => (
  <P>
    <path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20V3H6.5A2.5 2.5 0 0 0 4 5.5z" />
    <path d="M4 19.5A2.5 2.5 0 0 0 6.5 22H20v-5" />
  </P>
);
export const IconSync = () => (
  <P>
    <path d="M21 12a9 9 0 0 1-15.5 6.2M3 12A9 9 0 0 1 18.5 5.8" />
    <path d="M21 3v6h-6M3 21v-6h6" />
  </P>
);
export const IconGear = () => (
  <P>
    <circle cx="12" cy="12" r="3" />
    <path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z" />
  </P>
);
export const IconUsers = () => (
  <P>
    <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" />
    <circle cx="9" cy="7" r="4" />
    <path d="M23 21v-2a4 4 0 0 0-3-3.9M16 3.1a4 4 0 0 1 0 7.8" />
  </P>
);
export const IconBack = () => (
  <P>
    <path d="M15 18l-6-6 6-6" />
  </P>
);
export const IconClose = () => (
  <P>
    <path d="M18 6 6 18M6 6l12 12" />
  </P>
);
export const IconFlame = () => (
  <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
    <path d="M12 2c1 3.5-1.5 5-1.5 7.5 0 1.4 1 2.5 2.3 2.5 1.6 0 2.2-1.5 2-3.2C17.7 10.6 19 13 19 15.5 19 19.6 15.9 22 12 22s-7-2.4-7-6.5C5 10.5 10 7.5 12 2z" />
  </svg>
);
export const IconHeadphones = () => (
  <P>
    <path d="M3 18v-6a9 9 0 0 1 18 0v6" />
    <path d="M21 19a2 2 0 0 1-2 2h-1v-6h3zM3 19a2 2 0 0 0 2 2h1v-6H3z" />
  </P>
);
export const IconPlay = () => (
  <P>
    <rect x="2" y="4" width="20" height="16" rx="3" />
    <path d="m10 9 5 3-5 3z" />
  </P>
);
export const IconMic = () => (
  <P>
    <rect x="9" y="2" width="6" height="12" rx="3" />
    <path d="M19 10v1a7 7 0 0 1-14 0v-1M12 18v4" />
  </P>
);
export const IconChat = () => (
  <P>
    <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
  </P>
);
export const IconChart = () => (
  <P>
    <path d="M3 3v18h18" />
    <path d="M7 15l4-4 3 3 5-6" />
  </P>
);
export const IconFlag = () => (
  <P>
    <path d="M4 22V4M4 4h13l-2 4 2 4H4" />
  </P>
);
export const IconExternal = () => (
  <P>
    <path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6M15 3h6v6M10 14 21 3" />
  </P>
);

export function Logo({ size = 34 }: { size?: number }) {
  return <img src="./icon-256.png" width={size} height={size} alt="" className="logo" />;
}

/** The Jeziky logo from Logo.pdf (scripts/make-logo.py), light or dark to match the theme. */
export function Wordmark({ height = 44 }: { height?: number }) {
  const width = Math.round((height * 595) / 176);
  return (
    <span className="wordmark" role="img" aria-label="Jeziky – a Lutrik software by MJD">
      <img src="./logo-light.png" width={width} height={height} alt="" className="for-light" />
      <img src="./logo-dark.png" width={width} height={height} alt="" className="for-dark" />
    </span>
  );
}
