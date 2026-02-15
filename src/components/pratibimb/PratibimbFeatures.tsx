import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { Card, CardContent } from "@/components/ui/card";
import {
  School, Users, BookOpen, Brain, ClipboardCheck, BarChart3,
  GraduationCap, FileText, Bell, Shield, TrendingUp, MessageSquare,
  Target, Award, Lightbulb, HeartHandshake, AlertTriangle, Flame, Coins, MapPin
} from "lucide-react";
import { motion } from "framer-motion";
import { useTranslation } from "@/hooks/useTranslation";

const featureIcons: Record<string, any[]> = {
  principals: [BarChart3, Users, Bell, Shield],
  teachers: [BookOpen, Brain, ClipboardCheck, TrendingUp],
  parents: [FileText, Brain, MessageSquare, Target],
  students: [Brain, Lightbulb, Award, Target],
};

const personaIcons: Record<string, any> = {
  principals: School,
  teachers: GraduationCap,
  parents: HeartHandshake,
  students: Award,
};

const PrincipalMockup = () => {
  const { t } = useTranslation();
  return (
    <div className="p-4 space-y-4">
      <div>
        <div className="text-xs font-semibold text-muted-foreground mb-2">{t('pratibimb.features.mockupLabels.classPerformance')}</div>
        <div className="flex items-end gap-2 h-20">
          {[
            { label: "10-A", height: "85%", color: "bg-primary" },
            { label: "10-B", height: "72%", color: "bg-primary/70" },
            { label: "9-A", height: "60%", color: "bg-accent" },
          ].map((bar) => (
            <div key={bar.label} className="flex-1 flex flex-col h-full items-center">
              <div className="flex-1 w-full relative">
                <div className={`absolute bottom-0 left-1/2 -translate-x-1/2 w-4/5 ${bar.color} rounded-t-sm`} style={{ height: bar.height }} />
              </div>
              <span className="text-[9px] text-muted-foreground mt-1">{bar.label}</span>
            </div>
          ))}
        </div>
      </div>
      <div className="flex items-center gap-2 rounded-lg border border-destructive/20 bg-destructive/5 px-3 py-2 text-xs">
        <AlertTriangle className="w-4 h-4 text-destructive flex-shrink-0" />
        <div>
          <span className="font-semibold text-destructive">{t('pratibimb.features.mockupLabels.atRiskStudents')}</span>
          <span className="text-muted-foreground ml-1">{t('pratibimb.features.mockupLabels.interventionSuggested')}</span>
        </div>
      </div>
      <div className="flex items-center gap-2 rounded-lg bg-primary/5 border border-primary/20 px-3 py-2 text-xs">
        <Award className="w-4 h-4 text-primary" />
        <span className="font-medium">{t('pratibimb.features.mockupLabels.topPerforming')}</span>
        <span className="ml-auto text-primary font-bold">85%</span>
      </div>
    </div>
  );
};

const TeacherMockup = () => {
  const { t } = useTranslation();
  return (
    <div className="p-4 space-y-3">
      <div className="text-xs font-semibold text-muted-foreground mb-1">{t('pratibimb.features.mockupLabels.aiGradedSubmissions')}</div>
      {[
        { name: "Priya S.", grade: "A+", color: "text-primary" },
        { name: "Rahul K.", grade: "B", color: "text-accent" },
        { name: "Ananya M.", grade: "A", color: "text-primary" },
      ].map((s) => (
        <div key={s.name} className="flex items-center justify-between rounded-lg bg-muted/30 px-3 py-2 text-sm">
          <div className="flex items-center gap-2">
            <div className="w-6 h-6 rounded-full bg-primary/10 flex items-center justify-center text-[10px] font-bold text-primary">{s.name[0]}</div>
            <span className="font-medium text-xs">{s.name}</span>
          </div>
          <div className="flex items-center gap-2">
            <span className={`font-bold text-sm ${s.color}`}>{s.grade}</span>
            <span className="text-[10px] px-1.5 py-0.5 rounded bg-primary/10 text-primary font-medium">{t('pratibimb.features.mockupLabels.review')}</span>
          </div>
        </div>
      ))}
      <div className="space-y-1 pt-1">
        <div className="flex justify-between text-[10px] text-muted-foreground">
          <span>{t('pratibimb.features.mockupLabels.gradingComplete')}</span>
          <span>47/50</span>
        </div>
        <div className="w-full h-2 rounded-full bg-muted">
          <div className="h-2 rounded-full bg-primary" style={{ width: "94%" }} />
        </div>
      </div>
    </div>
  );
};

