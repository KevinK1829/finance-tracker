import type { Config } from 'tailwindcss'

export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        app: {
          bg: '#0d0d0f',
          bg2: '#121216',
          card: '#1a1a1f',
          card2: '#1f1f26',
          border: '#2a2a35',
          border2: '#34343f',
          text: '#e8e8ec',
          muted: '#8a8a96',
          faint: '#5a5a66',
          teal: '#00d4aa',
          'teal-dim': '#0a3b33',
          amber: '#f5a623',
          'amber-dim': '#3d2e0e',
          red: '#ff4d4d',
          'red-dim': '#3d1414',
          green: '#3ddc84',
          blue: '#5b9dff',
          purple: '#a78bfa',
        },
      },
      gridTemplateColumns: {
        sidebar: '212px 1fr',
      },
      fontFamily: {
        mono: ['ui-monospace', 'SF Mono', 'SFMono-Regular', 'Menlo', 'Consolas', 'monospace'],
        sans: ['-apple-system', 'BlinkMacSystemFont', 'Segoe UI', 'Roboto', 'sans-serif'],
      },
    },
  },
  plugins: [],
} satisfies Config
