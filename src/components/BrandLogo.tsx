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
      {/* При скролле кот чуть прячется за буквы, а при наведении выглядывает обратно */}
      <img
        src={assetPath('/cat-peek.webp')}
        alt=""
        aria-hidden="true"
        className={`${
          isHeader
            ? 'w-[44px] sm:w-[50px] h-auto -mb-[5px] sm:-mb-[6px]'
            : 'w-[62px] h-auto -mb-[7px]'
        } relative z-10 transition-transform duration-300 ease-out ${
          compact
            ? 'translate-y-[5px] group-hover:translate-y-0'
            : 'group-hover:-translate-y-0.5'
        }`}
      />

      <span
        className={
          isHeader
            ? 'font-serif text-[21px] sm:text-[25px] font-semibold text-ink tracking-tight block relative z-20 bg-milk/80 px-1 rounded'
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
