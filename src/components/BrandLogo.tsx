import React from 'react';
import { SITE_CONFIG } from '@/lib/site-config';

export function BrandLogo({ size = 'header' }: { size?: 'header' | 'footer' }) {
  const isHeader = size === 'header';

  return (
    <span className="group inline-flex flex-col items-start select-none leading-none">
      {/* Рыжий кот, уютно лежащий прямо на буквах «Дом да Лён» */}
      <svg
        viewBox="0 0 144 48"
        aria-hidden="true"
        className={
          isHeader
            ? 'w-[104px] sm:w-[122px] h-auto -mb-[8px] sm:-mb-[10px] ml-1.5 relative z-10 overflow-visible'
            : 'w-[138px] h-auto -mb-[11px] ml-1.5 relative z-10 overflow-visible'
        }
      >
        {/* Изогнутый хвостик с кремовым кончиком справа */}
        <g className="origin-[112px_33px] transition-transform duration-500 ease-out group-hover:rotate-3">
          <path
            d="M111 33 C127 33, 136 24, 134 14 C133 9, 127 8, 125 13 C124 17, 127 23, 114 27"
            fill="#EC8433"
            stroke="#241C16"
            strokeWidth="2.3"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            d="M126 11.5 C128 8.5, 133 9.5, 134 14 C134 15.5, 133.5 16.8, 132.5 18 C129.5 16.5, 126.5 15, 126 11.5 Z"
            fill="#FAF1E2"
            stroke="#241C16"
            strokeWidth="2"
            strokeLinejoin="round"
          />
          <path d="M126 23 L130 25" stroke="#241C16" strokeWidth="2" strokeLinecap="round" />
          <path d="M121 28 L124 31" stroke="#241C16" strokeWidth="2" strokeLinecap="round" />
        </g>

        {/* Спинка и пухлое туловище, лежащее на надписи */}
        <path
          d="M36 28 C44 17, 74 15, 96 19 C110 22, 117 28, 115 35 C113 39, 102 39, 86 39 L40 39 C31 39, 29 33, 36 28 Z"
          fill="#EC8433"
          stroke="#241C16"
          strokeWidth="2.3"
          strokeLinecap="round"
          strokeLinejoin="round"
        />

        {/* Кремовое пузико снизу */}
        <path
          d="M52 38 C63 32, 87 32, 99 38 Z"
          fill="#FAF1E2"
        />

        {/* Полоски на спинке */}
        <path d="M68 18.5 L67 23" stroke="#241C16" strokeWidth="2.1" strokeLinecap="round" />
        <path d="M76 18 L75.5 23.5" stroke="#241C16" strokeWidth="2.1" strokeLinecap="round" />
        <path d="M84 18.5 L84.5 23" stroke="#241C16" strokeWidth="2.1" strokeLinecap="round" />

        {/* Задняя лапка, поджатая справа */}
        <ellipse
          cx="102"
          cy="37"
          rx="7"
          ry="4.2"
          fill="#FAF1E2"
          stroke="#241C16"
          strokeWidth="2.2"
        />

        {/* Ушки */}
        <path
          d="M21 18 L19 7 C19 6, 20.5 5.5, 22 6.5 L29 13 Z"
          fill="#EC8433"
          stroke="#241C16"
          strokeWidth="2.3"
          strokeLinejoin="round"
        />
        <path
          d="M38 13 L45 6.5 C46.5 5.5, 48 6, 48 7 L46 18 Z"
          fill="#EC8433"
          stroke="#241C16"
          strokeWidth="2.3"
          strokeLinejoin="round"
        />

        {/* Круглая голова кота */}
        <ellipse
          cx="33.5"
          cy="24.5"
          rx="16.5"
          ry="13.5"
          fill="#EC8433"
          stroke="#241C16"
          strokeWidth="2.3"
        />

        {/* Кремовая мордочка */}
        <path
          d="M33.5 16 C37 16, 40 21, 44 26 C46 28.5, 42 35, 33.5 35 C25 35, 21 28.5, 23 26 C27 21, 30 16, 33.5 16 Z"
          fill="#FAF1E2"
        />

        {/* Довольные прищуренные глазки */}
        <path
          d="M23.5 22.5 C25.5 20.2, 28 20.2, 29.8 22.5"
          fill="none"
          stroke="#241C16"
          strokeWidth="2.1"
          strokeLinecap="round"
        />
        <path
          d="M37.2 22.5 C39 20.2, 41.5 20.2, 43.5 22.5"
          fill="none"
          stroke="#241C16"
          strokeWidth="2.1"
          strokeLinecap="round"
        />

        {/* Носик и улыбка */}
        <path
          d="M31.6 25.2 L35.4 25.2 L33.5 27.2 Z"
          fill="#241C16"
          stroke="#241C16"
          strokeWidth="1"
          strokeLinejoin="round"
        />
        <path
          d="M29.5 28.2 C31 29.8, 32.8 29.5, 33.5 27.8 C34.2 29.5, 36 29.8, 37.5 28.2"
          fill="none"
          stroke="#241C16"
          strokeWidth="1.9"
          strokeLinecap="round"
        />

        {/* Усики */}
        <path d="M18 24.5 L9.5 23.2" stroke="#241C16" strokeWidth="1.4" strokeLinecap="round" />
        <path d="M18 27 L9 27.8" stroke="#241C16" strokeWidth="1.4" strokeLinecap="round" />
        <path d="M49 24.5 L57.5 23.2" stroke="#241C16" strokeWidth="1.4" strokeLinecap="round" />
        <path d="M49 27 L58 27.8" stroke="#241C16" strokeWidth="1.4" strokeLinecap="round" />

        {/* Передняя лапка, уютно свешенная с края слова «Дом» */}
        <path
          d="M39 34 C43 34, 46 37, 45 43.5 C44.5 46, 39.5 46.5, 38 43.5 C37 41.2, 37 37, 39 34 Z"
          fill="#FAF1E2"
          stroke="#241C16"
          strokeWidth="2.2"
          strokeLinejoin="round"
        />
        <path d="M40.5 42.5 L40.5 44.5" stroke="#241C16" strokeWidth="1.4" strokeLinecap="round" />
        <path d="M42.8 42.5 L43 44.3" stroke="#241C16" strokeWidth="1.4" strokeLinecap="round" />

        {/* Маленький голубой цветок льна рядом с лапкой */}
        <path d="M51 37 Q54 31 58 27" fill="none" stroke="#5F7A5A" strokeWidth="1.8" strokeLinecap="round" />
        <path
          d="M52.5 34 Q57 34 57 30.5 Q53.5 31 52.5 34 Z"
          fill="#5F7A5A"
          stroke="#241C16"
          strokeWidth="1.3"
          strokeLinejoin="round"
        />
        <circle cx="59" cy="24.8" r="2.2" fill="#6D89A2" stroke="#241C16" strokeWidth="1.2" />
        <circle cx="62.2" cy="26.5" r="2.1" fill="#6D89A2" stroke="#241C16" strokeWidth="1.2" />
        <circle cx="60.5" cy="29.6" r="2.1" fill="#6D89A2" stroke="#241C16" strokeWidth="1.2" />
        <circle cx="57.2" cy="28.6" r="2.1" fill="#6D89A2" stroke="#241C16" strokeWidth="1.2" />
        <circle cx="56.5" cy="25.6" r="2.1" fill="#6D89A2" stroke="#241C16" strokeWidth="1.2" />
        <circle cx="59.1" cy="27.1" r="1.4" fill="#FAF1E2" stroke="#241C16" strokeWidth="1" />
      </svg>

      {/* Надпись «Дом да Лён», на которой лежит кот */}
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
