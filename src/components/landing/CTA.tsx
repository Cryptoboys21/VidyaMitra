import { Button } from "@/components/ui/button";
import { ArrowRight, Shield, Clock, IndianRupee } from "lucide-react";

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
            <div className="text-center space-y-10">
              <div className="space-y-6">
                <h2 className="text-4xl md:text-5xl lg:text-6xl font-bold text-primary-foreground font-display leading-tight">
                  Your Child Deserves Better
                  <span className="block mt-3 text-3xl md:text-4xl opacity-90">
                    Than Generic Videos & Expensive Tutors
                  </span>
                </h2>
                
                <p className="text-xl text-primary-foreground/90 max-w-3xl mx-auto leading-relaxed">
                  10,000+ students already learning smarter. Their parents saving ₹60,000+ yearly. 
                  <span className="block mt-2 font-semibold">Your child could be next.</span>
                </p>
              </div>

              {/* Pricing Highlight */}
              <div className="bg-white/10 backdrop-blur rounded-2xl p-8 border border-white/20">
                <div className="flex items-center justify-center gap-3 mb-4">
                  <IndianRupee className="h-8 w-8 text-white" />
                  <div className="text-left">
                    <div className="text-5xl font-bold text-white font-display">₹99</div>
                    <div className="text-sm text-white/80">per month (limited time)</div>
                  </div>
                </div>
                <div className="text-white/90 mb-4">
                  Regular price: ₹299/month | Private tutor: ₹5,000-20,000/month
                </div>
                <div className="text-success font-semibold text-lg">
                  Save ₹60,000+ yearly compared to private tutoring
                </div>
              </div>
              
              <div className="flex flex-col sm:flex-row gap-4 justify-center">
                <Button 
                  size="lg" 
                  className="group relative overflow-hidden bg-white text-primary hover:bg-white/90 text-xl px-12 h-20 font-display font-semibold shadow-xl hover:shadow-glow hover:scale-105 transition-all duration-300"
                >
                  <span className="relative z-10 flex items-center">
                    Start Free 7-Day Trial
                    <ArrowRight className="ml-2 h-6 w-6 group-hover:translate-x-2 transition-transform duration-300" />
                  </span>
                </Button>
              </div>
              
              <div className="flex flex-wrap items-center justify-center gap-8 pt-6">
                <div className="flex items-center gap-2 text-white/90">
                  <Shield className="h-5 w-5" />
                  <span className="text-sm font-medium">No credit card needed</span>
                </div>
                <div className="h-4 w-px bg-white/30" />
                <div className="flex items-center gap-2 text-white/90">
                  <Clock className="h-5 w-5" />
                  <span className="text-sm font-medium">Setup in 5 minutes</span>
                </div>
                <div className="h-4 w-px bg-white/30" />
                <div className="flex items-center gap-2 text-white/90">
                  <IndianRupee className="h-5 w-5" />
                  <span className="text-sm font-medium">Cancel anytime</span>
                </div>
              </div>

              {/* Urgency */}
              <div className="bg-destructive/20 backdrop-blur border border-destructive/30 rounded-xl p-4">
                <p className="text-white font-semibold">
                  ⚠️ First 1,000 students get 50% off forever. Only 347 spots left.
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
