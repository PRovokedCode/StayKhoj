const svgBaseProps = {
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: 2.5,
  strokeLinecap: 'square',
  strokeLinejoin: 'miter',
  'aria-hidden': true,
};

export function SearchIcon({ size = 18 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 20 20" {...svgBaseProps}>
      <circle cx="8.5" cy="8.5" r="5.5" />
      <line x1="12.8" y1="12.8" x2="17" y2="17" />
    </svg>
  );
}

export function PinIcon({ size = 18 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 20 20" {...svgBaseProps}>
      <path d="M10 18s5.5-5.2 5.5-9.5a5.5 5.5 0 1 0-11 0C4.5 12.8 10 18 10 18z" />
      <circle cx="10" cy="8.5" r="1.8" fill="currentColor" stroke="none" />
    </svg>
  );
}

export function CheckIcon({ size = 14 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 16 16" {...svgBaseProps}>
      <polyline points="3 8.5 6.5 12 13 4.5" />
    </svg>
  );
}

export function FilterIcon({ size = 18 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 20 20" {...svgBaseProps}>
      <line x1="3" y1="5" x2="17" y2="5" />
      <line x1="5.5" y1="10" x2="14.5" y2="10" />
      <line x1="8" y1="15" x2="12" y2="15" />
    </svg>
  );
}

export function StarIcon({ filled = true, size = 16 }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 20 20"
      fill={filled ? 'currentColor' : 'none'}
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="square"
      strokeLinejoin="miter"
      aria-hidden="true"
    >
      <polygon points="10 2.2 12.4 7.1 17.8 7.9 13.9 11.7 14.8 17.1 10 14.5 5.2 17.1 6.1 11.7 2.2 7.9 7.6 7.1" />
    </svg>
  );
}

export function HeartIcon({ filled = false, size = 16 }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 20 20"
      fill={filled ? 'currentColor' : 'none'}
      stroke="currentColor"
      strokeWidth="2.5"
      strokeLinecap="square"
      strokeLinejoin="miter"
      aria-hidden="true"
    >
      <path d="M10 17L3.2 10.5A4.2 4.2 0 0 1 9.2 4.6L10 5.4l.8-.8a4.2 4.2 0 0 1 6 5.9L10 17z" />
    </svg>
  );
}

export function CloseIcon({ size = 14 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 16 16" {...svgBaseProps}>
      <line x1="3" y1="3" x2="13" y2="13" />
      <line x1="13" y1="3" x2="3" y2="13" />
    </svg>
  );
}
