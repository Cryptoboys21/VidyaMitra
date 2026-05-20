import { Navigation } from "@/components/landing/Navigation";
import { Footer } from "@/components/shared/Footer";
import { PageHero } from "@/components/shared/PageHero";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { CTA } from "@/components/landing/CTA";
import { motion, useInView } from "framer-motion";
import { useRef } from "react";
import {
  Camera, Calendar, GraduationCap, BarChart3, Lock, Unlock, CheckCircle2,
  ArrowRight, ArrowDown, MessageCircle, Lightbulb, Brain, Sparkles, Trophy,
  BookOpen, Globe, Languages, Dna, RefreshCw, Route, Coins, Target,
  Users, Eye, TrendingUp, School, ClipboardList, LineChart,
  Bot, Shield, Repeat, RotateCcw, X, Monitor, Smartphone, Tablet,
  FileText, Clock, Star
} from "lucide-react";
import { Link } from "react-router-dom";
import { useTranslation } from "@/hooks/useTranslation";
import SEOHead from "@/components/shared/SEOHead";

const stepIcons = [
  <Camera className="h-8 w-8" />,
  <Calendar className="h-8 w-8" />,
  <GraduationCap className="h-8 w-8" />,
  <BarChart3 className="h-8 w-8" />
];

const stepColors = [
  "from-primary to-secondary",
  "from-secondary to-accent",
  "from-accent to-success",
  "from-success to-primary"
];

const platformStats = [
  { value: "28+", label: "AI Subject Tutors" },
  { value: "All", label: "Indian Boards" },
  { value: "10+", label: "Languages" },
  { value: "Class 6", label: "to PhD Level" },
];

const sessionSteps = [
  {
    type: "student" as const,
    message: "I'm stuck on photosynthesis. What happens during the light reaction?",
    label: "Student asks a question",
  },
  {
    type: "ai" as const,
    message: "Good question! 🌱 Think about what a plant needs from sunlight. Where does the light energy go first — into the leaf, the root, or the stem?",
    label: "AI gives a hint, not the answer",
    tag: "Socratic Method",
  },
  {
    type: "student" as const,
    message: "Into the leaf? The chloroplasts maybe?",
    label: "Student tries again",
  },
  {
    type: "ai" as const,
    message: "Exactly! Chloroplasts absorb light. Now, what do chloroplasts split using that energy — CO₂ or H₂O? Here's a hint: it releases oxygen as a byproduct.",
    label: "AI gives a progressive hint",
    tag: "Progressive Hint #2",
  },
  {
    type: "student" as const,
    message: "Water! The light splits water molecules, releasing O₂!",
    label: "Student gets it right ✓",
  },
  {
    type: "ai" as const,
    message: "🎉 Perfect! Light energy splits H₂O → O₂ + H⁺ + electrons. This is called photolysis. Your mastery score for this topic is now 75%! 🔓 Next topic unlocked: Dark Reaction",
    label: "Mastery updates, next topic unlocks",
    tag: "Mastery: 75%",
  },
];

const capabilities = [
  { icon: Bot, label: "28+ AI Subject Tutors", desc: "Physics to Philosophy, Maths to Medicine" },
  { icon: BookOpen, label: "CBSE, ICSE, State Boards", desc: "Aligned to your exact syllabus" },
  { icon: Languages, label: "10+ Indian Languages", desc: "Hindi, Tamil, Marathi, Telugu & more" },
  { icon: Dna, label: "Learning DNA Analytics", desc: "AI maps your unique learning patterns" },
  { icon: RefreshCw, label: "Spaced Repetition", desc: "Science-backed retention scheduling" },
  { icon: Route, label: "Adaptive Roadmaps", desc: "AI-generated study plans for your exam" },
  { icon: Shield, label: "Mastery-Based Progression", desc: "No skipping — real understanding required" },
  { icon: Coins, label: "EduCoins Rewards", desc: "Earn coins for learning, redeem for vouchers" },
  { icon: Target, label: "UPSC & Competitive Exams", desc: "Prelims, Mains, and Interview prep" },
  { icon: BarChart3, label: "Parent Daily Reports", desc: "Full visibility into your child's learning" },
];

