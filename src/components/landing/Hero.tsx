import { Button } from "@/components/ui/button";
import { ArrowRight, Dna, Mic, BarChart3 } from "lucide-react";
import { useNavigate } from "react-router-dom";

export const Hero = () => {
  const navigate = useNavigate();

  return (
    <section className="relative min-h-[calc(100vh-80px)] flex items-center justify-center pt-20 pb-16">
      {/* Subtle gradient background */}
      <div className="absolute inset-0 bg-gradient-to-b from-primary/5 via-transparent to-transparent" />
      
      <div className="container mx-auto px-4 relative z-10">
        <div className="max-w-4xl mx-auto">
          {/* Main content */}
          <div className="text-center space-y-8">
            {/* Headline */}
            <div className="space-y-4 animate-slide-up">
              <h1 className="text-4xl sm:text-5xl md:text-6xl lg:text-7xl font-bold tracking-tight leading-[1.1]">
                AI Tutors That
                <span className="block text-primary">Actually Teach</span>
              </h1>
              <p className="text-lg md:text-xl text-muted-foreground max-w-2xl mx-auto leading-relaxed">
                Not ChatGPT. 28 subject experts that adapt to your learning style.
              </p>
            </div>

            {/* Feature Pills */}
            <div className="flex flex-wrap justify-center gap-3 animate-slide-up stagger-1">
              <div className="feature-pill">
                <Dna className="h-4 w-4 text-primary" />
                <span>Adapts to you</span>
              </div>
              <div className="feature-pill">
                <Mic className="h-4 w-4 text-primary" />
                <span>Voice enabled</span>
              </div>
              <div className="feature-pill">
                <BarChart3 className="h-4 w-4 text-primary" />
                <span>Real progress</span>
              </div>
            </div>

            {/* CTA Buttons */}
            <div className="flex flex-col sm:flex-row items-center justify-center gap-4 animate-slide-up stagger-2">
              <Button 
                size="lg" 
                onClick={() => navigate('/auth')}
                className="text-base px-8 py-6 font-medium group"
              >
                Start Learning Free
                <ArrowRight className="ml-2 h-4 w-4 group-hover:translate-x-1 transition-transform" />
              </Button>
              <Button 
                size="lg" 
                variant="outline"
                onClick={() => navigate('/demo')}
                className="text-base px-8 py-6 font-medium"
              >
                Watch Demo
              </Button>
            </div>

            {/* Trust line */}
            <p className="text-sm text-muted-foreground animate-slide-up stagger-3">
              Join 15,000+ students • 4.9/5 rating • No credit card required
            </p>
          </div>

          {/* Stats Grid */}
          <div className="mt-20 grid grid-cols-2 md:grid-cols-4 gap-6 md:gap-8 animate-slide-up stagger-4">
            <div className="text-center p-4">
              <p className="text-3xl md:text-4xl font-bold text-foreground">28</p>
              <p className="text-sm text-muted-foreground mt-1">AI Subject Experts</p>
            </div>
            <div className="text-center p-4">
              <p className="text-3xl md:text-4xl font-bold text-foreground">92%</p>
              <p className="text-sm text-muted-foreground mt-1">Grade Improvement</p>
            </div>
            <div className="text-center p-4">
              <p className="text-3xl md:text-4xl font-bold text-foreground">24/7</p>
              <p className="text-sm text-muted-foreground mt-1">Always Available</p>
            </div>
            <div className="text-center p-4">
              <p className="text-3xl md:text-4xl font-bold text-accent font-semibold">₹49</p>
              <p className="text-sm text-muted-foreground mt-1">Per Month</p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