const ParentMockup = () => {
  const { t } = useTranslation();
  return (
    <div className="p-4 space-y-3">
      <div className="flex items-center justify-between">
        <div className="text-xs font-semibold">{t('pratibimb.features.mockupLabels.dailyReport')}</div>
        <span className="text-[10px] text-muted-foreground">{t('pratibimb.features.mockupLabels.today')}</span>
      </div>
      {[
        { subject: "Math", mastery: 85, color: "bg-primary" },
        { subject: "Science", mastery: 72, color: "bg-accent" },
        { subject: "English", mastery: 90, color: "bg-primary" },
      ].map((s) => (
        <div key={s.subject} className="space-y-1">
          <div className="flex justify-between text-[10px]">
            <span className="font-medium">{s.subject}</span>
            <span className="text-muted-foreground">{s.mastery}%</span>
          </div>
          <div className="w-full h-2 rounded-full bg-muted">
            <div className={`h-2 rounded-full ${s.color}`} style={{ width: `${s.mastery}%` }} />
          </div>
        </div>
      ))}
      <div className="flex items-center gap-2 rounded-lg bg-primary/5 border border-primary/20 px-3 py-2 text-xs mt-2">
        <ClipboardCheck className="w-4 h-4 text-primary" />
        <span>{t('pratibimb.features.mockupLabels.homework')} <span className="font-bold text-primary">{t('pratibimb.features.mockupLabels.homeworkCompleted')}</span></span>
      </div>
    </div>
  );
};

const StudentMockup = () => {
  const { t } = useTranslation();
  return (
    <div className="p-4 space-y-3">
      <div className="grid grid-cols-2 gap-2">
        <div className="rounded-lg bg-accent/10 border border-accent/20 p-2.5 text-center">
          <Flame className="w-5 h-5 text-accent mx-auto mb-1" />
          <div className="text-sm font-bold">{t('pratibimb.features.mockupLabels.streak')}</div>
          <div className="text-[10px] text-muted-foreground">{t('pratibimb.features.mockupLabels.keepGoing')}</div>
        </div>
        <div className="rounded-lg bg-primary/10 border border-primary/20 p-2.5 text-center">
          <Coins className="w-5 h-5 text-primary mx-auto mb-1" />
          <div className="text-sm font-bold">{t('pratibimb.features.mockupLabels.eduCoins')}</div>
          <div className="text-[10px] text-muted-foreground">{t('pratibimb.features.mockupLabels.earnedThisMonth')}</div>
        </div>
      </div>
      <div className="flex items-center gap-2 rounded-lg bg-muted/30 px-3 py-2 text-xs">
        <MapPin className="w-4 h-4 text-primary flex-shrink-0" />
        <div>
          <div className="font-medium">{t('pratibimb.features.mockupLabels.next')}</div>
          <div className="text-muted-foreground">{t('pratibimb.features.mockupLabels.quadraticEquations')}</div>
        </div>
      </div>
      <div className="flex items-center gap-3 rounded-lg bg-primary/5 border border-primary/20 px-3 py-2">
        <div className="relative w-10 h-10">
          <svg className="w-10 h-10 -rotate-90" viewBox="0 0 36 36">
            <circle cx="18" cy="18" r="15" fill="none" stroke="currentColor" className="text-muted" strokeWidth="3" />
            <circle cx="18" cy="18" r="15" fill="none" stroke="currentColor" className="text-primary" strokeWidth="3" strokeDasharray="94.25" strokeDashoffset="22.62" strokeLinecap="round" />
          </svg>
          <span className="absolute inset-0 flex items-center justify-center text-[9px] font-bold">76%</span>
        </div>
        <div className="text-xs">
          <div className="font-medium">{t('pratibimb.features.mockupLabels.overallMastery')}</div>
          <div className="text-muted-foreground">{t('pratibimb.features.mockupLabels.acrossAllSubjects')}</div>
        </div>
      </div>
    </div>
  );
};

