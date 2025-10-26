import { Navigation } from "@/components/landing/Navigation";
import { Footer } from "@/components/shared/Footer";
import { PageHero } from "@/components/shared/PageHero";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { CTA } from "@/components/landing/CTA";
import { Camera, Calendar, GraduationCap, BarChart3, Lock, Unlock, CheckCircle2, ArrowRight } from "lucide-react";
import { Link } from "react-router-dom";

const steps = [
  {
    icon: <Camera className="h-8 w-8" />,
    number: "01",
    title: "Upload Your Textbook's Index Page",
    description: "Take 1 photo of your book's table of contents. AI extracts all chapters and topics automatically.",
    visual: "Photo → AI Reads → Structured Topics",
    time: "30 seconds",
    color: "from-primary to-secondary"
  },
  {
    icon: <Calendar className="h-8 w-8" />,
    number: "02",
    title: "AI Creates Your Timeline",
    description: "Set your exam date. AI creates a personalized study schedule: \"Complete Chapter 1 in 15 days, Chapter 2 in 20 days...\"",
    visual: "Exam Date → AI Plans → Study Timeline",
    time: "2 minutes",
    color: "from-secondary to-accent"
  },
  {
    icon: <GraduationCap className="h-8 w-8" />,
    number: "03",
    title: "Learn → Test → Unlock",
    description: "Study Topic A with AI tutor. Take test. Pass (70%+)? Topic B unlocks. Fail? AI gives more practice. Can't skip ahead.",
    visual: "Learn 📚 → Test ✍️ → Pass ✓ → Unlock 🔓",
    time: "Your pace (time-bounded)",
    color: "from-accent to-success"
  },
  {
    icon: <BarChart3 className="h-8 w-8" />,
    number: "04",
    title: "Parents Get Daily Dashboard",
    description: "Every day: \"Today your child studied 45 mins, completed Quadratic Equations, scored 85% on test, struggling with word problems.\"",
    visual: "Daily Update 📊 → Full Visibility",
    time: "Automated daily",
    color: "from-success to-primary"
  }
];

