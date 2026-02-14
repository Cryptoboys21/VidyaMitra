import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { Card, CardContent } from "@/components/ui/card";
import {
  School, Users, BookOpen, Brain, ClipboardCheck, BarChart3,
  GraduationCap, FileText, Bell, Shield, TrendingUp, MessageSquare,
  Target, Award, Lightbulb, HeartHandshake, AlertTriangle, Flame, Coins, MapPin
} from "lucide-react";
import { motion } from "framer-motion";

const PrincipalMockup = () => (
  <div className="p-4 space-y-4">
    {/* Mini bar chart */}
    <div>
      <div className="text-xs font-semibold text-muted-foreground mb-2">Class Performance</div>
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
    {/* At-risk alert */}
    <div className="flex items-center gap-2 rounded-lg border border-destructive/20 bg-destructive/5 px-3 py-2 text-xs">
      <AlertTriangle className="w-4 h-4 text-destructive flex-shrink-0" />
      <div>
        <span className="font-semibold text-destructive">3 At-Risk Students</span>
        <span className="text-muted-foreground ml-1">— Intervention suggested</span>
      </div>
    </div>
    {/* Top class */}
    <div className="flex items-center gap-2 rounded-lg bg-primary/5 border border-primary/20 px-3 py-2 text-xs">
      <Award className="w-4 h-4 text-primary" />
      <span className="font-medium">Top Performing: Class 10-A</span>
      <span className="ml-auto text-primary font-bold">85%</span>
    </div>
  </div>
);

const TeacherMockup = () => (
  <div className="p-4 space-y-3">
    <div className="text-xs font-semibold text-muted-foreground mb-1">AI-Graded Submissions</div>
    {[
      { name: "Priya S.", subject: "Math", grade: "A+", color: "text-primary" },
      { name: "Rahul K.", subject: "Math", grade: "B", color: "text-accent" },
      { name: "Ananya M.", subject: "Math", grade: "A", color: "text-primary" },
    ].map((s) => (
      <div key={s.name} className="flex items-center justify-between rounded-lg bg-muted/30 px-3 py-2 text-sm">
        <div className="flex items-center gap-2">
          <div className="w-6 h-6 rounded-full bg-primary/10 flex items-center justify-center text-[10px] font-bold text-primary">
            {s.name[0]}
          </div>
          <span className="font-medium text-xs">{s.name}</span>
        </div>
        <div className="flex items-center gap-2">
          <span className={`font-bold text-sm ${s.color}`}>{s.grade}</span>
          <span className="text-[10px] px-1.5 py-0.5 rounded bg-primary/10 text-primary font-medium">Review</span>
        </div>
      </div>
    ))}
    {/* Progress bar */}
    <div className="space-y-1 pt-1">
      <div className="flex justify-between text-[10px] text-muted-foreground">
        <span>Grading Complete</span>
        <span>47/50</span>
      </div>
      <div className="w-full h-2 rounded-full bg-muted">
        <div className="h-2 rounded-full bg-primary" style={{ width: "94%" }} />
      </div>
    </div>
  </div>
);

const ParentMockup = () => (
  <div className="p-4 space-y-3">
    <div className="flex items-center justify-between">
      <div className="text-xs font-semibold">Arjun's Daily Report</div>
      <span className="text-[10px] text-muted-foreground">Today</span>
    </div>
    {/* Mastery bars */}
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
    {/* Homework status */}
    <div className="flex items-center gap-2 rounded-lg bg-primary/5 border border-primary/20 px-3 py-2 text-xs mt-2">
      <ClipboardCheck className="w-4 h-4 text-primary" />
      <span>Homework: <span className="font-bold text-primary">3/4 completed</span></span>
    </div>
  </div>
);

const StudentMockup = () => (
  <div className="p-4 space-y-3">
    {/* Streak + EduCoins */}
    <div className="grid grid-cols-2 gap-2">
      <div className="rounded-lg bg-accent/10 border border-accent/20 p-2.5 text-center">
        <Flame className="w-5 h-5 text-accent mx-auto mb-1" />
        <div className="text-sm font-bold">7 Day Streak</div>
        <div className="text-[10px] text-muted-foreground">Keep it going!</div>
      </div>
      <div className="rounded-lg bg-primary/10 border border-primary/20 p-2.5 text-center">
        <Coins className="w-5 h-5 text-primary mx-auto mb-1" />
        <div className="text-sm font-bold">450 EduCoins</div>
        <div className="text-[10px] text-muted-foreground">Earned this month</div>
      </div>
    </div>
    {/* Roadmap item */}
    <div className="flex items-center gap-2 rounded-lg bg-muted/30 px-3 py-2 text-xs">
      <MapPin className="w-4 h-4 text-primary flex-shrink-0" />
      <div>
        <div className="font-medium">Next: Chapter 5</div>
        <div className="text-muted-foreground">Quadratic Equations</div>
      </div>
    </div>
    {/* Mastery ring */}
    <div className="flex items-center gap-3 rounded-lg bg-primary/5 border border-primary/20 px-3 py-2">
      <div className="relative w-10 h-10">
        <svg className="w-10 h-10 -rotate-90" viewBox="0 0 36 36">
          <circle cx="18" cy="18" r="15" fill="none" stroke="currentColor" className="text-muted" strokeWidth="3" />
          <circle cx="18" cy="18" r="15" fill="none" stroke="currentColor" className="text-primary" strokeWidth="3" strokeDasharray="94.25" strokeDashoffset="22.62" strokeLinecap="round" />
        </svg>
        <span className="absolute inset-0 flex items-center justify-center text-[9px] font-bold">76%</span>
      </div>
      <div className="text-xs">
        <div className="font-medium">Overall Mastery</div>
        <div className="text-muted-foreground">Across all subjects</div>
      </div>
    </div>
  </div>
);

