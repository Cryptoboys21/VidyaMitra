import { useNavigate } from "react-router-dom";
import { ArrowLeft, Target, Users, Globe, Heart } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Footer } from "@/components/shared/Footer";
import { useTranslation } from "@/hooks/useTranslation";
import { useCurrency } from "@/contexts/CurrencyContext";

export default function About() {
  const navigate = useNavigate();
  const { t } = useTranslation();
  const { convertPrice } = useCurrency();

  return (
    <div className="min-h-screen bg-gradient-to-br from-background via-background to-accent/5">
      <div className="container mx-auto px-4 py-8 max-w-4xl">
        <Button
          variant="ghost"
          onClick={() => navigate(-1)}
          className="mb-6 hover:bg-primary/10"
        >
          <ArrowLeft className="mr-2 h-4 w-4" />
          {t('common.back') || 'Back'}
        </Button>

        <Card className="p-8 md:p-12 shadow-lg">
          <h1 className="text-4xl font-bold mb-4 text-gradient bg-gradient-primary bg-clip-text text-transparent">
            {t('about.title') || 'About LearnAI'}
          </h1>
          
          <p className="text-lg text-muted-foreground mb-8">
            {t('about.subtitle') || 'Democratizing quality education through artificial intelligence'}
          </p>

          <section className="mb-8">
            <h2 className="text-2xl font-semibold mb-4 flex items-center gap-2">
              <Target className="h-6 w-6 text-primary" />
              {t('about.mission.title') || 'Our Mission'}
            </h2>
            <p className="text-foreground/80 leading-relaxed mb-4">
              {t('about.mission.description') || 'At LearnAI, we believe every student deserves access to world-class education, regardless of their location or financial situation. We\'re building an AI-powered learning platform that provides personalized, step-by-step guidance across all subjects - from school to professional certifications.'}
            </p>
            <p className="text-foreground/80 leading-relaxed">
              {t('about.mission.impact') || 'Our AI tutors don\'t just give answers - they teach. They guide students through problems with progressive hints, ensuring real understanding and long-term retention.'}
            </p>
          </section>

          <section className="mb-8">
            <h2 className="text-2xl font-semibold mb-4 flex items-center gap-2">
              <Heart className="h-6 w-6 text-destructive" />
              {t('about.story.title') || 'Our Story'}
            </h2>
            <p className="text-foreground/80 leading-relaxed mb-4">
              {t('about.story.paragraph1') || `LearnAI was born from a simple observation: private tutors cost ${convertPrice(15000)}-${convertPrice(20000)} per month in India, and even more in developed countries. This puts quality education out of reach for millions of families.`}
            </p>
            <p className="text-foreground/80 leading-relaxed mb-4">
              {t('about.story.paragraph2') || 'We saw students copying answers from ChatGPT without learning, getting lost in generic YouTube videos, and parents having no visibility into their child\'s progress. Traditional tutoring platforms were expensive and didn\'t solve these fundamental problems.'}
            </p>
            <p className="text-foreground/80 leading-relaxed">
              {t('about.story.paragraph3') || 'So we built something different: an AI tutor that teaches from YOUR textbook, never gives direct answers, tracks progress daily, and costs less than a family meal per month.'}
            </p>
          </section>

          <section className="mb-8">
            <h2 className="text-2xl font-semibold mb-4 flex items-center gap-2">
              <Users className="h-6 w-6 text-accent" />
              {t('about.team.title') || 'Our Approach'}
            </h2>
            <div className="grid gap-4">
              <div className="p-4 bg-primary/5 rounded-lg">
                <h3 className="font-semibold mb-2">{t('about.approach.teaching') || 'Teaching, Not Answering'}</h3>
                <p className="text-sm text-foreground/70">
                  {t('about.approach.teachingDesc') || 'We use progressive hints instead of direct answers, forcing students to think and learn.'}
                </p>
              </div>
              <div className="p-4 bg-secondary/5 rounded-lg">
                <h3 className="font-semibold mb-2">{t('about.approach.personalized') || 'Personalized Learning Paths'}</h3>
                <p className="text-sm text-foreground/70">
                  {t('about.approach.personalizedDesc') || 'Students upload their textbook index and get a custom learning timeline based on their exam dates.'}
                </p>
              </div>
              <div className="p-4 bg-accent/5 rounded-lg">
                <h3 className="font-semibold mb-2">{t('about.approach.progress') || 'Progressive Unlocking'}</h3>
                <p className="text-sm text-foreground/70">
                  {t('about.approach.progressDesc') || 'Topics unlock only after passing tests, ensuring no knowledge gaps.'}
                </p>
              </div>
              <div className="p-4 bg-success/5 rounded-lg">
                <h3 className="font-semibold mb-2">{t('about.approach.transparency') || 'Parental Transparency'}</h3>
                <p className="text-sm text-foreground/70">
                  {t('about.approach.transparencyDesc') || 'Daily reports show parents exactly what their child studied, for how long, and where they struggled.'}
                </p>
              </div>
            </div>
          </section>

          <section className="mb-8">
            <h2 className="text-2xl font-semibold mb-4 flex items-center gap-2">
              <Globe className="h-6 w-6 text-secondary" />
              {t('about.global.title') || 'Global Impact'}
            </h2>
            <p className="text-foreground/80 leading-relaxed mb-4">
              {t('about.global.description') || 'We support 15+ languages and offer country-specific pricing because quality education shouldn\'t be limited by language or economics. Whether you\'re in India, the US, Nigeria, or anywhere else, LearnAI adapts to your needs.'}
            </p>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-center">
              <div className="p-4 bg-muted/50 rounded-lg">
                <div className="text-2xl font-bold text-primary">15+</div>
                <div className="text-sm text-muted-foreground">{t('about.stats.languages') || 'Languages'}</div>
              </div>
              <div className="p-4 bg-muted/50 rounded-lg">
                <div className="text-2xl font-bold text-secondary">30+</div>
                <div className="text-sm text-muted-foreground">{t('about.stats.subjects') || 'Subjects'}</div>
              </div>
              <div className="p-4 bg-muted/50 rounded-lg">
                <div className="text-2xl font-bold text-accent">50+</div>
                <div className="text-sm text-muted-foreground">{t('about.stats.countries') || 'Countries'}</div>
              </div>
              <div className="p-4 bg-muted/50 rounded-lg">
                <div className="text-2xl font-bold text-success">99%</div>
                <div className="text-sm text-muted-foreground">{t('about.stats.savings') || 'Cost Savings'}</div>
              </div>
            </div>
          </section>

          <section>
            <h2 className="text-2xl font-semibold mb-4">
              {t('about.contact.title') || 'Get In Touch'}
            </h2>
            <p className="text-foreground/80 leading-relaxed mb-4">
              {t('about.contact.description') || 'We\'re constantly improving and would love to hear from you. Whether you have questions, feedback, or partnership opportunities:'}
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

        <Footer />
      </div>
    </div>
  );
}
