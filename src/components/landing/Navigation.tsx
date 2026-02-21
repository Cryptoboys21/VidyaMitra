import { Button } from "@/components/ui/button";
import { Menu, X, Globe, ChevronDown, GraduationCap, Shield, Building2 } from "lucide-react";
import { useState, useEffect } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ThemeToggle } from "@/components/shared/ThemeToggle";
import { useLanguage } from "@/contexts/LanguageContext";
import { useCurrency } from "@/contexts/CurrencyContext";
import { currencies, CurrencyCode } from "@/lib/currencyUtils";
import { useTranslation } from "@/hooks/useTranslation";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

const languages = [
  { code: "English", name: "English", flag: "🇺🇸" },
  { code: "Hindi", name: "हिंदी", flag: "🇮🇳" },
  { code: "Tamil", name: "தமிழ்", flag: "🇮🇳" },
  { code: "Telugu", name: "తెలుగు", flag: "🇮🇳" },
  { code: "Kannada", name: "ಕನ್ನಡ", flag: "🇮🇳" },
  { code: "Malayalam", name: "മലയാളം", flag: "🇮🇳" },
  { code: "Marathi", name: "मराठी", flag: "🇮🇳" },
  { code: "Bengali", name: "বাংলা", flag: "🇮🇳" },
  { code: "Gujarati", name: "ગુજરાતી", flag: "🇮🇳" },
  { code: "Punjabi", name: "ਪੰਜਾਬੀ", flag: "🇮🇳" },
  { code: "Spanish", name: "Español", flag: "🇪🇸" },
  { code: "French", name: "Français", flag: "🇫🇷" },
  { code: "German", name: "Deutsch", flag: "🇩🇪" },
  { code: "Chinese", name: "中文", flag: "🇨🇳" },
  { code: "Arabic", name: "العربية", flag: "🇸🇦" },
];

