import { Button } from "@/components/ui/button";
import { useNavigate } from "react-router-dom";
import { Building2, ArrowRight, Users, BookOpen, GraduationCap, Brain, CheckCircle2, Star } from "lucide-react";
import { motion, useMotionValue, useTransform, animate } from "framer-motion";
import { useEffect, useRef } from "react";

const AnimatedCounter = ({ target, suffix = "+", label }: { target: number; suffix?: string; label: string }) => {
  const count = useMotionValue(0);
  const rounded = useTransform(count, (v) => `${Math.round(v).toLocaleString()}${suffix}`);
  const ref = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const controls = animate(count, target, { duration: 2, ease: "easeOut" });
    return controls.stop;
  }, [count, target]);

  return (
    <div className="text-center">
      <motion.span ref={ref} className="text-3xl md:text-4xl font-bold text-primary block">
        {rounded}
      </motion.span>
      <span className="text-sm text-muted-foreground mt-1 block">{label}</span>
    </div>
  );
};

const DashboardMockup = () => (
  <motion.div
    initial={{ opacity: 0, y: 30, rotateX: 10 }}
    animate={{ opacity: 1, y: 0, rotateX: 0 }}
    transition={{ duration: 0.8, delay: 0.4 }}
    className="relative mx-auto max-w-lg"
  >
    <div className="rounded-2xl border border-border/50 bg-card/80 backdrop-blur-sm shadow-2xl shadow-primary/10 overflow-hidden">
      {/* Title bar */}
      <div className="flex items-center gap-2 px-4 py-3 border-b border-border/50 bg-muted/50">
        <div className="flex gap-1.5">
          <div className="w-3 h-3 rounded-full bg-destructive/60" />
          <div className="w-3 h-3 rounded-full bg-accent/60" />
          <div className="w-3 h-3 rounded-full bg-primary/60" />
        </div>
        <span className="text-xs text-muted-foreground ml-2">Pratibimb — Institute Dashboard</span>
      </div>

      {/* Content */}
      <div className="p-4 space-y-3">
        {/* Stats row */}
        <div className="grid grid-cols-3 gap-2">
          {[
            { label: "Students", value: "342", icon: Users },
            { label: "Classes", value: "12", icon: BookOpen },
            { label: "Avg Score", value: "78%", icon: Star },
          ].map((stat) => (
            <div key={stat.label} className="rounded-lg bg-muted/50 p-2.5 text-center">
              <stat.icon className="w-4 h-4 text-primary mx-auto mb-1" />
              <div className="text-lg font-bold">{stat.value}</div>
              <div className="text-[10px] text-muted-foreground">{stat.label}</div>
            </div>
          ))}
        </div>

        {/* Classroom rows */}
        <div className="space-y-2">
          {[
            { name: "Class 10-A", students: 42, homework: "92% submitted", status: "green" },
            { name: "Class 10-B", students: 38, homework: "85% submitted", status: "green" },
            { name: "Class 9-A", students: 45, homework: "67% submitted", status: "amber" },
          ].map((cls) => (
            <div key={cls.name} className="flex items-center justify-between rounded-lg bg-muted/30 px-3 py-2 text-sm">
              <div className="flex items-center gap-2">
                <GraduationCap className="w-4 h-4 text-primary" />
                <span className="font-medium">{cls.name}</span>
              </div>
              <div className="flex items-center gap-3 text-xs text-muted-foreground">
                <span>{cls.students} students</span>
                <span className={cls.status === "green" ? "text-primary" : "text-accent"}>
                  {cls.homework}
                </span>
              </div>
            </div>
          ))}
        </div>

        {/* AI grading indicator */}
        <div className="flex items-center gap-2 rounded-lg border border-primary/20 bg-primary/5 px-3 py-2 text-xs">
          <Brain className="w-4 h-4 text-primary animate-pulse" />
          <span className="text-muted-foreground">AI grading 23 homework submissions...</span>
          <CheckCircle2 className="w-4 h-4 text-primary ml-auto" />
        </div>
      </div>
    </div>

    {/* Glow effect */}
    <div className="absolute -inset-4 bg-primary/5 rounded-3xl blur-3xl -z-10" />
  </motion.div>
);

export const PratibimbHero = () => {
  const navigate = useNavigate();

  return (
    <section className="relative pt-28 pb-20 overflow-hidden">
      {/* Animated gradient background */}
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
          {/* Left — Text */}
          <motion.div
            initial={{ opacity: 0, x: -30 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.6 }}
            className="space-y-6"
          >
            <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-primary/10 text-primary text-sm font-semibold">
              <Building2 className="w-4 h-4" />
              <span>प्रतिबिम्ब — Digital Twin for Institutes</span>
            </div>

            <h1 className="text-4xl md:text-5xl lg:text-6xl font-bold font-display leading-tight">
              Your Entire Institute,{" "}
              <span className="text-primary">Mirrored Digitally</span>
            </h1>

            <p className="text-lg text-muted-foreground max-w-xl leading-relaxed">
              Bring your school, college, or coaching class onto VidyaMitra.
              Create digital classrooms, assign teachers, track every student's
              Learning DNA, and let AI grade homework — all from one platform.
            </p>

            <div className="flex flex-col sm:flex-row items-start gap-3 pt-2">
              <Button size="lg" onClick={() => navigate("/auth")} className="text-lg px-8 py-6 gap-2">
                Register Your Institute
                <ArrowRight className="w-5 h-5" />
              </Button>
              <Button
                variant="outline"
                size="lg"
                onClick={() => document.getElementById("pratibimb-how-it-works")?.scrollIntoView({ behavior: "smooth" })}
                className="text-lg px-8 py-6"
              >
                See How It Works
              </Button>
            </div>

            <p className="text-sm text-muted-foreground">
              Built for Indian education • CBSE, ICSE, State Boards supported • No hardware required
            </p>
          </motion.div>

          {/* Right — Dashboard Mockup */}
          <DashboardMockup />
        </div>

        {/* Animated Counter Strip */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.6 }}
          className="mt-16 grid grid-cols-2 md:grid-cols-4 gap-6 max-w-3xl mx-auto py-8 px-6 rounded-2xl border border-border/50 bg-card/50 backdrop-blur-sm"
        >
          <AnimatedCounter target={500} label="Classrooms Digitized" />
          <AnimatedCounter target={12000} label="Students Learning" />
          <AnimatedCounter target={200} label="Teachers Onboarded" />
          <AnimatedCounter target={28} label="AI Subject Tutors" />
        </motion.div>
      </div>
    </section>
  );
};
