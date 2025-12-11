// Currency conversion utilities
// Base currency is INR

export type CurrencyCode = 'INR' | 'USD' | 'EUR' | 'GBP' | 'AUD' | 'CAD' | 'SGD' | 'PHP' | 'PKR' | 'BDT' | 'NGN';

export interface Currency {
  code: CurrencyCode;
  symbol: string;
  flag: string;
  name: string;
}

// Exchange rates from INR (approximate, as of late 2024)
export const exchangeRates: Record<CurrencyCode, number> = {
  INR: 1,
  USD: 0.012,
  EUR: 0.011,
  GBP: 0.0095,
  AUD: 0.018,
  CAD: 0.016,
  SGD: 0.016,
  PHP: 0.67,
  PKR: 3.35,
  BDT: 1.32,
  NGN: 18.5,
};

export const currencies: Currency[] = [
  { code: 'INR', symbol: '₹', flag: '🇮🇳', name: 'India' },
  { code: 'USD', symbol: '$', flag: '🇺🇸', name: 'United States' },
  { code: 'EUR', symbol: '€', flag: '🇪🇺', name: 'Europe' },
  { code: 'GBP', symbol: '£', flag: '🇬🇧', name: 'United Kingdom' },
  { code: 'AUD', symbol: 'A$', flag: '🇦🇺', name: 'Australia' },
  { code: 'CAD', symbol: 'C$', flag: '🇨🇦', name: 'Canada' },
  { code: 'SGD', symbol: 'S$', flag: '🇸🇬', name: 'Singapore' },
  { code: 'PHP', symbol: '₱', flag: '🇵🇭', name: 'Philippines' },
  { code: 'PKR', symbol: 'Rs', flag: '🇵🇰', name: 'Pakistan' },
  { code: 'BDT', symbol: '৳', flag: '🇧🇩', name: 'Bangladesh' },
  { code: 'NGN', symbol: '₦', flag: '🇳🇬', name: 'Nigeria' },
];

export function convertFromINR(amountINR: number, targetCurrency: CurrencyCode): number {
  const rate = exchangeRates[targetCurrency];
  return Math.round(amountINR * rate * 100) / 100;
}

export function formatPrice(amount: number, currencyCode: CurrencyCode): string {
  const currency = currencies.find(c => c.code === currencyCode);
  if (!currency) return `₹${amount}`;
  
  // Format with appropriate decimal places
  const formatted = amount % 1 === 0 ? amount.toString() : amount.toFixed(2);
  
  return `${currency.symbol}${formatted}`;
}

export function getConvertedPrice(amountINR: number, currencyCode: CurrencyCode): string {
  const converted = convertFromINR(amountINR, currencyCode);
  return formatPrice(converted, currencyCode);
}

export function getCurrencyByCode(code: CurrencyCode): Currency | undefined {
  return currencies.find(c => c.code === code);
}
