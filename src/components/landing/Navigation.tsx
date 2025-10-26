import { Button } from "@/components/ui/button";
import { GraduationCap, Menu, Sparkles } from "lucide-react";
import { useEffect, useState } from "react";

export const Navigation = () => {
  const [scrolled, setScrolled] = useState(false);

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
          <div className="flex items-center gap-3 group cursor-pointer">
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
          </div>
          
          <div className="hidden md:flex items-center gap-8">
            <a 
              href="#features" 
              className="text-foreground/70 hover:text-foreground transition-colors font-medium relative group"
            >
              Features
              <span className="absolute -bottom-1 left-0 w-0 h-0.5 bg-gradient-primary group-hover:w-full transition-all duration-300" />
            </a>
            <a 
              href="#how-it-works" 
              className="text-foreground/70 hover:text-foreground transition-colors font-medium relative group"
            >
              How It Works
              <span className="absolute -bottom-1 left-0 w-0 h-0.5 bg-gradient-primary group-hover:w-full transition-all duration-300" />
            </a>
            <a 
              href="#pricing" 
              className="text-foreground/70 hover:text-foreground transition-colors font-medium relative group"
            >
              Pricing
              <span className="absolute -bottom-1 left-0 w-0 h-0.5 bg-gradient-primary group-hover:w-full transition-all duration-300" />
            </a>
          </div>
          
          <div className="flex items-center gap-4">
            <Button 
              variant="ghost" 
              className="hidden md:inline-flex font-medium hover:bg-primary/10 hover:text-primary transition-colors"
            >
              Sign In
            </Button>
            <Button 
              className="bg-gradient-primary hover:shadow-glow transition-all duration-300 font-semibold hover:scale-105"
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
