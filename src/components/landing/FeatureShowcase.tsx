import { GraduationCap, Shield, Building2, ArrowRight, Sparkles } from "lucide-react";
import { motion } from "framer-motion";
import { useTranslation } from "@/hooks/useTranslation";
import { Button } from "@/components/ui/button";
import { useNavigate } from "react-router-dom";

export const FeatureShowcase = () => {
  const { t } = useTranslation();
  const navigate = useNavigate();

  const pillars = [
    {
      icon: GraduationCap,
      title: t('featureShowcase.pillars.students.title'),
      features: t('featureShowcase.pillars.students.features') as unknown as string[],
      highlight: t('featureShowcase.pillars.students.highlight'),
      color: "primary",
      mockup: (
        <div className="mt-6 p-4 rounded-lg bg-muted/50 border border-border text-sm space-y-2">
          <div className="flex items-center gap-2 text-muted-foreground">
            <span className="text-xs font-mono bg-primary/10 text-primary px-2 py-0.5 rounded">Hint 1</span>
            Think about what happens when x approaches 0...
          </div>
          <div className="flex items-center gap-2 text-muted-foreground">
            <span className="text-xs font-mono bg-primary/20 text-primary px-2 py-0.5 rounded">Hint 2</span>
            Apply L'Hôpital's rule to the numerator...
          </div>
          <div className="flex items-center gap-2 text-muted-foreground opacity-50">
            <span className="text-xs font-mono bg-muted px-2 py-0.5 rounded">Hint 3</span>
            🔒 Solve it yourself first
          </div>
        </div>
      ),
    },
    {
      icon: Shield,
      title: t('featureShowcase.pillars.parents.title'),
      features: t('featureShowcase.pillars.parents.features') as unknown as string[],
      highlight: t('featureShowcase.pillars.parents.highlight'),
      color: "success",
      mockup: (
        <div className="mt-6 p-4 rounded-lg bg-muted/50 border border-border text-sm space-y-3">
          <div className="flex justify-between items-center">
            <span className="text-muted-foreground">Study Time</span>
            <span className="font-semibold text-foreground">1h 23m</span>
          </div>
          <div className="flex justify-between items-center">
            <span className="text-muted-foreground">Topics Completed</span>
            <span className="font-semibold text-foreground">3 / 5</span>
          </div>
          <div className="flex justify-between items-center">
            <span className="text-muted-foreground">Integrity Score</span>
            <span className="font-semibold text-success">98%</span>
          </div>
          <div className="flex justify-between items-center">
            <span className="text-muted-foreground">Tab Switches</span>
            <span className="font-semibold text-foreground">2</span>
          </div>
        </div>
      ),
    },
    {
      icon: Building2,
      title: t('featureShowcase.pillars.institutions.title'),
      features: t('featureShowcase.pillars.institutions.features') as unknown as string[],
      highlight: t('featureShowcase.pillars.institutions.highlight'),
      color: "accent",
      cta: t('featureShowcase.pillars.institutions.cta'),
      mockup: (
        <div className="mt-6 p-4 rounded-lg bg-muted/50 border border-border text-sm space-y-3">
          <div className="flex justify-between items-center">
            <span className="text-muted-foreground">Classrooms</span>
            <span className="font-semibold text-foreground">12 active</span>
          </div>
          <div className="flex justify-between items-center">
            <span className="text-muted-foreground">Homework Assigned</span>
            <span className="font-semibold text-foreground">48 this week</span>
          </div>
          <div className="flex justify-between items-center">
            <span className="text-muted-foreground">Auto-Graded</span>
            <span className="font-semibold text-success">92%</span>
          </div>
          <div className="flex justify-between items-center">
            <span className="text-muted-foreground">Plagiarism Flags</span>
            <span className="font-semibold text-destructive">3</span>
          </div>
        </div>
      ),
    },
  ];

  return (
    <section className="py-24 bg-muted/30">
      <div className="container mx-auto px-4">
        <div className="max-w-6xl mx-auto">
          {/* Section Header */}
          <div className="text-center mb-16">
            <p className="section-heading mb-3">{t('featureShowcase.sectionTitle')}</p>
            <h2 className="text-3xl md:text-4xl font-bold">
              {t('featureShowcase.headline')}
            </h2>
          </div>

          {/* Three Pillars */}
          <div className="grid md:grid-cols-3 gap-6 mb-20">
            {pillars.map((pillar, index) => (
              <motion.div
                key={index}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                transition={{ delay: index * 0.15 }}
                viewport={{ once: true }}
                className="card-clean p-6 flex flex-col"
              >
                {/* Header */}
                <div className="flex items-center gap-3 mb-4">
                  <div className="p-2.5 rounded-xl bg-primary/10">
                    <pillar.icon className="h-5 w-5 text-primary" />
                  </div>
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-primary/10 text-primary text-xs font-medium">
                    <Sparkles className="h-3 w-3" />
                    {pillar.highlight}
                  </span>
                </div>

                <h3 className="text-lg font-semibold mb-4">{pillar.title}</h3>

                {/* Feature list */}
                <ul className="space-y-2.5 flex-1">
                  {Array.isArray(pillar.features) && pillar.features.map((feature, i) => (
                    <li key={i} className="flex items-start gap-2 text-sm text-muted-foreground">
                      <span className="text-primary mt-0.5">✓</span>
                      {feature}
                    </li>
                  ))}
                </ul>

                {/* CSS Mockup */}
                {pillar.mockup}

                {/* CTA for institutions */}
                {pillar.cta && (
                  <Button
                    variant="ghost"
                    className="mt-4 text-primary hover:text-primary"
                    onClick={() => navigate('/pratibimb')}
                  >
                    {pillar.cta}
                    <ArrowRight className="ml-2 h-4 w-4" />
                  </Button>
                )}
              </motion.div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
};
