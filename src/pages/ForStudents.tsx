import { Navigation } from "@/components/landing/Navigation";
import { Footer } from "@/components/shared/Footer";
import SEOHead from "@/components/shared/SEOHead";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { useNavigate } from "react-router-dom";
import {
  GraduationCap,
  Lock,
  Lightbulb,
  Dna,
  BookOpen,
  Route,
  Coins,
  Brain,
  CheckCircle2,
  XCircle,
  ArrowRight,
} from "lucide-react";

const painPoints = [
  {
    question: "Watched 100 YouTube videos but still failed the exam?",
    answer: "Because watching ≠ learning. VidyaMitra forces you to prove understanding before moving on.",
  },
  {
    question: "ChatGPT gives you answers, but you learn nothing?",
    answer: "Our Socratic hint system gives you 3 progressive hints — never the answer. You build the skill yourself.",
  },
  {
    question: "No idea which topics you're actually weak in?",
    answer: "Learning DNA tracks 127 behavioral patterns to pinpoint exactly where you struggle — and adapts in real-time.",
  },
];

const features = [
  {
    icon: Lock,
    title: "Mastery-Gated Progression",
    description: "Topics stay locked until you prove understanding with a mastery test. No skipping, no shortcuts — real learning.",
    mockup: (
      <div className="mt-4 rounded-lg border border-border bg-muted/50 p-4 space-y-2 text-sm">
        <div className="flex items-center gap-2 text-green-500">
          <CheckCircle2 className="w-4 h-4" />
          <span className="line-through opacity-60">Ch 1: Number Systems</span>
          <span className="text-xs bg-green-500/10 text-green-500 px-2 py-0.5 rounded-full">Mastered</span>
        </div>
        <div className="flex items-center gap-2 text-primary font-medium">
          <Brain className="w-4 h-4" />
          <span>Ch 2: Polynomials</span>
          <span className="text-xs bg-primary/10 text-primary px-2 py-0.5 rounded-full">In Progress</span>
        </div>
        <div className="flex items-center gap-2 text-muted-foreground">
          <Lock className="w-4 h-4" />
          <span>Ch 3: Coordinate Geometry</span>
          <span className="text-xs bg-muted text-muted-foreground px-2 py-0.5 rounded-full">Locked</span>
        </div>
      </div>
    ),
  },
  {
    icon: Lightbulb,
    title: "Socratic Hint System",
    description: "Ask a question and get 3 progressive hints that guide your thinking — never the direct answer. You learn to solve, not copy.",
    mockup: (
      <div className="mt-4 rounded-lg border border-border bg-muted/50 p-4 space-y-3 text-sm">
        <div className="bg-background rounded-lg p-3 border border-border">
          <p className="text-muted-foreground text-xs mb-1">You asked:</p>
          <p>"What is the derivative of x²?"</p>
        </div>
        <div className="bg-primary/5 rounded-lg p-3 border border-primary/20">
          <p className="text-primary text-xs font-medium mb-1">Hint 1 — Think about it</p>
          <p className="text-muted-foreground">What happens to the exponent when you differentiate a power function?</p>
        </div>
        <div className="bg-primary/10 rounded-lg p-3 border border-primary/30">
          <p className="text-primary text-xs font-medium mb-1">Hint 2 — Getting closer</p>
          <p className="text-muted-foreground">The power rule says: bring the exponent down and reduce it by 1.</p>
        </div>
      </div>
    ),
  },
  {
    icon: Dna,
    title: "Learning DNA",
    description: "A behavioral fingerprint that tracks HOW you learn — not just what you score. 127 patterns adapt your entire experience in real-time.",
    mockup: null,
  },
  {
    icon: BookOpen,
    title: "28+ Subject-Specific AI Tutors",
    description: "Not a generic chatbot. Each tutor is trained on your exact syllabus, textbook, and board curriculum — from CBSE Math to UPSC Polity.",
    mockup: null,
  },
  {
    icon: Route,
    title: "Adaptive Study Roadmap",
    description: "AI generates a personalized study plan based on your exam date, weak areas, and learning velocity. It updates daily as you progress.",
    mockup: null,
  },
  {
    icon: Coins,
    title: "EduCoins — Earn Rewards for Real Progress",
    description: "Complete mastery tests, maintain streaks, and hit milestones to earn EduCoins redeemable for real rewards. No shortcuts — only genuine learning counts.",
    mockup: null,
  },
];

