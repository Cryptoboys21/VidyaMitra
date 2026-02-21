import { Navigation } from "@/components/landing/Navigation";
import { Footer } from "@/components/shared/Footer";
import SEOHead from "@/components/shared/SEOHead";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { useNavigate } from "react-router-dom";
import {
  Shield,
  Eye,
  BarChart3,
  Brain,
  AlertTriangle,
  TrendingUp,
  CheckCircle2,
  XCircle,
  ArrowRight,
  Clock,
  FileText,
  Dna,
} from "lucide-react";

const painPoints = [
  {
    question: "Paying for tutoring but no idea if it actually works?",
    answer: "Get daily verified reports showing exactly what your child studied, for how long, and what they scored — with integrity flags.",
  },
  {
    question: "Your child says they studied but grades say otherwise?",
    answer: "Our integrity monitoring detects tab switches, copy-paste, and focus loss — so you know if study time was real.",
  },
  {
    question: "No visibility into what topics they're actually weak in?",
    answer: "Mastery analytics show exactly which topics are understood vs. skipped, with grade predictions based on real data.",
  },
];

const features = [
  {
    icon: FileText,
    title: "Daily Verified Reports",
    description: "Every day, receive a report with study time, topics covered, questions attempted, scores, and integrity indicators. No self-reporting — all data is system-verified.",
    mockup: (
      <div className="mt-4 rounded-lg border border-border bg-muted/50 p-4 space-y-3 text-sm">
        <div className="flex items-center justify-between">
          <span className="font-medium">Today's Report — Feb 21</span>
          <span className="text-xs bg-green-500/10 text-green-500 px-2 py-0.5 rounded-full">Verified</span>
        </div>
        <div className="grid grid-cols-3 gap-2 text-center">
          <div className="bg-background rounded-lg p-2 border border-border">
            <Clock className="w-4 h-4 mx-auto mb-1 text-primary" />
            <p className="font-semibold">47 min</p>
            <p className="text-xs text-muted-foreground">Study Time</p>
          </div>
          <div className="bg-background rounded-lg p-2 border border-border">
            <BarChart3 className="w-4 h-4 mx-auto mb-1 text-primary" />
            <p className="font-semibold">78%</p>
            <p className="text-xs text-muted-foreground">Avg Score</p>
          </div>
          <div className="bg-background rounded-lg p-2 border border-border">
            <Shield className="w-4 h-4 mx-auto mb-1 text-green-500" />
            <p className="font-semibold">Clean</p>
            <p className="text-xs text-muted-foreground">Integrity</p>
          </div>
        </div>
      </div>
    ),
  },
  {
    icon: Eye,
    title: "Integrity Monitoring",
    description: "Real-time tracking of tab switches, paste events, and focus loss during study sessions. Know if your child is actually studying or just pretending.",
    mockup: (
      <div className="mt-4 rounded-lg border border-border bg-muted/50 p-4 space-y-2 text-sm">
        <div className="flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-green-500" />
          <span>Focus maintained: 92% of session</span>
        </div>
        <div className="flex items-center gap-2">
          <AlertTriangle className="w-4 h-4 text-yellow-500" />
          <span>Tab switches: 2 (below threshold)</span>
        </div>
        <div className="flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-green-500" />
          <span>No copy-paste detected</span>
        </div>
      </div>
    ),
  },
  {
    icon: TrendingUp,
    title: "Grade Predictions",
    description: "AI predicts your child's expected grades based on actual engagement, mastery levels, and study patterns — not wishful thinking.",
    mockup: null,
  },
  {
    icon: Brain,
    title: "Mastery Analytics",
    description: "See exactly which topics your child has truly mastered vs. what they skipped or rushed through. No more hidden weak spots.",
    mockup: null,
  },
  {
    icon: Dna,
    title: "Learning DNA Insights",
    description: "Understand HOW your child learns best — visual vs. textual, morning vs. evening, quick bursts vs. deep sessions. 127 behavioral patterns analyzed.",
    mockup: null,
  },
  {
    icon: BarChart3,
    title: "Board & Class Comparison",
    description: "See how your child's progress compares against class averages and board-level benchmarks. Objective data, not subjective opinions.",
    mockup: null,
  },
];

const ForParents = () => {
  const navigate = useNavigate();

  return (
    <>
      <SEOHead
        title="For Parents — VidyaMitra Education OS"
        description="Finally know if your child is actually learning. Daily verified reports, integrity monitoring, grade predictions, and Learning DNA insights."
      />
      <Navigation />
      <main className="min-h-screen pt-20">
        {/* Hero */}
        <section className="container mx-auto px-4 py-16 md:py-24 text-center">
          <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full border border-primary/30 bg-primary/5 text-primary text-sm font-medium mb-6">
            <Shield className="w-4 h-4" />
            For Parents
          </div>
          <h1 className="text-4xl md:text-6xl font-bold tracking-tight max-w-4xl mx-auto leading-tight">
            Finally Know If Your Child Is{" "}
            <span className="text-primary">Actually Learning</span>
          </h1>
          <p className="mt-6 text-lg md:text-xl text-muted-foreground max-w-2xl mx-auto">
            Stop guessing. Get daily verified reports with study time, scores, and integrity flags. AI-powered grade predictions based on real engagement — not self-reporting.
          </p>
          <div className="mt-8 flex flex-col sm:flex-row items-center justify-center gap-4">
            <Button size="lg" onClick={() => navigate("/auth")} className="text-base px-8">
              Start Free — See the First Report <ArrowRight className="ml-2 w-4 h-4" />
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
            Complete Visibility Into Your Child's Learning
          </h2>
          <p className="text-center text-muted-foreground mb-12 max-w-2xl mx-auto">
            Every feature is designed to give you verified, objective data — not opinions or self-reported progress.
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
              Stop Guessing. Start Knowing.
            </h2>
            <p className="text-muted-foreground mb-8">
              Join parents who replaced "Did you study?" with verified daily reports. Free to start, no credit card required.
            </p>
            <Button size="lg" onClick={() => navigate("/auth")} className="text-base px-8">
              Start Free — See the First Report <ArrowRight className="ml-2 w-4 h-4" />
            </Button>
          </div>
        </section>
      </main>
      <Footer />
    </>
  );
};

export default ForParents;
