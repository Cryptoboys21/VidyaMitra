import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { Currency, CurrencyCode, currencies, getConvertedPrice, convertFromINR, formatPrice } from '@/lib/currencyUtils';

interface CurrencyContextType {
  currency: Currency;
  currencyCode: CurrencyCode;
  setCurrency: (code: CurrencyCode) => void;
  convertPrice: (amountINR: number) => string;
  convertPriceRaw: (amountINR: number) => number;
  formatPriceValue: (amount: number) => string;
  isLoading: boolean;
}

const CurrencyContext = createContext<CurrencyContextType | undefined>(undefined);

export const useCurrency = () => {
  const context = useContext(CurrencyContext);
  if (!context) {
    throw new Error('useCurrency must be used within a CurrencyProvider');
  }
  return context;
};

interface CurrencyProviderProps {
  children: ReactNode;
}

export const CurrencyProvider: React.FC<CurrencyProviderProps> = ({ children }) => {
  const [currencyCode, setCurrencyCode] = useState<CurrencyCode>('INR');
  const [isLoading, setIsLoading] = useState(true);

  const currency = currencies.find(c => c.code === currencyCode) || currencies[0];

  // Load currency preference on mount
  useEffect(() => {
    loadCurrencyPreference();
    
    // Listen for currency change events
    const handleCurrencyChange = (event: CustomEvent<CurrencyCode>) => {
      setCurrencyCode(event.detail);
    };
    
    window.addEventListener('currencyChanged', handleCurrencyChange as EventListener);
    return () => {
      window.removeEventListener('currencyChanged', handleCurrencyChange as EventListener);
    };
  }, []);

  const loadCurrencyPreference = async () => {
    try {
      // First check localStorage for guests
      const storedCurrency = localStorage.getItem('preferred_currency') as CurrencyCode;
      if (storedCurrency && currencies.some(c => c.code === storedCurrency)) {
        setCurrencyCode(storedCurrency);
      }

      // Then check if user is authenticated and has a preference
      const { data: { session } } = await supabase.auth.getSession();
      if (session?.user) {
        const { data: profile } = await supabase
          .from('profiles')
          .select('*')
          .eq('id', session.user.id)
          .single();

        const preferredCurrency = (profile as any)?.preferred_currency;
        if (preferredCurrency && currencies.some(c => c.code === preferredCurrency)) {
          setCurrencyCode(preferredCurrency as CurrencyCode);
          localStorage.setItem('preferred_currency', preferredCurrency);
        }
      }
    } catch (error) {
      console.error('Error loading currency preference:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const setCurrency = async (code: CurrencyCode) => {
    setCurrencyCode(code);
    localStorage.setItem('preferred_currency', code);

    // Dispatch event for other components
    window.dispatchEvent(new CustomEvent('currencyChanged', { detail: code }));

    // Save to database if authenticated
    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (session?.user) {
        await supabase
          .from('profiles')
          .update({ preferred_currency: code } as any)
          .eq('id', session.user.id);
      }
    } catch (error) {
      console.error('Error saving currency preference:', error);
    }
  };

  const convertPrice = (amountINR: number): string => {
    return getConvertedPrice(amountINR, currencyCode);
  };

  const convertPriceRaw = (amountINR: number): number => {
    return convertFromINR(amountINR, currencyCode);
  };

  const formatPriceValue = (amount: number): string => {
    return formatPrice(amount, currencyCode);
  };

  return (
    <CurrencyContext.Provider
      value={{
        currency,
        currencyCode,
        setCurrency,
        convertPrice,
        convertPriceRaw,
        formatPriceValue,
        isLoading,
      }}
    >
      {children}
    </CurrencyContext.Provider>
  );
};