const ForStudents = () => {
  const navigate = useNavigate();

  return (
    <>
      <SEOHead
        title="For Students — VidyaMitra Education OS"
        description="AI that teaches you, never answers for you. Mastery-gated progression, Socratic hints, and Learning DNA — real learning, verified outcomes."
      />
      <Navigation />
      <main className="min-h-screen pt-20">
        {/* Hero */}
        <section className="container mx-auto px-4 py-16 md:py-24 text-center">
          <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full border border-primary/30 bg-primary/5 text-primary text-sm font-medium mb-6">
            <GraduationCap className="w-4 h-4" />
            For Students
          </div>
          <h1 className="text-4xl md:text-6xl font-bold tracking-tight max-w-4xl mx-auto leading-tight">
            AI That Teaches You,{" "}
            <span className="text-primary">Never Answers For You</span>
          </h1>
          <p className="mt-6 text-lg md:text-xl text-muted-foreground max-w-2xl mx-auto">
            Stop copying answers. Start building mastery. VidyaMitra locks topics until you prove understanding — so you actually learn, not just pass.
          </p>
          <div className="mt-8 flex flex-col sm:flex-row items-center justify-center gap-4">
            <Button size="lg" onClick={() => navigate("/auth")} className="text-base px-8">
              Start Learning Free <ArrowRight className="ml-2 w-4 h-4" />
            </Button>
            <Button size="lg" variant="outline" onClick={() => navigate("/demo")} className="text-base px-8">
              Try a Live Demo
            </Button>
          </div>
        </section>

        {/* Pain Points */}
        <section className="container mx-auto px-4 py-16">
          <h2 className="text-2xl md:text-3xl font-bold text-center mb-12">
            Sound Familiar?
          </h2>
          <div className="grid md:grid-cols-3 gap-6 max-w-5xl mx-auto">
            {painPoints.map((p, i) => (
              <Card key={i} className="border-border bg-card">
                <CardContent className="pt-6">
                  <div className="flex items-start gap-3 mb-4">
                    <XCircle className="w-5 h-5 text-destructive mt-0.5 flex-shrink-0" />
                    <p className="font-medium text-base">{p.question}</p>
                  </div>
                  <div className="flex items-start gap-3">
                    <CheckCircle2 className="w-5 h-5 text-green-500 mt-0.5 flex-shrink-0" />
                    <p className="text-sm text-muted-foreground">{p.answer}</p>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </section>

        {/* Features */}
        <section className="container mx-auto px-4 py-16">
          <h2 className="text-2xl md:text-3xl font-bold text-center mb-4">
            How VidyaMitra Makes You Actually Learn
          </h2>
          <p className="text-center text-muted-foreground mb-12 max-w-2xl mx-auto">
            Every feature is designed around one principle: verified learning outcomes, not content consumption.
          </p>
          <div className="grid md:grid-cols-2 gap-8 max-w-5xl mx-auto">
            {features.map((f, i) => (
              <Card key={i} className="border-border bg-card">
                <CardContent className="pt-6">
                  <div className="flex items-center gap-3 mb-3">
                    <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center">
                      <f.icon className="w-5 h-5 text-primary" />
                    </div>
                    <h3 className="font-semibold text-lg">{f.title}</h3>
                  </div>
                  <p className="text-sm text-muted-foreground">{f.description}</p>
                  {f.mockup}
                </CardContent>
              </Card>
            ))}
          </div>
        </section>

        {/* CTA */}
        <section className="container mx-auto px-4 py-16 md:py-24 text-center">
          <div className="max-w-2xl mx-auto">
            <h2 className="text-3xl md:text-4xl font-bold mb-4">
              Ready to Actually Learn?
            </h2>
            <p className="text-muted-foreground mb-8">
              Join students who stopped copying answers and started mastering subjects. Free to start, no credit card required.
            </p>
            <Button size="lg" onClick={() => navigate("/auth")} className="text-base px-8">
              Start Learning Free <ArrowRight className="ml-2 w-4 h-4" />
            </Button>
          </div>
        </section>
      </main>
      <Footer />
    </>
  );
};

export default ForStudents;
