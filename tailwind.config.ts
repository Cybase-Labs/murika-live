/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    './src/**/*.{js,ts,jsx,tsx,mdx}',
    './app/**/*.{js,ts,jsx,tsx,mdx}',
    './src/app/**/*.{js,ts,jsx,tsx,mdx}'
  ],
  theme: {
    extend: {
      colors: {
        primary: '#f71849',
        secondary: '#606060',
        'light-gray': '#F9FAFB',
        'border-gray': '#EAECF0',
        'text-black': '#3B424E',
        'brand-red': '#f71849',
        'brand-orange': '#f98d21',
        'murika-yellow': '#fed41e',
        'murika-lime': '#aee50b',
        'murika-purple': '#9867f6',
        'murika-deep-purple': '#582898',
        'murika-orange': '#f98d21',
      },
      ringColor: {
        primary: '#f71849',
      },
      fontFamily: {
        sans: ['var(--font-body)', '-apple-system', 'BlinkMacSystemFont', 'Segoe UI', 'Roboto', 'Oxygen', 'Ubuntu', 'Cantarell', 'Fira Sans', 'Droid Sans', 'Helvetica Neue', 'sans-serif'],
        heading: ['var(--font-heading)', 'sans-serif'],
        body: ['var(--font-body)', '-apple-system', 'BlinkMacSystemFont', 'Segoe UI', 'Roboto', 'Oxygen', 'Ubuntu', 'Cantarell', 'Fira Sans', 'Droid Sans', 'Helvetica Neue', 'sans-serif'],
        blocklyn: ['var(--font-blocklyn)', 'sans-serif'],
      },
    },
  },
  plugins: [
    function ({ addUtilities }: { addUtilities: (utilities: Record<string, any>) => void }) {
      addUtilities({
        '.scrollbar-hide': {
          '-ms-overflow-style': 'none',
          'scrollbar-width': 'none',
          '&::-webkit-scrollbar': {
            display: 'none',
          },
        },
      });
    },
  ],
  safelist: [
    'text-primary',
    'bg-primary',
    'border-primary',
    'ring-primary',
    'text-secondary',
    'bg-secondary',
    'border-secondary',
    'text-brand-red',
    'bg-brand-red',
    'border-brand-red',
    'ring-brand-red',
    'text-brand-orange',
    'bg-brand-orange',
    'border-brand-orange',
    'ring-brand-orange',
    'text-brand-yellow',
    'bg-brand-yellow',
    'border-brand-yellow',
    'ring-brand-yellow',
    'text-brand-lime',
    'bg-brand-lime',
    'border-brand-lime',
    'ring-brand-lime',
    'text-brand-purple',
    'bg-brand-purple',
    'border-brand-purple',
    'ring-brand-purple',
    'text-brand-dark-purple',
    'bg-brand-dark-purple',
    'border-brand-dark-purple',
    'ring-brand-dark-purple',
  ],
};
