import type { ReactNode } from "react";

const paths: Record<string, ReactNode> = {
  arrow: <path d="M5 12h14M13 6l6 6-6 6" />,
  "arrow-down": <path d="M12 5v14M6 13l6 6 6-6" />,
  "arrow-up-right": <path d="M7 17 17 7M8 7h9v9" />,
  chevron: <path d="m9 6 6 6-6 6" />,
  "chevron-down": <path d="m6 9 6 6 6-6" />,
  close: <path d="M6 6l12 12M18 6 6 18" />,
  menu: <path d="M4 8h16M4 16h16" />,
  plus: <path d="M12 5v14M5 12h14" />,
  minus: <path d="M5 12h14" />,
  check: <path d="m5 12.5 4.5 4.5L19 7.5" />,
  search: (
    <>
      <circle cx="11" cy="11" r="6.5" />
      <path d="m16 16 4.5 4.5" />
    </>
  ),
  heart: <path d="M12 20s-7.5-4.6-7.5-10.2A4.3 4.3 0 0 1 12 7.2a4.3 4.3 0 0 1 7.5 2.6C19.5 15.4 12 20 12 20Z" />,
  scale: (
    <>
      <path d="M12 4v16M7 20h10M5 7h14" />
      <path d="m5 7-2.5 6a2.7 2.7 0 0 0 5 0L5 7ZM19 7l-2.5 6a2.7 2.7 0 0 0 5 0L19 7Z" />
    </>
  ),
  bed: <path d="M3 18v-7a2 2 0 0 1 2-2h9a4 4 0 0 1 4 4h1a2 2 0 0 1 2 2v3M3 15h18M3 6v5M7 9V7.5" />,
  bath: <path d="M4 12V6.5a2.5 2.5 0 0 1 4.8-1M3 12h18v2a5 5 0 0 1-5 5H8a5 5 0 0 1-5-5v-2ZM7 19l-1 2M17 19l1 2" />,
  car: (
    <>
      <path d="M4 16v-3l2-5a2 2 0 0 1 1.9-1.3h8.2A2 2 0 0 1 18 8l2 5v3M4 16h16M4 16v2M20 16v2M5 13h14" />
      <circle cx="7.5" cy="14.5" r=".6" />
      <circle cx="16.5" cy="14.5" r=".6" />
    </>
  ),
  area: <path d="M4 4h16v16H4zM4 9h3M4 14h3M9 20v-3M14 20v-3" />,
  home: <path d="M4 11.5 12 5l8 6.5M6 10v9h12v-9M10 19v-5h4v5" />,
  layers: <path d="m12 4 8.5 4.5L12 13 3.5 8.5 12 4ZM3.5 12.5 12 17l8.5-4.5M3.5 16.5 12 21l8.5-4.5" />,
  bolt: <path d="M13 3 5 13.5h6L10 21l8-10.5h-6L13 3Z" />,
  compass: (
    <>
      <circle cx="12" cy="12" r="8.5" />
      <path d="m15.5 8.5-2 5-5 2 2-5 5-2Z" />
    </>
  ),
  pool: <path d="M3 17c1.5 0 1.5 1 3 1s1.5-1 3-1 1.5 1 3 1 1.5-1 3-1 1.5 1 3 1 1.5-1 3-1M8 14V6.5a2 2 0 0 1 4 0M14 14V6.5a2 2 0 0 1 4 0M8 10h6" />,
  pin: (
    <>
      <path d="M12 21s6.5-5.8 6.5-11A6.5 6.5 0 0 0 5.5 10c0 5.2 6.5 11 6.5 11Z" />
      <circle cx="12" cy="10" r="2.3" />
    </>
  ),
  clock: (
    <>
      <circle cx="12" cy="12" r="8.5" />
      <path d="M12 7.5V12l3 2" />
    </>
  ),
  calendar: <path d="M4.5 6.5h15v13h-15zM4.5 10.5h15M8.5 4v4M15.5 4v4" />,
  shield: <path d="M12 3.5 5 6v5.5c0 4.3 3 7.6 7 9 4-1.4 7-4.7 7-9V6l-7-2.5ZM9 12l2.2 2.2L15 10.5" />,
  tree: <path d="M12 21v-6M12 15c-3.3 0-6-2.4-6-5.5 0-1.7.8-3.2 2-4.2C8.6 3.9 10.2 3 12 3s3.4.9 4 2.3c1.2 1 2 2.5 2 4.2 0 3.1-2.7 5.5-6 5.5ZM12 12l2.5-2.5" />,
  key: (
    <>
      <circle cx="8" cy="15" r="4" />
      <path d="m11 12 8.5-8.5M16 7l2.5 2.5M13.5 9.5l2 2" />
    </>
  ),
  chat: <path d="M5 5.5h14a1.5 1.5 0 0 1 1.5 1.5v9a1.5 1.5 0 0 1-1.5 1.5h-7L7.5 21v-3.5H5A1.5 1.5 0 0 1 3.5 16V7A1.5 1.5 0 0 1 5 5.5Z" />,
  send: <path d="M20.5 3.5 10 14M20.5 3.5 14 20.5l-4-6.5-6.5-4 17-6.5Z" />,
  wa: <path d="M4 20l1.3-4.2A8 8 0 1 1 8.3 19L4 20ZM9.2 8.5c-.3.9 0 2.3 1.7 4s3.2 2 4.1 1.7l.7-1.3-1.8-1-.8.7c-.6-.2-1.7-1.3-1.9-1.9l.7-.8-1-1.8-1.7.4Z" />,
  download: <path d="M12 4v11M7 10.5l5 5 5-5M5 20h14" />,
  share: (
    <>
      <circle cx="6" cy="12" r="2.3" />
      <circle cx="17.5" cy="6" r="2.3" />
      <circle cx="17.5" cy="18" r="2.3" />
      <path d="m8 11 7.5-4M8 13l7.5 4" />
    </>
  ),
  expand: <path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5" />,
  sliders: <path d="M4 7h9M17 7h3M4 17h3M11 17h9M13 4.5v5M7 14.5v5" />,
  doc: <path d="M7 3.5h7l4 4V20.5H7zM14 3.5v4h4M9.5 12h6M9.5 16h6" />,
  bank: <path d="M4 9.5 12 4l8 5.5M5 20h14M6.5 10v7M10.5 10v7M13.5 10v7M17.5 10v7M4 17.5h16" />,
  hammer: <path d="m13.5 6.5 4 4M10 5l5.5-1.5L20 8l-2 2-4.5-4.5L4 15l2.5 2.5 9-9" />,
  wallet: <path d="M4 7.5A2.5 2.5 0 0 1 6.5 5H18v3M4 7.5V17a2 2 0 0 0 2 2h14V8H6.5A2.5 2.5 0 0 1 4 7.5ZM16 13.5h.5" />,
  sparkle: <path d="M12 4l1.8 5.2L19 11l-5.2 1.8L12 18l-1.8-5.2L5 11l5.2-1.8L12 4ZM19 16l.6 1.9 1.9.6-1.9.6L19 21l-.6-1.9-1.9-.6 1.9-.6L19 16Z" />,
};

export function Icon({ name, size = 20, fill = false }: { name: string; size?: number; fill?: boolean }) {
  return (
    <svg viewBox="0 0 24 24" width={size} height={size} fill={fill ? "currentColor" : "none"} stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {paths[name] ?? null}
    </svg>
  );
}

/** Lambang Dwara: ambang pintu melengkung dengan daun pintu yang terbuka. */
export function Mark({ size = 26 }: { size?: number }) {
  return (
    <svg viewBox="0 0 26 26" width={size} height={size} fill="none" aria-hidden="true">
      <path d="M4 23.5V11a9 9 0 0 1 18 0v12.5" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" />
      <path d="M9.5 23.5V11.8a3.5 3.5 0 0 1 7 0v9.7l-7 2Z" fill="currentColor" />
      <path d="M2 23.5h22" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" />
    </svg>
  );
}
