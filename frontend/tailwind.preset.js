/** @type {import('tailwindcss').Config} */

// Accent colours come from CSS variables (RGB channels) so a tenant's chosen theme
// recolours every `primary`, `brand-*` and `blue-*` utility at runtime, including
// opacity modifiers such as `bg-primary/10`. Defaults live in styles.css (:root).
const shade = (key) => `rgb(var(--brand-${key}) / <alpha-value>)`;
const accent = Object.fromEntries(
  ['50', '100', '200', '300', '400', '500', '600', '700', '800', '900', '950'].map((k) => [k, shade(k)]),
);

module.exports = {
  theme: {
    extend: {
      fontFamily: { mono: ['"JetBrains Mono"', 'ui-monospace', 'SFMono-Regular', 'Menlo', 'Consolas', 'monospace'] },
      colors: {
        brand: accent,
        blue: accent,
        primary: 'rgb(var(--primary-rgb) / <alpha-value>)',
        secondary: 'rgb(var(--secondary-rgb) / <alpha-value>)',
      },
    },
  },
};
