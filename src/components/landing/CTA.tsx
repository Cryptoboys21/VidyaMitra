import { Button } from "@/components/ui/button";
import { ArrowRight, Sparkles, Shield, Zap } from "lucide-react";

export const CTA = () => {
  return (
    <section className="py-32 relative overflow-hidden">
      {/* Animated background */}
      <div className="absolute inset-0 bg-gradient-primary" />
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_30%_50%,rgba(255,255,255,0.1),transparent_50%)]" />
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_70%_50%,rgba(255,255,255,0.1),transparent_50%)]" />
      
      {/* Floating elements */}
      <div className="absolute top-10 left-10 w-64 h-64 bg-white/10 rounded-full blur-3xl animate-float" />
      <div className="absolute bottom-10 right-10 w-96 h-96 bg-white/10 rounded-full blur-3xl animate-float" style={{ animationDelay: '2s' }} />
      
      <div className="container mx-auto px-4 relative z-10">
        <div className="max-w-5xl mx-auto">
          <div className="glass-effect rounded-3xl p-12 md:p-16 border border-white/20 shadow-xl">
            <div className="text-center space-y-8">
              <div className="inline-block animate-fade-in">
                <div className="flex items-center gap-2 px-5 py-2.5 rounded-full bg-white/20 backdrop-blur">
                  <Sparkles className="h-4 w-4 text-white animate-pulse" />
                  <span className="text-sm font-semibold text-white font-display">Limited Time Offer</span>
                </div>
              </div>
              
              <h2 className="text-4xl md:text-5xl lg:text-6xl font-bold text-primary-foreground font-display leading-tight animate-fade-up">
                Ready to Transform
                <span className="block mt-2">Your Learning Journey?</span>
              </h2>
              
              <p className="text-xl text-primary-foreground/90 max-w-3xl mx-auto leading-relaxed animate-fade-up" style={{ animationDelay: '0.2s' }}>
                Join thousands of students who are mastering their subjects with AI-powered personalized education. 
                Start your free trial today—no credit card required.
              </p>
              
              <div className="flex flex-col sm:flex-row gap-4 justify-center animate-fade-up" style={{ animationDelay: '0.4s' }}>
                <Button 
                  size="lg" 
                  className="group relative overflow-hidden bg-white text-primary hover:bg-white/90 text-lg px-10 h-16 font-display font-semibold shadow-xl hover:shadow-glow hover:scale-105 transition-all duration-300"
                >
                  <span className="relative z-10 flex items-center">
                    Get Started Free
                    <ArrowRight className="ml-2 h-5 w-5 group-hover:translate-x-2 transition-transform duration-300" />
                  </span>
                </Button>
                <Button 
                  size="lg" 
                  variant="outline"
                  className="text-lg px-10 h-16 bg-white/10 hover:bg-white/20 text-white border-2 border-white/30 hover:border-white/50 font-display font-semibold backdrop-blur hover:scale-105 transition-all duration-300"
                >
                  <Zap className="mr-2 h-5 w-5" />
                  Schedule Demo
                </Button>
              </div>
              
              <div className="flex flex-wrap items-center justify-center gap-8 pt-8 animate-fade-up" style={{ animationDelay: '0.6s' }}>
                <div className="flex items-center gap-2 text-white/90">
                  <Shield className="h-5 w-5" />
                  <span className="text-sm font-medium">No credit card required</span>
                </div>
                <div className="h-4 w-px bg-white/30" />
                <div className="flex items-center gap-2 text-white/90">
                  <Sparkles className="h-5 w-5" />
                  <span className="text-sm font-medium">7-day free trial</span>
                </div>
                <div className="h-4 w-px bg-white/30" />
                <div className="flex items-center gap-2 text-white/90">
                  <Zap className="h-5 w-5" />
                  <span className="text-sm font-medium">Cancel anytime</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
