import { Card } from "@/components/ui/card";
import { Upload, Sparkles, MessageSquare, TrendingUp, ArrowRight } from "lucide-react";

const steps = [
  {
    icon: <Upload className="h-8 w-8" />,
    number: "01",
    title: "Upload Your Book's Index Page",
    description: "Just take 1 photo of your textbook index. That's it.",
    time: "Takes 30 seconds",
    color: "from-primary to-secondary"
  },
  {
    icon: <Sparkles className="h-8 w-8" />,
    number: "02",
    title: "AI Creates Your Personal Study Plan",
    description: "AI maps every chapter, creates a timeline based on your exam date.",
    time: "AI works in 2 minutes",
    color: "from-secondary to-accent"
  },
  {
    icon: <MessageSquare className="h-8 w-8" />,
    number: "03",
    title: "Learn with Your AI Tutor",
    description: "AI teaches you step-by-step. Explains in your language. Tests before moving forward.",
    time: "Study at your pace",
    color: "from-accent to-success"
  },
  {
    icon: <TrendingUp className="h-8 w-8" />,
    number: "04",
    title: "Parents Track Everything",
    description: "Parents get daily updates: what was learned, test scores, weak topics.",
    time: "Automated reports",
    color: "from-success to-primary"
  }
];

export const HowItWorks = () => {
  return (
    <section className="py-32 relative overflow-hidden">
      <div className="absolute bottom-0 left-0 w-96 h-96 bg-secondary/10 rounded-full blur-3xl animate-float" style={{ animationDelay: '1s' }} />
      
      <div className="container mx-auto px-4 relative z-10">
        <div className="text-center max-w-3xl mx-auto mb-20 space-y-6">
          <div className="inline-block animate-fade-in">
            <span className="px-4 py-2 rounded-full bg-secondary/10 text-secondary text-sm font-semibold font-display">
              🚀 Dead Simple Setup
            </span>
          </div>
          <h2 className="text-4xl md:text-5xl lg:text-6xl font-bold font-display animate-fade-up">
            From Syllabus to{" "}
            <span className="text-gradient">Mastery in 4 Steps</span>
          </h2>
          <p className="text-xl text-muted-foreground animate-fade-up leading-relaxed" style={{ animationDelay: '0.2s' }}>
            No complicated setup. No training videos. Just upload your book and start learning in 5 minutes.
          </p>
        </div>
        
        <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6 relative max-w-7xl mx-auto">
          {/* Connection lines */}
          <div className="hidden lg:block absolute top-1/2 left-0 right-0 h-0.5 bg-gradient-to-r from-primary via-secondary to-success opacity-20" style={{ transform: 'translateY(-50%)' }} />
          
          {steps.map((step, index) => (
            <Card 
              key={index}
              className="group relative p-8 overflow-hidden hover:shadow-xl transition-all duration-500 border-0 bg-card/80 backdrop-blur hover:-translate-y-2 animate-fade-up"
              style={{ animationDelay: `${index * 0.15}s` }}
            >
              <div className="absolute top-0 right-0 text-[140px] font-bold opacity-5 leading-none font-display select-none">
                {step.number}
              </div>
              
              {/* Gradient overlay */}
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

        {/* Bottom CTA */}
        <div className="mt-16 text-center animate-fade-up" style={{ animationDelay: '0.8s' }}>
          <Card className="inline-block p-8 bg-gradient-to-r from-primary/10 to-secondary/10 border-2 border-primary/20">
            <p className="text-2xl font-bold font-display mb-2">
              Why waste months? Start seeing results this week.
            </p>
            <p className="text-muted-foreground">
              First 1,000 students get 50% off for life. Offer ends soon.
            </p>
          </Card>
        </div>
      </div>
    </section>
  );
};
