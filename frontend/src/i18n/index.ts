import i18n from 'i18next'
import { initReactI18next } from 'react-i18next'
import { langByCode, LANGUAGES } from './languages'
import en from './locales/en'

/**
 * UI translations only. Petition text is never machine-translated in the browser:
 * translations of citizen complaints come from the backend (or the dataset) and the UI
 * says so when they are unavailable. English is always the fallback.
 */
const KEY = 'civicpulse.lang'
const loaders = import.meta.glob(['./locales/*.ts', '!./locales/en.ts'])

function initial() {
  try {
    const saved = localStorage.getItem(KEY)
    if (saved && LANGUAGES.some((l) => l.code === saved)) return saved
  } catch {
    /* ignore */
  }
  const nav = navigator.language?.slice(0, 2)
  return LANGUAGES.some((l) => l.code === nav) ? nav : 'en'
}

const loadedFonts = new Set<string>()
function applyDocument(code: string) {
  const l = langByCode(code)
  document.documentElement.lang = l.code
  document.documentElement.dir = l.dir
  if (l.font && !loadedFonts.has(l.font)) {
    loadedFonts.add(l.font)
    const link = document.createElement('link')
    link.rel = 'stylesheet'
    link.href = `https://fonts.googleapis.com/css2?family=${l.font}&display=swap`
    document.head.appendChild(link)
  }
}

export async function setLanguage(code: string) {
  if (code !== 'en' && !i18n.hasResourceBundle(code, 'translation')) {
    const load = loaders[`./locales/${code}.ts`]
    if (load) {
      const mod = (await load()) as { default: Record<string, unknown> }
      i18n.addResourceBundle(code, 'translation', mod.default, true, true)
    }
  }
  await i18n.changeLanguage(code)
  applyDocument(code)
  try {
    localStorage.setItem(KEY, code)
  } catch {
    /* ignore */
  }
}

i18n.use(initReactI18next).init({
  resources: { en: { translation: en } },
  lng: 'en',
  fallbackLng: 'en',
  interpolation: { escapeValue: false },
  returnEmptyString: false,
})

applyDocument('en')
const start = initial()
if (start !== 'en') void setLanguage(start)

export default i18n
