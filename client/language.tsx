import { createContext, useContext, useState, useLayoutEffect, type ReactNode } from 'react';
type Language = 'ar' | 'en';
const LanguageContext = createContext<{ language: Language; select: (lang: Language) => void }>({
  language: 'en',
  select: () => {},
});
export function LanguageProvider({ children }: { children: ReactNode }) {
  const [language, select] = useState<Language>(() =>
    localStorage.getItem('rasd-language') === 'ar' ? 'ar' : 'en',
  );
  useLayoutEffect(() => {
    document.documentElement.lang = language;
    document.documentElement.dir = language === 'ar' ? 'rtl' : 'ltr';
    document.title = language === 'ar' ? 'RASD — بيانات اصطناعية' : 'RASD — Synthetic data';
    localStorage.setItem('rasd-language', language);
  }, [language]);
  return (
    <LanguageContext.Provider value={{ language, select }}>{children}</LanguageContext.Provider>
  );
}
export function useText() {
  const { language } = useContext(LanguageContext);
  return (ar: string, en: string) => (language === 'ar' ? ar : en);
}
export function LanguageSwitch() {
  const { language, select } = useContext(LanguageContext);
  return (
    <div className="languages" role="group" aria-label={language === 'ar' ? 'اللغة' : 'Language'}>
      {(['en', 'ar'] as const).map((lang) => (
        <button
          key={lang}
          lang={lang}
          aria-pressed={lang === language}
          onClick={() => select(lang)}
        >
          {lang === 'en' ? 'EN' : 'عربي'}
        </button>
      ))}
    </div>
  );
}
