import { Button } from "@/components/ui/button";
import { ArrowRight, AlertCircle, CheckCircle2 } from "lucide-react";
import { useState, useEffect } from "react";

export const Hero = () => {
  const [mousePosition, setMousePosition] = useState({ x: 0, y: 0 });

  useEffect(() => {
    const handleMouseMove = (e: MouseEvent) => {
      setMousePosition({
        x: (e.clientX / window.innerWidth - 0.5) * 20,
        y: (e.clientY / window.innerHeight - 0.5) * 20,
      });
    };
    window.addEventListener("mousemove", handleMouseMove);
    return () => window.removeEventListener("mousemove", handleMouseMove);
  }, []);

  const painPoints = [
    "Struggling to understand complex topics alone",
    "Can't afford expensive private tutors",
    "Lost track of syllabus and exam preparation"
  ];

  const solutions = [
    "Get instant AI help 24/7 in your language",
    "World-class tutoring for ₹99/month",
    "AI tracks your syllabus and creates personalized study plans"
  ];

  return (
    <section className="relative min-h-screen flex items-center overflow-hidden">
      {/* Animated background */}
      <div className="absolute inset-0 bg-gradient-secondary opacity-50" />
      <div 
        className="absolute inset-0 bg-gradient-glow animate-glow"
        style={{
          transform: `translate(${mousePosition.x}px, ${mousePosition.y}px)`,
          transition: "transform 0.3s ease-out",
        }}
      />
      
      {/* Floating orbs */}
      <div className="absolute top-20 left-10 w-72 h-72 bg-primary/20 rounded-full blur-3xl animate-float" />
      <div className="absolute bottom-20 right-10 w-96 h-96 bg-secondary/20 rounded-full blur-3xl animate-float" style={{ animationDelay: '2s' }} />

      <div className="container mx-auto px-4 py-20 relative z-10">
        <div className="max-w-5xl mx-auto">
          {/* Problem Statement */}
          <div className="text-center mb-12 space-y-6 animate-fade-up">
            <div className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full glass-effect border border-destructive/30">
              <AlertCircle className="h-4 w-4 text-destructive" />
              <span className="text-sm font-semibold text-destructive font-display">The Reality Most Students Face</span>
            </div>
            
            <h1 className="text-4xl md:text-5xl lg:text-6xl font-bold leading-tight font-display">
              Your Child is Falling Behind.
              <span className="block mt-3 text-muted-foreground text-3xl md:text-4xl">Private tutors cost ₹5,000-20,000/month.</span>
              <span className="block mt-3 text-gradient text-4xl md:text-5xl lg:text-6xl">But there's a better way.</span>
            </h1>
          </div>

          {/* Pain vs Solution */}
          <div className="grid md:grid-cols-2 gap-8 mb-12">
            {/* Pain Points */}
            <div className="glass-effect rounded-2xl p-8 border border-destructive/20 space-y-6 animate-fade-up" style={{ animationDelay: '0.2s' }}>
              <div className="flex items-center gap-3 mb-4">
                <div className="p-2 rounded-lg bg-destructive/10">
                  <AlertCircle className="h-6 w-6 text-destructive" />
                </div>
                <h3 className="text-2xl font-bold font-display">The Problem</h3>
              </div>
              {painPoints.map((pain, index) => (
                <div key={index} className="flex gap-3">
                  <div className="mt-1 text-destructive">✗</div>
                  <p className="text-muted-foreground leading-relaxed">{pain}</p>
                </div>
              ))}
              <div className="pt-4 border-t border-destructive/20">
                <p className="text-sm text-destructive font-semibold">Result: Falling grades, exam stress, parents spending lakhs on coaching</p>
              </div>
            </div>

            {/* Solutions */}
            <div className="glass-effect rounded-2xl p-8 border border-success/30 bg-gradient-to-br from-success/5 to-transparent space-y-6 animate-fade-up" style={{ animationDelay: '0.4s' }}>
              <div className="flex items-center gap-3 mb-4">
                <div className="p-2 rounded-lg bg-success/10">
                  <CheckCircle2 className="h-6 w-6 text-success" />
                </div>
                <h3 className="text-2xl font-bold font-display">LearnAI Solution</h3>
              </div>
              {solutions.map((solution, index) => (
                <div key={index} className="flex gap-3">
                  <div className="mt-1 text-success">✓</div>
                  <p className="leading-relaxed font-medium">{solution}</p>
                </div>
              ))}
              <div className="pt-4 border-t border-success/20">
                <p className="text-sm text-success font-semibold">Result: Better grades, confident learning, save ₹60,000+ yearly</p>
              </div>
            </div>
          </div>

          {/* Social Proof Stats */}
          <div className="glass-effect rounded-2xl p-8 mb-8 animate-fade-up" style={{ animationDelay: '0.6s' }}>
            <div className="grid sm:grid-cols-3 gap-8 text-center">
              <div>
                <div className="text-4xl md:text-5xl font-bold text-gradient font-display mb-2">10,000+</div>
                <div className="text-sm text-muted-foreground">Students Learning Daily</div>
              </div>
              <div className="border-l border-r border-border/50">
                <div className="text-4xl md:text-5xl font-bold text-gradient font-display mb-2">95%</div>
                <div className="text-sm text-muted-foreground">Improved Their Grades</div>
              </div>
              <div>
                <div className="text-4xl md:text-5xl font-bold text-gradient font-display mb-2">₹60K</div>
                <div className="text-sm text-muted-foreground">Average Yearly Savings</div>
              </div>
            </div>
          </div>

          {/* CTA */}
          <div className="flex flex-col sm:flex-row gap-4 justify-center animate-fade-up" style={{ animationDelay: '0.8s' }}>
            <Button 
              size="lg" 
              className="group relative overflow-hidden bg-gradient-primary hover:shadow-glow transition-all duration-500 text-lg px-10 h-16 font-display font-semibold hover:scale-105"
            >
              <span className="relative z-10 flex items-center">
                Start Free 7-Day Trial
                <ArrowRight className="ml-2 h-5 w-5 group-hover:translate-x-2 transition-transform duration-300" />
              </span>
            </Button>
          </div>

          <p className="text-center text-sm text-muted-foreground mt-4 animate-fade-up" style={{ animationDelay: '1s' }}>
            No credit card required • Works in Hindi, English & 10+ languages • Cancel anytime
          </p>
        </div>
      </div>
    </section>
  );
};
