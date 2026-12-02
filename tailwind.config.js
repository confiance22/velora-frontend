/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        ink: 'rgb(var(--ink) / <alpha-value>)',
        ice: 'rgb(var(--ice) / <alpha-value>)',
        'ice-deep': 'rgb(var(--ice-deep) / <alpha-value>)',
        sky: 'rgb(var(--sky) / <alpha-value>)',
        'sky-mid': 'rgb(var(--sky-mid) / <alpha-value>)',
        'sky-deep': 'rgb(var(--sky-deep) / <alpha-value>)',
        'ink-muted': 'rgb(var(--ink-muted) / <alpha-value>)',
        // Legacy aliases keep admin, account and booking surfaces intact.
        midnight: 'rgb(var(--velora-midnight) / <alpha-value>)',
        panel: 'rgb(var(--velora-panel) / <alpha-value>)',
        pearl: 'rgb(var(--velora-pearl) / <alpha-value>)',
        white: 'rgb(var(--velora-white) / <alpha-value>)',
        lime: 'rgb(var(--velora-lime) / <alpha-value>)',
        orange: 'rgb(var(--velora-orange) / <alpha-value>)',
        violet: 'rgb(var(--velora-violet) / <alpha-value>)',
        aqua: 'rgb(var(--velora-aqua) / <alpha-value>)',
        magenta: 'rgb(var(--velora-magenta) / <alpha-value>)',
      },
      fontFamily: {
        display: ['Space Grotesk', 'sans-serif'],
        body: ['Inter', 'sans-serif'],
      },
      borderRadius: { '4xl': '2rem' },
      boxShadow: {
        glow: '0 12px 40px rgb(var(--sky-deep) / 0.22)',
        'glow-violet': '0 12px 40px rgb(var(--sky) / 0.25)',
        glass: 'var(--velora-shadow-glass)',
      },
      backgroundImage: {
        mesh: 'var(--velora-mesh)',
        noise: 'url("data:image/svg+xml,%3Csvg viewBox=\'0 0 200 200\' xmlns=\'http://www.w3.org/2000/svg\'%3E%3Cfilter id=\'n\'%3E%3CfeTurbulence type=\'fractalNoise\' baseFrequency=\'0.8\' numOctaves=\'3\'/%3E%3C/filter%3E%3Crect width=\'100%25\' height=\'100%25\' filter=\'url(%23n)\' opacity=\'0.12\'/%3E%3C/svg%3E")',
      },
      keyframes: {
        float: { '0%,100%': { transform: 'translateY(0)' }, '50%': { transform: 'translateY(-12px)' } },
        pulseGlow: { '0%,100%': { opacity: '0.55' }, '50%': { opacity: '1' } },
        marquee: { from: { transform: 'translateX(0)' }, to: { transform: 'translateX(-50%)' } },
        shimmer: { from: { backgroundPosition: '-200% 0' }, to: { backgroundPosition: '200% 0' } },
      },
      animation: {
        float: 'float 6s ease-in-out infinite',
        'pulse-glow': 'pulseGlow 3s ease-in-out infinite',
        marquee: 'marquee 28s linear infinite',
        shimmer: 'shimmer 2.5s linear infinite',
      },
    },
  },
  plugins: [],
};
