import { Button } from "@/components/ui/button";
import { GraduationCap, Menu, Sparkles, Globe, X } from "lucide-react";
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
          ? "bg-background/80 backdrop-blur-xl border-b shadow-soft" 
          : "bg-transparent"
      }`}
    >
      <div className="container mx-auto px-4">
        <div className="flex items-center justify-between h-20">
          <Link to="/" className="flex items-center gap-3 group cursor-pointer">
            <div className="relative">
              <div className="absolute inset-0 bg-gradient-primary rounded-xl blur opacity-50 group-hover:opacity-75 transition-opacity" />
              <div className="relative p-2.5 rounded-xl bg-gradient-primary shadow-soft group-hover:shadow-glow transition-shadow duration-300">
                <GraduationCap className="h-6 w-6 text-primary-foreground" />
              </div>
            </div>
            <span className="text-2xl font-bold font-display text-gradient">
              LearnAI
            </span>
            <div className="hidden md:flex items-center gap-1 ml-2 px-2 py-1 rounded-full bg-primary/10">
              <Sparkles className="h-3 w-3 text-primary" />
              <span className="text-xs font-semibold text-primary">AI Powered</span>
            </div>
          </Link>
          
          <div className="hidden md:flex items-center gap-6">
            <Link to="/features" className="text-sm font-medium hover:text-primary transition-colors">
              {t('nav.features')}
            </Link>
            <Link to="/pricing" className="text-sm font-medium hover:text-primary transition-colors">
              {t('nav.pricing')}
            </Link>
            <Link to="/auth?redirect=/demo" className="text-sm font-medium text-primary hover:text-primary/80 transition-colors font-semibold">
              {t('nav.tryDemo')}
            </Link>
            <Link to="/how-it-works" className="text-sm font-medium hover:text-primary transition-colors">
              {t('nav.howItWorks')}
            </Link>
            <Link to="/faq" className="text-sm font-medium hover:text-primary transition-colors">
              {t('nav.faq')}
            </Link>
          </div>
          
          <div className="flex items-center gap-3">
            <div className="hidden md:block">
              <LanguageSwitcher variant="minimal" />
            </div>
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button 
                  variant="ghost"
                  className="hidden md:inline-flex hover:bg-primary/10 gap-1.5"
                >
                  <span>{selectedCurrency.flag}</span>
                  <span className="text-sm font-medium">{selectedCurrency.code}</span>
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-56 bg-background border shadow-lg z-50">
                {currencies.map((currency) => (
                  <DropdownMenuItem
                    key={currency.code}
                    onClick={() => setSelectedCurrency(currency)}
                    className="cursor-pointer"
                  >
                    <span className="mr-2">{currency.flag}</span>
                    <span className="flex-1">{currency.name}</span>
                    <span className="text-muted-foreground">{currency.symbol}</span>
                  </DropdownMenuItem>
                ))}
              </DropdownMenuContent>
            </DropdownMenu>
            <Link 
              to="/auth"
              className="hidden md:inline-flex text-sm font-medium hover:text-primary transition-colors"
            >
              {t('nav.signIn')}
            </Link>
            <Button 
              className="bg-gradient-primary hover:shadow-glow transition-all duration-300 font-semibold hover:scale-105"
              onClick={() => navigate('/auth')}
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
                    Features
                  </Link>
                  <Link 
                    to="/pricing" 
                    className="text-lg font-medium hover:text-primary transition-colors py-2"
                    onClick={() => setMobileMenuOpen(false)}
                  >
                    Pricing
                  </Link>
                  <Link 
                    to="/auth?redirect=/demo" 
                    className="text-lg font-medium text-primary hover:text-primary/80 transition-colors py-2"
                    onClick={() => setMobileMenuOpen(false)}
                  >
                    Try Demo
                  </Link>
                  <Link 
                    to="/how-it-works" 
                    className="text-lg font-medium hover:text-primary transition-colors py-2"
                    onClick={() => setMobileMenuOpen(false)}
                  >
                    How It Works
                  </Link>
                  <Link 
                    to="/faq" 
                    className="text-lg font-medium hover:text-primary transition-colors py-2"
                    onClick={() => setMobileMenuOpen(false)}
                  >
                    FAQ
                  </Link>
                  
                  <div className="border-t pt-4 mt-4">
                    <p className="text-sm text-muted-foreground mb-3">Select Language</p>
                    <LanguageSwitcher variant="default" />
                  </div>
                  
                  <div className="border-t pt-4 mt-4">
                    <p className="text-sm text-muted-foreground mb-3">Select Currency</p>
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