const mockupComponents: Record<string, React.FC> = {
  principals: PrincipalMockup,
  teachers: TeacherMockup,
  parents: ParentMockup,
  students: StudentMockup,
};

const personaIds = ["principals", "teachers", "parents", "students"] as const;

export const PratibimbFeatures = () => {
  const { t } = useTranslation();

  return (
    <section className="py-20">
      <div className="container mx-auto px-4">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          className="text-center mb-12 space-y-4"
        >
          <h2 className="text-3xl md:text-4xl font-bold font-display">
            {t('pratibimb.features.title')}{" "}
            <span className="text-primary">{t('pratibimb.features.titleHighlight')}</span>
          </h2>
          <p className="text-lg text-muted-foreground max-w-2xl mx-auto">
            {t('pratibimb.features.subtitle')}
          </p>
        </motion.div>

        <Tabs defaultValue="principals" className="max-w-5xl mx-auto">
          <TabsList className="w-full justify-center mb-8 bg-muted/50">
            {personaIds.map((id) => {
              const Icon = personaIcons[id];
              const label = t(`pratibimb.features.personas.${id}.label`);
              const shortLabel = t(`pratibimb.features.personas.${id}.shortLabel`);
              return (
                <TabsTrigger key={id} value={id} className="gap-2 px-4 py-2.5">
                  <Icon className="w-4 h-4" />
                  <span className="hidden sm:inline">{label}</span>
                  <span className="sm:hidden">{shortLabel}</span>
                </TabsTrigger>
              );
            })}
          </TabsList>

          {personaIds.map((id) => {
            const MockupContent = mockupComponents[id];
            const features = t(`pratibimb.features.personas.${id}.features`);
            const mockupTitle = t(`pratibimb.features.personas.${id}.mockupTitle`);
            const icons = featureIcons[id];

            return (
              <TabsContent key={id} value={id}>
                <div className="grid md:grid-cols-5 gap-6">
                  <div className="md:col-span-3 grid grid-cols-1 sm:grid-cols-2 gap-4">
                    {(Array.isArray(features) ? features : []).map((f: any, i: number) => {
                      const FeatureIcon = icons[i] || Brain;
                      return (
                        <motion.div
                          key={i}
                          initial={{ opacity: 0, y: 15 }}
                          animate={{ opacity: 1, y: 0 }}
                          transition={{ delay: i * 0.08, duration: 0.4 }}
                        >
                          <Card className="h-full border-border/50 hover:border-primary/30 transition-colors">
                            <CardContent className="p-5 space-y-3">
                              <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center">
                                <FeatureIcon className="w-5 h-5 text-primary" />
                              </div>
                              <h3 className="font-semibold">{f.title}</h3>
                              <p className="text-sm text-muted-foreground leading-relaxed">{f.description}</p>
                            </CardContent>
                          </Card>
                        </motion.div>
                      );
                    })}
                  </div>

                  <motion.div
                    initial={{ opacity: 0, x: 20 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ duration: 0.5, delay: 0.2 }}
                    className="md:col-span-2"
                  >
                    <div className="rounded-2xl border border-border/50 bg-card/80 backdrop-blur-sm overflow-hidden sticky top-24">
                      <div className="flex items-center gap-2 px-4 py-3 border-b border-border/50 bg-muted/50">
                        <div className="flex gap-1.5">
                          <div className="w-2.5 h-2.5 rounded-full bg-destructive/60" />
                          <div className="w-2.5 h-2.5 rounded-full bg-accent/60" />
                          <div className="w-2.5 h-2.5 rounded-full bg-primary/60" />
                        </div>
                        <span className="text-xs text-muted-foreground ml-2">{mockupTitle}</span>
                      </div>
                      <MockupContent />
                    </div>
                  </motion.div>
                </div>
              </TabsContent>
            );
          })}
        </Tabs>
      </div>
    </section>
  );
};
