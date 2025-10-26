import { Button } from "@/components/ui/button";
import { ArrowRight, Sparkles, Zap, Award, Users } from "lucide-react";
import heroImage from "@/assets/hero-image.jpg";
import { useEffect, useState } from "react";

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
      <div className="absolute top-1/2 left-1/2 w-64 h-64 bg-accent/10 rounded-full blur-3xl animate-float" style={{ animationDelay: '4s' }} />

      <div className="container mx-auto px-4 py-20 relative z-10">
        <div className="grid lg:grid-cols-2 gap-12 items-center">
          <div className="space-y-8">
            <div className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full glass-effect animate-fade-in border border-primary/30">
              <Sparkles className="h-4 w-4 text-primary animate-pulse" />
              <span className="text-sm font-medium text-gradient font-display">AI-Powered Learning Revolution</span>
            </div>
            
            <h1 className="text-5xl md:text-6xl lg:text-7xl font-bold leading-tight font-display animate-fade-up">
              From School to PhD—
              <span className="block mt-2 text-gradient animate-glow">Your AI Tutors</span>
              <span className="block mt-2">for Every Subject</span>
            </h1>
            
            <p className="text-xl text-muted-foreground max-w-2xl leading-relaxed animate-fade-up" style={{ animationDelay: '0.2s' }}>
              Upload your syllabus and let AI create a <span className="text-primary font-semibold">personalized learning path</span>. 
              Master every topic with intelligent tutors, instant help, and real-time progress tracking.
            </p>
            
            <div className="flex flex-col sm:flex-row gap-4 animate-fade-up" style={{ animationDelay: '0.4s' }}>
              <Button 
                size="lg" 
                className="group relative overflow-hidden bg-gradient-primary hover:shadow-glow transition-all duration-500 text-lg px-8 h-14 font-display font-semibold hover:scale-105"
              >
                <span className="relative z-10 flex items-center">
                  Start Learning Free
                  <ArrowRight className="ml-2 h-5 w-5 group-hover:translate-x-2 transition-transform duration-300" />
                </span>
                <div className="absolute inset-0 bg-gradient-to-r from-primary via-secondary to-accent opacity-0 group-hover:opacity-100 transition-opacity duration-500" />
              </Button>
              <Button 
                size="lg" 
                variant="outline" 
                className="text-lg px-8 h-14 border-2 hover:bg-muted/50 backdrop-blur font-display font-semibold hover:scale-105 transition-transform duration-300 hover:shadow-soft"
              >
                <Zap className="mr-2 h-5 w-5" />
                Watch Demo
              </Button>
            </div>
            
            <div className="flex items-center gap-8 pt-4 animate-fade-up" style={{ animationDelay: '0.6s' }}>
              <div className="group cursor-pointer">
                <div className="flex items-center gap-2 mb-1">
                  <Users className="h-5 w-5 text-primary group-hover:scale-110 transition-transform" />
                  <div className="text-3xl font-bold text-gradient font-display">10K+</div>
                </div>
                <div className="text-sm text-muted-foreground">Active Students</div>
              </div>
              <div className="h-12 w-px bg-gradient-to-b from-transparent via-border to-transparent" />
              <div className="group cursor-pointer">
                <div className="flex items-center gap-2 mb-1">
                  <Award className="h-5 w-5 text-secondary group-hover:scale-110 transition-transform" />
                  <div className="text-3xl font-bold text-gradient font-display">50+</div>
                </div>
                <div className="text-sm text-muted-foreground">Subjects Covered</div>
              </div>
              <div className="h-12 w-px bg-gradient-to-b from-transparent via-border to-transparent" />
              <div className="group cursor-pointer">
                <div className="flex items-center gap-2 mb-1">
                  <Sparkles className="h-5 w-5 text-success group-hover:scale-110 transition-transform" />
                  <div className="text-3xl font-bold text-gradient font-display">95%</div>
                </div>
                <div className="text-sm text-muted-foreground">Success Rate</div>
              </div>
            </div>
          </div>
          
          <div className="relative animate-scale-in" style={{ animationDelay: '0.3s' }}>
            <div className="absolute -inset-4 bg-gradient-primary opacity-20 blur-3xl rounded-full animate-pulse" />
            <div className="relative group">
              <div className="absolute -inset-1 bg-gradient-primary rounded-2xl blur opacity-25 group-hover:opacity-50 transition duration-500" />
              <img 
                src={heroImage} 
                alt="AI-powered learning platform" 
                className="relative rounded-2xl shadow-xl group-hover:scale-[1.02] transition-transform duration-500"
                style={{
                  transform: `perspective(1000px) rotateY(${mousePosition.x * 0.1}deg) rotateX(${-mousePosition.y * 0.1}deg)`,
                }}
              />
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
