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
        <div className="flex items-center justify-between h-16 gap-4">
          {/* Logo - Left */}
          <Link to="/" className="flex items-center gap-2.5 group cursor-pointer flex-shrink-0">
            <div className="relative">
              <div className="absolute inset-0 bg-gradient-primary rounded-xl blur-md opacity-0 group-hover:opacity-100 transition-all duration-500" />
              <div className="relative p-2 bg-gradient-primary rounded-xl shadow-lg group-hover:shadow-glow transition-all duration-300">
                <GraduationCap className="h-5 w-5 text-primary-foreground" />
              </div>
            </div>
            <div className="flex flex-col">
              <span className="text-base font-bold font-display text-gradient group-hover:tracking-wide transition-all duration-300">
                VidyaMitra
              </span>
              <span className="text-[8px] -mt-0.5 text-muted-foreground font-medium tracking-wider">
                Your AI Companion for Learning
              </span>
            </div>
          </Link>
          
          {/* Navigation Links - Center */}
          <div className="hidden lg:flex items-center justify-center flex-1">
            <div className="flex items-center gap-1">
              <Link to="/features" className="nav-link px-3 py-2 rounded-full hover:bg-muted transition-all duration-300 font-medium text-sm text-foreground/80 hover:text-foreground">
                {t('nav.features')}
              </Link>
              <Link to="/pricing" className="nav-link px-3 py-2 rounded-full hover:bg-muted transition-all duration-300 font-medium text-sm text-foreground/80 hover:text-foreground">
                {t('nav.pricing')}
              </Link>
              <Link to="/auth?redirect=/demo" className="nav-link px-3 py-2 rounded-full hover:bg-muted transition-all duration-300 font-medium text-sm text-foreground/80 hover:text-foreground">
                {t('nav.tryDemo')}
              </Link>
              <Link to="/how-it-works" className="nav-link px-3 py-2 rounded-full hover:bg-muted transition-all duration-300 font-medium text-sm text-foreground/80 hover:text-foreground">
                {t('nav.howItWorks')}
              </Link>
              <Link to="/faq" className="nav-link px-3 py-2 rounded-full hover:bg-muted transition-all duration-300 font-medium text-sm text-foreground/80 hover:text-foreground">
                {t('nav.faq')}
              </Link>
              
              {/* Separator */}
              <div className="w-px h-5 bg-border mx-1" />
              
              {/* EduCoins - Special Item */}
              <Link 
                to="/educoins" 
                className="nav-link px-3 py-1.5 rounded-full bg-amber-500/10 text-amber-600 dark:text-amber-400 hover:bg-amber-500/20 transition-all duration-300 font-semibold text-sm flex items-center gap-1.5 border border-amber-500/20"
              >
                <Coins className="w-3.5 h-3.5" />
                {t('nav.eduCoins')}
              </Link>
            </div>
          </div>
          
          {/* Actions - Right */}
          <div className="flex items-center gap-2 flex-shrink-0">
            <div className="hidden md:flex items-center gap-1">
              <LanguageSwitcher variant="minimal" />
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="ghost" size="sm" className="gap-1 hover:bg-muted h-8 px-2">
                    <span className="text-sm">{selectedCurrency.flag}</span>
                    <span className="text-xs font-medium">{selectedCurrency.symbol}</span>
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
            </div>
            
            <Button 
              onClick={() => navigate('/auth')}
              size="sm"
              variant="gradient"
              className="shadow-soft hover:shadow-lg h-8 px-4 text-sm"
            >
              {t('nav.getStarted')}
            </Button>
            
            {/* Mobile Menu */}
            <Sheet open={mobileMenuOpen} onOpenChange={setMobileMenuOpen}>
              <SheetTrigger asChild>
                <Button 
                  variant="ghost" 
                  size="icon" 
                  className="lg:hidden hover:bg-muted h-8 w-8"
                >
                  <Menu className="h-5 w-5" />
                </Button>
              </SheetTrigger>
              <SheetContent side="right" className="w-[300px] sm:w-[350px]">
                <SheetHeader>
                  <SheetTitle className="flex items-center gap-2">
                    <GraduationCap className="h-5 w-5 text-primary" />
                    <span className="text-gradient">VidyaMitra</span>
                  </SheetTitle>
                </SheetHeader>
                <div className="flex flex-col gap-2 mt-8">
                  <Link 
                    to="/features" 
                    className="text-base font-medium hover:text-primary transition-colors py-2.5 px-3 rounded-lg hover:bg-muted"
                    onClick={() => setMobileMenuOpen(false)}
                  >
                    {t('nav.features')}
                  </Link>
                  <Link 
                    to="/pricing" 
                    className="text-base font-medium hover:text-primary transition-colors py-2.5 px-3 rounded-lg hover:bg-muted"
                    onClick={() => setMobileMenuOpen(false)}
                  >
                    {t('nav.pricing')}
                  </Link>
                  <Link 
                    to="/auth?redirect=/demo" 
                    className="text-base font-medium hover:text-primary transition-colors py-2.5 px-3 rounded-lg hover:bg-muted"
                    onClick={() => setMobileMenuOpen(false)}
                  >
                    {t('nav.tryDemo')}
                  </Link>
                  <Link 
                    to="/how-it-works" 
                    className="text-base font-medium hover:text-primary transition-colors py-2.5 px-3 rounded-lg hover:bg-muted"
                    onClick={() => setMobileMenuOpen(false)}
                  >
                    {t('nav.howItWorks')}
                  </Link>
                  <Link 
                    to="/faq" 
                    className="text-base font-medium hover:text-primary transition-colors py-2.5 px-3 rounded-lg hover:bg-muted"
                    onClick={() => setMobileMenuOpen(false)}
                  >
                    {t('nav.faq')}
                  </Link>
                  <Link 
                    to="/educoins" 
                    className="text-base font-medium py-2.5 px-3 flex items-center gap-2 rounded-lg bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-500/20"
                    onClick={() => setMobileMenuOpen(false)}
                  >
                    <Coins className="w-4 h-4" />
                    {t('nav.eduCoins')}
                  </Link>

                  <div className="border-t pt-4 mt-4">
                    <p className="text-sm text-muted-foreground mb-3">{t('nav.selectLanguage')}</p>
                    <LanguageSwitcher variant="default" />
                  </div>

                  <div className="border-t pt-4 mt-2">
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
