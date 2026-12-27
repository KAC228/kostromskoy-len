import React from 'react';
import { SITE_CONFIG } from '@/lib/site-config';
import { assetPath } from '@/lib/paths';

export function BrandLogo({
  size = 'header',
  compact = false,
}: {
  size?: 'header' | 'footer';
  compact?: boolean;
}) {
  const isHeader = size === 'header';

  return (
    <span className="group inline-flex flex-col items-center select-none leading-none">
      {/* Маска overflow-hidden обрезает нижнюю границу при скролле без белой плашки поверх лап */}
      <span
        className={`block overflow-hidden relative z-20 ${
          isHeader ? '-mb-[3px] sm:-mb-[4px]' : '-mb-[5px]'
        }`}
      >
        <img
          src={assetPath('/cat-peek.webp')}
          alt=""
          aria-hidden="true"
          className={`${
            isHeader ? 'w-[44px] sm:w-[50px]' : 'w-[62px]'
          } h-auto block transition-transform duration-300 ease-out ${
            compact
              ? 'translate-y-[5px] group-hover:translate-y-0'
              : 'group-hover:-translate-y-0.5'
          }`}
        />
      </span>

      <span
        className={
          isHeader
            ? 'font-serif text-[21px] sm:text-[25px] font-semibold text-ink tracking-tight block relative z-10'
            : 'font-serif text-[28px] font-semibold text-ink tracking-tight block relative z-10'
        }
      >
        {SITE_CONFIG.brandName}
      </span>

      {!isHeader && (
        <span className="text-[11px] text-muted tracking-wider uppercase mt-1 block">
          Кострома · натуральный лён
        </span>
      )}
    </span>
  );
}
