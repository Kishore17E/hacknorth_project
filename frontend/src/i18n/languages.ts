/**
 * Supported UI languages. To add a language: add an entry here and a file in ./locales/<code>.ts.
 * `coverage` is shown in the language picker so users know when some text falls back to English.
 */
export interface Language {
  code: string
  native: string
  english: string
  dir: 'ltr' | 'rtl'
  /** Google Fonts family to load for this script (none for Latin) */
  font?: string
  /** BCP-47 locale for browser speech recognition */
  speech: string
  coverage: 'full' | 'partial'
}

export const LANGUAGES: Language[] = [
  { code: 'en', native: 'English', english: 'English', dir: 'ltr', speech: 'en-IN', coverage: 'full' },
  { code: 'ta', native: 'தமிழ்', english: 'Tamil', dir: 'ltr', font: 'Noto+Sans+Tamil:wght@400;500;600;700', speech: 'ta-IN', coverage: 'full' },
  { code: 'hi', native: 'हिन्दी', english: 'Hindi', dir: 'ltr', font: 'Noto+Sans+Devanagari:wght@400;500;600;700', speech: 'hi-IN', coverage: 'full' },
  { code: 'te', native: 'తెలుగు', english: 'Telugu', dir: 'ltr', font: 'Noto+Sans+Telugu:wght@400;500;600;700', speech: 'te-IN', coverage: 'partial' },
  { code: 'ml', native: 'മലയാളം', english: 'Malayalam', dir: 'ltr', font: 'Noto+Sans+Malayalam:wght@400;500;600;700', speech: 'ml-IN', coverage: 'partial' },
  { code: 'kn', native: 'ಕನ್ನಡ', english: 'Kannada', dir: 'ltr', font: 'Noto+Sans+Kannada:wght@400;500;600;700', speech: 'kn-IN', coverage: 'partial' },
  { code: 'bn', native: 'বাংলা', english: 'Bengali', dir: 'ltr', font: 'Noto+Sans+Bengali:wght@400;500;600;700', speech: 'bn-IN', coverage: 'partial' },
  { code: 'mr', native: 'मराठी', english: 'Marathi', dir: 'ltr', font: 'Noto+Sans+Devanagari:wght@400;500;600;700', speech: 'mr-IN', coverage: 'partial' },
  { code: 'gu', native: 'ગુજરાતી', english: 'Gujarati', dir: 'ltr', font: 'Noto+Sans+Gujarati:wght@400;500;600;700', speech: 'gu-IN', coverage: 'partial' },
  { code: 'pa', native: 'ਪੰਜਾਬੀ', english: 'Punjabi', dir: 'ltr', font: 'Noto+Sans+Gurmukhi:wght@400;500;600;700', speech: 'pa-IN', coverage: 'partial' },
  { code: 'ur', native: 'اردو', english: 'Urdu', dir: 'rtl', font: 'Noto+Nastaliq+Urdu:wght@400;500;600;700', speech: 'ur-IN', coverage: 'partial' },
]

export const langByCode = (code?: string | null) => LANGUAGES.find((l) => l.code === code) ?? LANGUAGES[0]
