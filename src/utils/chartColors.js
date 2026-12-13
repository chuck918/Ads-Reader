// Chart colors per theme. Platform colors are fixed per platform, so Meta is the same
// color in every chart. Both sets pass the dataviz palette validator (lightness band,
// chroma, color-vision separation, contrast) against their theme's card surface.
const THEMES = {
  light: {
    accent: '#1f6b57',
    platforms: { meta: '#3d6fb6', google_ads: '#cf7034', tiktok: '#17977a', linkedin: '#a07f12' },
    grid: '#ecebe6',
    axis: '#8e8f88',
    label: '#63645e',
  },
  dark: {
    accent: '#5fb39a',
    platforms: { meta: '#6593da', google_ads: '#d27c42', tiktok: '#2fa587', linkedin: '#b8932a' },
    grid: '#2a2e2a',
    axis: '#747871',
    label: '#a3a69f',
  },
}

export function chartTheme(theme) {
  return THEMES[theme] ?? THEMES.light
}

export function platformColor(theme, platform) {
  return chartTheme(theme).platforms[platform] ?? chartTheme(theme).accent
}
