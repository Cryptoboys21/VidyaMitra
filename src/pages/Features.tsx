import { Navigation } from "@/components/landing/Navigation";
import { Footer } from "@/components/shared/Footer";
import { PageHero } from "@/components/shared/PageHero";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { CTA } from "@/components/landing/CTA";
import { Lock, Lightbulb, GraduationCap, BarChart3, Globe, X, Check, ArrowRight } from "lucide-react";
import { Link } from "react-router-dom";
import { useTranslation } from "@/hooks/useTranslation";

const featureIcons = [
  { icon: Lock, color: "from-primary to-secondary" },
  { icon: Lightbulb, color: "from-secondary to-accent" },
  { icon: GraduationCap, color: "from-accent to-success" },
  { icon: BarChart3, color: "from-success to-primary" },
  { icon: Globe, color: "from-primary to-secondary" }
];

const Features = () => {
  const { t } = useTranslation();
  const features = t('features.cards');
  
  return (
    <div className="min-h-screen">
      <Navigation />
      <main className="pt-32 pb-16">
        <section className="py-20 relative overflow-hidden">
          <div className="absolute top-0 right-0 w-96 h-96 bg-accent/10 rounded-full blur-3xl animate-float" />
          
          <div className="container mx-auto px-4 relative z-10">
            <PageHero 
              badge={t('features.badge')}
              badgeIcon="💡"
              title={t('features.title')}
              titleHighlight={t('features.titleHighlight')}
              subtitle={t('features.subtitle')}
              badgeColor="bg-primary/10 text-primary"
            />
            
            {/* Feature Cards */}
            <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-8 max-w-7xl mx-auto mb-20">
              {features.map((feature: any, index: number) => {
                const IconComponent = featureIcons[index].icon;
                const colorClass = featureIcons[index].color;
                return (
                  <Card 
                    key={index}
                    className="group relative p-8 overflow-hidden hover:shadow-xl transition-all duration-500 border-0 bg-card/80 backdrop-blur hover:-translate-y-2 animate-fade-up"
                    style={{ animationDelay: `${index * 0.1}s` }}
                  >
                    <div className="absolute top-0 right-0 text-[120px] font-bold opacity-5 leading-none font-display select-none">
                      {feature.number}
                    </div>
                    
                    <div className={`absolute inset-0 bg-gradient-to-br ${colorClass} opacity-0 group-hover:opacity-10 transition-opacity duration-500`} />
                    
                    <div className="relative space-y-6">
                      <div className={`p-4 rounded-xl bg-gradient-to-br ${colorClass} w-fit shadow-soft group-hover:shadow-glow transition-all duration-500 group-hover:scale-110`}>
                        <div className="text-primary-foreground">
                          <IconComponent className="h-8 w-8" />
                        </div>
                      </div>
                      
                      <div className="space-y-4">
                        <h3 className="text-xl font-semibold font-display leading-snug">
                          {feature.title}
                        </h3>
                        
                        <div className="space-y-3 text-sm">
                          <div className="p-3 rounded-lg bg-destructive/5 border border-destructive/20">
                            <p className="text-destructive italic">{feature.problem}</p>
                          </div>
                          
                          <div className="p-3 rounded-lg bg-primary/5 border border-primary/20">
                            <p className="text-primary font-semibold">{feature.solution}</p>
                          </div>
                          
                          <div className="p-3 rounded-lg bg-success/5 border border-success/20">
                            <p className="text-success">{feature.benefit}</p>
                          </div>
                        </div>
                        
                        <div className="pt-2">
                          <div className="px-3 py-2 rounded-lg bg-muted text-xs font-mono text-center">
                            {feature.visual}
                          </div>
                        </div>
                      </div>
                    </div>
                  </Card>
                );
              })}
            </div>

            {/* Comparison Table */}
            <div className="max-w-5xl mx-auto mb-20 animate-fade-up" style={{ animationDelay: '0.6s' }}>
              <h3 className="text-3xl font-bold text-center mb-12 font-display">
                {t('features.comparison.title')}
              </h3>
              <Card className="overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full">
                    <thead className="bg-muted/50">
                      <tr>
                        <th className="text-left p-4 font-semibold">{t('features.comparison.tableHeaders.feature')}</th>
                        <th className="text-center p-4 font-semibold">{t('features.comparison.tableHeaders.learnai')}</th>
                        <th className="text-center p-4 font-semibold text-muted-foreground">{t('features.comparison.tableHeaders.chatgpt')}</th>
                        <th className="text-center p-4 font-semibold text-muted-foreground">{t('features.comparison.tableHeaders.byjus')}</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y">
                      <tr>
                        <td className="p-4">{t('features.comparison.rows.textbook')}</td>
                        <td className="text-center p-4 text-success text-2xl">✓</td>
                        <td className="text-center p-4 text-destructive text-2xl">✗</td>
                        <td className="text-center p-4 text-destructive text-2xl">✗</td>
                      </tr>
                      <tr className="bg-muted/20">
                        <td className="p-4">{t('features.comparison.rows.noAnswers')}</td>
                        <td className="text-center p-4 text-success text-2xl">✓</td>
                        <td className="text-center p-4 text-destructive text-2xl">✗</td>
                        <td className="text-center p-4 text-muted-foreground">-</td>
                      </tr>
                      <tr>
                        <td className="p-4">{t('features.comparison.rows.unlocking')}</td>
                        <td className="text-center p-4 text-success text-2xl">✓</td>
                        <td className="text-center p-4 text-destructive text-2xl">✗</td>
                        <td className="text-center p-4 text-destructive text-2xl">✗</td>
                      </tr>
                      <tr className="bg-muted/20">
                        <td className="p-4">{t('features.comparison.rows.parentUpdates')}</td>
                        <td className="text-center p-4 text-success text-2xl">✓</td>
                        <td className="text-center p-4 text-destructive text-2xl">✗</td>
                        <td className="text-center p-4 text-muted-foreground">{t('features.comparison.values.limited')}</td>
                      </tr>
                      <tr>
                        <td className="p-4">{t('features.comparison.rows.questionLimits')}</td>
                        <td className="text-center p-4 font-bold text-success">20-100+</td>
                        <td className="text-center p-4 text-muted-foreground">{t('features.comparison.values.unlimited')}</td>
                        <td className="text-center p-4 text-muted-foreground">{t('features.comparison.values.limited')}</td>
                      </tr>
                      <tr className="bg-muted/20">
                        <td className="p-4">{t('features.comparison.rows.price')}</td>
                        <td className="text-center p-4 font-bold text-success">₹49-₹199</td>
                        <td className="text-center p-4 text-muted-foreground">$20</td>
                        <td className="text-center p-4 text-muted-foreground">₹1,500+</td>
                      </tr>
                    </tbody>
                  </table>
                </div>
              </Card>
            </div>

            {/* ChatGPT vs LearnAI Side-by-Side */}
            <div className="max-w-6xl mx-auto mb-20">
              <h3 className="text-3xl font-bold text-center mb-12 font-display">
                {t('features.vsSection.title')} <span className="text-gradient">{t('features.vsSection.titleHighlight')}</span>
              </h3>
              <div className="grid md:grid-cols-2 gap-8">
                {/* ChatGPT */}
                <Card className="p-8 bg-destructive/5 border-destructive/20">
                  <div className="space-y-6">
                    <div className="flex items-center gap-3">
                      <div className="p-3 rounded-full bg-destructive/10">
                        <X className="h-6 w-6 text-destructive" />
                      </div>
                      <h3 className="text-2xl font-bold font-display">{t('features.vsSection.chatgpt.title')}</h3>
                    </div>

                    <div className="space-y-4">
                      <div className="p-4 rounded-lg bg-background/50 space-y-2">
                        <p className="font-semibold text-sm">{t('features.vsSection.chatgpt.questionLabel')}</p>
                        <p className="text-muted-foreground italic">{t('features.vsSection.chatgpt.question')}</p>
                      </div>

                      <div className="flex justify-center">
                        <ArrowRight className="h-6 w-6 text-muted-foreground" />
                      </div>

                      <div className="p-4 rounded-lg bg-destructive/10 border border-destructive/20 space-y-2">
                        <p className="font-semibold text-sm text-destructive">{t('features.vsSection.chatgpt.responseLabel')}</p>
                        <p className="text-foreground">{t('features.vsSection.chatgpt.response')}</p>
                        <p className="text-xs text-muted-foreground">{t('features.vsSection.chatgpt.responseNote')}</p>
                      </div>

                      <div className="p-4 rounded-lg bg-destructive/10 space-y-2">
                        <p className="font-semibold text-sm text-destructive">{t('features.vsSection.chatgpt.resultLabel')}</p>
                        <ul className="space-y-2 text-sm">
                          {(t('features.vsSection.chatgpt.results') as string[]).map((result: string, idx: number) => (
                            <li key={idx} className="flex items-start gap-2">
                              <X className="h-4 w-4 text-destructive mt-0.5 flex-shrink-0" />
                              <span>{result}</span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    </div>
                  </div>
                </Card>

                {/* LearnAI */}
                <Card className="p-8 bg-success/5 border-success/20">
                  <div className="space-y-6">
                    <div className="flex items-center gap-3">
                      <div className="p-3 rounded-full bg-success/10">
                        <Check className="h-6 w-6 text-success" />
                      </div>
                      <h3 className="text-2xl font-bold font-display">{t('features.vsSection.learnai.title')}</h3>
                    </div>

                    <div className="space-y-4">
                      <div className="p-4 rounded-lg bg-background/50 space-y-2">
                        <p className="font-semibold text-sm">{t('features.vsSection.learnai.questionLabel')}</p>
                        <p className="text-muted-foreground italic">{t('features.vsSection.learnai.question')}</p>
                      </div>

                      <div className="flex justify-center">
                        <ArrowRight className="h-6 w-6 text-muted-foreground" />
                      </div>

                      <div className="p-4 rounded-lg bg-primary/10 border border-primary/20 space-y-2">
                        <p className="font-semibold text-sm text-primary">{t('features.vsSection.learnai.responseLabel')}</p>
                        <p className="text-foreground">
                          <strong>Hint 1:</strong> {t('features.vsSection.learnai.hint1')}
                        </p>
                        <p className="text-xs text-muted-foreground">{t('features.vsSection.learnai.hint1Note')}</p>
                      </div>

                      <div className="p-4 rounded-lg bg-primary/10 border border-primary/20 space-y-2">
                        <p className="text-foreground">
                          <strong>Hint 2:</strong> {t('features.vsSection.learnai.hint2')}
                        </p>
                        <p className="text-xs text-muted-foreground">{t('features.vsSection.learnai.hint2Note')}</p>
                      </div>

                      <div className="p-4 rounded-lg bg-success/10 space-y-2">
                        <p className="font-semibold text-sm text-success">{t('features.vsSection.learnai.resultLabel')}</p>
                        <ul className="space-y-2 text-sm">
                          {(t('features.vsSection.learnai.results') as string[]).map((result: string, idx: number) => (
                            <li key={idx} className="flex items-start gap-2">
                              <Check className="h-4 w-4 text-success mt-0.5 flex-shrink-0" />
                              <span>{result}</span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    </div>
                  </div>
                </Card>
              </div>

              {/* Bottom Message */}
              <div className="text-center mt-16">
                <Card className="inline-block p-8 bg-gradient-to-r from-primary/10 to-success/10 border-2 border-primary/20">
                  <p className="text-2xl font-bold font-display mb-2">
                    {t('features.vsSection.bottomMessage')}
                  </p>
                  <p className="text-muted-foreground">
                    {t('features.vsSection.bottomSubtext')}
                  </p>
                </Card>
              </div>
            </div>

            {/* CTA to How It Works */}
            <div className="text-center">
              <Link to="/how-it-works">
                <Button size="lg" className="bg-gradient-primary hover:shadow-glow transition-all duration-300 font-semibold hover:scale-105">
                  {t('features.ctaButton')}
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
