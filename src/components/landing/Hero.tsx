import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Upload, Clock, ArrowRight } from "lucide-react";
import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";

export const Hero = () => {
  const navigate = useNavigate();
  const [mousePosition, setMousePosition] = useState({ x: 0, y: 0 });
  
  useEffect(() => {
    const handleMouseMove = (e: MouseEvent) => {
      setMousePosition({
        x: (e.clientX / window.innerWidth) * 20,
        y: (e.clientY / window.innerHeight) * 20,
      });
    };
    window.addEventListener("mousemove", handleMouseMove);
    return () => window.removeEventListener("mousemove", handleMouseMove);
  }, []);

  return (
    <section className="relative min-h-[600px] md:min-h-[700px] lg:min-h-[800px] flex items-center justify-center overflow-hidden bg-background pt-32">
      {/* Animated Background */}
      <div 
        className="absolute inset-0 bg-gradient-to-br from-primary/5 via-secondary/5 to-accent/5"
        style={{
          transform: `translate(${mousePosition.x}px, ${mousePosition.y}px)`,
          transition: 'transform 0.3s ease-out'
        }}
      />
      
      {/* Floating Orbs */}
      <div className="absolute top-20 left-20 w-72 h-72 bg-primary/20 rounded-full blur-3xl animate-float" />
      <div className="absolute bottom-20 right-20 w-96 h-96 bg-secondary/20 rounded-full blur-3xl animate-float" style={{ animationDelay: '2s' }} />
      <div className="absolute top-1/2 left-1/2 w-80 h-80 bg-accent/10 rounded-full blur-3xl animate-float" style={{ animationDelay: '4s' }} />

      <div className="container mx-auto px-4 relative z-10 py-12">
        <div className="max-w-6xl mx-auto space-y-12">
          {/* Headline */}
          <div className="text-center space-y-6 animate-fade-in">
            <div className="inline-block">
              <span className="px-4 py-2 rounded-full bg-primary/10 text-primary text-sm font-semibold font-display">
                🎓 The Only AI That Teaches, Never Just Answers
              </span>
            </div>
            <h1 className="text-5xl md:text-6xl lg:text-7xl font-bold font-display leading-tight">
              The Only AI Tutor That{" "}
              <span className="text-gradient">Teaches Step-by-Step,</span><br />
              Never Gives Direct Answers
            </h1>
            <p className="text-xl md:text-2xl text-muted-foreground max-w-3xl mx-auto leading-relaxed">
              Upload your textbook's index. Our AI creates a personalized learning path. Study at your pace. Parents track everything.
            </p>
          </div>

          {/* How It Works - Quick */}
          <div className="grid md:grid-cols-3 gap-4 max-w-4xl mx-auto animate-fade-up" style={{ animationDelay: '0.2s' }}>
            <Card className="p-6 bg-card/50 backdrop-blur border-primary/20">
              <div className="flex flex-col items-center text-center space-y-3">
                <div className="p-3 rounded-full bg-primary/10">
                  <Upload className="h-6 w-6 text-primary" />
                </div>
                <div>
                  <p className="font-semibold">1. Upload Index</p>
                  <p className="text-xs text-muted-foreground">30 seconds</p>
                </div>
              </div>
            </Card>
            <Card className="p-6 bg-card/50 backdrop-blur border-secondary/20">
              <div className="flex flex-col items-center text-center space-y-3">
                <div className="p-3 rounded-full bg-secondary/10">
                  <Clock className="h-6 w-6 text-secondary" />
                </div>
                <div>
                  <p className="font-semibold">2. AI Creates Timeline</p>
                  <p className="text-xs text-muted-foreground">2 minutes</p>
                </div>
              </div>
            </Card>
            <Card className="p-6 bg-card/50 backdrop-blur border-success/20">
              <div className="flex flex-col items-center text-center space-y-3">
                <div className="p-3 rounded-full bg-success/10">
                  <ArrowRight className="h-6 w-6 text-success" />
                </div>
                <div>
                  <p className="font-semibold">3. Start Learning</p>
                  <p className="text-xs text-muted-foreground">Your pace</p>
                </div>
              </div>
            </Card>
          </div>

          {/* Value Proposition */}
          <div className="text-center space-y-8 animate-fade-up" style={{ animationDelay: '0.4s' }}>
            <Card className="inline-block p-8 bg-gradient-to-r from-success/10 to-primary/10 border-2 border-success/20">
              <div className="space-y-4">
                <p className="text-sm text-muted-foreground font-semibold">SAVE 99% VS PRIVATE TUTORS</p>
                <div className="flex items-center justify-center gap-8">
                  <div className="text-center">
                    <p className="text-4xl font-bold text-muted-foreground line-through">₹15,000</p>
                    <p className="text-sm text-muted-foreground">Private Tutor/month</p>
                  </div>
                  <ArrowRight className="h-8 w-8 text-primary" />
                  <div className="text-center">
                    <p className="text-5xl font-bold text-gradient">₹49</p>
                    <p className="text-sm text-foreground font-semibold">LearnAI/month</p>
                    <p className="text-xs text-muted-foreground">(Most choose ₹99 Standard)</p>
                  </div>
                </div>
                <p className="text-lg text-muted-foreground">
                  Yearly Savings: <span className="text-success font-bold">₹1,78,800</span>
                </p>
              </div>
            </Card>
          </div>

          {/* CTA */}
          <div className="text-center space-y-6 animate-fade-up" style={{ animationDelay: '0.6s' }}>
            <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
              <Button 
                size="lg" 
                className="text-lg px-12 py-8 rounded-full shadow-xl hover:shadow-2xl transition-all duration-300 bg-gradient-to-r from-primary to-secondary hover:scale-105"
                onClick={() => navigate('/auth')}
              >
                Upload Your Syllabus - See Learning Path in 60 Seconds
              </Button>
              <Button 
                size="lg" 
                variant="outline"
                className="text-lg px-8 py-8 rounded-full border-2 hover:bg-primary/10 transition-all duration-300 hover:scale-105"
                onClick={() => navigate('/auth?redirect=/demo')}
              >
                Try 3 Free Questions →
              </Button>
            </div>
            <p className="text-sm text-muted-foreground">
              ✓ 7-day free trial • ✓ No credit card • ✓ Setup in 5 minutes
            </p>
          </div>

          {/* Social Proof */}
          <div className="grid md:grid-cols-4 gap-6 animate-fade-up" style={{ animationDelay: '0.8s' }}>
            <Card className="p-6 text-center bg-card/50 backdrop-blur">
              <p className="text-3xl font-bold text-gradient mb-2">Step-by-Step</p>
              <p className="text-sm text-muted-foreground">Teaching Method</p>
            </Card>
            <Card className="p-6 text-center bg-card/50 backdrop-blur">
              <p className="text-3xl font-bold text-gradient mb-2">No Answers</p>
              <p className="text-sm text-muted-foreground">Only Hints & Guidance</p>
            </Card>
            <Card className="p-6 text-center bg-card/50 backdrop-blur">
              <p className="text-3xl font-bold text-gradient mb-2">Daily Reports</p>
              <p className="text-sm text-muted-foreground">For Parents</p>
            </Card>
            <Card className="p-6 text-center bg-card/50 backdrop-blur">
              <p className="text-3xl font-bold text-gradient mb-2">10+ Languages</p>
              <p className="text-sm text-muted-foreground">Global Platform</p>
            </Card>
          </div>
        </div>
      </div>
    </section>
  );
};
