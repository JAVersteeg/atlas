import type { Config } from 'tailwindcss';

import { palette } from './src/theme/palette';

const config: Config = {
  content: ['./App.{js,ts,jsx,tsx}', './src/**/*.{js,ts,jsx,tsx}'],
  presets: [require('nativewind/preset')],
  theme: {
    extend: {
      // Jost is the reading voice; Marcellus (one weight) is for headings, hours and numbers.
      fontFamily: {
        sans: ['Jost'],
        display: ['Marcellus'],
      },
      // A tight scale in dp: 21 for a screen title, 15 for rows and section headings, 12 for asides.
      fontSize: {
        '2xs': ['11px', '15px'],
        xs: ['12px', '16px'],
        sm: ['13px', '18px'],
        base: ['15px', '20px'],
        lg: ['16px', '22px'],
        xl: ['18px', '24px'],
        '2xl': ['21px', '28px'],
        '3xl': ['24px', '30px'],
        '5xl': ['40px', '48px'],
      },
      colors: palette,
      // Corners, not pills: a small radius for anything with an edge, `full` for real circles.
      borderRadius: {
        none: '0px',
        sm: '2px',
        DEFAULT: '3px',
        md: '3px',
        lg: '4px',
        xl: '4px',
        '2xl': '4px',
        '3xl': '6px',
        '4xl': '6px',
        full: '9999px',
      },
    },
  },
  plugins: [],
};

export default config;