const mockupComponents: Record<string, React.FC> = {
  principals: PrincipalMockup,
  teachers: TeacherMockup,
  parents: ParentMockup,
  students: StudentMockup,
};

const personas = [
  {
    id: "principals",
    label: "For Principals",
    icon: School,
    features: [
      { icon: BarChart3, title: "Institute Analytics", description: "See classroom averages, homework completion rates, student engagement, and teacher activity — all in one dashboard." },
      { icon: Users, title: "Digital Classrooms", description: "Mirror your physical structure — grades, sections (10-A, 10-B), academic years. Exactly as your institute runs offline." },
      { icon: Bell, title: "Early Warning System", description: "Get alerts when students fall behind. AI flags at-risk learners before exam season, not after." },
      { icon: Shield, title: "Data-Driven Decisions", description: "Move from gut-feel to evidence-based management. See which teachers are most effective, which subjects need attention." },
    ],
    mockupTitle: "Principal Dashboard",
  },
  {
    id: "teachers",
    label: "For Teachers",
    icon: GraduationCap,
    features: [
      { icon: BookOpen, title: "AI-Powered Homework Grading", description: "Issue homework and let subject-specific AI grade each submission with detailed, constructive feedback." },
      { icon: Brain, title: "Student Learning DNA", description: "See each student's cognitive patterns, strengths, weaknesses, and optimal learning style at a glance." },
      { icon: ClipboardCheck, title: "Mastery Monitoring", description: "Track mastery test results across topics. Know exactly who needs help and on what." },
      { icon: TrendingUp, title: "Progress Tracking", description: "Visualize individual and class-level progress over time. Celebrate wins and address gaps." },
    ],
    mockupTitle: "Teacher Dashboard",
  },
  {
    id: "parents",
    label: "For Parents",
    icon: HeartHandshake,
    features: [
      { icon: FileText, title: "Daily Learning Reports", description: "Receive automated daily reports on your child's study activity, homework completion, and mastery progress." },
      { icon: Brain, title: "Learning DNA Insights", description: "Understand how your child learns — are they a visual learner? Do they struggle with speed? Get personalized insights." },
      { icon: MessageSquare, title: "Stay Connected", description: "No more waiting for PTMs. See real-time progress and communicate with teachers through the platform." },
      { icon: Target, title: "Grade Predictions", description: "AI predicts your child's expected grades based on their learning patterns. Intervene early if needed." },
    ],
    mockupTitle: "Parent Dashboard",
  },
  {
    id: "students",
    label: "For Students",
    icon: Award,
    features: [
      { icon: Brain, title: "Personal AI Tutor", description: "28 subject-specific AI tutors available 24/7. Ask questions, get explanations, practice problems — in your language." },
      { icon: Lightbulb, title: "Adaptive Learning", description: "Questions adapt to your level. Too easy? AI makes it harder. Struggling? AI breaks it down step by step." },
      { icon: Award, title: "EduCoins Rewards", description: "Earn EduCoins for studying, completing homework, and maintaining streaks. Redeem for real rewards." },
      { icon: Target, title: "Personalized Roadmaps", description: "AI creates a study roadmap tailored to your exam date, current mastery level, and learning speed." },
    ],
    mockupTitle: "Student Dashboard",
  },
];

export const PratibimbFeatures = () => {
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
            Built for Everyone in Your{" "}
            <span className="text-primary">Institute</span>
          </h2>
          <p className="text-lg text-muted-foreground max-w-2xl mx-auto">
            Every stakeholder gets exactly what they need.
          </p>
        </motion.div>

        <Tabs defaultValue="principals" className="max-w-5xl mx-auto">
          <TabsList className="w-full justify-center mb-8 bg-muted/50">
            {personas.map((p) => (
              <TabsTrigger key={p.id} value={p.id} className="gap-2 px-4 py-2.5">
                <p.icon className="w-4 h-4" />
                <span className="hidden sm:inline">{p.label}</span>
                <span className="sm:hidden">{p.label.replace("For ", "")}</span>
              </TabsTrigger>
            ))}
          </TabsList>

          {personas.map((persona) => {
            const MockupContent = mockupComponents[persona.id];
            return (
              <TabsContent key={persona.id} value={persona.id}>
                <div className="grid md:grid-cols-5 gap-6">
                  {/* Features — left 3 cols */}
                  <div className="md:col-span-3 grid grid-cols-1 sm:grid-cols-2 gap-4">
                    {persona.features.map((f, i) => (
                      <motion.div
                        key={f.title}
                        initial={{ opacity: 0, y: 15 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: i * 0.08, duration: 0.4 }}
                      >
                        <Card className="h-full border-border/50 hover:border-primary/30 transition-colors">
                          <CardContent className="p-5 space-y-3">
                            <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center">
                              <f.icon className="w-5 h-5 text-primary" />
                            </div>
                            <h3 className="font-semibold">{f.title}</h3>
                            <p className="text-sm text-muted-foreground leading-relaxed">{f.description}</p>
                          </CardContent>
                        </Card>
                      </motion.div>
                    ))}
                  </div>

                  {/* Mockup — right 2 cols */}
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
                        <span className="text-xs text-muted-foreground ml-2">{persona.mockupTitle}</span>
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
