import type { Config } from 'tailwindcss';

const config: Config = {
  content: [
    './src/pages/**/*.{js,ts,jsx,tsx,mdx}',
    './src/components/**/*.{js,ts,jsx,tsx,mdx}',
    './src/app/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    extend: {
      colors: {
        linen: '#F8F4ED',
        milk: '#FCFBF8',
        oat: '#EFE8DC',
        sand: '#E2D8C8',
        ink: '#27221E',
        muted: '#6B6056',
        terracotta: '#B8653A',
        'terracotta-dark': '#9E532D',
        sage: '#647A67',
        flax: '#6A849A',
      },
      fontFamily: {
        serif: ['var(--font-cormorant)', 'Georgia', 'serif'],
        sans: ['var(--font-inter)', 'system-ui', '-apple-system', 'sans-serif'],
      },
      borderRadius: {
        card: '18px',
        btn: '12px',
      },
    },
  },
  plugins: [],
};

export default config;