const studentBenefits = [
  { icon: Sparkles, text: "Learn at your own pace — AI adapts to you" },
  { icon: BookOpen, text: "Textbook-aligned: your exact chapters & topics" },
  { icon: Lightbulb, text: "Progressive hints, never direct answers" },
  { icon: Coins, text: "Earn EduCoins for every mastery milestone" },
  { icon: Route, text: "AI-generated study roadmap for your exam date" },
];

const parentBenefits = [
  { icon: Eye, text: "Daily email reports on what your child studied" },
  { icon: TrendingUp, text: "Grade predictions based on real mastery data" },
  { icon: Dna, text: "Learning DNA insights — know how your child learns" },
  { icon: Shield, text: "No shortcuts possible — real understanding tracked" },
  { icon: Brain, text: "See exactly which topics need more work" },
];

const teacherBenefits = [
  { icon: School, text: "Pratibimb: full institute management platform" },
  { icon: ClipboardList, text: "Assign homework, AI grades automatically" },
  { icon: LineChart, text: "Class-wide analytics and weak-student alerts" },
  { icon: Users, text: "Manage multiple sections and subjects" },
  { icon: Bot, text: "AI identifies struggling students before exams" },
];

/* ============================================
   RICH CSS DEVICE MOCKUP COMPONENTS
   ============================================ */

/* Step 1: Phone showing textbook upload with chapter extraction */
const PhoneMockup = () => (
  <div className="mx-auto w-28 h-48 rounded-2xl border-[3px] border-foreground/20 bg-card relative overflow-hidden shadow-lg">
    {/* Phone notch */}
    <div className="w-12 h-2 bg-foreground/15 rounded-full mx-auto mt-1.5" />
    {/* Screen content */}
    <div className="p-2.5 mt-1.5 space-y-2">
      {/* Document icon */}
      <div className="flex items-center gap-1.5 mb-1">
        <div className="w-6 h-7 rounded bg-primary/20 flex items-center justify-center">
          <FileText className="h-3.5 w-3.5 text-primary" />
        </div>
        <div className="flex-1 space-y-1">
          <div className="w-full h-1.5 bg-foreground/10 rounded" />
          <div className="w-2/3 h-1.5 bg-foreground/8 rounded" />
        </div>
      </div>
      {/* Scanning animation */}
      <motion.div
        animate={{ y: [0, 60, 0] }}
        transition={{ duration: 3, repeat: Infinity, ease: "easeInOut" }}
        className="w-full h-[2px] bg-primary/60 rounded shadow-[0_0_8px_hsl(var(--primary)/0.4)]"
      />
      {/* Extracted chapters */}
      <div className="space-y-1.5 mt-1">
        <motion.div animate={{ opacity: [0, 1] }} transition={{ delay: 0.5, duration: 0.5 }} className="flex items-center gap-1.5">
          <div className="w-3 h-3 rounded-sm bg-success/30 flex items-center justify-center">
            <CheckCircle2 className="h-2 w-2 text-success" />
          </div>
          <div className="flex-1 h-1.5 bg-primary/25 rounded" />
        </motion.div>
        <motion.div animate={{ opacity: [0, 1] }} transition={{ delay: 0.8, duration: 0.5 }} className="flex items-center gap-1.5">
          <div className="w-3 h-3 rounded-sm bg-success/30 flex items-center justify-center">
            <CheckCircle2 className="h-2 w-2 text-success" />
          </div>
          <div className="flex-1 h-1.5 bg-primary/20 rounded" />
        </motion.div>
        <motion.div animate={{ opacity: [0, 1] }} transition={{ delay: 1.1, duration: 0.5 }} className="flex items-center gap-1.5">
          <div className="w-3 h-3 rounded-sm bg-success/30 flex items-center justify-center">
            <CheckCircle2 className="h-2 w-2 text-success" />
          </div>
          <div className="flex-1 h-1.5 bg-primary/15 rounded" />
        </motion.div>
      </div>
      {/* Bottom status */}
      <div className="mt-1.5 text-center">
        <span className="text-[7px] font-bold text-success">✓ 12 Chapters Found</span>
      </div>
    </div>
  </div>
);

