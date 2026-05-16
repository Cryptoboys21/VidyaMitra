import { useNavigate } from "react-router-dom";
import { ArrowLeft, Target, Users, Layers, Shield } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Footer } from "@/components/shared/Footer";
import { Navigation } from "@/components/landing/Navigation";
import SEOHead from "@/components/shared/SEOHead";

export default function About() {
  const navigate = useNavigate();

  return (
    <div className="min-h-screen bg-background">
      <SEOHead
        title="About VidyaMitra — The Accountability Layer for Education"
        description="VidyaMitra builds the accountability infrastructure for education: AI tutors, verified outcomes, and digital twins for institutions."
        canonical="https://tutorai-flow.lovable.app/about"
      />
      <Navigation />
      <div className="container mx-auto px-4 py-8 max-w-4xl pt-24">
        <Button
          variant="ghost"
          onClick={() => navigate(-1)}
          className="mb-6 hover:bg-primary/10"
        >
          <ArrowLeft className="mr-2 h-4 w-4" />
          Back
        </Button>

        <Card className="p-8 md:p-12 shadow-lg">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-primary/10 text-primary text-xs font-semibold mb-4">
            <span className="w-1.5 h-1.5 rounded-full bg-primary" />
            The Education OS
          </div>

          <h1 className="text-4xl font-bold mb-4 text-foreground">
            We Are Building the Accountability Layer for Education
          </h1>
          
          <p className="text-lg text-muted-foreground mb-8">
            In 2026, content is free. The real question is: are students actually learning? VidyaMitra is the infrastructure that answers that question — for students, parents, and institutions.
          </p>

          <section className="mb-8">
            <h2 className="text-2xl font-semibold mb-4 flex items-center gap-2">
              <Target className="h-6 w-6 text-primary" />
              Our Thesis
            </h2>
            <p className="text-foreground/80 leading-relaxed mb-4">
              Every education company in 2026 is an AI tutor. But content has become a commodity — YouTube, ChatGPT, and open courseware have made knowledge free and abundant. What's missing is the infrastructure to verify whether learning actually happened.
            </p>
            <p className="text-foreground/80 leading-relaxed">
              VidyaMitra is not a content platform. We are building the intelligent education OS — the accountability layer that sits between students, parents, and institutions to ensure verified learning outcomes. Our AI tutors teach (never answer), our Learning DNA tracks how each student learns, and our Pratibimb digital twin gives institutions a real-time mirror of their academic ecosystem.
            </p>
          </section>

          <section className="mb-8">
            <h2 className="text-2xl font-semibold mb-4 flex items-center gap-2">
              <Layers className="h-6 w-6 text-primary" />
              Three Infrastructure Layers
            </h2>
            <div className="grid gap-4">
              <div className="p-4 bg-primary/5 rounded-lg border border-primary/10">
                <h3 className="font-semibold mb-2">Student Layer: Mastery-Gated Learning</h3>
                <p className="text-sm text-foreground/70">
                  No skipping ahead. Socratic hint systems force real understanding. Learning DNA creates a behavioral fingerprint that adapts difficulty in real-time. 28+ specialized subject engines — not a single generic model.
                </p>
              </div>
              <div className="p-4 bg-success/5 rounded-lg border border-success/10">
                <h3 className="font-semibold mb-2">Parent Layer: Verified Accountability</h3>
                <p className="text-sm text-foreground/70">
                  Daily reports with integrity indicators. Cheating detection tracks tab switches, paste counts, and focus loss. Grade predictions based on actual engagement data, not promises. Parents know exactly what happened today.
                </p>
              </div>
              <div className="p-4 bg-accent/5 rounded-lg border border-accent/10">
                <h3 className="font-semibold mb-2">Institution Layer: Pratibimb Digital Twin</h3>
                <p className="text-sm text-foreground/70">
                  Replicate your school's entire academic structure digitally. AI homework generation, auto-grading, plagiarism detection, classroom analytics, and teacher collaboration — all integrated into one institutional OS.
                </p>
              </div>
            </div>
          </section>

          <section className="mb-8">
            <h2 className="text-2xl font-semibold mb-4 flex items-center gap-2">
              <Shield className="h-6 w-6 text-primary" />
              Our Moats
            </h2>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-center">
              <div className="p-4 bg-muted/50 rounded-lg">
                <div className="text-2xl font-bold text-primary">3</div>
                <div className="text-sm text-muted-foreground">Stakeholder Layers</div>
              </div>
              <div className="p-4 bg-muted/50 rounded-lg">
                <div className="text-2xl font-bold text-primary">35+</div>
                <div className="text-sm text-muted-foreground">Education Boards</div>
              </div>
              <div className="p-4 bg-muted/50 rounded-lg">
                <div className="text-2xl font-bold text-primary">127</div>
                <div className="text-sm text-muted-foreground">Learning DNA Patterns</div>
              </div>
              <div className="p-4 bg-muted/50 rounded-lg">
                <div className="text-2xl font-bold text-primary">24/7</div>
                <div className="text-sm text-muted-foreground">Integrity Monitoring</div>
              </div>
            </div>
          </section>

          <section>
            <h2 className="text-2xl font-semibold mb-4 flex items-center gap-2">
              <Users className="h-6 w-6 text-primary" />
              Get In Touch
            </h2>
            <p className="text-foreground/80 leading-relaxed mb-4">
              Whether you're a student, parent, institutional leader, or investor — we'd love to show you how the accountability infrastructure for education works.
            </p>
            <div className="space-y-2">
              <p className="text-foreground/80">
                📧 Email: <a href="mailto:support@vidyamitra.com" className="text-primary hover:underline">support@vidyamitra.com</a>
              </p>
              <p className="text-foreground/80">
                💬 Support: Available 24/7 via in-app chat
              </p>
            </div>
          </section>
        </Card>
      </div>
      <Footer />
    </div>
  );
}
