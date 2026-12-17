/**
 * ILLUSTRATIVE PLACEHOLDERS for the demo dataset's evidence gallery.
 * These are generated abstract SVG graphics, clearly labelled on the image itself.
 * They are NOT photographs and must never be presented as citizen evidence.
 * Real evidence comes from citizen uploads (session) or the backend.
 */
import type { Department, Evidence } from '../types/petition'
import { DEPT_META } from '../utils/meta'

const GLYPH: Record<Department, string> = {
  Water: '<path d="M400 170c55 80 95 130 95 190a95 95 0 0 1-190 0c0-60 40-110 95-190z"/>',
  Roads: '<path d="M300 470l70-300h60l70 300z"/><path d="M398 210h4v40h-4zM398 290h4v50h-4zM398 380h4v60h-4z" fill="#000" opacity=".35"/>',
  Electricity: '<path d="M430 160L320 330h70l-30 150 120-190h-75z"/>',
  Sanitation: '<path d="M330 230h140l-15 230H345z"/><rect x="315" y="205" width="170" height="22" rx="6"/>',
  Health: '<path d="M370 200h60v70h70v60h-70v70h-60v-70h-70v-60h70z"/>',
  Police: '<path d="M400 170l110 40v80c0 80-50 140-110 170-60-30-110-90-110-170v-80z"/>',
}

function svg(d: Department, category: string, seed: number) {
  const c = DEPT_META[d].color
  const r = (n: number) => ((seed * 9301 + n * 49297) % 233280) / 233280
  const blobs = [0, 1, 2, 3].map((i) => `<circle cx="${Math.round(r(i) * 800)}" cy="${Math.round(r(i + 7) * 600)}" r="${Math.round(80 + r(i + 3) * 160)}" fill="${c}" opacity="${(0.08 + r(i + 5) * 0.14).toFixed(2)}"/>`).join('')
  const s = `<svg xmlns="http://www.w3.org/2000/svg" width="800" height="600" viewBox="0 0 800 600">
<defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#0d1b2e"/><stop offset="1" stop-color="#16314f"/></linearGradient></defs>
<rect width="800" height="600" fill="url(#g)"/>${blobs}
<g fill="${c}" opacity=".9">${GLYPH[d]}</g>
<rect x="24" y="24" width="292" height="34" rx="17" fill="#000" opacity=".45"/>
<text x="42" y="47" font-family="monospace" font-size="15" fill="#F5C84C" letter-spacing="1.5">ILLUSTRATIVE PLACEHOLDER</text>
<text x="40" y="548" font-family="sans-serif" font-size="26" font-weight="600" fill="#F1F5FA">${category.replace(/&/g, '&amp;')}</text>
<text x="40" y="576" font-family="sans-serif" font-size="15" fill="#92A4B8">${d} · synthetic demo evidence, not a photograph</text>
</svg>`
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(s)}`
}

export function illustrativeEvidence(d: Department, category: string, created: string, count: number, seed: number): Evidence[] {
  return Array.from({ length: count }, (_, i) => {
    const url = svg(d, category, seed * 7 + i)
    return {
      id: `ill-${seed}-${i}`,
      kind: 'image' as const,
      url,
      thumb_url: url,
      file_name: `illustrative-${d.toLowerCase()}-${seed}-${i + 1}.svg`,
      size_bytes: null,
      width: 800,
      height: 600,
      uploaded_at: new Date(new Date(created).getTime() + (i + 1) * 60_000).toISOString(),
      illustrative: true,
    }
  })
}
