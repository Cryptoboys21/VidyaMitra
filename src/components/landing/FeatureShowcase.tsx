import { Upload, Clock, MessageSquare, Sparkles, CheckCircle2 } from "lucide-react";
import { motion } from "framer-motion";
import { useTranslation } from "@/hooks/useTranslation";

export const FeatureShowcase = () => {
  const { t } = useTranslation();

  const steps = [
    {
      number: "01",
      title: t('featureShowcase.steps.0.title'),
      description: t('featureShowcase.steps.0.description'),
      icon: Upload,
      highlight: t('featureShowcase.steps.0.highlight'),
    },
    {
      number: "02", 
      title: t('featureShowcase.steps.1.title'),
      description: t('featureShowcase.steps.1.description'),
      icon: Clock,
      highlight: t('featureShowcase.steps.1.highlight'),
    },
    {
      number: "03",
      title: t('featureShowcase.steps.2.title'),
      description: t('featureShowcase.steps.2.description'),
      icon: MessageSquare,
      highlight: t('featureShowcase.steps.2.highlight'),
    },
  ];

  const differentiators = [
    t('featureShowcase.differentiators.0'),
    t('featureShowcase.differentiators.1'),
    t('featureShowcase.differentiators.2'),
    t('featureShowcase.differentiators.3'),
    t('featureShowcase.differentiators.4'),
  ];

  return (
    <section className="py-24 bg-muted/30">
      <div className="container mx-auto px-4">
        <div className="max-w-5xl mx-auto">
          {/* Section Header */}
          <div className="text-center mb-16">
            <p className="section-heading mb-3">{t('featureShowcase.sectionTitle')}</p>
            <h2 className="text-3xl md:text-4xl font-bold">
              {t('featureShowcase.headline')}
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
            <h3 className="text-xl font-semibold mb-6">{t('featureShowcase.whyDifferent')}</h3>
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
