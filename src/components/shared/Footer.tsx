import { Link } from "react-router-dom";
import { useCurrency } from "@/contexts/CurrencyContext";
import { useLanguage } from "@/contexts/LanguageContext";
import { currencies, CurrencyCode } from "@/lib/currencyUtils";
import { useTheme } from "next-themes";
import { Moon, Sun, Monitor } from "lucide-react";

const productLinks = [
  { label: "Features", href: "/features" },
  { label: "How it Works", href: "/how-it-works" },
  { label: "Pricing", href: "/pricing" },
  { label: "Demo", href: "/demo" },
];

const companyLinks = [
  { label: "About", href: "/about" },
  { label: "Blog", href: "/blog" },
  { label: "Contact", href: "/contact" },
  { label: "FAQ", href: "/faq" },
];

const legalLinks = [
  { label: "Privacy Policy", href: "/privacy" },
  { label: "Terms of Service", href: "/terms" },
];

const languages = [
  { code: "en", label: "English" },
  { code: "hi", label: "हिंदी" },
  { code: "ta", label: "தமிழ்" },
  { code: "mr", label: "मराठी" },
];

const themes = [
  { value: "light", label: "Light", icon: Sun },
  { value: "dark", label: "Dark", icon: Moon },
  { value: "system", label: "System", icon: Monitor },
];

export const Footer = () => {
  const { currency, setCurrency } = useCurrency();
  const { currentLanguage, setLanguage } = useLanguage();
  const { theme, setTheme } = useTheme();

  return (
    <footer className="border-t border-border bg-muted/30">
      <div className="container mx-auto px-4 py-12">
        <div className="grid grid-cols-2 md:grid-cols-5 gap-8">
          {/* Brand */}
          <div className="col-span-2 md:col-span-1">
            <Link to="/" className="flex items-center gap-2 mb-4">
              <div className="w-8 h-8 rounded-lg bg-primary flex items-center justify-center">
                <span className="text-primary-foreground font-bold text-sm">V</span>
              </div>
              <span className="font-semibold text-lg">VidyaMitra</span>
            </Link>
            <p className="text-sm text-muted-foreground">
              AI tutors that adapt to your learning style. From school to PhD.
            </p>
          </div>

          {/* Product */}
          <div>
            <h4 className="font-medium text-sm mb-4">Product</h4>
            <ul className="space-y-2">
              {productLinks.map((link) => (
                <li key={link.href}>
                  <Link
                    to={link.href}
                    className="text-sm text-muted-foreground hover:text-foreground transition-colors"
                  >
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Company */}
          <div>
            <h4 className="font-medium text-sm mb-4">Company</h4>
            <ul className="space-y-2">
              {companyLinks.map((link) => (
                <li key={link.href}>
                  <Link
                    to={link.href}
                    className="text-sm text-muted-foreground hover:text-foreground transition-colors"
                  >
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Legal */}
          <div>
            <h4 className="font-medium text-sm mb-4">Legal</h4>
            <ul className="space-y-2">
              {legalLinks.map((link) => (
                <li key={link.href}>
                  <Link
                    to={link.href}
                    className="text-sm text-muted-foreground hover:text-foreground transition-colors"
                  >
                    {link.label}
                  </Link>
                </li>
              ))}
              <li>
                <a
                  href="mailto:support@vidyamitra.com"
                  className="text-sm text-muted-foreground hover:text-foreground transition-colors"
                >
                  Contact Support
                </a>
              </li>
            </ul>
          </div>

          {/* Settings */}
          <div>
            <h4 className="font-medium text-sm mb-4">Settings</h4>
            <div className="space-y-3">
              {/* Language Selector */}
              <div>
                <label className="text-xs text-muted-foreground mb-1 block">Language</label>
                <select
                  value={currentLanguage === "English" ? "en" : currentLanguage === "हिंदी" ? "hi" : currentLanguage === "தமிழ்" ? "ta" : "mr"}
                  onChange={(e) => {
                    const langMap: Record<string, string> = { en: "English", hi: "हिंदी", ta: "தமிழ்", mr: "मराठी" };
                    setLanguage(langMap[e.target.value] || "English");
                  }}
                  className="w-full px-3 py-2 text-sm bg-background border border-border rounded-lg focus:outline-none focus:ring-2 focus:ring-ring"
                >
                  {languages.map((lang) => (
                    <option key={lang.code} value={lang.code}>
                      {lang.label}
                    </option>
                  ))}
                </select>
              </div>

              {/* Currency Selector */}
              <div>
                <label className="text-xs text-muted-foreground mb-1 block">Currency</label>
                <select
                  value={currency.code}
                  onChange={(e) => setCurrency(e.target.value as CurrencyCode)}
                  className="w-full px-3 py-2 text-sm bg-background border border-border rounded-lg focus:outline-none focus:ring-2 focus:ring-ring"
                >
                  {currencies.map((curr) => (
                    <option key={curr.code} value={curr.code}>
                      {curr.flag} {curr.code}
                    </option>
                  ))}
                </select>
              </div>

              {/* Theme Selector */}
              <div>
                <label className="text-xs text-muted-foreground mb-1 block">Theme</label>
                <select
                  value={theme}
                  onChange={(e) => setTheme(e.target.value)}
                  className="w-full px-3 py-2 text-sm bg-background border border-border rounded-lg focus:outline-none focus:ring-2 focus:ring-ring"
                >
                  {themes.map((t) => (
                    <option key={t.value} value={t.value}>
                      {t.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>
        </div>

        {/* Bottom */}
        <div className="mt-12 pt-8 border-t border-border flex flex-col sm:flex-row justify-between items-center gap-4">
          <p className="text-sm text-muted-foreground">
            © {new Date().getFullYear()} VidyaMitra. All rights reserved.
          </p>
          <div className="flex items-center gap-4">
            <Link
              to="/educoins"
              className="text-sm text-accent hover:underline"
            >
              Earn EduCoins
            </Link>
            <Link
              to="/become-expert"
              className="text-sm text-muted-foreground hover:text-foreground transition-colors"
            >
              Become an Expert
            </Link>
          </div>
        </div>
      </div>
    </footer>
  );
};
