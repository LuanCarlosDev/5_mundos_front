import type { SVGProps } from 'react';

interface BrandSealProps extends SVGProps<SVGSVGElement> {
  size?: number;
}

/**
 * Selo vetorial geométrico dos 5 Mundos + Universo (formas estritamente angulares).
 */
export function BrandSeal({ size = 32, className, ...props }: BrandSealProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 40 40"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      className={className}
      {...props}
    >
      <rect x="2" y="2" width="36" height="36" stroke="currentColor" strokeWidth="2" />
      <rect x="6" y="6" width="28" height="28" stroke="currentColor" strokeWidth="1" opacity="0.6" />
      {/* Losango central representando o Universo */}
      <polygon
        points="20,9 31,20 20,31 9,20"
        stroke="var(--accent-primary)"
        strokeWidth="1.75"
        fill="none"
      />
      {/* Cinco quadrados pequenos representando os 5 planetas */}
      <rect x="18" y="4" width="4" height="4" fill="var(--accent-primary)" />
      <rect x="32" y="18" width="4" height="4" fill="var(--accent-primary)" />
      <rect x="18" y="32" width="4" height="4" fill="var(--accent-primary)" />
      <rect x="4" y="18" width="4" height="4" fill="var(--accent-primary)" />
      <rect x="17.5" y="17.5" width="5" height="5" fill="var(--accent-primary)" />
    </svg>
  );
}
