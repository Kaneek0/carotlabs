import React from 'react';

export function UmaCrestIcon({ className = 'w-5 h-5' }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      {/* Orelha esquerda (formato alongado e pontiagudo de Umamusume) */}
      <path
        d="M7.4 14.6C5.1 11.2 4.6 6.8 6.4 2.8c2.4 2.3 4 5.8 4.2 10.4"
        fill="var(--sakura)"
        fillOpacity="0.2"
        stroke="var(--sakura)"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      {/* Interior da orelha esquerda */}
      <path
        d="M7 6.2c-.5 2-.1 4.2 1.2 6.1"
        stroke="var(--sakura)"
        strokeWidth="1.25"
        strokeLinecap="round"
        strokeOpacity="0.65"
      />
      {/* Orelha direita simétrica */}
      <path
        d="M16.6 14.6c2.3-3.4 2.8-7.8 1-11.8-2.4 2.3-4 5.8-4.2 10.4"
        fill="var(--sakura)"
        fillOpacity="0.2"
        stroke="var(--sakura)"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      {/* Interior da orelha direita */}
      <path
        d="M17 6.2c.5 2 .1 4.2-1.2 6.1"
        stroke="var(--sakura)"
        strokeWidth="1.25"
        strokeLinecap="round"
        strokeOpacity="0.65"
      />
      {/* Laço/enfeite dourado icônico na orelha direita */}
      <path
        d="M17.2 7.8l2.5-1.4v3.4l-2.5-1.4zM17.2 7.8l-1.9-1.1v2.8l1.9-1.1z"
        fill="var(--gold)"
        stroke="var(--canvas)"
        strokeWidth="0.45"
        strokeLinejoin="round"
      />
      <circle cx="17.2" cy="8.1" r="0.95" fill="var(--gold)" />
      {/* Contorno suave do topo da cabeça / tiara */}
      <path
        d="M6.4 16.4c1.7-1.6 3.6-2.4 5.6-2.4s3.9.8 5.6 2.4"
        stroke="var(--sakura)"
        strokeWidth="1.85"
        strokeLinecap="round"
      />
      {/* Estrela central de corredora */}
      <path
        d="M12 16l.8 1.65 1.65.8-1.65.8L12 20.9l-.8-1.65-1.65-.8 1.65-.8L12 16z"
        fill="var(--gold)"
      />
    </svg>
  );
}

export function SupportDeckIcon({ className = 'w-6 h-6' }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      {/* Carta esquerda do leque */}
      <rect
        x="2.8"
        y="6"
        width="8.4"
        height="12.8"
        rx="1.8"
        transform="rotate(-18 7 12.4)"
        fill="var(--sky)"
        fillOpacity="0.16"
        stroke="var(--sky)"
        strokeWidth="1.4"
        strokeOpacity="0.75"
      />
      {/* Carta direita do leque */}
      <rect
        x="12.8"
        y="6"
        width="8.4"
        height="12.8"
        rx="1.8"
        transform="rotate(18 17 12.4)"
        fill="var(--sky)"
        fillOpacity="0.16"
        stroke="var(--sky)"
        strokeWidth="1.4"
        strokeOpacity="0.75"
      />
      {/* Carta central em destaque */}
      <rect
        x="6.6"
        y="3.4"
        width="10.8"
        height="16.4"
        rx="2.1"
        fill="var(--surface)"
        stroke="var(--sky)"
        strokeWidth="1.8"
      />
      {/* Moldura interna e brilho SSR */}
      <rect
        x="8.4"
        y="5.2"
        width="7.2"
        height="12.8"
        rx="1.1"
        fill="var(--sky)"
        fillOpacity="0.14"
      />
      {/* Estrela de 4 pontas SSR no centro */}
      <path
        d="M12 7.6l1.1 2.7 2.7 1.1-2.7 1.1-1.1 2.7-1.1-2.7-2.7-1.1 2.7-1.1L12 7.6z"
        fill="var(--gold)"
      />
      {/* Pip superior esquerdo e inferior direito */}
      <circle cx="9.6" cy="6.6" r="0.75" fill="var(--sky)" />
      <circle cx="14.4" cy="16.6" r="0.75" fill="var(--sky)" />
    </svg>
  );
}

