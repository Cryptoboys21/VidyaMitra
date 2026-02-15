import { motion } from "framer-motion";
import { Building2, LayoutGrid, UserPlus, GraduationCap, Rocket } from "lucide-react";
import { useTranslation } from "@/hooks/useTranslation";

const stepIcons = [Building2, LayoutGrid, UserPlus, GraduationCap, Rocket];

export const PratibimbHowItWorks = () => {
  const { t } = useTranslation();
  const stepsData = t('pratibimb.howItWorks.steps');
  const steps = (Array.isArray(stepsData) ? stepsData : []).map((s: any, i: number) => ({
    ...s,
    icon: stepIcons[i] || Rocket,
    step: String(i + 1),
  }));

  return (
    <section id="pratibimb-how-it-works" className="py-20">
      <div className="container mx-auto px-4">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          className="text-center mb-14 space-y-4"
        >
          <h2 className="text-3xl md:text-4xl font-bold font-display">
            {t('pratibimb.howItWorks.title')}{" "}
            <span className="text-primary">{t('pratibimb.howItWorks.titleHighlight')}</span>
          </h2>
          <p className="text-lg text-muted-foreground max-w-2xl mx-auto">
            {t('pratibimb.howItWorks.subtitle')}
          </p>
        </motion.div>

        {/* Desktop: Horizontal */}
        <div className="hidden md:block max-w-5xl mx-auto">
          <div className="relative">
            <div className="absolute top-10 left-[10%] right-[10%] h-0.5 bg-border" />
            <div className="grid grid-cols-5 gap-4">
              {steps.map((step: any, i: number) => (
                <motion.div
                  key={step.step}
                  initial={{ opacity: 0, y: 20 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true }}
                  transition={{ delay: i * 0.12, duration: 0.5 }}
                  className="flex flex-col items-center text-center space-y-4"
                >
                  <div className="relative z-10 w-20 h-20 rounded-full bg-card border-2 border-primary flex items-center justify-center shadow-lg shadow-primary/10">
                    <step.icon className="w-8 h-8 text-primary" />
                  </div>
                  <span className="text-xs font-semibold text-primary bg-primary/10 px-2.5 py-1 rounded-full">
                    {step.time}
                  </span>
                  <div className="space-y-1.5">
                    <h3 className="font-semibold text-sm">
                      Step {step.step}: {step.title}
                    </h3>
                    <p className="text-xs text-muted-foreground leading-relaxed">{step.description}</p>
                  </div>
                </motion.div>
              ))}
            </div>
          </div>
        </div>

        {/* Mobile: Vertical */}
        <div className="md:hidden max-w-sm mx-auto space-y-0">
          {steps.map((step: any, i: number) => (
            <motion.div
              key={step.step}
              initial={{ opacity: 0, x: -20 }}
              whileInView={{ opacity: 1, x: 0 }}
              viewport={{ once: true }}
              transition={{ delay: i * 0.1, duration: 0.5 }}
              className="relative flex gap-4 pb-8 last:pb-0"
            >
              {i < steps.length - 1 && (
                <div className="absolute left-5 top-12 bottom-0 w-px bg-border" />
              )}
              <div className="flex-shrink-0 w-10 h-10 rounded-full bg-primary text-primary-foreground flex items-center justify-center font-bold text-sm z-10">
                {step.step}
              </div>
              <div className="pt-1 space-y-1">
                <div className="flex items-center gap-2">
                  <h3 className="font-semibold text-sm">{step.title}</h3>
                  <span className="text-[10px] font-medium text-primary bg-primary/10 px-2 py-0.5 rounded-full">
                    {step.time}
                  </span>
                </div>
                <p className="text-xs text-muted-foreground leading-relaxed">{step.description}</p>
              </div>
            </motion.div>
          ))}
        </div>

        {/* Total time callout */}
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          className="mt-12 text-center"
        >
          <div className="inline-flex items-center gap-2 px-6 py-3 rounded-full border border-primary/20 bg-primary/5 text-sm font-medium">
            <Rocket className="w-4 h-4 text-primary" />
            <span>{t('pratibimb.howItWorks.totalTime')} <strong className="text-primary">{t('pratibimb.howItWorks.totalTimeValue')}</strong></span>
          </div>
        </motion.div>
      </div>
    </section>
  );
};