/* Step 2: Laptop showing AI-generated study calendar */
const TimelineMockup = () => (
  <div className="mx-auto w-full max-w-[200px]">
    {/* Laptop screen */}
    <div className="rounded-t-xl border-[3px] border-b-0 border-foreground/20 bg-card p-2.5 overflow-hidden shadow-lg">
      {/* Browser dots */}
      <div className="flex gap-1 mb-2">
        <div className="w-1.5 h-1.5 rounded-full bg-destructive/50" />
        <div className="w-1.5 h-1.5 rounded-full bg-yellow-400/50" />
        <div className="w-1.5 h-1.5 rounded-full bg-success/50" />
      </div>
      {/* Calendar header */}
      <div className="flex items-center justify-between mb-2">
        <span className="text-[7px] font-bold text-foreground/70">March 2026</span>
        <Calendar className="h-2.5 w-2.5 text-primary/60" />
      </div>
      {/* Day labels */}
      <div className="grid grid-cols-7 gap-0.5 mb-1">
        {['M','T','W','T','F','S','S'].map((d, i) => (
          <span key={i} className="text-[5px] text-muted-foreground text-center font-medium">{d}</span>
        ))}
      </div>
      {/* Calendar grid with study blocks */}
      <div className="grid grid-cols-7 gap-0.5">
        {Array.from({ length: 28 }, (_, i) => {
          const isStudy = [0, 2, 4, 7, 9, 11, 14, 16, 18, 21, 23, 25].includes(i);
          const isTest = [6, 13, 20, 27].includes(i);
          return (
            <motion.div
              key={i}
              animate={{ opacity: [0, 1] }}
              transition={{ delay: i * 0.04 + 0.3 }}
              className={`h-3 rounded-sm text-center flex items-center justify-center ${
                isTest ? 'bg-accent/40' : isStudy ? 'bg-primary/25' : 'bg-muted/40'
              }`}
            >
              <span className="text-[5px] text-foreground/50">{i + 1}</span>
            </motion.div>
          );
        })}
      </div>
      {/* Legend */}
      <div className="flex gap-2 mt-1.5 justify-center">
        <div className="flex items-center gap-0.5">
          <div className="w-2 h-2 rounded-sm bg-primary/25" />
          <span className="text-[5px] text-muted-foreground">Study</span>
        </div>
        <div className="flex items-center gap-0.5">
          <div className="w-2 h-2 rounded-sm bg-accent/40" />
          <span className="text-[5px] text-muted-foreground">Test</span>
        </div>
      </div>
    </div>
    {/* Laptop base */}
    <div className="h-2 bg-foreground/10 rounded-b-xl mx-4" />
  </div>
);

/* Step 3: Tablet showing chat + progress */
const ChatMockup = () => (
  <div className="mx-auto w-36 h-48 rounded-xl border-[3px] border-foreground/20 bg-card overflow-hidden shadow-lg relative">
    {/* Camera dot */}
    <div className="w-1.5 h-1.5 rounded-full bg-foreground/10 mx-auto mt-1" />
    <div className="p-2 mt-1 space-y-1.5">
      {/* Student message */}
      <motion.div animate={{ opacity: [0, 1] }} transition={{ delay: 0.3 }} className="flex gap-1 items-start">
        <div className="w-3 h-3 rounded-full bg-muted flex-shrink-0 mt-0.5" />
        <div className="px-2 py-1 bg-muted/70 rounded-lg rounded-bl-sm max-w-[80%]">
          <span className="text-[6px] text-foreground/80">What is photosynthesis?</span>
        </div>
      </motion.div>
      {/* AI hint */}
      <motion.div animate={{ opacity: [0, 1] }} transition={{ delay: 0.8 }} className="flex gap-1 items-start justify-end">
        <div className="px-2 py-1 bg-primary/15 border border-primary/20 rounded-lg rounded-br-sm max-w-[80%]">
          <span className="text-[6px] text-foreground/80">🌱 Think about what plants need from sunlight...</span>
        </div>
        <div className="w-3 h-3 rounded-full bg-primary/30 flex-shrink-0 mt-0.5 flex items-center justify-center">
          <Bot className="w-2 h-2 text-primary" />
        </div>
      </motion.div>
      {/* Student reply */}
      <motion.div animate={{ opacity: [0, 1] }} transition={{ delay: 1.3 }} className="flex gap-1 items-start">
        <div className="w-3 h-3 rounded-full bg-muted flex-shrink-0 mt-0.5" />
        <div className="px-2 py-1 bg-muted/70 rounded-lg rounded-bl-sm max-w-[80%]">
          <span className="text-[6px] text-foreground/80">Chloroplasts absorb light!</span>
        </div>
      </motion.div>
      {/* AI celebration */}
      <motion.div animate={{ opacity: [0, 1] }} transition={{ delay: 1.8 }} className="flex gap-1 items-start justify-end">
        <div className="px-2 py-1 bg-success/15 border border-success/20 rounded-lg rounded-br-sm max-w-[80%]">
          <span className="text-[6px] text-success font-semibold">🎉 Correct! +25 EduCoins</span>
        </div>
        <div className="w-3 h-3 rounded-full bg-primary/30 flex-shrink-0 mt-0.5 flex items-center justify-center">
          <Bot className="w-2 h-2 text-primary" />
        </div>
      </motion.div>
    </div>
    {/* Progress bar at bottom */}
    <div className="absolute bottom-0 left-0 right-0 p-2 bg-card/90 backdrop-blur-sm border-t border-border">
      <div className="flex items-center justify-between mb-0.5">
        <span className="text-[6px] font-bold text-foreground/70">Mastery</span>
        <span className="text-[6px] font-bold text-primary">75%</span>
      </div>
      <div className="w-full bg-muted rounded-full h-1.5 overflow-hidden">
        <motion.div
          animate={{ width: ["0%", "75%"] }}
          transition={{ delay: 2.2, duration: 1.2, ease: "easeOut" }}
          className="h-full bg-primary rounded-full"
        />
      </div>
    </div>
  </div>
);

