/** @type {import('tailwindcss').Config} */
export default {
  content: ['./src/renderer/index.html', './src/renderer/src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['Inter', 'Segoe UI', 'sans-serif']
      },
      colors: {
        canvas: '#0c0d0f',
        panel: '#121416',
        line: '#24272a',
        muted: '#777d84',
        accent: '#c4f06a'
      },
      boxShadow: {
        glow: '0 0 30px rgba(196, 240, 106, 0.08)'
      }
    }
  },
  plugins: []
}
