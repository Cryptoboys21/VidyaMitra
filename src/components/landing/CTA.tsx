import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Upload, ArrowRight, Clock } from "lucide-react";

export const CTA = () => {
  const navigate = useNavigate();
  
  return (
    <section className="py-32 relative overflow-hidden bg-gradient-to-b from-background to-muted/30">
      <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[800px] h-[800px] bg-gradient-to-br from-primary/20 via-secondary/20 to-accent/20 rounded-full blur-3xl animate-glow" />
      
      <div className="container mx-auto px-4 relative z-10">
        <div className="max-w-5xl mx-auto space-y-12">
          <div className="text-center space-y-6 animate-fade-in">
            <div className="inline-block">
              <span className="px-4 py-2 rounded-full bg-destructive/10 text-destructive text-sm font-semibold font-display">
                ⚠️ Your Child's Future Depends on This Decision
              </span>
            </div>
            <h2 className="text-4xl md:text-5xl lg:text-6xl font-bold font-display leading-tight">
              Stop Paying ₹15,000/Month for{" "}
              <span className="text-gradient">Mediocre Results</span>
            </h2>
            <p className="text-xl md:text-2xl text-muted-foreground max-w-3xl mx-auto leading-relaxed">
              Upload your textbook's index. Get a personalized AI tutor that teaches step-by-step. See results in weeks, not months.
            </p>
          </div>

          <div className="text-center space-y-8 animate-fade-up" style={{ animationDelay: '0.3s' }}>
            <div className="inline-block">
              <Card className="px-8 py-6 bg-gradient-to-r from-success/10 to-primary/10 border-2 border-success/20">
                <div className="flex flex-col md:flex-row items-center gap-6">
                  <div className="text-center md:text-left">
                    <p className="text-sm text-muted-foreground mb-1">YOU PAY</p>
                    <p className="text-5xl font-bold text-gradient">₹99</p>
                    <p className="text-sm text-muted-foreground">per month</p>
                  </div>
                  <div className="hidden md:block h-16 w-px bg-border" />
                  <div className="text-center md:text-left">
                    <p className="text-sm text-muted-foreground mb-1">OTHERS CHARGE</p>
                    <p className="text-4xl font-bold text-destructive line-through">₹15,000</p>
                    <p className="text-sm text-muted-foreground">private tutors</p>
                  </div>
                  <div className="hidden md:block h-16 w-px bg-border" />
                  <div className="text-center md:text-left">
                    <p className="text-sm text-muted-foreground mb-1">YOU SAVE</p>
                    <p className="text-4xl font-bold text-success">99%</p>
                    <p className="text-sm text-muted-foreground">₹1,78,800/year</p>
                  </div>
                </div>
              </Card>
            </div>

            <div className="flex justify-center">
              <Button 
                size="lg" 
                className="text-base px-8 py-6 rounded-full shadow-2xl hover:shadow-glow transition-all duration-300 bg-gradient-to-r from-primary via-secondary to-accent hover:scale-105 group"
                onClick={() => navigate('/auth')}
              >
                Upload Your Syllabus - Start Free Trial
                <ArrowRight className="ml-2 h-5 w-5 group-hover:translate-x-1 transition-transform" />
              </Button>
            </div>

            <div className="flex flex-wrap justify-center gap-8 text-sm text-muted-foreground">
              <div className="flex items-center gap-2">
                <div className="w-2 h-2 rounded-full bg-success" />
                <span>7-day free trial</span>
              </div>
              <div className="flex items-center gap-2">
                <div className="w-2 h-2 rounded-full bg-success" />
                <span>No credit card required</span>
              </div>
              <div className="flex items-center gap-2">
                <div className="w-2 h-2 rounded-full bg-success" />
                <span>60-day money-back guarantee</span>
              </div>
            </div>

            <Card className="inline-block px-6 py-3 bg-destructive/10 border-destructive/20 animate-pulse">
              <p className="text-sm font-semibold text-destructive">
                🔥 First 1,000 students get 50% off for life. Only 127 spots left!
              </p>
            </Card>
          </div>
        </div>
      </div>
    </section>
  );
};
