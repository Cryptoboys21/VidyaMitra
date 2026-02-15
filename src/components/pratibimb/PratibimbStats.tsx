import { motion } from "framer-motion";
import { Brain, Globe, FileCheck, Bell } from "lucide-react";
import { useTranslation } from "@/hooks/useTranslation";

const icons = [Brain, Globe, FileCheck, Bell];

const boards = [
  "CBSE", "ICSE", "IB", "IGCSE",
  "Maharashtra", "Karnataka", "Tamil Nadu", "Kerala",
  "Andhra Pradesh", "Telangana", "Gujarat", "Rajasthan",
  "UP Board", "Bihar", "West Bengal", "MP Board",
  "UPSC", "JEE", "NEET",
];

export const PratibimbStats = () => {
  const { t } = useTranslation();
  const capabilities = t('pratibimb.stats.capabilities');

  return (
    <section className="py-16 border-y border-border/50 bg-muted/20">
      <div className="container mx-auto px-4">
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {(Array.isArray(capabilities) ? capabilities : []).map((cap: any, i: number) => {
            const Icon = icons[i] || Brain;
            return (
              <motion.div
                key={i}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: i * 0.1, duration: 0.5 }}
                className="text-center space-y-3 p-6"
              >
                <Icon className="w-8 h-8 mx-auto text-primary" />
                <span className="text-lg font-bold block">{cap.label}</span>
                <span className="text-sm text-muted-foreground block">{cap.description}</span>
              </motion.div>
            );
          })}
        </div>

        <div className="mt-12 flex flex-wrap items-center justify-center gap-3">
          <span className="text-sm text-muted-foreground mr-2">{t('pratibimb.stats.supports')}</span>
          {boards.map((board) => (
            <span
              key={board}
              className="px-3 py-1.5 rounded-full text-xs font-medium bg-primary/10 text-primary border border-primary/20"
            >
              {board}
            </span>
          ))}
        </div>
      </div>
    </section>
  );
};
