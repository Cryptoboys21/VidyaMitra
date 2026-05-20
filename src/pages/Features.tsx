import { Navigation } from "@/components/landing/Navigation";
import { Footer } from "@/components/shared/Footer";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { CTA } from "@/components/landing/CTA";
import { 
  Lock, Lightbulb, GraduationCap, BarChart3, Globe, Check, X,
  Brain, Clock, Mic, Coins, Video, Target, Map, FileText, 
  TrendingUp, School, BookOpen, Users, Shield, Zap, MessageSquare, Star,
  ChevronRight, Sparkles, ArrowRight
} from "lucide-react";
import { Link } from "react-router-dom";
import { useTranslation } from "@/hooks/useTranslation";
import { motion } from "framer-motion";
import { useRef } from "react";
import { Progress } from "@/components/ui/progress";
import SEOHead from "@/components/shared/SEOHead";

// Stats for the hero section
const heroStats = [
  { value: "28+", label: "AI Tutors" },
  { value: "35+", label: "Boards Supported" },
  { value: "10+", label: "Languages" },
  { value: "92%", label: "Score Improvement" },
];

// Extended capabilities data
const extendedCapabilities = [
  { icon: Brain, title: "Learning DNA", desc: "AI builds a unique learning profile for each student", color: "text-purple-500", bg: "bg-purple-500/10" },
  { icon: Clock, title: "Spaced Repetition", desc: "Smart review scheduling based on forgetting curves", color: "text-blue-500", bg: "bg-blue-500/10" },
  { icon: Mic, title: "Voice Tutoring", desc: "Talk to your AI tutor — supports 10+ languages", color: "text-emerald-500", bg: "bg-emerald-500/10" },
  { icon: Coins, title: "EduCoins Rewards", desc: "Earn coins for learning, redeem for real rewards", color: "text-amber-500", bg: "bg-amber-500/10" },
  { icon: Video, title: "Mock Interviews", desc: "Practice UPSC & competitive exam interviews with AI", color: "text-rose-500", bg: "bg-rose-500/10" },
  { icon: Target, title: "Mastery Tests", desc: "Prove understanding before moving to next topic", color: "text-indigo-500", bg: "bg-indigo-500/10" },
  { icon: Map, title: "Adaptive Roadmap", desc: "AI creates personalized study plans just for you", color: "text-teal-500", bg: "bg-teal-500/10" },
  { icon: FileText, title: "Practice Tests", desc: "Auto-generated tests from your textbook content", color: "text-orange-500", bg: "bg-orange-500/10" },
  { icon: TrendingUp, title: "Grade Predictions", desc: "AI predicts exam performance based on progress", color: "text-cyan-500", bg: "bg-cyan-500/10" },
  { icon: School, title: "Multi-Board Support", desc: "35+ boards — State, CBSE, ICSE, IB, IGCSE & more", color: "text-pink-500", bg: "bg-pink-500/10" },
];

// Subject tutor icons grid
const subjectTutors = [
  { name: "Math", color: "bg-blue-500" },
  { name: "Physics", color: "bg-indigo-500" },
  { name: "Chemistry", color: "bg-emerald-500" },
  { name: "Biology", color: "bg-green-500" },
  { name: "English", color: "bg-amber-500" },
  { name: "History", color: "bg-orange-500" },
  { name: "Geography", color: "bg-teal-500" },
  { name: "Economics", color: "bg-purple-500" },
  { name: "Hindi", color: "bg-rose-500" },
  { name: "CS", color: "bg-cyan-500" },
  { name: "Polity", color: "bg-pink-500" },
  { name: "Science", color: "bg-lime-500" },
];

