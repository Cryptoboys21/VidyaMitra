import { Button } from "@/components/ui/button";
import { useNavigate } from "react-router-dom";
import { ArrowRight, Shield, Zap, CreditCard, Users, CheckCircle2 } from "lucide-react";
import { motion } from "framer-motion";
import { useTranslation } from "@/hooks/useTranslation";

const badgeIcons = [CreditCard, Users, Shield, Zap, CheckCircle2];

export const PratibimbCTA = () => {
  const navigate = useNavigate();
  const { t } = useTranslation();
  const badges = t('pratibimb.cta.badges');

  return (
    <section className="py-20 bg-muted/30">
      <div className="container mx-auto px-4">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.6 }}
          className="max-w-3xl mx-auto text-center space-y-8"
        >
          <h2 className="text-3xl md:text-4xl font-bold font-display">
            {t('pratibimb.cta.title')}{" "}
            <span className="text-primary">{t('pratibimb.cta.titleHighlight')}</span>
          </h2>
          <p className="text-lg text-muted-foreground px-2 md:px-0">
            {t('pratibimb.cta.subtitle')}
          </p>

          <Button
            size="lg"
            onClick={() => navigate("/auth")}
            className="text-lg px-10 py-6 gap-2"
          >
            {t('pratibimb.cta.button')}
            <ArrowRight className="w-5 h-5" />
          </Button>

          <div className="flex flex-wrap items-center justify-center gap-6 pt-4 text-sm text-muted-foreground">
            {(Array.isArray(badges) ? badges : []).map((text: string, i: number) => {
              const Icon = badgeIcons[i] || CheckCircle2;
              return (
                <div key={i} className="flex items-center gap-1.5">
                  <Icon className="w-4 h-4 text-primary" />
                  <span>{text}</span>
                </div>
              );
            })}
          </div>
        </motion.div>
      </div>
    </section>
  );
};
