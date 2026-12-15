/**
 * Tenant theme: turns the company's chosen accent colour into CSS variables.
 *
 * styles.css defines the defaults (Tailwind's blue palette). The Tailwind preset maps
 * `primary`, `secondary`, `brand-*` and `blue-*` utilities onto these variables, so once
 * a company picks a colour every accent in the portal (buttons, links, active menu items,
 * badges, gradients) follows it for the tenant admin and all of the company's employees.
 */

const SHADE_KEYS = ['50', '100', '200', '300', '400', '500', '600', '700', '800', '900', '950'] as const;

// How far each shade is mixed toward white (positive) or black (negative); 600 is the colour itself.
const SHADE_MIX: Record<(typeof SHADE_KEYS)[number], number> = {
  '50': 0.95,
  '100': 0.89,
  '200': 0.77,
  '300': 0.6,
  '400': 0.35,
  '500': 0.15,
  '600': 0,
  '700': -0.15,
  '800': -0.3,
  '900': -0.45,
  '950': -0.62,
};

type Rgb = [number, number, number];

function parseHex(value: unknown): Rgb | null {
  if (typeof value !== 'string') return null;
  let hex = value.trim().replace(/^#/, '');
  if (hex.length === 3) hex = hex.split('').map((c) => c + c).join('');
  if (!/^[0-9a-f]{6}$/i.test(hex)) return null;
  return [0, 2, 4].map((i) => parseInt(hex.slice(i, i + 2), 16)) as Rgb;
}

function mix([r, g, b]: Rgb, amount: number): Rgb {
  const target = amount >= 0 ? 255 : 0;
  const t = Math.abs(amount);
  return [r, g, b].map((c) => Math.round(c + (target - c) * t)) as Rgb;
}

const channels = (rgb: Rgb) => rgb.join(' ');

const THEME_VARS = [
  '--primary',
  '--secondary',
  '--primary-rgb',
  '--secondary-rgb',
  '--font-family',
  ...SHADE_KEYS.map((k) => `--brand-${k}`),
];

/** Remove every tenant override so the default design tokens apply again. */
export function resetTheme() {
  const root = document.documentElement;
  THEME_VARS.forEach((name) => root.style.removeProperty(name));
  document.body.style.removeProperty('font-family');
}

/** Apply a tenant's accent colours. Invalid values are ignored (defaults stay). */
export function applyThemeColors(primary?: string, secondary?: string) {
  const root = document.documentElement;
  const primaryRgb = parseHex(primary);
  if (primaryRgb) {
    root.style.setProperty('--primary', `rgb(${primaryRgb.join(', ')})`);
    root.style.setProperty('--primary-rgb', channels(primaryRgb));
    SHADE_KEYS.forEach((k) => root.style.setProperty(`--brand-${k}`, channels(mix(primaryRgb, SHADE_MIX[k]))));
  }
  const secondaryRgb = parseHex(secondary) || (primaryRgb ? mix(primaryRgb, -0.35) : null);
  if (secondaryRgb) {
    root.style.setProperty('--secondary', `rgb(${secondaryRgb.join(', ')})`);
    root.style.setProperty('--secondary-rgb', channels(secondaryRgb));
  }
}

export function applyThemeFont(fontFamily?: string) {
  if (typeof fontFamily !== 'string' || !fontFamily.trim()) return;
  document.documentElement.style.setProperty('--font-family', fontFamily);
  document.body.style.fontFamily = fontFamily;
}
