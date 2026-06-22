/** @type {import('tailwindcss').Config} */
export default {
  darkMode: 'class',
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        // Superficies de la interfaz técnica (Dark Mode)
        canvas: '#0b0d10',
        panel: '#15171c',
        panelHi: '#1b1e25',
        line: '#2a2f3a',
        accent: '#4f8cff',
        // Colores semánticos por capa / disciplina
        layer: {
          background: '#64748b',
          cctv: '#34d399',
          intrusion: '#fbbf24',
          fire: '#f87171',
          access: '#c084fc',
          wiring: '#38bdf8',
        },
      },
      fontFamily: {
        mono: ['"JetBrains Mono"', 'ui-monospace', 'SFMono-Regular', 'monospace'],
      },
      boxShadow: {
        panel: '0 2px 12px rgba(0,0,0,0.45)',
      },
    },
  },
  plugins: [],
}
