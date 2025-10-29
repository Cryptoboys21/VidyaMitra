import { Card } from "@/components/ui/card";
import { Brain, Lightbulb, CheckCircle, Lock } from "lucide-react";

export const AITeachingFlow = () => {
  const steps = [
    {
      icon: Brain,
      state: "AI Analyzes",
      color: "text-primary",
      bgColor: "bg-primary/10",
      glowColor: "bg-primary",
      description: "Understands your question context",
      example: "Identifies: Quadratic Equations, Class 10 Level"
    },
    {
      icon: Lightbulb,
      state: "Progressive Hints",
      color: "text-accent",
      bgColor: "bg-accent/10",
      glowColor: "bg-accent",
      description: "Guides without direct answers",
      example: "Hint 1: Factor the expression first..."
    },
    {
      icon: CheckCircle,
      state: "You Solve",
      color: "text-success",
      bgColor: "bg-success/10",
      glowColor: "bg-success",
      description: "Build real understanding",
      example: "Student solves: (x-3)(x+2) = 0"
    },
    {
      icon: Lock,
      state: "Test & Unlock",
      color: "text-yellow-600",
      bgColor: "bg-yellow-600/10",
      glowColor: "bg-yellow-600",
      description: "Prove mastery to advance",
      example: "Score 70%+ to unlock next topic"
    }
  ];

  return (
    <section className="py-24 bg-gradient-to-b from-background to-muted/30">
      <div className="container mx-auto px-4">
        <div className="text-center max-w-3xl mx-auto mb-16">
          <span className="px-4 py-2 rounded-full bg-accent/10 text-accent text-sm font-semibold">
            How AI Actually Teaches
          </span>
          <h2 className="text-4xl md:text-5xl font-bold font-display mt-6 mb-4">
            Not ChatGPT —{" "}
            <span className="text-gradient bg-gradient-primary bg-clip-text text-transparent">A Real Teaching System</span>
          </h2>
        </div>

        <div className="max-w-6xl mx-auto relative">
          <div className="hidden lg:block absolute top-1/2 left-0 right-0 h-0.5 bg-gradient-to-r from-primary via-accent to-success opacity-30" />

          <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-8 relative">
            {steps.map((step, idx) => (
              <Card 
                key={idx}
                className="p-8 text-center bg-card hover:shadow-xl transition-all duration-500 border-2 hover:border-primary/30 group"
              >
                <div className="relative inline-block mb-4">
                  <div className={`absolute inset-0 ${step.glowColor} blur-xl opacity-50 group-hover:opacity-100 transition-opacity`} />
                  <div className={`relative p-4 rounded-full ${step.bgColor}`}>
                    <step.icon className={`h-8 w-8 ${step.color}`} />
                  </div>
                </div>

                <div className="mb-3">
                  <div className="inline-block px-3 py-1 rounded-full bg-muted text-xs font-mono font-semibold mb-2">
                    STEP {idx + 1}
                  </div>
                  <h3 className="text-xl font-bold">{step.state}</h3>
                </div>

                <p className="text-sm text-muted-foreground mb-4">
                  {step.description}
                </p>

                <div className="p-3 rounded-lg bg-muted/50 text-xs font-mono text-left">
                  {step.example}
                </div>
              </Card>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
};
