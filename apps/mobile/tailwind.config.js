/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ['./app/**/*.{ts,tsx}', './components/**/*.{ts,tsx}'],
  presets: [require('nativewind/preset')],
  theme: {
    extend: {
      colors: {
        background: '#12081F',
        card: '#1E1133',
        accent: '#7C4DBC',
        'accent-light': '#9B6DD7',
        'text-primary': '#FFFFFF',
        'text-secondary': '#A89BBF',
        'text-muted': '#6B5E80',
        'severity-minimal': '#2EC4B6',
        'severity-mild': '#F4A261',
        'severity-moderate': '#E76F51',
        'severity-severe': '#E63946',
        'crisis-red': '#E63946',
        'user-bubble': '#2A5D3C',
        'ai-bubble': '#3D2A5C',
        border: '#2A1F3D',
      },
      spacing: {
        18: '72px',
        30: '120px',
      },
      fontSize: {
        'body-min': ['16px', '24px'],
      },
    },
  },
  plugins: [],
};
