import { Button } from "@/components/ui/button";
import { ArrowRight } from "lucide-react";

export const CTA = () => {
  return (
    <section className="py-24 bg-gradient-primary relative overflow-hidden">
      <div className="absolute inset-0 bg-grid-white/[0.05] bg-[size:32px_32px]" />
      
      <div className="container mx-auto px-4 relative z-10">
        <div className="max-w-4xl mx-auto text-center space-y-8">
          <h2 className="text-4xl md:text-5xl lg:text-6xl font-bold text-primary-foreground">
            Ready to Transform Your Learning?
          </h2>
          
          <p className="text-xl text-primary-foreground/90 max-w-2xl mx-auto">
            Join thousands of students who are mastering their subjects with AI-powered personalized education.
          </p>
          
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <Button 
              size="lg" 
              variant="secondary"
              className="text-lg px-8 h-14 group shadow-xl hover:scale-105 transition-transform"
            >
              Get Started Free
              <ArrowRight className="ml-2 h-5 w-5 group-hover:translate-x-1 transition-transform" />
            </Button>
            <Button 
              size="lg" 
              variant="outline"
              className="text-lg px-8 h-14 bg-white/10 hover:bg-white/20 text-primary-foreground border-2 border-white/30"
            >
              Schedule Demo
            </Button>
          </div>
          
          <p className="text-sm text-primary-foreground/70">
            No credit card required • Free 7-day trial • Cancel anytime
          </p>
        </div>
      </div>
    </section>
  );
};
