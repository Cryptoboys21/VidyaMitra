import { motion } from "framer-motion";
import { Camera, ScanLine, Lightbulb, ArrowRight, BookOpen } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useNavigate } from "react-router-dom";

const steps = [
  {
    icon: Camera,
    label: "Snap",
    detail: "Point your phone camera at any notebook page",
  },
  {
    icon: ScanLine,
    label: "Scan",
    detail: "AI reads every handwritten step instantly",
  },
  {
    icon: Lightbulb,
    label: "Hint",
    detail: "Get a Socratic nudge at the exact wrong step",
  },
];

export const DrishtiShowcase = () => {
  const navigate = useNavigate();

  return (
    <section className="py-24 bg-background relative overflow-hidden">
      {/* Subtle grid background */}
      <div className="absolute inset-0 bg-[linear-gradient(hsl(var(--muted))_1px,transparent_1px),linear-gradient(90deg,hsl(var(--muted))_1px,transparent_1px)] bg-[size:4rem_4rem] opacity-40" />

      <div className="container mx-auto px-4 relative z-10">
        <div className="max-w-6xl mx-auto">
          {/* Header */}
          <div className="text-center mb-16">
            <motion.div
              initial={{ opacity: 0, y: 12 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-primary/10 text-primary text-xs font-semibold tracking-wide uppercase mb-4"
            >
              <BookOpen className="h-3.5 w-3.5" />
              Drishti — Notebook AI
            </motion.div>
            <motion.h2
              initial={{ opacity: 0, y: 12 }}
              whileInView={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.1 }}
              viewport={{ once: true }}
              className="text-3xl md:text-4xl font-bold mb-3"
            >
              Your Notebook Is Now Your Tutor
            </motion.h2>
            <motion.p
              initial={{ opacity: 0, y: 12 }}
              whileInView={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.15 }}
              viewport={{ once: true }}
              className="text-muted-foreground max-w-xl mx-auto"
            >
              Snap a photo of your handwritten work. Drishti finds the exact step where you went wrong — and guides you back without giving the answer.
            </motion.p>
          </div>

          {/* Flow: 3 Steps + Mockup */}
          <div className="grid lg:grid-cols-2 gap-12 items-center">
            {/* Left: Steps */}
            <div className="space-y-6">
              {steps.map((step, i) => (
                <motion.div
                  key={step.label}
                  initial={{ opacity: 0, x: -20 }}
                  whileInView={{ opacity: 1, x: 0 }}
                  transition={{ delay: i * 0.12 }}
                  viewport={{ once: true }}
                  className="flex items-start gap-4"
                >
                  <div className="relative flex-shrink-0">
                    <div className="w-12 h-12 rounded-xl bg-primary/10 flex items-center justify-center">
                      <step.icon className="h-5 w-5 text-primary" />
                    </div>
                    {i < steps.length - 1 && (
                      <div className="absolute left-1/2 top-12 w-px h-6 bg-border -translate-x-1/2" />
                    )}
                  </div>
                  <div className="pt-1">
                    <p className="font-semibold text-foreground">{step.label}</p>
                    <p className="text-sm text-muted-foreground">{step.detail}</p>
                  </div>
                </motion.div>
              ))}

              <motion.div
                initial={{ opacity: 0, y: 10 }}
                whileInView={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.4 }}
                viewport={{ once: true }}
                className="pt-4"
              >
                <Button onClick={() => navigate("/auth")} className="group">
                  Try Drishti Free
                  <ArrowRight className="ml-2 h-4 w-4 group-hover:translate-x-1 transition-transform" />
                </Button>
              </motion.div>
            </div>

            {/* Right: CSS Mockup of scan-to-hint flow */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.2 }}
              viewport={{ once: true }}
              className="rounded-2xl border border-border bg-card p-6 shadow-lg"
            >
              {/* Notebook mockup */}
              <div className="rounded-lg bg-muted/50 border border-border p-4 mb-4 font-mono text-sm space-y-2">
                <p className="text-muted-foreground text-xs uppercase tracking-wider mb-3">Student's Work</p>
                <p className="text-foreground">
                  <span className="text-muted-foreground mr-2">1.</span>
                  lim(x→0) sin(x)/x
                </p>
                <p className="text-foreground">
                  <span className="text-muted-foreground mr-2">2.</span>
                  = lim(x→0) cos(x)/1 &nbsp;
                  <span className="text-xs text-success">✓ L'Hôpital</span>
                </p>
                <p className="text-foreground">
                  <span className="text-muted-foreground mr-2">3.</span>
                  = cos(0)/1 = 1 &nbsp;
                  <span className="text-xs text-success">✓</span>
                </p>
                <p className="text-foreground">
                  <span className="text-muted-foreground mr-2">4.</span>
                  ∴ lim(x→0) sin(2x)/x = 1 &nbsp;
                  <span className="inline-flex items-center gap-1 text-xs text-destructive font-medium">
                    ✗ Error here
                  </span>
                </p>
              </div>

              {/* Hint bubble */}
              <div className="rounded-lg bg-primary/5 border border-primary/20 p-4">
                <div className="flex items-start gap-3">
                  <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center flex-shrink-0 mt-0.5">
                    <Lightbulb className="h-4 w-4 text-primary" />
                  </div>
                  <div>
                    <p className="text-xs font-semibold text-primary mb-1">Socratic Hint</p>
                    <p className="text-sm text-foreground leading-relaxed">
                      You correctly found lim sin(x)/x = 1. But in step 4, you applied this result to sin(<strong>2x</strong>)/x. What happens when the argument inside sin differs from the denominator? Try rewriting sin(2x)/x as a product…
                    </p>
                  </div>
                </div>
              </div>

              {/* Stats bar */}
              <div className="flex items-center justify-between mt-4 pt-4 border-t border-border text-xs text-muted-foreground">
                <span>4 steps detected</span>
                <span>Error at step 4</span>
                <span className="text-primary font-medium">AI Confidence: 94%</span>
              </div>
            </motion.div>
          </div>
        </div>
      </div>
    </section>
  );
};