const HowItWorks = () => {
  return (
    <div className="min-h-screen">
      <Navigation />
      <main className="pt-32 pb-16">
        <section className="py-20 relative overflow-hidden">
          <div className="absolute bottom-0 left-0 w-96 h-96 bg-secondary/10 rounded-full blur-3xl animate-float" style={{ animationDelay: '1s' }} />
          
          <div className="container mx-auto px-4 relative z-10">
            <PageHero 
              badge="From Index Photo to Learning in 5 Minutes"
              badgeIcon="🚀"
              title="How LearnAI"
              titleHighlight="Actually Works"
              subtitle="No generic videos. No skipping around. Just your textbook, your pace, your success."
              badgeColor="bg-secondary/10 text-secondary"
            />
            
            {/* 4-Step Process */}
            <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6 relative max-w-7xl mx-auto mb-20">
              {/* Connection lines */}
              <div className="hidden lg:block absolute top-1/2 left-0 right-0 h-0.5 bg-gradient-to-r from-primary via-secondary to-success opacity-20" style={{ transform: 'translateY(-50%)' }} />
              
              {steps.map((step, index) => (
                <Card 
                  key={index}
                  className="group relative p-8 overflow-hidden hover:shadow-xl transition-all duration-500 border-0 bg-card/80 backdrop-blur hover:-translate-y-2 animate-fade-up"
                  style={{ animationDelay: `${index * 0.15}s` }}
                >
                  <div className="absolute -top-4 -right-2 text-[100px] font-bold opacity-[0.08] leading-none font-display select-none pointer-events-none">
                    {step.number}
                  </div>
                  
                  <div className={`absolute inset-0 bg-gradient-to-br ${step.color} opacity-0 group-hover:opacity-10 transition-opacity duration-500`} />
                  
                  <div className="relative space-y-6">
                    <div className={`p-4 rounded-xl bg-gradient-to-br ${step.color} w-fit shadow-soft group-hover:shadow-glow transition-all duration-500 group-hover:scale-110`}>
                      <div className="text-primary-foreground">
                        {step.icon}
                      </div>
                    </div>
                    
                    <div className="space-y-4">
                      <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-primary/10">
                        <span className="text-xs font-semibold text-primary font-display">Step {step.number}</span>
                      </div>
                      <h3 className="text-xl font-semibold font-display leading-snug">
                        {step.title}
                      </h3>
                      <p className="text-sm text-muted-foreground leading-relaxed">
                        {step.description}
                      </p>
                      
                      <div className="p-3 rounded-lg bg-muted/50 border">
                        <p className="text-xs font-mono text-center">{step.visual}</p>
                      </div>

                      <div className="pt-2">
                        <span className="text-xs font-semibold text-success bg-success/10 px-3 py-1 rounded-full">
                          ⚡ {step.time}
                        </span>
                      </div>
                    </div>

                    {index < steps.length - 1 && (
                      <div className="hidden lg:flex absolute -right-3 top-1/2 transform -translate-y-1/2 z-20">
                        <div className="p-2 rounded-full bg-background shadow-soft">
                          <ArrowRight className="h-4 w-4 text-primary animate-pulse" />
                        </div>
                      </div>
                    )}
                  </div>
                </Card>
              ))}
            </div>

            {/* Learn → Test → Unlock Cycle */}
            <div className="mt-20 max-w-4xl mx-auto mb-20 animate-fade-up" style={{ animationDelay: '0.6s' }}>
              <Card className="p-8 bg-card/80 backdrop-blur">
                <h3 className="text-2xl font-bold font-display text-center mb-8">
                  The Learn → Test → Unlock Cycle
                </h3>
                
                <div className="grid md:grid-cols-4 gap-4">
                  <Card className="p-6 bg-primary/5 border-primary/20 text-center">
                    <Lock className="h-8 w-8 mx-auto mb-3 text-primary" />
                    <p className="font-semibold mb-2">Topic Locked</p>
                    <p className="text-xs text-muted-foreground">Can't access until previous topic passed</p>
                  </Card>
                  
                  <Card className="p-6 bg-secondary/5 border-secondary/20 text-center">
                    <GraduationCap className="h-8 w-8 mx-auto mb-3 text-secondary" />
                    <p className="font-semibold mb-2">Learn with AI</p>
                    <p className="text-xs text-muted-foreground">Step-by-step teaching, examples, practice</p>
                  </Card>
                  
                  <Card className="p-6 bg-accent/5 border-accent/20 text-center">
                    <CheckCircle2 className="h-8 w-8 mx-auto mb-3 text-accent" />
                    <p className="font-semibold mb-2">Take Test</p>
                    <p className="text-xs text-muted-foreground">Must score 70%+ to unlock next topic</p>
                  </Card>
                  
                  <Card className="p-6 bg-success/5 border-success/20 text-center">
                    <Unlock className="h-8 w-8 mx-auto mb-3 text-success" />
                    <p className="font-semibold mb-2">Unlocked!</p>
                    <p className="text-xs text-muted-foreground">Move to next topic in your timeline</p>
                  </Card>
                </div>
              </Card>
            </div>

            {/* Bottom CTA Card */}
            <div className="text-center mb-20">
              <Card className="inline-block p-8 bg-gradient-to-r from-primary/10 to-secondary/10 border-2 border-primary/20">
                <p className="text-2xl font-bold font-display mb-2">
                  Stop wasting time on generic videos. Learn from YOUR textbook.
                </p>
                <p className="text-muted-foreground mb-4">
                  Upload your index page. See your personalized learning path in 60 seconds.
                </p>
                <p className="text-sm text-success font-semibold">
                  First 1,000 students get 50% off lifetime. Limited spots remaining.
                </p>
              </Card>
            </div>

            {/* CTA to Pricing */}
            <div className="text-center">
              <Link to="/pricing">
                <Button size="lg" className="bg-gradient-primary hover:shadow-glow transition-all duration-300 font-semibold hover:scale-105">
                  See Pricing Plans →
                </Button>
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

export default HowItWorks;