export function ParentLineageIcon({ className = 'w-5 h-5' }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      {/* Órbita de herança */}
      <ellipse
        cx="12"
        cy="12.5"
        rx="8.8"
        ry="4.2"
        transform="rotate(-24 12 12.5)"
        stroke="var(--stat-group-text)"
        strokeWidth="1.4"
        strokeOpacity="0.6"
      />
      <ellipse
        cx="12"
        cy="12.5"
        rx="8.8"
        ry="4.2"
        transform="rotate(24 12 12.5)"
        stroke="var(--stat-group-text)"
        strokeWidth="1.4"
        strokeOpacity="0.6"
      />
      {/* Cristal central de Spark (Fator de Legado) */}
      <path
        d="M12 4.6L16.8 9.2L15.4 16.4L12 19.2L8.6 16.4L7.2 9.2L12 4.6Z"
        fill="var(--surface)"
        stroke="var(--stat-group-text)"
        strokeWidth="1.8"
        strokeLinejoin="round"
      />
      {/* Faceta interna luminosa */}
      <path
        d="M12 7.4L14.5 10.2L13.6 14.8L12 16.2L10.4 14.8L9.5 10.2L12 7.4Z"
        fill="var(--stat-group-text)"
        fillOpacity="0.28"
      />
      {/* Núcleo dourado do fator */}
      <path
        d="M12 9.2l.85 1.95 1.95.85-1.95.85L12 14.8l-.85-1.95-1.95-.85 1.95-.85L12 9.2z"
        fill="var(--gold)"
      />
      {/* Pontos de Sparks (Blue & Pink) na órbita */}
      <circle cx="5.2" cy="8.4" r="1.5" fill="var(--sky)" />
      <circle cx="18.8" cy="8.4" r="1.5" fill="var(--sakura)" />
      <circle cx="12" cy="21" r="1.15" fill="var(--gold)" />
    </svg>
  );
}

export function InventoryTabIcon({ className = 'w-4 h-4' }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <path
        d="M12 2.8L4.5 6v5.4c0 5 3.2 8.7 7.5 9.9 4.3-1.2 7.5-4.9 7.5-9.9V6L12 2.8z"
        fill="currentColor"
        fillOpacity="0.14"
        stroke="currentColor"
        strokeWidth="1.9"
        strokeLinejoin="round"
      />
      <path
        d="M9.3 10.1c-.4 1.3-.1 2.9.9 3.8.6.5 1.2.8 1.8.8s1.2-.3 1.8-.8c1-.9 1.3-2.5.9-3.8"
        stroke="currentColor"
        strokeWidth="1.7"
        strokeLinecap="round"
      />
      <circle cx="12" cy="9.2" r="1" fill="currentColor" />
    </svg>
  );
}

export function BuildSimTabIcon({ className = 'w-4 h-4' }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <path
        d="M10.5 3.5l1.6 4.4 4.4 1.6-4.4 1.6-1.6 4.4-1.6-4.4-4.4-1.6 4.4-1.6 1.6-4.4z"
        fill="currentColor"
        fillOpacity="0.16"
        stroke="currentColor"
        strokeWidth="1.9"
        strokeLinejoin="round"
      />
      <path
        d="M18.2 13.5l.8 2.1 2.1.8-2.1.8-.8 2.1-.8-2.1-2.1-.8 2.1-.8.8-2.1z"
        fill="currentColor"
        fillOpacity="0.2"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinejoin="round"
      />
      <circle cx="6.2" cy="17.8" r="1.2" fill="currentColor" />
    </svg>
  );
}

export function TeamTrialsTabIcon({ className = 'w-4 h-4' }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <path
        d="M7 4h10v5.5c0 2.8-2.2 5-5 5s-5-2.2-5-5V4z"
        fill="currentColor"
        fillOpacity="0.15"
        stroke="currentColor"
        strokeWidth="1.9"
        strokeLinejoin="round"
      />
      <path
        d="M7 5.5H4.8c-.7 0-1.2.6-1.1 1.4.3 1.7 1.5 3 3.3 3.3M17 5.5h2.2c.7 0 1.2.6 1.1 1.4-.3 1.7-1.5 3-3.3 3.3"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
      />
      <path
        d="M12 14.5v4.2M8.5 20h7"
        stroke="currentColor"
        strokeWidth="1.9"
        strokeLinecap="round"
      />
      <path
        d="M12 6.8l.65 1.35 1.5.22-1.08 1.05.25 1.48L12 10.2l-1.32.7.25-1.48-1.08-1.05 1.5-.22L12 6.8z"
        fill="currentColor"
      />
    </svg>
  );
}

export function CompareMetaTabIcon({ className = 'w-4 h-4' }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <rect
        x="3.5"
        y="5.5"
        width="8.5"
        height="12"
        rx="1.8"
        fill="currentColor"
        fillOpacity="0.14"
        stroke="currentColor"
        strokeWidth="1.85"
      />
      <rect
        x="12"
        y="3.8"
        width="8.5"
        height="12"
        rx="1.8"
        stroke="currentColor"
        strokeWidth="1.85"
      />
      <path
        d="M16.25 12V7.6M14.4 9.4l1.85-1.85 1.85 1.85"
        stroke="currentColor"
        strokeWidth="1.75"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M5.8 19.5h12.4"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeOpacity="0.65"
      />
    </svg>
  );
}

