import { Upload, Clock, MessageSquare, Sparkles, CheckCircle2 } from "lucide-react";
import { motion } from "framer-motion";

const steps = [
  {
    number: "01",
    title: "Upload Your Syllabus",
    description: "Drop your textbook index or syllabus. Our AI maps every chapter to your exam date.",
    icon: Upload,
    highlight: "2 minutes setup",
  },
  {
    number: "02", 
    title: "Get Your Timeline",
    description: "AI creates a personalized study schedule. Prioritizes weak areas, respects your pace.",
    icon: Clock,
    highlight: "Personalized for you",
  },
  {
    number: "03",
    title: "Learn with AI Tutors",
    description: "28 subject experts available 24/7. Ask questions, get explanations, practice problems.",
    icon: MessageSquare,
    highlight: "Voice or text",
  },
];

const differentiators = [
  "Not generic ChatGPT - specialized subject experts",
  "Tracks your progress and adapts difficulty",
  "Follows your textbook, not random content",
  "Verified facts, no hallucinations",
  "Works in Hindi, Tamil, Marathi & more",
];

export const FeatureShowcase = () => {
  return (
    <section className="py-24 bg-muted/30">
      <div className="container mx-auto px-4">
        <div className="max-w-5xl mx-auto">
          {/* Section Header */}
          <div className="text-center mb-16">
            <p className="section-heading mb-3">How it works</p>
            <h2 className="text-3xl md:text-4xl font-bold">
              From syllabus to mastery in 3 steps
            </h2>
          </div>

          {/* Steps */}
          <div className="space-y-6 mb-20">
            {steps.map((step, index) => (
              <motion.div
                key={step.number}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                transition={{ delay: index * 0.1 }}
                viewport={{ once: true }}
                className="card-interactive p-6 md:p-8"
              >
                <div className="flex flex-col md:flex-row md:items-center gap-6">
                  {/* Number & Icon */}
                  <div className="flex items-center gap-4">
                    <span className="text-4xl font-bold text-muted-foreground/30">
                      {step.number}
                    </span>
                    <div className="p-3 rounded-xl bg-primary/10">
                      <step.icon className="h-6 w-6 text-primary" />
                    </div>
                  </div>

                  {/* Content */}
                  <div className="flex-1">
                    <h3 className="text-xl font-semibold mb-2">{step.title}</h3>
                    <p className="text-muted-foreground">{step.description}</p>
                  </div>

                  {/* Highlight */}
                  <div className="md:text-right">
                    <span className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-primary/10 text-primary text-sm font-medium">
                      <Sparkles className="h-3.5 w-3.5" />
                      {step.highlight}
                    </span>
                  </div>
                </div>
              </motion.div>
            ))}
          </div>

          {/* Why We're Different */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="card-clean p-8 md:p-10"
          >
            <h3 className="text-xl font-semibold mb-6">Why VidyaMitra is different</h3>
            <div className="grid md:grid-cols-2 gap-4">
              {differentiators.map((item, index) => (
                <div key={index} className="flex items-start gap-3">
                  <CheckCircle2 className="h-5 w-5 text-success shrink-0 mt-0.5" />
                  <span className="text-muted-foreground">{item}</span>
                </div>
              ))}
            </div>
          </motion.div>
        </div>
      </div>
    </section>
  );
};