export const Navigation = () => {
  const navigate = useNavigate();
  const [scrolled, setScrolled] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const { currentLanguage, setLanguage } = useLanguage();
  const { currencyCode, setCurrency, currency } = useCurrency();
  const { t } = useTranslation();

  const navLinks = [
    { label: t('nav.howItWorks'), href: "/how-it-works" },
    { label: t('nav.pricing'), href: "/pricing" },
    { label: t('nav.tryDemo'), href: "/demo" },
  ];

  const platformLinks = [
    { label: t('nav.forStudents') || "For Students", href: "/for-students", icon: GraduationCap },
    { label: t('nav.forParents') || "For Parents", href: "/for-parents", icon: Shield },
    { label: t('nav.forInstitutions') || "For Institutions", href: "/pratibimb", icon: Building2 },
  ];

  useEffect(() => {
    const handleScroll = () => {
      setScrolled(window.scrollY > 20);
    };
    window.addEventListener("scroll", handleScroll);
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  useEffect(() => {
    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === "Escape") setMobileMenuOpen(false);
    };
    document.addEventListener("keydown", handleEscape);
    return () => document.removeEventListener("keydown", handleEscape);
  }, []);

  useEffect(() => {
    if (mobileMenuOpen) {
      document.body.style.overflow = "hidden";
    } else {
      document.body.style.overflow = "";
    }
    return () => {
      document.body.style.overflow = "";
    };
  }, [mobileMenuOpen]);

  const currentLang = languages.find(l => l.code === currentLanguage) || languages[0];

  return (
    <>
      <nav
        className={`fixed top-0 left-0 right-0 z-50 transition-all duration-300 ${
          scrolled
            ? "bg-background/95 backdrop-blur-md border-b border-border shadow-sm"
            : "bg-transparent"
        }`}
      >
        <div className="container mx-auto px-4">
          <div className="flex items-center justify-between h-16">
            {/* Logo */}
            <Link to="/" className="flex items-center gap-2 group">
              <div className="w-8 h-8 rounded-lg bg-primary flex items-center justify-center">
                <span className="text-primary-foreground font-bold text-sm">V</span>
              </div>
              <div className="flex flex-col">
                <span className="font-semibold text-lg leading-tight">VidyaMitra</span>
                <span className="text-[10px] text-muted-foreground leading-none hidden sm:block">Education OS</span>
              </div>
            </Link>

            {/* Desktop Navigation */}
            <div className="hidden md:flex items-center gap-1">
              {/* Platform Dropdown */}
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <button className="px-4 py-2 text-sm font-medium text-muted-foreground hover:text-foreground transition-colors rounded-lg hover:bg-muted flex items-center gap-1">
                    {t('nav.platform') || 'Platform'}
                    <ChevronDown className="w-3 h-3 opacity-50" />
                  </button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="start" className="w-52 bg-popover border-border">
                  {platformLinks.map((link) => (
                    <DropdownMenuItem
                      key={link.label}
                      onClick={() => navigate(link.href)}
                      className="flex items-center gap-2.5 cursor-pointer"
                    >
                      <link.icon className="w-4 h-4 text-primary" />
                      <span className="text-sm">{link.label}</span>
                    </DropdownMenuItem>
                  ))}
                </DropdownMenuContent>
              </DropdownMenu>

              {navLinks.map((link) => (
                <Link
                  key={link.href}
                  to={link.href}
                  className="px-4 py-2 text-sm font-medium text-muted-foreground hover:text-foreground transition-colors rounded-lg hover:bg-muted"
                >
                  {link.label}
                </Link>
              ))}
            </div>

            {/* Right Actions */}
            <div className="flex items-center gap-1">
              {/* Language Dropdown - Desktop */}
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button
                    variant="ghost"
                    size="sm"
                    className="hidden md:flex items-center gap-1.5 h-9 px-2.5 text-muted-foreground hover:text-foreground hover:bg-muted"
                  >
                    <Globe className="w-4 h-4" />
                    <span className="text-xs font-medium">{currentLang.flag}</span>
                    <ChevronDown className="w-3 h-3 opacity-50" />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-44 bg-popover border-border">
                  {languages.map((lang) => (
                    <DropdownMenuItem
                      key={lang.code}
                      onClick={() => setLanguage(lang.code)}
                      className={`flex items-center gap-2 cursor-pointer ${
                        currentLanguage === lang.code ? "bg-muted" : ""
                      }`}
                    >
                      <span>{lang.flag}</span>
                      <span className="text-sm">{lang.name}</span>
                    </DropdownMenuItem>
                  ))}
                </DropdownMenuContent>
              </DropdownMenu>

              {/* Currency Dropdown - Desktop */}
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button
                    variant="ghost"
                    size="sm"
                    className="hidden md:flex items-center gap-1 h-9 px-2.5 text-muted-foreground hover:text-foreground hover:bg-muted"
                  >
                    <span className="text-sm font-medium">{currency.symbol}</span>
                    <span className="text-xs">{currencyCode}</span>
                    <ChevronDown className="w-3 h-3 opacity-50" />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-48 bg-popover border-border">
                  {currencies.map((curr) => (
                    <DropdownMenuItem
                      key={curr.code}
                      onClick={() => setCurrency(curr.code as CurrencyCode)}
                      className={`flex items-center gap-2 cursor-pointer ${
                        currencyCode === curr.code ? "bg-muted" : ""
                      }`}
                    >
                      <span>{curr.flag}</span>
                      <span className="text-sm font-medium">{curr.symbol}</span>
                      <span className="text-sm text-muted-foreground">{curr.name}</span>
                    </DropdownMenuItem>
                  ))}
                </DropdownMenuContent>
              </DropdownMenu>

              <ThemeToggle />
              
              <Button
                onClick={() => navigate("/auth")}
                size="sm"
                className="hidden sm:flex ml-1"
              >
                {t('nav.getStarted')}
              </Button>

              {/* Mobile Menu Button */}
              <Button
                variant="ghost"
                size="icon"
                className="md:hidden"
                onClick={() => setMobileMenuOpen(true)}
              >
                <Menu className="h-5 w-5" />
              </Button>
            </div>
          </div>
        </div>
      </nav>

      {/* Mobile Menu Overlay */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 md:hidden">
          <div
            className="absolute inset-0 bg-background/80 backdrop-blur-sm"
            onClick={() => setMobileMenuOpen(false)}
          />

          <div className="absolute right-0 top-0 bottom-0 w-full max-w-sm bg-background border-l border-border shadow-xl animate-slide-in-right">
            <div className="flex flex-col h-full">
              <div className="flex items-center justify-between p-4 border-b border-border">
                <span className="font-semibold">{t('common.menu') || 'Menu'}</span>
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={() => setMobileMenuOpen(false)}
                >
                  <X className="h-5 w-5" />
                </Button>
              </div>

              <div className="flex items-center gap-2 p-4 border-b border-border">
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button variant="outline" size="sm" className="flex-1 justify-between">
                      <span className="flex items-center gap-2">
                        <Globe className="w-4 h-4" />
                        <span>{currentLang.flag} {currentLang.name}</span>
                      </span>
                      <ChevronDown className="w-3 h-3 opacity-50" />
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent className="w-44 bg-popover border-border">
                    {languages.map((lang) => (
                      <DropdownMenuItem
                        key={lang.code}
                        onClick={() => setLanguage(lang.code)}
                        className={`flex items-center gap-2 cursor-pointer ${
                          currentLanguage === lang.code ? "bg-muted" : ""
                        }`}
                      >
                        <span>{lang.flag}</span>
                        <span className="text-sm">{lang.name}</span>
                      </DropdownMenuItem>
                    ))}
                  </DropdownMenuContent>
                </DropdownMenu>

                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button variant="outline" size="sm" className="flex-1 justify-between">
                      <span className="flex items-center gap-2">
                        <span>{currency.flag}</span>
                        <span>{currency.symbol} {currencyCode}</span>
                      </span>
                      <ChevronDown className="w-3 h-3 opacity-50" />
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent className="w-48 bg-popover border-border">
                    {currencies.map((curr) => (
                      <DropdownMenuItem
                        key={curr.code}
                        onClick={() => setCurrency(curr.code as CurrencyCode)}
                        className={`flex items-center gap-2 cursor-pointer ${
                          currencyCode === curr.code ? "bg-muted" : ""
                        }`}
                      >
                        <span>{curr.flag}</span>
                        <span className="text-sm font-medium">{curr.symbol}</span>
                        <span className="text-sm text-muted-foreground">{curr.name}</span>
                      </DropdownMenuItem>
                    ))}
                  </DropdownMenuContent>
                </DropdownMenu>
              </div>

              <div className="flex-1 overflow-y-auto p-4">
                <div className="space-y-1">
                  {/* Platform section */}
                  <p className="px-4 py-2 text-xs font-medium text-muted-foreground uppercase tracking-wider">{t('nav.platform') || 'Platform'}</p>
                  {platformLinks.map((link) => (
                    <Link
                      key={link.label}
                      to={link.href}
                      onClick={() => setMobileMenuOpen(false)}
                      className="flex items-center gap-3 px-4 py-3 text-base font-medium rounded-lg hover:bg-muted transition-colors"
                    >
                      <link.icon className="w-4 h-4 text-primary" />
                      {link.label}
                    </Link>
                  ))}

                  <div className="h-px bg-border my-2" />

                  {navLinks.map((link) => (
                    <Link
                      key={link.href}
                      to={link.href}
                      onClick={() => setMobileMenuOpen(false)}
                      className="block px-4 py-3 text-base font-medium rounded-lg hover:bg-muted transition-colors"
                    >
                      {link.label}
                    </Link>
                  ))}
                </div>
              </div>

              <div className="p-4 border-t border-border">
                <Button
                  onClick={() => {
                    navigate("/auth");
                    setMobileMenuOpen(false);
                  }}
                  className="w-full"
                  size="lg"
                >
                  {t('nav.getStarted')}
                </Button>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
};