export function ScenarioGuideTabIcon({ className = 'w-4 h-4' }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <path
        d="M3 5.5C3 4.7 3.7 4 4.5 4H10c1.1 0 2 .9 2 2v13.5c0-.8-.7-1.5-1.5-1.5h-6C3.7 18 3 17.3 3 16.5V5.5z"
        fill="currentColor"
        fillOpacity="0.13"
        stroke="currentColor"
        strokeWidth="1.85"
        strokeLinejoin="round"
      />
      <path
        d="M21 5.5c0-.8-.7-1.5-1.5-1.5H14c-1.1 0-2 .9-2 2v13.5c0-.8.7-1.5 1.5-1.5h6c.8 0 1.5-.7 1.5-1.5V5.5z"
        stroke="currentColor"
        strokeWidth="1.85"
        strokeLinejoin="round"
      />
      <path
        d="M15.4 4.2v4.6l1.3-1 1.3 1V4.2"
        fill="currentColor"
        fillOpacity="0.25"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinejoin="round"
      />
      <path
        d="M5.8 8.5h3.4M5.8 11.8h3.4"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="round"
      />
    </svg>
  );
}

// Tipografia pixel art "carot" + "labs"; as cores vêm da paleta ativa.
const CAROT_RECTS = [
  // c (x: 0..6, y: 3..11)
  [1, 3, 5, 2],
  [0, 4, 2, 7],
  [1, 10, 5, 2],
  [5, 4, 2, 2],
  [5, 9, 2, 2],

  // a (x: 9..15, y: 3..11)
  [10, 3, 5, 2],
  [14, 4, 2, 8],
  [10, 7, 5, 2],
  [9, 8, 2, 3],
  [10, 10, 5, 2],

  // r (x: 18..23, y: 3..11)
  [18, 3, 2, 9],
  [20, 4, 2, 2],
  [21, 3, 3, 2],

  // o (x: 26..32, y: 3..11)
  [27, 3, 5, 2],
  [26, 4, 2, 7],
  [31, 4, 2, 7],
  [27, 10, 5, 2],

  // t (x: 35..40, y: 1..11)
  [36, 1, 2, 10],
  [35, 4, 5, 2],
  [37, 10, 3, 2],
];

const LABS_RECTS = [
  // l (x: 43..45, y: 1..11)
  [43, 1, 2, 11],

  // a (x: 48..54, y: 3..11)
  [49, 3, 5, 2],
  [53, 4, 2, 8],
  [49, 7, 5, 2],
  [48, 8, 2, 3],
  [49, 10, 5, 2],

  // b (x: 57..63, y: 1..11)
  [57, 1, 2, 11],
  [59, 4, 4, 2],
  [62, 5, 2, 6],
  [59, 10, 4, 2],

  // s (x: 66..72, y: 3..11)
  [67, 3, 5, 2],
  [66, 4, 2, 3],
  [67, 7, 5, 2],
  [71, 8, 2, 3],
  [66, 10, 6, 2],
];

function toPixelPath(rects) {
  return rects.map(([x, y, w, h]) => `M${x} ${y}h${w}v${h}h-${w}z`).join('');
}

const CAROT_PATH = toPixelPath(CAROT_RECTS);
const LABS_PATH = toPixelPath(LABS_RECTS);

export function CarotLabsIcon({ className = 'w-8 h-8', decorative = false }) {
  return (
    <img
      src={import.meta.env.BASE_URL + 'assets/carotlabs-carrot.png'}
      alt={decorative ? '' : 'CarotLabs'}
      decoding="async"
      draggable={false}
      className={`${className} uma-brand-carrot object-contain shrink-0 select-none`}
    />
  );
}

export function CarotLabsWordmark({ className = 'h-6 sm:h-7', decorative = false }) {
  return (
    <svg
      viewBox="-1 -1 76 16"
      fill="none"
      shapeRendering="crispEdges"
      role={decorative ? undefined : 'img'}
      aria-label={decorative ? undefined : 'CarotLabs'}
      aria-hidden={decorative || undefined}
      className={`${className} uma-brand-wordmark w-auto shrink-0 select-none`}
    >
      <g transform="translate(1 1)" fill="var(--canvas)">
        <path d={CAROT_PATH} />
        <path d={LABS_PATH} />
      </g>
      <path data-brand-part="carot" fill="var(--brand-carot)" d={CAROT_PATH} />
      <path data-brand-part="labs" fill="var(--brand-labs)" d={LABS_PATH} />
    </svg>
  );
}

export function CarotLabsLogo({ size = 'md', className = '' }) {
  const compact = size === 'sm';

  return (
    <span
      role="img"
      aria-label="CarotLabs"
      className={`inline-flex items-center select-none whitespace-nowrap ${compact ? 'gap-1.5' : 'gap-2'} ${className}`}
    >
      <CarotLabsIcon decorative className={compact ? 'w-5 h-5' : 'w-7 h-7 sm:w-8 sm:h-8'} />
      <CarotLabsWordmark decorative className={compact ? 'h-4' : 'h-5 sm:h-6'} />
    </span>
  );
}
