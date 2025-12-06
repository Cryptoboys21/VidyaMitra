import { Button } from "@/components/ui/button";
import { GraduationCap, Menu, Sparkles, Globe, X, Coins } from "lucide-react";
import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useTranslation } from "@/hooks/useTranslation";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import LanguageSwitcher from "@/components/shared/LanguageSwitcher";

const currencies = [
  { code: "INR", symbol: "₹", flag: "🇮🇳", name: "India" },
  { code: "USD", symbol: "$", flag: "🇺🇸", name: "United States" },
  { code: "PHP", symbol: "₱", flag: "🇵🇭", name: "Philippines" },
  { code: "EUR", symbol: "€", flag: "🇪🇺", name: "Europe" },
  { code: "GBP", symbol: "£", flag: "🇬🇧", name: "United Kingdom" },
  { code: "AUD", symbol: "A$", flag: "🇦🇺", name: "Australia" },
  { code: "CAD", symbol: "C$", flag: "🇨🇦", name: "Canada" },
  { code: "SGD", symbol: "S$", flag: "🇸🇬", name: "Singapore" },
];

export const Navigation = () => {
  const navigate = useNavigate();
  const { t } = useTranslation();
  const [scrolled, setScrolled] = useState(false);
  const [selectedCurrency, setSelectedCurrency] = useState(currencies[0]);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  useEffect(() => {
    const handleScroll = () => {
      setScrolled(window.scrollY > 50);
    };
    window.addEventListener("scroll", handleScroll);
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  return (
    <nav 
      className={`fixed top-0 left-0 right-0 z-50 transition-all duration-500 ${
        scrolled 
          ? "bg-background/80 backdrop-blur-xl border-b shadow-xl border-border/30" 
          : "bg-transparent"
      }`}
    >
      <div className="container mx-auto px-4 md:px-6">
        <div className="flex items-center justify-between h-16">
          <Link to="/" className="flex items-center gap-3 group cursor-pointer">
            <div className="relative">
              <div className="absolute inset-0 bg-gradient-primary rounded-xl blur-md opacity-0 group-hover:opacity-100 transition-all duration-500" />
              <div className="relative p-2 bg-gradient-primary rounded-xl shadow-lg group-hover:shadow-glow transition-all duration-300">
                <GraduationCap className="h-6 w-6 text-primary-foreground" />
              </div>
            </div>
            <div className="flex flex-col">
              <span className="text-lg font-bold font-display text-gradient group-hover:tracking-wide transition-all duration-300">
                LearnAI
              </span>
              <span className="text-[9px] -mt-0.5 text-muted-foreground font-medium tracking-wider">
                AI POWERED
              </span>
            </div>
          </Link>
          
          <div className="hidden md:flex items-center space-x-2">
            <Link to="/features" className="nav-link px-4 py-2 rounded-full hover:bg-primary/10 hover:text-primary transition-all duration-300 font-medium text-sm">
              {t('nav.features')}
            </Link>
            <Link to="/pricing" className="nav-link px-4 py-2 rounded-full hover:bg-primary/10 hover:text-primary transition-all duration-300 font-medium text-sm">
              {t('nav.pricing')}
            </Link>
            <Link to="/auth?redirect=/demo" className="nav-link px-4 py-2 rounded-full hover:bg-primary/10 hover:text-primary transition-all duration-300 font-medium text-sm text-primary font-semibold">
              {t('nav.tryDemo')}
            </Link>
            <Link to="/how-it-works" className="nav-link px-4 py-2 rounded-full hover:bg-primary/10 hover:text-primary transition-all duration-300 font-medium text-sm">
              {t('nav.howItWorks')}
            </Link>
            <Link to="/faq" className="nav-link px-4 py-2 rounded-full hover:bg-primary/10 hover:text-primary transition-all duration-300 font-medium text-sm">
              {t('nav.faq')}
            </Link>
            <Link 
              to="/educoins" 
              className="nav-link px-4 py-2 rounded-full bg-gradient-to-r from-amber-100 to-orange-100 dark:from-amber-900/30 dark:to-orange-900/30 text-amber-700 dark:text-amber-300 hover:from-amber-200 hover:to-orange-200 dark:hover:from-amber-800/40 dark:hover:to-orange-800/40 transition-all duration-300 font-semibold text-sm flex items-center gap-1.5 border border-amber-200/50 dark:border-amber-700/50"
            >
              <Coins className="w-4 h-4" />
              {t('nav.eduCoins')}
            </Link>
          </div>
          
          <div className="flex items-center gap-3">
            <div className="hidden md:block">
              <LanguageSwitcher variant="minimal" />
            </div>
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" size="sm" className="hidden md:inline-flex gap-1 hover:bg-muted/50">
                  <span className="text-sm">{selectedCurrency.flag}</span>
                  <span className="text-xs font-semibold">{selectedCurrency.symbol}</span>
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-48 glass-effect">
                {currencies.map((currency) => (
                  <DropdownMenuItem 
                    key={currency.code}
                    onClick={() => setSelectedCurrency(currency)}
                    className="cursor-pointer"
                  >
                    <span className="text-lg mr-2">{currency.flag}</span>
                    <span className="text-sm">{currency.symbol} {currency.name}</span>
                  </DropdownMenuItem>
                ))}
              </DropdownMenuContent>
            </DropdownMenu>
            <Button 
              onClick={() => navigate('/auth')}
              size="sm"
              variant="gradient"
              className="shadow-soft hover:shadow-lg"
            >
              {t('nav.getStarted')}
            </Button>
            
            <Sheet open={mobileMenuOpen} onOpenChange={setMobileMenuOpen}>
              <SheetTrigger asChild>
                <Button 
                  variant="ghost" 
                  size="icon" 
                  className="md:hidden hover:bg-primary/10"
                >
                  <Menu className="h-5 w-5" />
                </Button>
              </SheetTrigger>
              <SheetContent side="right" className="w-[300px] sm:w-[400px]">
                <SheetHeader>
                  <SheetTitle className="flex items-center gap-2">
                    <GraduationCap className="h-5 w-5 text-primary" />
                    <span className="text-gradient">LearnAI</span>
                  </SheetTitle>
                </SheetHeader>
                <div className="flex flex-col gap-4 mt-8">
            <Link 
              to="/features" 
              className="text-lg font-medium hover:text-primary transition-colors py-2"
              onClick={() => setMobileMenuOpen(false)}
            >
              {t('nav.features')}
            </Link>
            <Link 
              to="/pricing" 
              className="text-lg font-medium hover:text-primary transition-colors py-2"
              onClick={() => setMobileMenuOpen(false)}
            >
              {t('nav.pricing')}
            </Link>
            <Link 
              to="/auth?redirect=/demo" 
              className="text-lg font-medium text-primary hover:text-primary/80 transition-colors py-2"
              onClick={() => setMobileMenuOpen(false)}
            >
              {t('nav.tryDemo')}
            </Link>
            <Link 
              to="/how-it-works" 
              className="text-lg font-medium hover:text-primary transition-colors py-2"
              onClick={() => setMobileMenuOpen(false)}
            >
              {t('nav.howItWorks')}
            </Link>
            <Link 
              to="/faq" 
              className="text-lg font-medium hover:text-primary transition-colors py-2"
              onClick={() => setMobileMenuOpen(false)}
            >
              {t('nav.faq')}
            </Link>
            <Link 
              to="/educoins" 
              className="text-lg font-medium py-2 flex items-center gap-2 px-3 rounded-lg bg-gradient-to-r from-amber-100 to-orange-100 dark:from-amber-900/30 dark:to-orange-900/30 text-amber-700 dark:text-amber-300 border border-amber-200/50 dark:border-amber-700/50"
              onClick={() => setMobileMenuOpen(false)}
            >
              <Coins className="w-5 h-5" />
              {t('nav.eduCoins')}
            </Link>

            <div className="border-t pt-4 mt-4">
              <p className="text-sm text-muted-foreground mb-3">{t('nav.selectLanguage')}</p>
              <LanguageSwitcher variant="default" />
            </div>

            <div className="border-t pt-4 mt-4">
              <p className="text-sm text-muted-foreground mb-3">{t('nav.selectCurrency')}</p>
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button variant="outline" className="w-full justify-between">
                          <span className="flex items-center gap-2">
                            <span>{selectedCurrency.flag}</span>
                            <span>{selectedCurrency.code}</span>
                          </span>
                          <Globe className="h-4 w-4" />
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent className="w-full bg-background border shadow-lg z-50">
                        {currencies.map((currency) => (
                          <DropdownMenuItem
                            key={currency.code}
                            onClick={() => {
                              setSelectedCurrency(currency);
                              setMobileMenuOpen(false);
                            }}
                            className="cursor-pointer"
                          >
                            <span className="mr-2">{currency.flag}</span>
                            <span className="flex-1">{currency.name}</span>
                            <span className="text-muted-foreground">{currency.symbol}</span>
                          </DropdownMenuItem>
                        ))}
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </div>
                </div>
              </SheetContent>
            </Sheet>
          </div>
        </div>
      </div>
    </nav>
  );
};
