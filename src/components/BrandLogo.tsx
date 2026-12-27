import React from 'react';
import { SITE_CONFIG } from '@/lib/site-config';
import { assetPath } from '@/lib/paths';

export function BrandLogo({ size = 'header' }: { size?: 'header' | 'footer' }) {
  const isHeader = size === 'header';

  return (
    <span className="group inline-flex flex-col items-center select-none leading-none">
      {/* Идея 1: оригинальный кот выглядывает сверху и держится лапками за край «Дом да Лён» */}
      <img
        src={assetPath('/cat-peek.webp')}
        alt=""
        aria-hidden="true"
        className={
          isHeader
            ? 'w-[46px] sm:w-[54px] h-auto -mb-[5px] sm:-mb-[6px] relative z-10 transition-transform duration-300 ease-out group-hover:-translate-y-0.5'
            : 'w-[66px] h-auto -mb-[7px] relative z-10 transition-transform duration-300 ease-out group-hover:-translate-y-0.5'
        }
      />

      <span
        className={
          isHeader
            ? 'font-serif text-[21px] sm:text-[26px] font-semibold text-ink tracking-tight block relative z-20'
            : 'font-serif text-[28px] font-semibold text-ink tracking-tight block relative z-20'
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
