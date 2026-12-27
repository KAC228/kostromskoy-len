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
        linen: '#FFFFFF',
        milk: '#FFFFFF',
        oat: '#F6F5F2',
        sand: '#E8E5DF',
        ink: '#1F1D1B',
        muted: '#6E6A65',
        terracotta: '#B8653A',
        'terracotta-dark': '#9E532D',
        sage: '#5E7561',
        flax: '#648096',
      },
      fontFamily: {
        serif: ['var(--font-lora)', 'Georgia', 'serif'],
        sans: ['var(--font-manrope)', 'system-ui', '-apple-system', 'sans-serif'],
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
