import type { ReactNode } from 'react';
import type { Shape } from '../engine';

function Svg({ size = 22, children, stroke = 2 }: { size?: number; children: ReactNode; stroke?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={stroke}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      {children}
    </svg>
  );
}

/** The symbol on a tile: it shows which tiles a tap changes. */
export function ShapeGlyph({ shape, size = 24 }: { shape: Shape; size?: number }) {
  switch (shape) {
    case 'plus':
      return (
        <Svg size={size} stroke={2.6}>
          <path d="M12 5v14M5 12h14" />
        </Svg>
      );
    case 'x':
      return (
        <Svg size={size} stroke={2.6}>
          <path d="M6.5 6.5l11 11M17.5 6.5l-11 11" />
        </Svg>
      );
    case 'row':
      return (
        <Svg size={size} stroke={2.4}>
          <path d="M4 12h16M7.5 8.5L4 12l3.5 3.5M16.5 8.5L20 12l-3.5 3.5" />
        </Svg>
      );
    case 'col':
      return (
        <Svg size={size} stroke={2.4}>
          <path d="M12 4v16M8.5 7.5L12 4l3.5 3.5M8.5 16.5L12 20l3.5-3.5" />
        </Svg>
      );
    case 'ring':
      return (
        <Svg size={size}>
          {[
            [5.5, 5.5],
            [12, 5.5],
            [18.5, 5.5],
            [5.5, 12],
            [18.5, 12],
            [5.5, 18.5],
            [12, 18.5],
            [18.5, 18.5],
          ].map(([cx, cy]) => (
            <circle key={`${cx}-${cy}`} cx={cx} cy={cy} r="1.9" fill="currentColor" stroke="none" />
          ))}
        </Svg>
      );
  }
}

export const BackIcon = () => (
  <Svg>
    <path d="M15 5l-7 7 7 7" />
  </Svg>
);
export const UndoIcon = () => (
  <Svg>
    <path d="M9 14L4 9l5-5" />
    <path d="M4 9h10.5a5.5 5.5 0 010 11H11" />
  </Svg>
);
export const RestartIcon = () => (
  <Svg>
    <path d="M3 12a9 9 0 109-9 9.75 9.75 0 00-6.74 2.74L3 8" />
    <path d="M3 3v5h5" />
  </Svg>
);
export const BulbIcon = () => (
  <Svg>
    <path d="M9 18h6M10 22h4" />
    <path d="M12 2a7 7 0 00-4 12.74V16h8v-1.26A7 7 0 0012 2z" />
  </Svg>
);
export const HelpIcon = () => (
  <Svg>
    <circle cx="12" cy="12" r="10" />
    <path d="M9.1 9a3 3 0 015.8 1c0 2-3 3-3 3M12 17h.01" />
  </Svg>
);
export const SoundIcon = ({ on }: { on: boolean }) => (
  <Svg>
    <path d="M11 5L6 9H2v6h4l5 4V5z" />
    {on ? <path d="M15.5 8.5a5 5 0 010 7M19 5a10 10 0 010 14" /> : <path d="M22 9l-6 6M16 9l6 6" />}
  </Svg>
);
export const LockIcon = () => (
  <Svg size={18}>
    <rect x="4" y="11" width="16" height="10" rx="2" />
    <path d="M8 11V7a4 4 0 018 0v4" />
  </Svg>
);
export const ShareIcon = () => (
  <Svg>
    <path d="M4 12v8a2 2 0 002 2h12a2 2 0 002-2v-8M16 6l-4-4-4 4M12 2v13" />
  </Svg>
);
export const PlayIcon = () => (
  <svg width="22" height="22" viewBox="0 0 24 24" aria-hidden="true" focusable="false">
    <path d="M7 4.5v15a1 1 0 001.5.86l12.5-7.5a1 1 0 000-1.72L8.5 3.64A1 1 0 007 4.5z" fill="currentColor" />
  </svg>
);
export const GridIcon = () => (
  <Svg>
    <rect x="3" y="3" width="7" height="7" rx="1.5" />
    <rect x="14" y="3" width="7" height="7" rx="1.5" />
    <rect x="3" y="14" width="7" height="7" rx="1.5" />
    <rect x="14" y="14" width="7" height="7" rx="1.5" />
  </Svg>
);
export const CalendarIcon = () => (
  <Svg>
    <rect x="3" y="4" width="18" height="18" rx="2" />
    <path d="M16 2v4M8 2v4M3 10h18" />
  </Svg>
);

export function Stars({ n, size = 18, label }: { n: number; size?: number; label?: string }) {
  return (
    <span className="stars" role={label ? 'img' : undefined} aria-label={label} aria-hidden={label ? undefined : true}>
      {[0, 1, 2].map((i) => (
        <svg key={i} width={size} height={size} viewBox="0 0 24 24" className={i < n ? 'star is-on' : 'star'} aria-hidden="true">
          <path d="M12 2.5l2.9 6.1 6.6.8-4.9 4.6 1.3 6.6L12 17.3l-5.9 3.3 1.3-6.6-4.9-4.6 6.6-.8z" fill="currentColor" />
        </svg>
      ))}
    </span>
  );
}
