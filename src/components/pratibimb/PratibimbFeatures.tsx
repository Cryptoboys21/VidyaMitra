import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { Card, CardContent } from "@/components/ui/card";
import {
  School, Users, BookOpen, Brain, ClipboardCheck, BarChart3,
  GraduationCap, FileText, Bell, Shield, TrendingUp, MessageSquare,
  Target, Award, Lightbulb, HeartHandshake
} from "lucide-react";
import { motion } from "framer-motion";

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
    mockup: {
      title: "Principal Dashboard",
      stats: [
        { label: "Active Students", value: "342" },
        { label: "Avg Mastery", value: "78%" },
        { label: "At-Risk", value: "12" },
      ],
    },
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
    mockup: {
      title: "Teacher Dashboard",
      stats: [
        { label: "My Classes", value: "4" },
        { label: "Pending HW", value: "23" },
        { label: "Graded Today", value: "47" },
      ],
    },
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
    mockup: {
      title: "Parent Dashboard",
      stats: [
        { label: "Today's Study", value: "2.5h" },
        { label: "HW Done", value: "3/4" },
        { label: "Mastery", value: "82%" },
      ],
    },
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
    mockup: {
      title: "Student Dashboard",
      stats: [
        { label: "Streak", value: "7 days" },
        { label: "EduCoins", value: "450" },
        { label: "Mastery", value: "76%" },
      ],
    },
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

          {personas.map((persona) => (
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
                      <span className="text-xs text-muted-foreground ml-2">{persona.mockup.title}</span>
                    </div>
                    <div className="p-4 space-y-4">
                      <div className="grid grid-cols-3 gap-2">
                        {persona.mockup.stats.map((s) => (
                          <div key={s.label} className="rounded-lg bg-muted/50 p-3 text-center">
                            <div className="text-xl font-bold text-primary">{s.value}</div>
                            <div className="text-[10px] text-muted-foreground mt-0.5">{s.label}</div>
                          </div>
                        ))}
                      </div>
                      {/* Activity feed mockup */}
                      <div className="space-y-2">
                        {[1, 2, 3].map((i) => (
                          <div key={i} className="flex items-center gap-3 py-2">
                            <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center">
                              <persona.icon className="w-4 h-4 text-primary" />
                            </div>
                            <div className="flex-1 space-y-1">
                              <div className="h-3 bg-muted rounded w-3/4" />
                              <div className="h-2 bg-muted/50 rounded w-1/2" />
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                </motion.div>
              </div>
            </TabsContent>
          ))}
        </Tabs>
      </div>
    </section>
  );
};