/* Step 4: Laptop showing parent dashboard with bar chart */
const DashboardMockup = () => (
  <div className="mx-auto w-full max-w-[200px]">
    {/* Laptop screen */}
    <div className="rounded-t-xl border-[3px] border-b-0 border-foreground/20 bg-card p-2.5 overflow-hidden shadow-lg">
      {/* Browser dots */}
      <div className="flex gap-1 mb-2">
        <div className="w-1.5 h-1.5 rounded-full bg-destructive/50" />
        <div className="w-1.5 h-1.5 rounded-full bg-yellow-400/50" />
        <div className="w-1.5 h-1.5 rounded-full bg-success/50" />
      </div>
      {/* Dashboard header */}
      <div className="flex items-center justify-between mb-2">
        <span className="text-[7px] font-bold text-foreground/70">📊 Parent Dashboard</span>
        <div className="flex items-center gap-0.5">
          <Star className="h-2 w-2 text-accent" />
          <span className="text-[6px] font-bold text-accent">A+</span>
        </div>
      </div>
      {/* Score cards row */}
      <div className="flex gap-1 mb-2">
        <div className="flex-1 bg-success/10 rounded p-1 text-center">
          <span className="text-[8px] font-bold text-success block">87%</span>
          <span className="text-[5px] text-muted-foreground">Mastery</span>
        </div>
        <div className="flex-1 bg-primary/10 rounded p-1 text-center">
          <span className="text-[8px] font-bold text-primary block">12</span>
          <span className="text-[5px] text-muted-foreground">Topics</span>
        </div>
        <div className="flex-1 bg-accent/10 rounded p-1 text-center">
          <span className="text-[8px] font-bold text-accent block">🔥 5</span>
          <span className="text-[5px] text-muted-foreground">Streak</span>
        </div>
      </div>
      {/* Bar chart */}
      <div className="space-y-0.5">
        <span className="text-[5px] text-muted-foreground">Subject Scores</span>
        <div className="flex gap-1 items-end h-12">
          {[
            { h: 60, label: 'Math', color: 'bg-primary/40' },
            { h: 85, label: 'Sci', color: 'bg-success/50' },
            { h: 45, label: 'Eng', color: 'bg-accent/40' },
            { h: 72, label: 'Hist', color: 'bg-primary/30' },
            { h: 90, label: 'Bio', color: 'bg-success/60' },
          ].map((bar, i) => (
            <div key={i} className="flex-1 flex flex-col items-center gap-0.5">
              <motion.div
                animate={{ height: [`0%`, `${bar.h}%`] }}
                transition={{ delay: i * 0.15 + 0.5, duration: 0.6, ease: "easeOut" }}
                className={`w-full rounded-t ${bar.color}`}
              />
              <span className="text-[5px] text-muted-foreground">{bar.label}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
    {/* Laptop base */}
    <div className="h-2 bg-foreground/10 rounded-b-xl mx-4" />
  </div>
);

const deviceMockups = [
  <PhoneMockup />,
  <TimelineMockup />,
  <ChatMockup />,
  <DashboardMockup />,
];

const HowItWorks = () => {
  const { t } = useTranslation();
  const steps = (t('howItWorks.steps') as any[]).map((step, idx) => ({
    ...step,
    icon: stepIcons[idx],
    number: `0${idx + 1}`,
    color: stepColors[idx]
  }));

  const sessionRef = useRef(null);
  const sessionInView = useInView(sessionRef, { once: true, margin: "-100px" });

  return (
    <div className="min-h-screen">
      <SEOHead
        title="How It Works — The VidyaMitra Learning Loop"
        description="See how upload, Socratic tutoring, mastery testing, and parent reports come together in the VidyaMitra accountability loop."
        canonical="https://tutorai-flow.lovable.app/how-it-works"
      />
      <Navigation />
      <main className="pt-32">
        <section className="relative">
          <div className="absolute inset-0 overflow-hidden pointer-events-none">
            <div className="absolute bottom-0 left-0 w-96 h-96 bg-secondary/10 rounded-full blur-3xl" />
            <div className="absolute top-20 right-0 w-72 h-72 bg-primary/5 rounded-full blur-3xl" />
          </div>

          <div className="container mx-auto px-4 relative z-10">
            {/* Section 1: Hero + Stats */}
            <PageHero
              badge={t('howItWorks.badge')}
              badgeIcon="🚀"
              title={t('howItWorks.title')}
              titleHighlight={t('howItWorks.titleHighlight')}
              subtitle={t('howItWorks.subtitle')}
              badgeColor="bg-primary/10 text-primary"
            />

            {/* Stat bar */}
            <div className="flex flex-wrap justify-center gap-4 md:gap-8 mb-24">
              {platformStats.map((stat, i) => (
                <div
                  key={i}
                  className="flex items-center gap-2 px-5 py-3 rounded-full border bg-card/80 backdrop-blur shadow-sm"
                >
                  <span className="text-xl font-bold text-primary font-display">{stat.value}</span>
                  <span className="text-sm text-muted-foreground">{stat.label}</span>
                </div>
              ))}
            </div>

            {/* Section 2: 4-Step Journey */}
            <div className="mb-32">
              <div className="text-center mb-12">
                <h2 className="text-3xl md:text-4xl font-bold font-display">
                  Your Journey in <span className="text-primary">4 Simple Steps</span>
                </h2>
                <p className="text-muted-foreground mt-3 max-w-2xl mx-auto">
                  From uploading your textbook to watching your grades improve — here's how it works.
                </p>
              </div>

              <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-8 relative max-w-7xl mx-auto">
                <div className="hidden lg:block absolute top-24 left-[15%] right-[15%] h-0.5 bg-gradient-to-r from-primary/30 via-accent/30 to-success/30" />

                {steps.map((step, index) => (
                  <div
                    key={index}
                    className="relative"
                  >
                    <Card className="group relative p-6 hover:shadow-xl transition-all duration-500 border bg-card/90 backdrop-blur hover:-translate-y-2 h-full">
                      <div className="h-52 flex items-center justify-center mb-5 rounded-lg bg-muted/30 border border-dashed border-foreground/10 relative overflow-hidden">
                        <div className="absolute inset-0 bg-gradient-to-b from-transparent to-muted/20" />
                        <div className="relative z-10">
                          {deviceMockups[index]}
                        </div>
                      </div>

                      <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-primary/10 mb-3">
                        <span className="text-xs font-semibold text-primary font-display">Step {step.number}</span>
                      </div>

                      <h3 className="text-lg font-semibold font-display leading-snug mb-2">{step.title}</h3>
                      <p className="text-sm text-muted-foreground leading-relaxed mb-3">{step.description}</p>

                      <span className="inline-block text-xs font-semibold text-success bg-success/10 px-3 py-1 rounded-full">
                        ⚡ {step.time}
                      </span>

                      {index < steps.length - 1 && (
                        <div className="hidden lg:flex absolute -right-5 top-28 z-30">
                          <div className="p-2 rounded-full bg-card shadow-md border">
                            <ArrowRight className="h-4 w-4 text-primary" />
                          </div>
                        </div>
                      )}
                    </Card>
                  </div>
                ))}
              </div>
            </div>

            {/* Section 3: What Happens Inside a Session */}
            <div className="mb-32 max-w-3xl mx-auto">
              <div className="text-center mb-12">
                <span className="px-4 py-2 rounded-full bg-accent/10 text-accent text-sm font-semibold font-display inline-block mb-4">
                  💬 See It In Action
                </span>
                <h2 className="text-3xl md:text-4xl font-bold font-display">
                  What Happens <span className="text-primary">Inside a Session</span>
                </h2>
                <p className="text-muted-foreground mt-3 max-w-xl mx-auto">
                  Our AI tutor never gives you the answer. It guides you to discover it yourself — just like the best human teachers.
                </p>
              </div>

              <div className="space-y-4" ref={sessionRef}>
                {sessionSteps.map((step, i) => (
                  <motion.div
                    key={i}
                    initial={{ opacity: 0, y: 20 }}
                    animate={sessionInView ? { opacity: 1, y: 0 } : { opacity: 0, y: 20 }}
                    transition={{ delay: i * 0.5, duration: 0.4, ease: "easeOut" }}
                    className={`flex ${step.type === 'student' ? 'justify-start' : 'justify-end'}`}
                  >
                    <div className={`max-w-[85%] space-y-1.5`}>
                      <p className={`text-[10px] uppercase tracking-wider font-semibold ${step.type === 'student' ? 'text-muted-foreground' : 'text-primary text-right'}`}>
                        {step.type === 'student' ? '🧑‍🎓 Student' : '🤖 AI Tutor'}
                      </p>
                      <div
                        className={`p-4 rounded-2xl text-sm leading-relaxed ${
                          step.type === 'student'
                            ? 'bg-muted/70 border rounded-bl-sm'
                            : 'bg-primary/10 border border-primary/20 rounded-br-sm'
                        }`}
                      >
                        {step.message}
                      </div>
                      <div className={`flex items-center gap-2 ${step.type === 'ai' ? 'justify-end' : ''}`}>
                        <span className="text-[10px] text-muted-foreground italic">{step.label}</span>
                        {step.tag && (
                          <span className="text-[10px] font-semibold text-primary bg-primary/10 px-2 py-0.5 rounded-full">
                            {step.tag}
                          </span>
                        )}
                      </div>
                    </div>
                  </motion.div>
                ))}
              </div>

              <p className="text-center text-sm text-muted-foreground mt-8 italic">
                This is the Socratic method — the student discovers the answer, building real understanding that lasts.
              </p>
            </div>

            {/* Section 4: Learn → Test → Unlock Cycle */}
            <div className="mb-32 max-w-4xl mx-auto">
              <div className="text-center mb-12">
                <h2 className="text-3xl md:text-4xl font-bold font-display">
                  The Mastery <span className="text-primary">Learning Cycle</span>
                </h2>
                <p className="text-muted-foreground mt-3 max-w-xl mx-auto">
                  No shortcuts. No skipping. Every topic must be truly understood before moving forward.
                </p>
              </div>

              <div>
                <Card className="p-8 md:p-10 bg-card/80 backdrop-blur">
                  <div className="flex flex-col md:flex-row items-center justify-center gap-3 md:gap-0">
                    <div className="text-center space-y-3 flex-shrink-0">
                      <div className="w-16 h-16 mx-auto rounded-full bg-muted flex items-center justify-center border-2 border-muted-foreground/20">
                        <Lock className="h-7 w-7 text-muted-foreground" />
                      </div>
                      <h4 className="font-semibold text-sm">Topic Locked</h4>
                      <p className="text-xs text-muted-foreground">Complete prerequisites first</p>
                    </div>

                    <div className="hidden md:flex items-center px-3"><ArrowRight className="h-5 w-5 text-muted-foreground/50" /></div>
                    <div className="flex md:hidden py-1"><ArrowDown className="h-5 w-5 text-muted-foreground/50" /></div>

                    <div className="text-center space-y-3 flex-shrink-0">
                      <div className="w-16 h-16 mx-auto rounded-full bg-primary/10 flex items-center justify-center border-2 border-primary/30">
                        <Brain className="h-7 w-7 text-primary" />
                      </div>
                      <h4 className="font-semibold text-sm">Learn with AI</h4>
                      <p className="text-xs text-muted-foreground">Socratic hints, not answers</p>
                    </div>

                    <div className="hidden md:flex items-center px-3"><ArrowRight className="h-5 w-5 text-muted-foreground/50" /></div>
                    <div className="flex md:hidden py-1"><ArrowDown className="h-5 w-5 text-muted-foreground/50" /></div>

                    <div className="text-center space-y-3 flex-shrink-0">
                      <div className="w-16 h-16 mx-auto rounded-full bg-accent/10 flex items-center justify-center border-2 border-accent/30">
                        <CheckCircle2 className="h-7 w-7 text-accent" />
                      </div>
                      <h4 className="font-semibold text-sm">Mastery Test</h4>
                      <p className="text-xs text-muted-foreground">AI-generated, topic-specific</p>
                    </div>

                    <div className="hidden md:flex items-center px-3"><ArrowRight className="h-5 w-5 text-muted-foreground/50" /></div>
                    <div className="flex md:hidden py-1"><ArrowDown className="h-5 w-5 text-muted-foreground/50" /></div>

                    <div className="text-center space-y-3 flex-shrink-0">
                      <div className="w-16 h-16 mx-auto rounded-full bg-primary/10 flex items-center justify-center border-2 border-primary/30">
                        <Trophy className="h-7 w-7 text-primary" />
                      </div>
                      <h4 className="font-semibold text-sm">Result</h4>
                      <p className="text-xs text-muted-foreground">Score determines next step</p>
                    </div>
                  </div>

                  <div className="mt-8 grid grid-cols-1 sm:grid-cols-2 gap-4 max-w-lg mx-auto">
                    <div className="p-4 rounded-xl bg-success/10 border border-success/20 text-center space-y-2">
                      <div className="w-10 h-10 mx-auto rounded-full bg-success/20 flex items-center justify-center">
                        <Unlock className="h-5 w-5 text-success" />
                      </div>
                      <p className="text-sm font-semibold text-success">Pass (70%+)</p>
                      <p className="text-xs text-muted-foreground">Next topic unlocks automatically</p>
                    </div>
                    <div className="p-4 rounded-xl bg-destructive/10 border border-destructive/20 text-center space-y-2">
                      <div className="w-10 h-10 mx-auto rounded-full bg-destructive/20 flex items-center justify-center">
                        <RotateCcw className="h-5 w-5 text-destructive" />
                      </div>
                      <p className="text-sm font-semibold text-destructive">Below 70%</p>
                      <p className="text-xs text-muted-foreground">More practice → retry test</p>
                    </div>
                  </div>

                  <div className="mt-8 text-center">
                    <span className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full border border-primary/20 bg-primary/5 text-sm font-medium">
                      <Shield className="w-4 h-4 text-primary" />
                      No shortcuts. No skipping. Real understanding required.
                    </span>
                  </div>
                </Card>
              </div>
            </div>

            {/* Section 5: Who Benefits and How */}
            <div className="mb-32">
              <div className="text-center mb-12">
                <h2 className="text-3xl md:text-4xl font-bold font-display">
                  Built for <span className="text-primary">Everyone in Education</span>
                </h2>
                <p className="text-muted-foreground mt-3 max-w-2xl mx-auto">
                  Students learn better. Parents see everything. Teachers save hours.
                </p>
              </div>

              <div className="grid md:grid-cols-3 gap-6 max-w-6xl mx-auto">
                <div>
                  <Card className="p-6 h-full border-violet-300 dark:border-violet-700/50 bg-violet-50 dark:bg-violet-950/30">
                    <div className="flex items-center gap-3 mb-5">
                      <div className="p-2.5 rounded-lg bg-violet-100 dark:bg-violet-900/40">
                        <GraduationCap className="h-6 w-6 text-violet-600 dark:text-violet-400" />
                      </div>
                      <h3 className="text-lg font-bold font-display">For Students</h3>
                    </div>
                    <ul className="space-y-3">
                      {studentBenefits.map((b, i) => (
                        <li key={i} className="flex items-start gap-2.5">
                          <b.icon className="h-4 w-4 text-violet-600 dark:text-violet-400 mt-0.5 flex-shrink-0" />
                          <span className="text-sm text-muted-foreground">{b.text}</span>
                        </li>
                      ))}
                    </ul>
                    <Link to="/demo" className="inline-block mt-5">
                      <Button variant="outline" size="sm" className="text-violet-600 dark:text-violet-400 border-violet-300 dark:border-violet-700/50 hover:bg-violet-100 dark:hover:bg-violet-900/40">
                        Try Free Demo <ArrowRight className="ml-1 h-3 w-3" />
                      </Button>
                    </Link>
                  </Card>
                </div>

                <div>
                  <Card className="p-6 h-full border-primary/20 bg-primary/10">
                    <div className="flex items-center gap-3 mb-5">
                      <div className="p-2.5 rounded-lg bg-primary/10">
                        <Eye className="h-6 w-6 text-primary" />
                      </div>
                      <h3 className="text-lg font-bold font-display">For Parents</h3>
                    </div>
                    <ul className="space-y-3">
                      {parentBenefits.map((b, i) => (
                        <li key={i} className="flex items-start gap-2.5">
                          <b.icon className="h-4 w-4 text-primary mt-0.5 flex-shrink-0" />
                          <span className="text-sm text-muted-foreground">{b.text}</span>
                        </li>
                      ))}
                    </ul>
                    <Link to="/auth" className="inline-block mt-5">
                      <Button variant="outline" size="sm" className="text-primary border-primary/30 hover:bg-primary/10">
                        Sign Up Free <ArrowRight className="ml-1 h-3 w-3" />
                      </Button>
                    </Link>
                  </Card>
                </div>

                <div>
                  <Card className="p-6 h-full border-accent/20 bg-accent/10">
                    <div className="flex items-center gap-3 mb-5">
                      <div className="p-2.5 rounded-lg bg-accent/10">
                        <School className="h-6 w-6 text-accent" />
                      </div>
                      <h3 className="text-lg font-bold font-display">For Teachers & Schools</h3>
                    </div>
                    <ul className="space-y-3">
                      {teacherBenefits.map((b, i) => (
                        <li key={i} className="flex items-start gap-2.5">
                          <b.icon className="h-4 w-4 text-accent mt-0.5 flex-shrink-0" />
                          <span className="text-sm text-muted-foreground">{b.text}</span>
                        </li>
                      ))}
                    </ul>
                    <Link to="/pratibimb" className="inline-block mt-5">
                      <Button variant="outline" size="sm" className="text-accent border-accent/30 hover:bg-accent/10">
                        Explore Pratibimb <ArrowRight className="ml-1 h-3 w-3" />
                      </Button>
                    </Link>
                  </Card>
                </div>
              </div>
            </div>

            {/* Section 6: Platform Capabilities */}
            <div className="mb-32">
              <div className="text-center mb-12">
                <h2 className="text-3xl md:text-4xl font-bold font-display">
                  Platform <span className="text-primary">Capabilities</span>
                </h2>
                <p className="text-muted-foreground mt-3 max-w-xl mx-auto">
                  Everything you need for complete academic excellence — all in one platform.
                </p>
              </div>

              <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-4 max-w-6xl mx-auto">
                {capabilities.map((cap, i) => (
                  <div
                    key={i}
                    className="group p-4 rounded-xl border bg-card/60 hover:bg-card hover:shadow-md transition-all duration-300 text-center space-y-2"
                  >
                    <cap.icon className="h-6 w-6 mx-auto text-primary group-hover:scale-110 transition-transform" />
                    <p className="text-xs font-semibold leading-tight">{cap.label}</p>
                    <p className="text-[10px] text-muted-foreground leading-snug">{cap.desc}</p>
                  </div>
                ))}
              </div>
            </div>

            {/* Bottom CTA Card */}
            <div className="text-center mb-16">
              <Card className="inline-block p-8 bg-gradient-to-r from-primary/10 to-secondary/10 border-2 border-primary/20">
                <p className="text-2xl font-bold font-display mb-2">
                  {t('howItWorks.bottomCta')}
                </p>
                <p className="text-muted-foreground mb-4">
                  {t('howItWorks.bottomCtaDesc')}
                </p>
                <p className="text-sm text-success font-semibold mb-6">
                  {t('howItWorks.bottomCtaUrgency')}
                </p>
                <Link to="/pricing">
                  <Button size="lg" className="font-semibold hover:scale-105 transition-transform">
                    {t('pricing.buttons.viewPlans')} →
                  </Button>
                </Link>
              </Card>
            </div>
          </div>
        </section>

        <CTA />
      </main>
      <Footer />
    </div>
  );
};

export default HowItWorks;
