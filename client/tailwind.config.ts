import type { Config } from 'tailwindcss';
import animate from 'tailwindcss-animate';


const config: Config = {
  content: [
    './src/app/**/*.{js,ts,jsx,tsx}',
    './src/components/**/*.{js,ts,jsx,tsx}',
  ],
  theme: {
    extend: {
      colors: {
        brand: {
          DEFAULT: '#FA7275',
        },
      },
    },
  },
  plugins: [animate],
};

export default config;

