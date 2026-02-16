import { Button } from "@/components/ui/button";
import { useNavigate } from "react-router-dom";
import { Building2, ArrowRight, Users, BookOpen, GraduationCap, Brain, CheckCircle2, Star } from "lucide-react";
import { motion } from "framer-motion";
import { useTranslation } from "@/hooks/useTranslation";

const DashboardMockup = () => {
  const { t } = useTranslation();
  
  return (
    <motion.div
      initial={{ opacity: 0, y: 30, rotateX: 10 }}
      animate={{ opacity: 1, y: 0, rotateX: 0 }}
      transition={{ duration: 0.8, delay: 0.4 }}
      className="relative mx-auto max-w-lg"
    >
      <div className="rounded-2xl border border-border/50 bg-card/80 backdrop-blur-sm shadow-2xl shadow-primary/10 overflow-hidden">
        <div className="flex items-center gap-2 px-4 py-3 border-b border-border/50 bg-muted/50">
          <div className="flex gap-1.5">
            <div className="w-3 h-3 rounded-full bg-destructive/60" />
            <div className="w-3 h-3 rounded-full bg-accent/60" />
            <div className="w-3 h-3 rounded-full bg-primary/60" />
          </div>
          <span className="text-xs text-muted-foreground ml-2">{t('pratibimb.hero.mockupTitle')}</span>
        </div>

        <div className="p-4 space-y-3">
          <div className="grid grid-cols-3 gap-2">
            {[
              { label: t('pratibimb.hero.students'), value: "342", icon: Users },
              { label: t('pratibimb.hero.classes'), value: "12", icon: BookOpen },
              { label: t('pratibimb.hero.avgScore'), value: "78%", icon: Star },
            ].map((stat) => (
              <div key={stat.label} className="rounded-lg bg-muted/50 p-2.5 text-center">
                <stat.icon className="w-4 h-4 text-primary mx-auto mb-1" />
                <div className="text-lg font-bold">{stat.value}</div>
                <div className="text-[10px] text-muted-foreground">{stat.label}</div>
              </div>
            ))}
          </div>

          <div className="space-y-2">
            {[
              { name: "Class 10-A", students: 42, homework: `92% ${t('pratibimb.hero.submitted')}`, status: "green" },
              { name: "Class 10-B", students: 38, homework: `85% ${t('pratibimb.hero.submitted')}`, status: "green" },
              { name: "Class 9-A", students: 45, homework: `67% ${t('pratibimb.hero.submitted')}`, status: "amber" },
            ].map((cls) => (
              <div key={cls.name} className="flex items-center justify-between rounded-lg bg-muted/30 px-3 py-2 text-sm">
                <div className="flex items-center gap-2">
                  <GraduationCap className="w-4 h-4 text-primary" />
                  <span className="font-medium">{cls.name}</span>
                </div>
                <div className="flex items-center gap-3 text-xs text-muted-foreground">
                  <span>{cls.students} {t('pratibimb.hero.classStudents')}</span>
                  <span className={cls.status === "green" ? "text-primary" : "text-accent"}>
                    {cls.homework}
                  </span>
                </div>
              </div>
            ))}
          </div>

          <div className="flex items-center gap-2 rounded-lg border border-primary/20 bg-primary/5 px-3 py-2 text-xs">
            <Brain className="w-4 h-4 text-primary animate-pulse" />
            <span className="text-muted-foreground">{t('pratibimb.hero.aiGrading')}</span>
            <CheckCircle2 className="w-4 h-4 text-primary ml-auto" />
          </div>
        </div>
      </div>

      <div className="absolute -inset-4 bg-primary/5 rounded-3xl blur-3xl -z-10" />
    </motion.div>
  );
};

export const PratibimbHero = () => {
  const navigate = useNavigate();
  const { t } = useTranslation();
  const stripItems = t('pratibimb.hero.stripItems');

  return (
    <section className="relative pt-28 pb-20 overflow-hidden">
      <div className="absolute inset-0 pointer-events-none">
        <div className="absolute inset-0 bg-gradient-to-b from-primary/5 via-transparent to-transparent" />
        <motion.div
          animate={{ opacity: [0.03, 0.06, 0.03] }}
          transition={{ duration: 8, repeat: Infinity }}
          className="absolute top-20 left-10 w-72 h-72 bg-primary/10 rounded-full blur-3xl"
        />
        <motion.div
          animate={{ opacity: [0.04, 0.08, 0.04] }}
          transition={{ duration: 10, repeat: Infinity, delay: 2 }}
          className="absolute bottom-20 right-10 w-96 h-96 bg-accent/10 rounded-full blur-3xl"
        />
      </div>

      <div className="container mx-auto px-4 relative">
        <div className="grid lg:grid-cols-2 gap-12 items-center">
          <motion.div
            initial={{ opacity: 0, x: -30 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.6 }}
            className="space-y-6"
          >
            <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-primary/10 text-primary text-sm font-semibold">
              <Building2 className="w-4 h-4" />
              <span>{t('pratibimb.hero.badge')}</span>
            </div>

            <h1 className="text-4xl md:text-5xl lg:text-6xl font-bold font-display leading-relaxed">
              {t('pratibimb.hero.title')}
              <span className="block text-primary mt-1">
                {t('pratibimb.hero.titleHighlight')}
              </span>
            </h1>

            <p className="text-lg text-muted-foreground max-w-xl leading-relaxed">
              {t('pratibimb.hero.subtitle')}
            </p>

            <div className="flex flex-col sm:flex-row items-start gap-3 pt-2">
              <Button size="lg" onClick={() => navigate("/auth")} className="text-lg px-8 py-6 gap-2">
                {t('pratibimb.hero.ctaPrimary')}
                <ArrowRight className="w-5 h-5" />
              </Button>
              <Button
                variant="outline"
                size="lg"
                onClick={() => document.getElementById("pratibimb-how-it-works")?.scrollIntoView({ behavior: "smooth" })}
                className="text-lg px-8 py-6"
              >
                {t('pratibimb.hero.ctaSecondary')}
              </Button>
            </div>

            <p className="text-sm text-muted-foreground">
              {t('pratibimb.hero.trustLine')}
            </p>
          </motion.div>

          <DashboardMockup />
        </div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.6 }}
          className="mt-16 flex flex-col sm:flex-row sm:flex-wrap items-start sm:items-center sm:justify-center gap-3 sm:gap-4 md:gap-6 max-w-3xl mx-auto py-6 px-6 rounded-2xl border border-border/50 bg-card/50 backdrop-blur-sm text-sm font-medium text-muted-foreground"
        >
          {(Array.isArray(stripItems) ? stripItems : []).map((item: string, i: number) => (
            <span key={item} className="flex items-center gap-2">
              {i > 0 && <span className="hidden md:inline text-border">|</span>}
              <CheckCircle2 className="w-4 h-4 text-primary" />
              {item}
            </span>
          ))}
        </motion.div>
      </div>
    </section>
  );
};