// Use cases data
const useCases = [
  {
    icon: BookOpen,
    title: "For Students",
    accent: "border-purple-500/30 bg-purple-500/5",
    iconBg: "bg-purple-500/10",
    iconColor: "text-purple-500",
    points: [
      "Upload your textbook & learn chapter-by-chapter",
      "Get hints, not answers — build real understanding",
      "Earn EduCoins for every milestone you hit",
      "Practice with AI-generated tests from your syllabus",
    ],
  },
  {
    icon: Users,
    title: "For Parents",
    accent: "border-primary/30 bg-primary/5",
    iconBg: "bg-primary/10",
    iconColor: "text-primary",
    points: [
      "Daily reports on what your child studied today",
      "Track mastery progress across every subject",
      "Grade predictions before exams even happen",
      "Know exactly where your child needs help",
    ],
  },
  {
    icon: GraduationCap,
    title: "For Teachers & Institutes",
    accent: "border-emerald-500/30 bg-emerald-500/5",
    iconBg: "bg-emerald-500/10",
    iconColor: "text-emerald-500",
    points: [
      "Pratibimb — your AI digital twin teaches your way",
      "Assign & auto-grade homework effortlessly",
      "Class-wide analytics and performance insights",
      "Multi-classroom management in one dashboard",
    ],
  },
];

