import React, { useId } from 'react';
import { SITE_CONFIG } from '@/lib/site-config';

export function BrandLogo({ size = 'header' }: { size?: 'header' | 'footer' }) {
  const isHeader = size === 'header';
  const uid = useId().replace(/:/g, '');
  const gBody = `catBody_${uid}`;
  const gHead = `catHead_${uid}`;
  const gCream = `catCream_${uid}`;
  const gEar = `catEar_${uid}`;
  const gTail = `catTail_${uid}`;
  const gShadow = `catShadow_${uid}`;

  return (
    <span className="group inline-flex flex-col items-start select-none leading-none">
      <svg
        viewBox="0 0 180 62"
        aria-hidden="true"
        className={
          isHeader
            ? 'w-[118px] sm:w-[144px] h-auto -mb-[8px] sm:-mb-[10px] ml-1 relative z-10 overflow-visible'
            : 'w-[162px] h-auto -mb-[11px] ml-1 relative z-10 overflow-visible'
        }
      >
        <defs>
          <linearGradient id={gBody} x1="0.2" y1="0" x2="0.8" y2="1">
            <stop offset="0%" stopColor="#F4A558" />
            <stop offset="48%" stopColor="#DC7529" />
            <stop offset="100%" stopColor="#AD4E17" />
          </linearGradient>
          <radialGradient id={gHead} cx="0.45" cy="0.35" r="0.65">
            <stop offset="0%" stopColor="#F6AE62" />
            <stop offset="60%" stopColor="#DC762A" />
            <stop offset="100%" stopColor="#B6541A" />
          </radialGradient>
          <linearGradient id={gCream} x1="0.5" y1="0" x2="0.5" y2="1">
            <stop offset="0%" stopColor="#FFF9F0" />
            <stop offset="100%" stopColor="#E6CEB2" />
          </linearGradient>
          <linearGradient id={gEar} x1="0.5" y1="0" x2="0.5" y2="1">
            <stop offset="0%" stopColor="#F1C3A7" />
            <stop offset="100%" stopColor="#D79072" />
          </linearGradient>
          <linearGradient id={gTail} x1="0" y1="1" x2="1" y2="0">
            <stop offset="0%" stopColor="#B9561B" />
            <stop offset="55%" stopColor="#E07D32" />
            <stop offset="100%" stopColor="#F4A75A" />
          </linearGradient>
          <linearGradient id={gShadow} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#27221E" stopOpacity="0.16" />
            <stop offset="100%" stopColor="#27221E" stopOpacity="0" />
          </linearGradient>
        </defs>

        {/* Мягкая тень под телом кота на буквах */}
        <ellipse cx="90" cy="52.5" rx="58" ry="4.5" fill={`url(#${gShadow})`} />

        {/* Пушистый хвост справа */}
        <g className="origin-[137px_44px] transition-transform duration-500 ease-out group-hover:rotate-3">
          <path
            d="M137 46 C153 46, 166 39, 169 27 C171 19, 166 13, 160 15 C156 16.5, 157 22, 155 27 C153 33, 145 38, 134 39 Z"
            fill={`url(#${gTail})`}
            stroke="#3A261A"
            strokeWidth="1.25"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          {/* Светлый кончик хвоста */}
          <path
            d="M159.5 15.2 C164.5 14, 169.5 17.8, 169.2 23.5 C166.5 22.8, 162.5 21, 158.8 19.5 C158.2 17.4, 158.5 15.8, 159.5 15.2 Z"
            fill={`url(#${gCream})`}
            stroke="#3A261A"
            strokeWidth="1.05"
            strokeLinejoin="round"
          />
          {/* Полосы на хвосте */}
          <path d="M156 26 C160 27.5, 164 28, 167 27" stroke="#8C3D14" strokeWidth="1.6" strokeLinecap="round" opacity="0.7" />
          <path d="M152 33 C156 35, 160 35.5, 163 34" stroke="#8C3D14" strokeWidth="1.6" strokeLinecap="round" opacity="0.7" />
          <path d="M145 39 C148 41.5, 152 42, 155 40.5" stroke="#8C3D14" strokeWidth="1.6" strokeLinecap="round" opacity="0.65" />
        </g>

        {/* Туловище в естественной позе отдыха: плечо, спина и округлый бок */}
        <path
          d="M46 37 C54 24, 77 18, 102 20 C123 21.5, 141 30, 143 41 C144 48, 134 51, 118 51 L52 51 C40 51, 38 44, 46 37 Z"
          fill={`url(#${gBody})`}
          stroke="#3A261A"
          strokeWidth="1.3"
          strokeLinecap="round"
          strokeLinejoin="round"
        />

        {/* Светлая шерсть на грудке и животе */}
        <path
          d="M64 50.5 C78 44, 106 43, 121 50.5 Z"
          fill={`url(#${gCream})`}
        />

        {/* Реалистичные тигровые полосы на спине и боку */}
        <path d="M77 21.5 C75 26, 75 31, 78 35" stroke="#8A3B14" strokeWidth="2.1" strokeLinecap="round" opacity="0.62" />
        <path d="M88 20.5 C86 25.5, 86.5 31.5, 90 36.5" stroke="#8A3B14" strokeWidth="2.3" strokeLinecap="round" opacity="0.65" />
        <path d="M99 20.5 C98 26, 99 32, 102.5 36.5" stroke="#8A3B14" strokeWidth="2.2" strokeLinecap="round" opacity="0.62" />
        <path d="M110 22 C110 27.5, 111.5 32.5, 115 36" stroke="#8A3B14" strokeWidth="2" strokeLinecap="round" opacity="0.55" />
        <path d="M121 25 C122 29.5, 124 33, 127 36" stroke="#8A3B14" strokeWidth="1.8" strokeLinecap="round" opacity="0.5" />

        {/* Естественный изгиб заднего бедра и аккуратно поджатая кремовая лапка */}
        <path
          d="M114 38 C122 35, 134 38, 136 45 C137 48.5, 133 51, 125 51 L115 51"
          fill={`url(#${gBody})`}
          stroke="#3A261A"
          strokeWidth="1.15"
          strokeLinecap="round"
        />
        <path
          d="M112 49 C112 46.8, 117 46, 122 47 C124.5 47.5, 125.5 50.5, 122 51.5 C118.5 52.2, 112 51.5, 112 49 Z"
          fill={`url(#${gCream})`}
          stroke="#3A261A"
          strokeWidth="1.15"
        />
        <path d="M116 49.5 L116.2 51.4" stroke="#7E5E4B" strokeWidth="0.85" strokeLinecap="round" />
        <path d="M119.5 49.5 L119.7 51.4" stroke="#7E5E4B" strokeWidth="0.85" strokeLinecap="round" />

        {/* Ботанический цветок льна, лежащий рядом с котом */}
        <g>
          <path d="M62 49 Q68 38 76 31" stroke="#4D6D49" strokeWidth="1.4" strokeLinecap="round" fill="none" />
          <path d="M65 44 Q71 43 72 39 Q67 40 65 44 Z" fill="#63835D" stroke="#334830" strokeWidth="0.8" />
          <path d="M68 39 Q63 36 62 33 Q67 34 68 39 Z" fill="#6E8F67" stroke="#334830" strokeWidth="0.8" />
          {/* Лепестки льна */}
          <path d="M76 30 C74 25, 78 22, 81 25 C80 28, 78 30, 76 30 Z" fill="#7898B5" stroke="#33495E" strokeWidth="0.8" />
          <path d="M77 30 C81 26, 85 28, 84 32 C81 32.5, 78 31.5, 77 30 Z" fill="#6A8AA8" stroke="#33495E" strokeWidth="0.8" />
          <path d="M77 31 C81 32, 82 36, 78 37.5 C75.5 36, 75.5 33, 77 31 Z" fill="#7898B5" stroke="#33495E" strokeWidth="0.8" />
          <path d="M75.5 31 C73 35, 69 34, 70 30.5 C72 29.5, 74.5 30, 75.5 31 Z" fill="#6A8AA8" stroke="#33495E" strokeWidth="0.8" />
          <path d="M75.5 30 C71 29, 71 24.5, 74.5 24.5 C76 26, 76 28.5, 75.5 30 Z" fill="#84A3BE" stroke="#33495E" strokeWidth="0.8" />
          <circle cx="76.5" cy="30.2" r="1.4" fill="#F8E7B9" stroke="#5A4A2E" strokeWidth="0.6" />
        </g>

        {/* Левое ухо */}
        <path
          d="M27 25 L23.5 10.5 C23.2 9, 24.8 8.2, 26.4 9.2 L36.5 16.8 Z"
          fill={`url(#${gHead})`}
          stroke="#3A261A"
          strokeWidth="1.25"
          strokeLinejoin="round"
        />
        <path d="M26.5 22 L25.2 12.2 L33.5 17.5 Z" fill={`url(#${gEar})`} />

        {/* Правое ухо */}
        <path
          d="M46 16.8 L56 9.2 C57.6 8.2, 59.2 9, 58.9 10.5 L55.5 25 Z"
          fill={`url(#${gHead})`}
          stroke="#3A261A"
          strokeWidth="1.25"
          strokeLinejoin="round"
        />
        <path d="M49 17.5 L57.2 12.2 L55.8 22 Z" fill={`url(#${gEar})`} />

        {/* Скульптурная голова с пушистыми щёчками */}
        <path
          d="M41.2 15.5 C51.5 15.5, 59.5 21.8, 60.2 30.2 C60.7 36.2, 56.5 41.5, 50.5 43.2 C45.2 44.6, 37.2 44.6, 31.8 43.2 C25.8 41.5, 21.7 36.2, 22.2 30.2 C22.9 21.8, 30.9 15.5, 41.2 15.5 Z"
          fill={`url(#${gHead})`}
          stroke="#3A261A"
          strokeWidth="1.3"
        />

        {/* Белая/кремовая маска мордочки и подбородка */}
        <path
          d="M41.2 21.5 C43.5 21.5, 45.2 27.5, 49.5 31.5 C52.2 34, 49.5 41.8, 41.2 42.2 C32.9 41.8, 30.2 34, 32.9 31.5 C37.2 27.5, 38.9 21.5, 41.2 21.5 Z"
          fill={`url(#${gCream})`}
        />

        {/* Табби-отметка «М» на лбу и полоски на щёчках */}
        <path
          d="M37 21.5 L38.5 18.2 L41.2 20.5 L43.9 18.2 L45.4 21.5"
          fill="none"
          stroke="#8A3B14"
          strokeWidth="1.35"
          strokeLinecap="round"
          strokeLinejoin="round"
          opacity="0.72"
        />
        <path d="M26 29.5 Q29 29 31.5 30.2" stroke="#8A3B14" strokeWidth="1.2" strokeLinecap="round" opacity="0.65" />
        <path d="M25.5 33 Q28.5 32.8 31 33.8" stroke="#8A3B14" strokeWidth="1.2" strokeLinecap="round" opacity="0.6" />
        <path d="M56.4 29.5 Q53.4 29 50.9 30.2" stroke="#8A3B14" strokeWidth="1.2" strokeLinecap="round" opacity="0.65" />
        <path d="M56.9 33 Q53.9 32.8 51.4 33.8" stroke="#8A3B14" strokeWidth="1.2" strokeLinecap="round" opacity="0.6" />

        {/* Спокойные закрытые глазки (с лёгкой ресничной линией) */}
        <path d="M29.8 29.2 C31.8 26.8, 34.8 26.8, 36.8 29" fill="none" stroke="#3A261A" strokeWidth="1.5" strokeLinecap="round" />
        <path d="M45.6 29 C47.6 26.8, 50.6 26.8, 52.6 29.2" fill="none" stroke="#3A261A" strokeWidth="1.5" strokeLinecap="round" />

        {/* Реалистичный розовый носик с бликом */}
        <path
          d="M39.2 32.4 C40.4 31.9, 42 31.9, 43.2 32.4 C43.6 33.4, 42.2 35, 41.2 35.2 C40.2 35, 38.8 33.4, 39.2 32.4 Z"
          fill="#C96D5B"
          stroke="#5E352A"
          strokeWidth="0.7"
        />
        <ellipse cx="40.5" cy="32.9" rx="0.8" ry="0.35" fill="#FBE5DE" opacity="0.8" />

        {/* Мягкая улыбка и подбородок */}
        <path
          d="M37.2 36.5 C38.8 38, 40.4 37.6, 41.2 35.4 C42 37.6, 43.6 38, 45.2 36.5"
          fill="none"
          stroke="#3A261A"
          strokeWidth="1.25"
          strokeLinecap="round"
        />

        {/* Тонкие реалистичные усы */}
        <path d="M33.5 34.5 Q22 32.2 12 33.5" stroke="#4D392C" strokeWidth="0.75" strokeLinecap="round" opacity="0.75" />
        <path d="M33.2 36.2 Q21.5 36.2 11 38" stroke="#4D392C" strokeWidth="0.75" strokeLinecap="round" opacity="0.7" />
        <path d="M34 37.8 Q24 39.5 14.5 42" stroke="#4D392C" strokeWidth="0.65" strokeLinecap="round" opacity="0.55" />

        <path d="M48.9 34.5 Q60.4 32.2 70.4 33.5" stroke="#4D392C" strokeWidth="0.75" strokeLinecap="round" opacity="0.75" />
        <path d="M49.2 36.2 Q60.9 36.2 71.4 38" stroke="#4D392C" strokeWidth="0.75" strokeLinecap="round" opacity="0.7" />
        <path d="M48.4 37.8 Q58.4 39.5 67.9 42" stroke="#4D392C" strokeWidth="0.65" strokeLinecap="round" opacity="0.55" />

        {/* Две естественные передние лапки: левая под подбородком и правая вытянута вперёд */}
        {/* Левая передняя лапка (уютно лежит горизонтально под подбородком) */}
        <path
          d="M27 42.5 C25 45, 25.5 49.5, 29.5 51 L38.5 51.2 C41 51.2, 42 49, 40.5 47 C38.5 45.2, 34 44.5, 33 42"
          fill={`url(#${gBody})`}
          stroke="#3A261A"
          strokeWidth="1.2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d="M25.8 48.2 C25.8 46.2, 30.5 45.8, 35.5 47 C39.5 47.8, 41 50.2, 38.5 51.4 C35.5 52.4, 26.2 51.6, 25.8 48.2 Z"
          fill={`url(#${gCream})`}
          stroke="#3A261A"
          strokeWidth="1.15"
        />
        <path d="M30 49.2 L30 51.2" stroke="#7E5E4B" strokeWidth="0.85" strokeLinecap="round" />
        <path d="M33.8 49.2 L33.8 51.3" stroke="#7E5E4B" strokeWidth="0.85" strokeLinecap="round" />

        {/* Правая передняя лапка (выходит из плеча и мягко опирается на буквы) */}
        <path
          d="M49 38.5 C47.5 43, 47 47.5, 48.5 50.5 C49.5 52.2, 53 53, 56 52.5 C59.5 52, 60.5 49.5, 58.2 47.8 C56 46.2, 55.5 43, 56 39"
          fill={`url(#${gBody})`}
          stroke="#3A261A"
          strokeWidth="1.2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d="M47.8 49.2 C48.2 47.2, 52.5 47, 56.5 47.8 C59.5 48.5, 60.2 51.2, 57.5 52.5 C54.2 53.6, 47.4 52.4, 47.8 49.2 Z"
          fill={`url(#${gCream})`}
          stroke="#3A261A"
          strokeWidth="1.15"
        />
        <path d="M51.8 50.2 L51.8 52.3" stroke="#7E5E4B" strokeWidth="0.85" strokeLinecap="round" />
        <path d="M55.2 50.2 L55.3 52.3" stroke="#7E5E4B" strokeWidth="0.85" strokeLinecap="round" />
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
