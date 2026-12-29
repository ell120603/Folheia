/**
 * Ícones SVG simples e consistentes da navegação (traço 1.8, currentColor).
 * Sem emoji: cada ícone acompanha um rótulo de texto ou aria-label.
 */

interface IconProps { size?: number }

function base(size: number) {
  return {
    width: size, height: size, viewBox: '0 0 24 24', fill: 'none',
    stroke: 'currentColor', strokeWidth: 1.8,
    strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const,
    'aria-hidden': true, focusable: false,
  };
}

export function IconHome({ size = 18 }: IconProps) {
  return (
    <svg {...base(size)}>
      <path d="M4 11.5 12 4l8 7.5" />
      <path d="M6.5 10v9h11v-9" />
    </svg>
  );
}

export function IconPlus({ size = 18 }: IconProps) {
  return (
    <svg {...base(size)}>
      <path d="M12 5v14M5 12h14" />
    </svg>
  );
}

export function IconBack({ size = 18 }: IconProps) {
  return (
    <svg {...base(size)}>
      <path d="M15 5l-7 7 7 7" />
    </svg>
  );
}

export function IconUndo({ size = 18 }: IconProps) {
  return (
    <svg {...base(size)}>
      <path d="M8.5 5.5 5 9l3.5 3.5" />
      <path d="M5 9h8a6 6 0 0 1 0 12h-3" />
    </svg>
  );
}

export function IconRedo({ size = 18 }: IconProps) {
  return (
    <svg {...base(size)}>
      <path d="m15.5 5.5 3.5 3.5-3.5 3.5" />
      <path d="M19 9h-8a6 6 0 0 0 0 12h3" />
    </svg>
  );
}

export function IconChart({ size = 18 }: IconProps) {
  return (
    <svg {...base(size)}>
      <path d="M4 20V10M10 20V4M16 20v-8M22 20H2" transform="translate(-1 0)" />
    </svg>
  );
}

export function IconEye({ size = 18 }: IconProps) {
  return (
    <svg {...base(size)}>
      <path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12Z" />
      <circle cx="12" cy="12" r="3" />
    </svg>
  );
}

export function IconShare({ size = 18 }: IconProps) {
  return (
    <svg {...base(size)}>
      <circle cx="6" cy="12" r="2.6" />
      <circle cx="17.5" cy="5.5" r="2.6" />
      <circle cx="17.5" cy="18.5" r="2.6" />
      <path d="m8.3 10.8 6.9-4M8.3 13.2l6.9 4" />
    </svg>
  );
}

export function IconPublish({ size = 18 }: IconProps) {
  return (
    <svg {...base(size)}>
      <circle cx="12" cy="12" r="9" />
      <path d="M3 12h18M12 3c2.7 2.6 4 5.7 4 9s-1.3 6.4-4 9c-2.7-2.6-4-5.7-4-9s1.3-6.4 4-9Z" />
    </svg>
  );
}

export function IconPages({ size = 18 }: IconProps) {
  return (
    <svg {...base(size)}>
      <path d="m12 3 9 5-9 5-9-5 9-5Z" />
      <path d="m3 13 9 5 9-5" />
    </svg>
  );
}

export function IconBook({ size = 18 }: IconProps) {
  return (
    <svg {...base(size)}>
      <path d="M12 6c-1.8-1.6-4.2-2.4-7-2.4v14c2.8 0 5.2.8 7 2.4 1.8-1.6 4.2-2.4 7-2.4v-14c-2.8 0-5.2.8-7 2.4Z" />
      <path d="M12 6v14" />
    </svg>
  );
}

export function IconPalette({ size = 18 }: IconProps) {
  return (
    <svg {...base(size)}>
      <path d="M12 3a9 9 0 1 0 0 18c1.4 0 2-1 2-2s-.6-1.6-.6-2.6c0-1.2 1-2.4 2.6-2.4H18a3.5 3.5 0 0 0 3.5-3.5C21.5 6.4 17.2 3 12 3Z" />
      <circle cx="7.5" cy="10.5" r="1" fill="currentColor" stroke="none" />
      <circle cx="12" cy="7.5" r="1" fill="currentColor" stroke="none" />
      <circle cx="16.5" cy="10.5" r="1" fill="currentColor" stroke="none" />
    </svg>
  );
}

export function IconCheck({ size = 15 }: IconProps) {
  return (
    <svg {...base(size)}>
      <path d="m4.5 12.5 5 5 10-11" />
    </svg>
  );
}

export function IconPencil({ size = 18 }: IconProps) {
  return (
    <svg {...base(size)}>
      <path d="M16.8 4.2a2.3 2.3 0 0 1 3 3L8 19l-4.2 1.2L5 16 16.8 4.2Z" />
    </svg>
  );
}
