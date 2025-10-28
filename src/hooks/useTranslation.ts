import { useLanguage } from '@/contexts/LanguageContext';
import { translations } from '@/lib/translations';

export const useTranslation = () => {
  const { currentLanguage } = useLanguage();

  const t = (key: string): string => {
    // Map language names to codes
    const languageMap: Record<string, string> = {
      'English': 'en',
      'Hindi': 'hi',
      'Marathi': 'mr',
      'Tamil': 'ta',
      'Telugu': 'te',
      'Bengali': 'bn',
      'Gujarati': 'gu',
      'Kannada': 'kn',
      'Malayalam': 'ml',
      'Punjabi': 'pa',
      'Spanish': 'es',
      'French': 'fr',
      'German': 'de',
      'Chinese': 'zh',
      'Arabic': 'ar',
    };

    const langCode = languageMap[currentLanguage] || 'en';
    const keys = key.split('.');
    
    // Navigate through nested object
    let value: any = translations[langCode as keyof typeof translations];
    
    for (const k of keys) {
      if (value && typeof value === 'object') {
        value = value[k];
      } else {
        // Fallback to English if translation not found
        value = translations.en;
        for (const fallbackKey of keys) {
          if (value && typeof value === 'object') {
            value = value[fallbackKey];
          } else {
            return key; // Return key if not found even in English
          }
        }
        return value || key;
      }
    }
    
    return value || key;
  };

  return { t, currentLanguage };
};
