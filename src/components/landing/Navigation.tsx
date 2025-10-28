import { Button } from "@/components/ui/button";
import { GraduationCap, Menu, Sparkles, Globe } from "lucide-react";
import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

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
  const [scrolled, setScrolled] = useState(false);
  const [selectedCurrency, setSelectedCurrency] = useState(currencies[0]);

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
          
          <div className="hidden md:flex items-center gap-8">
            <Link to="/features" className="text-sm font-medium hover:text-primary transition-colors">
              Features
            </Link>
            <Link to="/how-it-works" className="text-sm font-medium hover:text-primary transition-colors">
              How It Works
            </Link>
            <Link to="/pricing" className="text-sm font-medium hover:text-primary transition-colors">
              Pricing
            </Link>
            <Link to="/auth?redirect=/demo" className="text-sm font-medium text-primary hover:text-primary/80 transition-colors font-semibold">
              Try Free Demo (3 Questions)
            </Link>
            <Link to="/faq" className="text-sm font-medium hover:text-primary transition-colors">
              FAQ
            </Link>
          </div>
          
          <div className="flex items-center gap-4">
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button 
                  variant="ghost" 
                  size="sm"
                  className="hidden md:inline-flex gap-2 font-medium hover:bg-primary/10 hover:text-primary transition-colors"
                >
                  <Globe className="h-4 w-4" />
                  <span>{selectedCurrency.flag} {selectedCurrency.symbol}</span>
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-48 bg-background z-50">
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
            
            <Button 
              variant="ghost" 
              className="hidden md:inline-flex font-medium hover:bg-primary/10 hover:text-primary transition-colors"
              onClick={() => navigate('/auth')}
            >
              Sign In
            </Button>
            <Button 
              className="bg-gradient-primary hover:shadow-glow transition-all duration-300 font-semibold hover:scale-105"
              onClick={() => navigate('/auth')}
            >
              Get Started
            </Button>
            <Button 
              variant="ghost" 
              size="icon" 
              className="md:hidden hover:bg-primary/10"
            >
              <Menu className="h-5 w-5" />
            </Button>
          </div>
        </div>
      </div>
    </nav>
  );
};
