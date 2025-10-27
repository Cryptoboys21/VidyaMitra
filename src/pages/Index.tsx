import { Navigation } from "@/components/landing/Navigation";
import { Hero } from "@/components/landing/Hero";
import { Footer } from "@/components/shared/Footer";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { CTA } from "@/components/landing/CTA";
import { Lightbulb, Rocket, DollarSign, ArrowRight, Star } from "lucide-react";
import { Link } from "react-router-dom";
import LiveSocialProof from "@/components/landing/LiveSocialProof";
import QuickStartDemo from "@/components/landing/QuickStartDemo";

const Index = () => {
  return (
    <div className="min-h-screen">
      <Navigation />
      <main>
        <Hero />
        
        {/* Live Social Proof */}
        <LiveSocialProof />
        
        {/* Quick Start Demo */}
        <section className="py-20 bg-muted/30">
          <div className="container mx-auto px-4">
            <div className="text-center mb-12 space-y-4">
              <h2 className="text-3xl md:text-4xl font-bold">
                Try It <span className="text-primary">Instantly</span> - No Signup!
              </h2>
              <p className="text-lg text-muted-foreground max-w-2xl mx-auto">
                See the magic before you commit. Ask any question right now! ✨
              </p>
            </div>
            <QuickStartDemo />
          </div>
        </section>
        
        {/* Quick Preview Cards Section */}
        <section className="py-20 relative overflow-hidden">
          <div className="container mx-auto px-4">
            <div className="grid md:grid-cols-3 gap-8 max-w-6xl mx-auto">
              {/* Features Card */}
              <Link to="/features">
                <Card className="group p-8 hover:shadow-xl transition-all duration-500 cursor-pointer hover:-translate-y-2 bg-card/80 backdrop-blur">
                  <div className="space-y-4">
                    <div className="p-4 rounded-xl bg-gradient-to-br from-primary to-secondary w-fit shadow-soft group-hover:shadow-glow transition-all duration-500 group-hover:scale-110">
                      <Lightbulb className="h-8 w-8 text-primary-foreground" />
                    </div>
                    <h3 className="text-2xl font-bold font-display">How We're Different</h3>
                    <p className="text-muted-foreground">
                      See why parents choose LearnAI over ChatGPT and traditional tutors.
                    </p>
                    <div className="flex items-center gap-2 text-primary font-semibold group-hover:gap-3 transition-all">
                      Explore Features <ArrowRight className="h-4 w-4" />
                    </div>
                  </div>
                </Card>
              </Link>

              {/* How It Works Card */}
              <Link to="/how-it-works">
                <Card className="group p-8 hover:shadow-xl transition-all duration-500 cursor-pointer hover:-translate-y-2 bg-card/80 backdrop-blur">
                  <div className="space-y-4">
                    <div className="p-4 rounded-xl bg-gradient-to-br from-secondary to-accent w-fit shadow-soft group-hover:shadow-glow transition-all duration-500 group-hover:scale-110">
                      <Rocket className="h-8 w-8 text-primary-foreground" />
                    </div>
                    <h3 className="text-2xl font-bold font-display">See It In Action</h3>
                    <p className="text-muted-foreground">
                      From index photo to learning in 5 minutes. See the 4-step process.
                    </p>
                    <div className="flex items-center gap-2 text-secondary font-semibold group-hover:gap-3 transition-all">
                      Learn How <ArrowRight className="h-4 w-4" />
                    </div>
                  </div>
                </Card>
              </Link>

              {/* Pricing Card */}
              <Link to="/pricing">
                <Card className="group p-8 hover:shadow-xl transition-all duration-500 cursor-pointer hover:-translate-y-2 bg-gradient-to-br from-primary/10 to-success/10 border-2 border-primary">
                  <div className="space-y-4">
                    <div className="p-4 rounded-xl bg-gradient-to-br from-success to-primary w-fit shadow-soft group-hover:shadow-glow transition-all duration-500 group-hover:scale-110">
                      <DollarSign className="h-8 w-8 text-primary-foreground" />
                    </div>
                    <h3 className="text-2xl font-bold font-display">Pricing Plans</h3>
                    <p className="text-muted-foreground">
                      Starting ₹49/month. Fair pricing for every country. 60-day guarantee.
                    </p>
                    <div className="flex items-center gap-2 text-success font-semibold group-hover:gap-3 transition-all">
                      View Pricing <ArrowRight className="h-4 w-4" />
                    </div>
                  </div>
                </Card>
              </Link>
            </div>
          </div>
        </section>


        <CTA />
      </main>
      
      <Footer />
    </div>
  );
};

export default Index;
