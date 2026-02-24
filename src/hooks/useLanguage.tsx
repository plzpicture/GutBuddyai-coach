import { createContext, useContext, useState, useEffect, type ReactNode } from "react";
import { translations, type Lang, type Translations } from "@/lib/i18n";
import { useAuth } from "@/hooks/useAuth";
import { getProfile, upsertProfile } from "@/lib/supabase-helpers";

interface LanguageContextType {
  lang: Lang;
  t: Translations;
  setLanguage: (lang: Lang) => void;
}

const LanguageContext = createContext<LanguageContextType>({
  lang: "en",
  t: translations.en,
  setLanguage: () => {},
});

export function LanguageProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth();
  const [lang, setLang] = useState<Lang>(() => {
    return (localStorage.getItem("gutbuddy_lang") as Lang) || "en";
  });

  useEffect(() => {
    if (!user) return;
    getProfile(user.id).then((p) => {
      if (p && (p as any).language) {
        const saved = (p as any).language as Lang;
        if (saved === "en" || saved === "ko") {
          setLang(saved);
          localStorage.setItem("gutbuddy_lang", saved);
        }
      }
    });
  }, [user]);

  const setLanguage = (newLang: Lang) => {
    setLang(newLang);
    localStorage.setItem("gutbuddy_lang", newLang);
    if (user) {
      upsertProfile(user.id, { language: newLang }).catch(console.error);
    }
  };

  return (
    <LanguageContext.Provider value={{ lang, t: translations[lang], setLanguage }}>
      {children}
    </LanguageContext.Provider>
  );
}

export const useLanguage = () => useContext(LanguageContext);
