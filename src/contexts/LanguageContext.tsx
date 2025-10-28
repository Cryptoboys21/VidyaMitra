import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';

interface LanguageContextType {
  currentLanguage: string;
  setLanguage: (lang: string) => void;
  isLoading: boolean;
}

const LanguageContext = createContext<LanguageContextType>({
  currentLanguage: 'English',
  setLanguage: () => {},
  isLoading: false,
});

export const useLanguage = () => {
  const context = useContext(LanguageContext);
  if (!context) {
    throw new Error('useLanguage must be used within LanguageProvider');
  }
  return context;
};

interface LanguageProviderProps {
  children: ReactNode;
}

export const LanguageProvider: React.FC<LanguageProviderProps> = ({ children }) => {
  const [currentLanguage, setCurrentLanguage] = useState('English');
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    loadLanguagePreference();
  }, []);

  const loadLanguagePreference = async () => {
    try {
      const { data: { session } } = await supabase.auth.getSession();
      
      if (session) {
        // Fetch user's language preference from database
        const { data: profile } = await supabase
          .from('profiles')
          .select('medium')
          .eq('id', session.user.id)
          .single();
        
        if (profile?.medium) {
          setCurrentLanguage(profile.medium);
        }
      } else {
        // Load from localStorage for guests
        const savedLanguage = localStorage.getItem('preferredLanguage');
        if (savedLanguage) {
          setCurrentLanguage(savedLanguage);
        }
      }
    } catch (error) {
      console.error('Error loading language preference:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const setLanguage = async (lang: string) => {
    setCurrentLanguage(lang);
    
    // Emit custom event for components that need to react to language changes
    window.dispatchEvent(new CustomEvent('languageChanged', { 
      detail: { language: lang } 
    }));

    try {
      const { data: { session } } = await supabase.auth.getSession();
      
      if (session) {
        // Update in database for authenticated users
        const { error } = await supabase
          .from('profiles')
          .update({ medium: lang })
          .eq('id', session.user.id);

        if (error) {
          toast.error('Failed to save language preference');
          return;
        }
      } else {
        // Save to localStorage for guests
        localStorage.setItem('preferredLanguage', lang);
      }

      toast.success(`Language changed to ${lang}`);
    } catch (error) {
      console.error('Error saving language preference:', error);
      toast.error('Failed to save language preference');
    }
  };

  return (
    <LanguageContext.Provider value={{ currentLanguage, setLanguage, isLoading }}>
      {children}
    </LanguageContext.Provider>
  );
};
