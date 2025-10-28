import { useState, useEffect } from "react";
import { Globe } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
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
  const [currentLanguage, setCurrentLanguage] = useState('English');
  const [isAuthenticated, setIsAuthenticated] = useState(false);

  useEffect(() => {
    checkAuthAndLoadLanguage();
  }, []);

  const checkAuthAndLoadLanguage = async () => {
    const { data: { session } } = await supabase.auth.getSession();
    
    if (session) {
      setIsAuthenticated(true);
      // Fetch user's language preference
      const { data: profile } = await supabase
        .from('profiles')
        .select('medium')
        .eq('id', session.user.id)
        .single();
      
      if (profile?.medium) {
        setCurrentLanguage(profile.medium);
      }
    } else {
      // For non-authenticated users, load from localStorage
      const savedLanguage = localStorage.getItem('preferredLanguage');
      if (savedLanguage) {
        setCurrentLanguage(savedLanguage);
      }
    }
  };

  const handleLanguageChange = async (languageCode: string) => {
    setCurrentLanguage(languageCode);

    if (isAuthenticated) {
      // Update in database for authenticated users
      const { data: { session } } = await supabase.auth.getSession();
      if (session) {
        const { error } = await supabase
          .from('profiles')
          .update({ medium: languageCode })
          .eq('id', session.user.id);

        if (error) {
          toast.error('Failed to save language preference');
          return;
        }
      }
    } else {
      // Save to localStorage for guests
      localStorage.setItem('preferredLanguage', languageCode);
    }

    toast.success(`Language changed to ${languageCode}`);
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
