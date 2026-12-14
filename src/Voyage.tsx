import { useId } from "react";

/** The mast tracks course completion between open water and the jetty. */
export function Voyage({ progress }: { progress: number }) {
  const id = useId();
  const mast = 23 + Math.round((Math.min(100, Math.max(0, progress)) / 100) * 158);

  return (
    <svg viewBox="0 0 240 76" className="block w-full text-emerald-700 dark:text-emerald-300" shapeRendering="crispEdges" aria-hidden="true">
      <defs>
        <linearGradient id={`${id}-water`} x2="0" y2="1">
          <stop stopColor="currentColor" stopOpacity=".24" />
          <stop offset="1" stopColor="currentColor" stopOpacity="0" />
        </linearGradient>
        <linearGradient id={`${id}-beam`}>
          <stop stopColor="#ffc85a" stopOpacity="0" />
          <stop offset="1" stopColor="#ffc85a" stopOpacity=".34" />
        </linearGradient>
      </defs>

      {/* A moonlit channel in dark mode, morning sun in light mode. */}
      <g fill="currentColor">
        <path opacity=".55" d="M42 24h1v3h-1zM41 25h3v1h-3zM72 9h1v1h-1zM135 14h1v3h-1zM134 15h3v1h-3zM157 6h1v1h-1zM190 12h1v1h-1zM15 37h1v1h-1zM232 23h1v1h-1zM114 5h1v1h-1z" />
        <path className="fill-amber-300 dark:fill-emerald-100" d="M86 11h6v1h2v2h2v2h1v6h-1v2h-2v2h-2v1h-6v-1h-2v-2h-2v-2h-1v-6h1v-2h2v-2h2z" />
        <path className="hidden fill-background dark:block" d="M90 10h9v12h-6v-1h-2v-2h-2v-2h-1v-5h2z" />
        <path opacity=".22" d="M54 31h9v-2h6v-2h8v2h5v2h13v1H54zM22 34h21v1H22zM147 24h10v-2h7v-2h9v2h6v2h7v1h-39z" />
        <path opacity=".13" d="M5 50h12v-2h5v-2h4v-2h7v-2h4v-2h8v2h5v2h6v2h6v1h9v-2h6v-2h5v-2h4v-2h5v-2h8v2h5v3h6v2h5v2h7v2h9v-2h6v-2h8v-2h5v-2h6v-2h6v-2h7v2h4v2h5v3h5v2h9v-2h6v-2h4v-2h10v11H5z" />
        <path opacity=".22" d="M14 50h22v-1h8v-2h6v-2h8v-2h5v2h7v2h6v2h12v1H14zM139 50v-1h14v-2h6v-2h8v-2h6v-2h7v2h7v2h9v5z" />
        <path fill={`url(#${id}-water)`} d="M5 50h232v9h-7v8h-15v7H27v-5H13v-8H5z" />
        <path opacity=".5" d="M5 50h230v1H5zM0 55h14v1H0zM24 53h12v1H24zM42 60h16v1H42zM18 64h10v1H18zM70 55h19v1H70zM95 53h7v1h-7zM143 57h21v1h-21zM170 53h11v1h-11zM182 62h11v1h-11zM204 58h20v1h-20zM211 66h8v1h-8z" />
        <path opacity=".3" d="M9 58h22v1H9zM27 68h17v1H27zM50 54h15v1H50zM62 64h14v1H62zM84 58h12v1H84zM78 61h12v1H78zM83 66h19v1H83zM97 71h6v1h-6zM124 66h19v1h-19zM153 62h20v1h-20zM147 70h10v1h-10zM179 67h14v1h-14zM200 63h9v1h-9zM227 60h8v1h-8z" />
      </g>

      {/* Beacon, stone steps and the end of the pier. */}
      <path className="voyage-beam hidden dark:block" fill={`url(#${id}-beam)`} d="M143 10l65 10v3l-65 10z" />
      <path fill="currentColor" opacity=".6" d="M193 46h10v-3h8v-2h8v2h6v3h5v2h4v3h-37v-3h-4zM194 47h1v5h-1z" />
      <path className="fill-emerald-900 dark:fill-emerald-200" d="M205 43v-6h1V26h-2v-2h14v2h-2v11h1v6zM204 19v-1h2v-2h3v-2h1v-3h2v3h1v2h3v2h2v1z" />
      <path className="fill-emerald-600" d="M206 30h10v5h-10zM206 19h10v5h-10z" />
      <path fill="#ffd585" d="M208 19h6v5h-6zM210 38h2v3h-2zM210 27h2v2h-2z" />
      <path fill="currentColor" d="M224 44v-4h-3v-2h1v-3h1v-3h1v-3h1v3h1v3h1v3h1v2h-3v4zM231 47v-3h-2v-2h1v-3h1v-2h1v2h1v3h1v2h-2v3z" />
      <path fill="#edb659" opacity=".65" d="M208 52h7v1h-7zM206 55h6v1h-6zM210 60h4v1h-4z" />

      <g transform={`translate(${mast} 0)`}>
        <path fill="currentColor" opacity=".6" d="M-22 57h37v1h-37zM-13 60H9v1h-22zM-5 63h10v1H-5z" />
        <path fill="var(--foreground)" d="M0 21h1v31H0zM-14 51h31v2h-3v2h-3v1h-21v-2h-2v-1h-2z" />
        <path fill="var(--warning)" d="M1 21h7v1h3v1H8v1H1z" />
        <path fill="currentColor" d="M-3 30h1v19h-12v-2h2v-3h2v-3h2v-3h2v-3h2v-3h1z" />
        <path className="fill-emerald-800 dark:fill-emerald-50" d="M3 26h2v2h2v3h2v3h2v3h2v4h1v4h1v4H3z" />
        <path fill="var(--success)" d="M3 45h12v4H3zM-11 53h25v1h-25z" />
      </g>
    </svg>
  );
}
