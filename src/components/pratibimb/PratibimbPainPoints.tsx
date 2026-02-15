import { motion } from "framer-motion";
import { X, Check, Clock } from "lucide-react";
import { useTranslation } from "@/hooks/useTranslation";

const TimelineColumn = ({
  title,
  subtitle,
  items,
  variant,
  delay,
}: {
  title: string;
  subtitle: string;
  items: Array<{ time: string; text: string }>;
  variant: "problem" | "solution";
  delay: number;
}) => {
  const isProblem = variant === "problem";

  return (
    <motion.div
      initial={{ opacity: 0, x: isProblem ? -30 : 30 }}
      whileInView={{ opacity: 1, x: 0 }}
      viewport={{ once: true }}
      transition={{ duration: 0.6, delay }}
      className={`rounded-2xl border p-6 md:p-8 space-y-6 ${
        isProblem
          ? "border-destructive/20 bg-destructive/5"
          : "border-primary/20 bg-primary/5"
      }`}
    >
      <div className="space-y-1">
        <span
          className={`text-xs font-semibold uppercase tracking-wider ${
            isProblem ? "text-destructive" : "text-primary"
          }`}
        >
          {subtitle}
        </span>
        <h3 className="text-xl font-bold">{title}</h3>
      </div>

      <div className="space-y-0 relative">
        <div
          className={`absolute left-[18px] top-4 bottom-4 w-px ${
            isProblem ? "bg-destructive/20" : "bg-primary/20"
          }`}
        />

        {items.map((item, i) => (
          <motion.div
            key={item.time}
            initial={{ opacity: 0, y: 10 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ delay: delay + i * 0.1, duration: 0.4 }}
            className="flex items-start gap-4 py-3 relative"
          >
            <div
              className={`flex-shrink-0 w-9 h-9 rounded-full flex items-center justify-center z-10 ${
                isProblem
                  ? "bg-destructive/10 text-destructive"
                  : "bg-primary/10 text-primary"
              }`}
            >
              {isProblem ? <X className="w-4 h-4" /> : <Check className="w-4 h-4" />}
            </div>

            <div className="space-y-0.5">
              <div className="flex items-center gap-2">
                <Clock className="w-3 h-3 text-muted-foreground" />
                <span className="text-xs font-semibold text-muted-foreground">{item.time}</span>
              </div>
              <p className="text-sm leading-relaxed">{item.text}</p>
            </div>
          </motion.div>
        ))}
      </div>
    </motion.div>
  );
};

export const PratibimbPainPoints = () => {
  const { t } = useTranslation();
  const withoutItems = t('pratibimb.painPoints.without');
  const withItems = t('pratibimb.painPoints.with');

  return (
    <section className="py-20">
      <div className="container mx-auto px-4">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          className="text-center mb-14 space-y-4"
        >
          <h2 className="text-3xl md:text-4xl font-bold font-display">
            {t('pratibimb.painPoints.title')}{" "}
            <span className="text-destructive">{t('pratibimb.painPoints.titleWithout')}</span> {t('pratibimb.painPoints.titleVs')}{" "}
            <span className="text-primary">{t('pratibimb.painPoints.titleWith')}</span> Pratibimb
          </h2>
          <p className="text-lg text-muted-foreground max-w-2xl mx-auto">
            {t('pratibimb.painPoints.subtitle')}
          </p>
        </motion.div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 max-w-5xl mx-auto">
          <TimelineColumn
            title={t('pratibimb.painPoints.withoutTitle')}
            subtitle={t('pratibimb.painPoints.withoutSubtitle')}
            items={Array.isArray(withoutItems) ? withoutItems : []}
            variant="problem"
            delay={0}
          />
          <TimelineColumn
            title={t('pratibimb.painPoints.withTitle')}
            subtitle={t('pratibimb.painPoints.withSubtitle')}
            items={Array.isArray(withItems) ? withItems : []}
            variant="solution"
            delay={0.2}
          />
        </div>
      </div>
    </section>
  );
};
