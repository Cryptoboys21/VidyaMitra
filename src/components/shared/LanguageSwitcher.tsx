import { Globe } from "lucide-react";
import { useLanguage } from "@/contexts/LanguageContext";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Button } from "@/components/ui/button";

const languages = [
  { code: 'English', name: 'English', flag: '🇬🇧' },
  { code: 'Hindi', name: 'हिन्दी', flag: '🇮🇳' },
  { code: 'Marathi', name: 'मराठी', flag: '🇮🇳' },
  { code: 'Tamil', name: 'தமிழ்', flag: '🇮🇳' },
  { code: 'Telugu', name: 'తెలుగు', flag: '🇮🇳' },
  { code: 'Bengali', name: 'বাংলা', flag: '🇮🇳' },
  { code: 'Gujarati', name: 'ગુજરાતી', flag: '🇮🇳' },
  { code: 'Kannada', name: 'ಕನ್ನಡ', flag: '🇮🇳' },
  { code: 'Malayalam', name: 'മലയാളം', flag: '🇮🇳' },
  { code: 'Punjabi', name: 'ਪੰਜਾਬੀ', flag: '🇮🇳' },
  { code: 'Spanish', name: 'Español', flag: '🇪🇸' },
  { code: 'French', name: 'Français', flag: '🇫🇷' },
  { code: 'German', name: 'Deutsch', flag: '🇩🇪' },
  { code: 'Chinese', name: '中文', flag: '🇨🇳' },
  { code: 'Arabic', name: 'العربية', flag: '🇸🇦' },
];

interface LanguageSwitcherProps {
  variant?: "default" | "minimal";
}

export default function LanguageSwitcher({ variant = "default" }: LanguageSwitcherProps) {
  const { currentLanguage, setLanguage } = useLanguage();

  const handleLanguageChange = (languageCode: string) => {
    setLanguage(languageCode);
  };

  const currentLangData = languages.find(l => l.code === currentLanguage) || languages[0];

  if (variant === "minimal") {
    return (
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button variant="ghost" size="sm" className="gap-2">
            <Globe className="h-4 w-4" />
            <span className="hidden sm:inline">{currentLangData.flag} {currentLangData.name}</span>
            <span className="sm:hidden">{currentLangData.flag}</span>
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-48 max-h-[400px] overflow-y-auto">
          {languages.map((lang) => (
            <DropdownMenuItem
              key={lang.code}
              onClick={() => handleLanguageChange(lang.code)}
              className="cursor-pointer"
            >
              <span className="mr-2">{lang.flag}</span>
              {lang.name}
              {lang.code === currentLanguage && (
                <span className="ml-auto text-primary">✓</span>
              )}
            </DropdownMenuItem>
          ))}
        </DropdownMenuContent>
      </DropdownMenu>
    );
  }

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="outline" size="default" className="gap-2">
          <Globe className="h-4 w-4" />
          <span>{currentLangData.flag} {currentLangData.name}</span>
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-56 max-h-[400px] overflow-y-auto">
        {languages.map((lang) => (
          <DropdownMenuItem
            key={lang.code}
            onClick={() => handleLanguageChange(lang.code)}
            className="cursor-pointer flex items-center justify-between"
          >
            <span className="flex items-center gap-2">
              <span>{lang.flag}</span>
              <span>{lang.name}</span>
            </span>
            {lang.code === currentLanguage && (
              <span className="text-primary font-semibold">✓</span>
            )}
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