const Features = () => {
  const { t } = useTranslation();
  const featuresData = t('features.cards') as any[];
  const featureIcons = [Lock, Lightbulb, GraduationCap, BarChart3, Globe];

  return (
    <div className="min-h-screen bg-background">
      <SEOHead
        title="Features — AI Tutors, Learning DNA & Drishti Scanner"
        description="Explore VidyaMitra's AI tutors, Learning DNA personalization, voice mode, Drishti notebook scanner, EduCoins rewards, and parent accountability."
        canonical="https://tutorai-flow.lovable.app/features"
      />
      <Navigation />
      <main className="pt-24 pb-16">

        {/* ===== SECTION 1: ENHANCED HERO ===== */}
        <section className="py-16 md:py-20">
          <div className="container mx-auto px-4 max-w-6xl">
            <div className="text-center space-y-6 mb-12">
              <span className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-primary/10 text-primary text-sm font-semibold animate-fade-in">
                <Sparkles className="h-4 w-4" /> {t('features.badge')}
              </span>
              <h1 className="text-4xl md:text-5xl lg:text-6xl font-bold text-foreground animate-fade-in" style={{ animationDelay: '0.1s' }}>
                {t('features.title')}{" "}
                <span className="bg-gradient-to-r from-primary to-purple-500 bg-clip-text text-transparent">
                  {t('features.titleHighlight')}
                </span>
              </h1>
              <p className="text-lg text-muted-foreground max-w-2xl mx-auto animate-fade-in" style={{ animationDelay: '0.2s' }}>
                {t('features.subtitle')}
              </p>

              {/* Stats Bar */}
              <div className="flex flex-wrap justify-center gap-6 md:gap-10 pt-6 animate-fade-in" style={{ animationDelay: '0.3s' }}>
                {heroStats.map((stat, i) => (
                  <div key={i} className="text-center">
                    <div className="text-2xl md:text-3xl font-bold text-primary">{stat.value}</div>
                    <div className="text-xs text-muted-foreground mt-1">{stat.label}</div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* ===== SECTION 2: CORE FEATURES — VISUAL SHOWCASE ===== */}
        <section className="py-12 md:py-20 bg-muted/30">
          <div className="container mx-auto px-4 max-w-6xl">
            <h2 className="text-3xl md:text-4xl font-bold text-center mb-16 animate-fade-in">
              What Makes Us <span className="text-primary">Different</span>
            </h2>

            <div className="space-y-20 md:space-y-28">
              {/* Feature 1: Progressive Topic Unlocking */}
              <div className="flex flex-col md:flex-row items-center gap-8 md:gap-12 animate-fade-in" style={{ animationDelay: '0.1s' }}>
                {/* Illustration */}
                <div className="w-full md:w-1/2">
                  <div className="bg-background rounded-2xl border border-border p-6 shadow-sm">
                    <div className="text-xs text-muted-foreground mb-3 font-medium">Chapter 3: Quadratic Equations</div>
                    <div className="space-y-3">
                      {["Basics of Quadratics", "Factoring Methods", "Quadratic Formula", "Word Problems"].map((topic, i) => (
                        <div key={i} className="flex items-center gap-3">
                          <div className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold ${
                            i < 2 ? 'bg-emerald-500/20 text-emerald-600' : i === 2 ? 'bg-primary/20 text-primary' : 'bg-muted text-muted-foreground'
                          }`}>
                            {i < 2 ? <Check className="h-4 w-4" /> : i === 2 ? <Zap className="h-4 w-4" /> : <Lock className="h-3 w-3" />}
                          </div>
                          <div className="flex-1">
                            <div className={`text-sm font-medium ${i > 2 ? 'text-muted-foreground' : 'text-foreground'}`}>{topic}</div>
                            {i < 2 && <Progress value={100} className="h-1.5 mt-1" />}
                            {i === 2 && <Progress value={45} className="h-1.5 mt-1" />}
                          </div>
                          {i < 2 && <span className="text-xs text-emerald-600 font-medium">Mastered</span>}
                          {i === 2 && <span className="text-xs text-primary font-medium">In Progress</span>}
                          {i > 2 && <span className="text-xs text-muted-foreground">Locked</span>}
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
                {/* Text */}
                <div className="w-full md:w-1/2 space-y-4">
                  <div className="w-12 h-12 rounded-xl bg-primary/10 flex items-center justify-center">
                    <Lock className="h-6 w-6 text-primary" />
                  </div>
                  <h3 className="text-2xl font-bold text-foreground">
                    {featuresData?.[0]?.title || "Progressive Topic Unlocking"}
                  </h3>
                  <p className="text-muted-foreground leading-relaxed">
                    {featuresData?.[0]?.solution || "Students must master each topic before moving to the next. No skipping ahead — just like a real classroom."}
                  </p>
                  <p className="text-sm text-emerald-600 bg-emerald-500/10 px-3 py-1.5 rounded-full inline-block font-medium">
                    {featuresData?.[0]?.benefit || "Builds genuine understanding"}
                  </p>
                </div>
              </div>

              {/* Feature 2: Hint System (reversed layout) */}
              <div className="flex flex-col md:flex-row-reverse items-center gap-8 md:gap-12 animate-fade-in" style={{ animationDelay: '0.15s' }}>
                {/* Illustration — Chat mockup */}
                <div className="w-full md:w-1/2">
                  <div className="bg-background rounded-2xl border border-border p-5 shadow-sm space-y-3">
                    <div className="text-xs text-muted-foreground mb-2 font-medium">AI Tutor Session</div>
                    {[
                      { role: "student", text: "What is photosynthesis?" },
                      { role: "tutor", text: "🤔 Think about what plants need to grow. What do they absorb from sunlight?" },
                      { role: "student", text: "Light energy?" },
                      { role: "tutor", text: "Yes! Now, what do they combine it with? Hint: You breathe this out..." },
                      { role: "student", text: "CO₂ and water! They make glucose!" },
                      { role: "tutor", text: "🎉 Exactly! You figured it out yourself!" },
                    ].map((msg, i) => (
                      <div key={i} className={`flex ${msg.role === 'student' ? 'justify-end' : 'justify-start'}`}>
                        <div className={`max-w-[80%] px-3 py-2 rounded-xl text-xs ${
                          msg.role === 'student'
                            ? 'bg-primary text-primary-foreground'
                            : 'bg-muted text-foreground'
                        }`}>
                          {msg.text}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
                {/* Text */}
                <div className="w-full md:w-1/2 space-y-4">
                  <div className="w-12 h-12 rounded-xl bg-amber-500/10 flex items-center justify-center">
                    <Lightbulb className="h-6 w-6 text-amber-500" />
                  </div>
                  <h3 className="text-2xl font-bold text-foreground">
                    {featuresData?.[1]?.title || "Hints, Not Answers"}
                  </h3>
                  <p className="text-muted-foreground leading-relaxed">
                    {featuresData?.[1]?.solution || "Our AI never gives direct answers. It uses the Socratic method — guiding students with progressive hints until they solve it themselves."}
                  </p>
                  <p className="text-sm text-amber-600 bg-amber-500/10 px-3 py-1.5 rounded-full inline-block font-medium">
                    {featuresData?.[1]?.benefit || "Develops critical thinking"}
                  </p>
                </div>
              </div>

              {/* Feature 3: Subject-Specific AI Tutors */}
              <div className="flex flex-col md:flex-row items-center gap-8 md:gap-12 animate-fade-in" style={{ animationDelay: '0.2s' }}>
                {/* Illustration — Subject grid */}
                <div className="w-full md:w-1/2">
                  <div className="bg-background rounded-2xl border border-border p-6 shadow-sm">
                    <div className="text-xs text-muted-foreground mb-4 font-medium">28+ Subject-Specific Tutors</div>
                    <div className="grid grid-cols-4 gap-3">
                      {subjectTutors.map((s, i) => (
                        <div key={i} className="flex flex-col items-center gap-1.5">
                          <div className={`w-10 h-10 rounded-xl ${s.color} flex items-center justify-center`}>
                            <BookOpen className="h-4 w-4 text-white" />
                          </div>
                          <span className="text-[10px] text-muted-foreground font-medium">{s.name}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
                {/* Text */}
                <div className="w-full md:w-1/2 space-y-4">
                  <div className="w-12 h-12 rounded-xl bg-indigo-500/10 flex items-center justify-center">
                    <GraduationCap className="h-6 w-6 text-indigo-500" />
                  </div>
                  <h3 className="text-2xl font-bold text-foreground">
                    {featuresData?.[2]?.title || "Subject-Specific AI Tutors"}
                  </h3>
                  <p className="text-muted-foreground leading-relaxed">
                    {featuresData?.[2]?.solution || "Each subject has a dedicated AI tutor trained specifically for that domain — not a generic chatbot."}
                  </p>
                  <p className="text-sm text-indigo-600 bg-indigo-500/10 px-3 py-1.5 rounded-full inline-block font-medium">
                    {featuresData?.[2]?.benefit || "Deep subject expertise"}
                  </p>
                </div>
              </div>

              {/* Feature 4: Daily Parent Dashboard (reversed) */}
              <div className="flex flex-col md:flex-row-reverse items-center gap-8 md:gap-12 animate-fade-in" style={{ animationDelay: '0.25s' }}>
                {/* Illustration — Dashboard mockup */}
                <div className="w-full md:w-1/2">
                  <div className="bg-background rounded-2xl border border-border p-6 shadow-sm">
                    <div className="text-xs text-muted-foreground mb-3 font-medium">Daily Parent Report — Today</div>
                    <div className="grid grid-cols-3 gap-3 mb-4">
                      {[
                        { label: "Study Time", value: "2h 15m", icon: Clock },
                        { label: "Topics Done", value: "4", icon: Check },
                        { label: "Avg Score", value: "87%", icon: TrendingUp },
                      ].map((stat, i) => (
                        <div key={i} className="text-center p-3 rounded-xl bg-muted/50">
                          <stat.icon className="h-4 w-4 mx-auto text-primary mb-1" />
                          <div className="text-lg font-bold text-foreground">{stat.value}</div>
                          <div className="text-[10px] text-muted-foreground">{stat.label}</div>
                        </div>
                      ))}
                    </div>
                    <div className="space-y-2">
                      <div className="flex justify-between items-center text-xs">
                        <span className="text-muted-foreground">Math — Quadratic Equations</span>
                        <span className="text-emerald-600 font-medium">Mastered ✓</span>
                      </div>
                      <div className="flex justify-between items-center text-xs">
                        <span className="text-muted-foreground">Physics — Newton's Laws</span>
                        <span className="text-primary font-medium">In Progress</span>
                      </div>
                    </div>
                  </div>
                </div>
                {/* Text */}
                <div className="w-full md:w-1/2 space-y-4">
                  <div className="w-12 h-12 rounded-xl bg-emerald-500/10 flex items-center justify-center">
                    <BarChart3 className="h-6 w-6 text-emerald-500" />
                  </div>
                  <h3 className="text-2xl font-bold text-foreground">
                    {featuresData?.[3]?.title || "Daily Parent Dashboard"}
                  </h3>
                  <p className="text-muted-foreground leading-relaxed">
                    {featuresData?.[3]?.solution || "Parents get daily reports showing exactly what their child studied, how long, and what they scored."}
                  </p>
                  <p className="text-sm text-emerald-600 bg-emerald-500/10 px-3 py-1.5 rounded-full inline-block font-medium">
                    {featuresData?.[3]?.benefit || "Complete transparency"}
                  </p>
                </div>
              </div>

              {/* Feature 5: Global & Affordable */}
              <div className="flex flex-col md:flex-row items-center gap-8 md:gap-12 animate-fade-in" style={{ animationDelay: '0.3s' }}>
                {/* Illustration — Pricing badges */}
                <div className="w-full md:w-1/2">
                  <div className="bg-background rounded-2xl border border-border p-6 shadow-sm">
                    <div className="text-xs text-muted-foreground mb-4 font-medium">Available Worldwide</div>
                    <div className="grid grid-cols-2 gap-3 mb-4">
                      {[
                        { flag: "🇮🇳", country: "India", price: "₹49/mo" },
                        { flag: "🇺🇸", country: "USA", price: "$2/mo" },
                        { flag: "🇬🇧", country: "UK", price: "£1.5/mo" },
                        { flag: "🇦🇪", country: "UAE", price: "AED 7/mo" },
                      ].map((loc, i) => (
                        <div key={i} className="flex items-center gap-3 p-3 rounded-xl bg-muted/50">
                          <span className="text-2xl">{loc.flag}</span>
                          <div>
                            <div className="text-sm font-medium text-foreground">{loc.country}</div>
                            <div className="text-xs text-primary font-semibold">{loc.price}</div>
                          </div>
                        </div>
                      ))}
                    </div>
                    <div className="text-center text-xs text-muted-foreground">
                      Supports 10+ languages including Hindi, Tamil, Marathi, Telugu & more
                    </div>
                  </div>
                </div>
                {/* Text */}
                <div className="w-full md:w-1/2 space-y-4">
                  <div className="w-12 h-12 rounded-xl bg-blue-500/10 flex items-center justify-center">
                    <Globe className="h-6 w-6 text-blue-500" />
                  </div>
                  <h3 className="text-2xl font-bold text-foreground">
                    {featuresData?.[4]?.title || "Global & Affordable"}
                  </h3>
                  <p className="text-muted-foreground leading-relaxed">
                    {featuresData?.[4]?.solution || "Quality AI tutoring shouldn't cost a fortune. We're 10x cheaper than alternatives and support students worldwide."}
                  </p>
                  <p className="text-sm text-blue-600 bg-blue-500/10 px-3 py-1.5 rounded-full inline-block font-medium">
                    {featuresData?.[4]?.benefit || "Accessible to everyone"}
                  </p>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* ===== SECTION 3: EXTENDED CAPABILITIES ===== */}
        <section className="py-16 md:py-24">
          <div className="container mx-auto px-4 max-w-6xl">
            <div className="text-center mb-14 animate-fade-in">
              <h2 className="text-3xl md:text-4xl font-bold">
                Everything You Need to <span className="text-primary">Excel</span>
              </h2>
              <p className="text-muted-foreground mt-3 max-w-xl mx-auto">
                Beyond core tutoring, our platform offers a complete ecosystem for academic success.
              </p>
            </div>

            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-4">
              {extendedCapabilities.map((cap, i) => (
                <Card
                  key={i}
                  className="p-4 hover:shadow-md transition-all duration-300 hover:-translate-y-1 group animate-fade-in"
                  style={{ animationDelay: `${0.05 * i}s` }}
                >
                  <div className={`w-10 h-10 rounded-xl ${cap.bg} flex items-center justify-center mb-3 group-hover:scale-110 transition-transform`}>
                    <cap.icon className={`h-5 w-5 ${cap.color}`} />
                  </div>
                  <h4 className="text-sm font-semibold text-foreground mb-1">{cap.title}</h4>
                  <p className="text-xs text-muted-foreground leading-relaxed">{cap.desc}</p>
                </Card>
              ))}
            </div>
          </div>
        </section>

        {/* ===== SECTION 4: USE CASES ===== */}
        <section className="py-16 md:py-24 bg-muted/30">
          <div className="container mx-auto px-4 max-w-6xl">
            <div className="text-center mb-14 animate-fade-in">
              <h2 className="text-3xl md:text-4xl font-bold">
                Built for <span className="text-primary">Everyone</span>
              </h2>
              <p className="text-muted-foreground mt-3 max-w-xl mx-auto">
                Whether you're a student, parent, or educator — VidyaMitra adapts to your needs.
              </p>
            </div>

            <div className="grid md:grid-cols-3 gap-6">
              {useCases.map((uc, i) => (
                <Card
                  key={i}
                  className={`p-6 border ${uc.accent} animate-fade-in`}
                  style={{ animationDelay: `${0.1 * i}s` }}
                >
                  <div className={`w-12 h-12 rounded-xl ${uc.iconBg} flex items-center justify-center mb-4`}>
                    <uc.icon className={`h-6 w-6 ${uc.iconColor}`} />
                  </div>
                  <h3 className="text-xl font-bold text-foreground mb-4">{uc.title}</h3>
                  <ul className="space-y-3">
                    {uc.points.map((point, j) => (
                      <li key={j} className="flex items-start gap-2 text-sm text-muted-foreground">
                        <ChevronRight className="h-4 w-4 text-primary mt-0.5 flex-shrink-0" />
                        <span>{point}</span>
                      </li>
                    ))}
                  </ul>
                </Card>
              ))}
            </div>
          </div>
        </section>

        {/* ===== SECTION 5: COMPARISON ===== */}
        <section className="py-16 md:py-24">
          <div className="container mx-auto px-4 max-w-6xl">
            <h2 className="text-2xl md:text-3xl font-bold text-center mb-10 animate-fade-in">
              {t('comparison.title')} <span className="text-primary">{t('comparison.titleHighlight')}</span>
            </h2>
            
            <div className="grid md:grid-cols-2 gap-6 mb-14">
              {/* Other Tools */}
              <Card variant="outline" className="p-6 border-destructive/20 animate-fade-in" style={{ animationDelay: '0.1s' }}>
                <div className="flex items-center gap-3 mb-4">
                  <div className="w-8 h-8 rounded-full bg-destructive/10 flex items-center justify-center">
                    <X className="h-4 w-4 text-destructive" />
                  </div>
                  <h3 className="font-semibold">{t('comparison.chatgptTitle')}</h3>
                </div>
                <ul className="space-y-2">
                  {(t('comparison.chatgptResults') as string[]).map((result: string, idx: number) => (
                    <li key={idx} className="flex items-start gap-2 text-sm text-muted-foreground">
                      <X className="h-4 w-4 text-destructive mt-0.5 flex-shrink-0" />
                      <span>{result}</span>
                    </li>
                  ))}
                </ul>
              </Card>

              {/* VidyaMitra */}
              <Card variant="default" className="p-6 border-emerald-500/20 bg-emerald-500/5 animate-fade-in" style={{ animationDelay: '0.15s' }}>
                <div className="flex items-center gap-3 mb-4">
                  <div className="w-8 h-8 rounded-full bg-emerald-500/10 flex items-center justify-center">
                    <Check className="h-4 w-4 text-emerald-600" />
                  </div>
                  <h3 className="font-semibold">{t('comparison.learnaiTitle')}</h3>
                </div>
                <ul className="space-y-2">
                  {(t('comparison.learnaiResults') as string[]).map((result: string, idx: number) => (
                    <li key={idx} className="flex items-start gap-2 text-sm">
                      <Check className="h-4 w-4 text-emerald-600 mt-0.5 flex-shrink-0" />
                      <span>{result}</span>
                    </li>
                  ))}
                </ul>
              </Card>
            </div>

            {/* Comparison Table */}
            <Card variant="default" className="overflow-hidden mb-16 animate-fade-in" style={{ animationDelay: '0.2s' }}>
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead className="bg-muted/50">
                    <tr>
                      <th className="text-left p-4 font-medium">Feature</th>
                      <th className="text-center p-4 font-medium text-primary">VidyaMitra</th>
                      <th className="text-center p-4 font-medium text-muted-foreground">ChatGPT</th>
                      <th className="text-center p-4 font-medium text-muted-foreground">Others</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border">
                    {[
                      { feature: "Teaches from YOUR textbook", us: true, chatgpt: false, others: false },
                      { feature: "Never gives direct answers", us: true, chatgpt: false, others: "—" },
                      { feature: "Progressive topic unlocking", us: true, chatgpt: false, others: false },
                      { feature: "Daily parent updates", us: true, chatgpt: false, others: "Limited" },
                      { feature: "Learning DNA profiling", us: true, chatgpt: false, others: false },
                      { feature: "Spaced repetition", us: true, chatgpt: false, others: "Limited" },
                      { feature: "EduCoins rewards", us: true, chatgpt: false, others: false },
                      { feature: "Price/month", us: "₹49-199", chatgpt: "$20", others: "₹1,500+" },
                    ].map((row, idx) => (
                      <tr key={idx} className={idx % 2 === 1 ? "bg-muted/20" : ""}>
                        <td className="p-4">{row.feature}</td>
                        <td className="text-center p-4">
                          {typeof row.us === "boolean" ? (
                            row.us ? <Check className="h-4 w-4 text-emerald-600 mx-auto" /> : <X className="h-4 w-4 text-destructive mx-auto" />
                          ) : (
                            <span className="text-emerald-600 font-medium">{row.us}</span>
                          )}
                        </td>
                        <td className="text-center p-4">
                          {typeof row.chatgpt === "boolean" ? (
                            row.chatgpt ? <Check className="h-4 w-4 text-emerald-600 mx-auto" /> : <X className="h-4 w-4 text-muted-foreground mx-auto" />
                          ) : (
                            <span className="text-muted-foreground">{row.chatgpt}</span>
                          )}
                        </td>
                        <td className="text-center p-4">
                          {typeof row.others === "boolean" ? (
                            row.others ? <Check className="h-4 w-4 text-emerald-600 mx-auto" /> : <X className="h-4 w-4 text-muted-foreground mx-auto" />
                          ) : (
                            <span className="text-muted-foreground">{row.others}</span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </Card>

            {/* CTA */}
            <div className="text-center animate-fade-in" style={{ animationDelay: '0.25s' }}>
              <Link to="/how-it-works">
                <Button size="lg" className="gap-2">
                  See How It Works <ArrowRight className="h-4 w-4" />
                </Button>
              </Link>
            </div>
          </div>
        </section>

        <CTA />
      </main>
      <Footer />
    </div>
  );
};

export default Features;
