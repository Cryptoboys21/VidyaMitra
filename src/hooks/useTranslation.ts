import { useLanguage } from '@/contexts/LanguageContext';
import { translations } from '@/lib/translations';

export const useTranslation = () => {
  const { currentLanguage } = useLanguage();

  const t = (key: string): any => {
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
    
    // Try to get value in selected language
    let value: any = translations[langCode as keyof typeof translations];
    
    for (const k of keys) {
      if (value && typeof value === 'object' && k in value) {
        value = value[k];
      } else {
        // Translation not found, fallback to English
        let fallbackValue: any = translations.en;
        for (const fallbackKey of keys) {
          if (fallbackValue && typeof fallbackValue === 'object' && fallbackKey in fallbackValue) {
            fallbackValue = fallbackValue[fallbackKey];
          } else {
            return key; // Return key if not found even in English
          }
        }
        return fallbackValue !== undefined ? fallbackValue : key;
      }
    }
    
    return value !== undefined ? value : key;
  };

  return { t, currentLanguage };
};
