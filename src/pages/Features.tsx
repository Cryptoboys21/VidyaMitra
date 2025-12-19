import { Navigation } from "@/components/landing/Navigation";
import { Footer } from "@/components/shared/Footer";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { CTA } from "@/components/landing/CTA";
import { Lock, Lightbulb, GraduationCap, BarChart3, Globe, Check, X } from "lucide-react";
import { Link } from "react-router-dom";
import { useTranslation } from "@/hooks/useTranslation";

const featureIcons = [Lock, Lightbulb, GraduationCap, BarChart3, Globe];

const Features = () => {
  const { t } = useTranslation();
  const featuresData = t('features.cards') as any[];
  
  return (
    <div className="min-h-screen bg-background">
      <Navigation />
      <main className="pt-24 pb-16">
        {/* Hero Section */}
        <section className="py-16">
          <div className="container mx-auto px-4 max-w-5xl">
            <div className="text-center space-y-4 mb-16">
              <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-primary/10 text-primary text-sm font-medium">
                💡 {t('features.badge')}
              </span>
              <h1 className="text-3xl md:text-4xl font-bold text-foreground">
                {t('features.title')}{" "}
                <span className="text-primary">{t('features.titleHighlight')}</span>
              </h1>
              <p className="text-muted-foreground max-w-2xl mx-auto">
                {t('features.subtitle')}
              </p>
            </div>
            
            {/* Feature Cards - Simplified Grid */}
            <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6 mb-20">
              {featuresData.map((feature: any, index: number) => {
                const IconComponent = featureIcons[index];
                return (
                  <Card 
                    key={index}
                    variant="default"
                    className="p-6 hover:shadow-md transition-shadow"
                  >
                    <div className="space-y-4">
                      <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center">
                        <IconComponent className="h-5 w-5 text-primary" />
                      </div>
                      
                      <div>
                        <h3 className="text-lg font-semibold text-foreground mb-2">
                          {feature.title}
                        </h3>
                        <p className="text-sm text-muted-foreground mb-3">
                          {feature.solution}
                        </p>
                        <p className="text-xs text-success bg-success/10 px-2 py-1 rounded inline-block">
                          {feature.benefit}
                        </p>
                      </div>
                    </div>
                  </Card>
                );
              })}
            </div>

            {/* Comparison Section */}
            <div className="mb-20">
              <h2 className="text-2xl font-bold text-center mb-8">
                {t('comparison.title')} <span className="text-primary">{t('comparison.titleHighlight')}</span>
              </h2>
              
              <div className="grid md:grid-cols-2 gap-6">
                {/* Other Tools */}
                <Card variant="outline" className="p-6 border-destructive/20">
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
                <Card variant="default" className="p-6 border-success/20 bg-success/5">
                  <div className="flex items-center gap-3 mb-4">
                    <div className="w-8 h-8 rounded-full bg-success/10 flex items-center justify-center">
                      <Check className="h-4 w-4 text-success" />
                    </div>
                    <h3 className="font-semibold">{t('comparison.learnaiTitle')}</h3>
                  </div>
                  <ul className="space-y-2">
                    {(t('comparison.learnaiResults') as string[]).map((result: string, idx: number) => (
                      <li key={idx} className="flex items-start gap-2 text-sm">
                        <Check className="h-4 w-4 text-success mt-0.5 flex-shrink-0" />
                        <span>{result}</span>
                      </li>
                    ))}
                  </ul>
                </Card>
              </div>
            </div>

            {/* Simple Comparison Table */}
            <Card variant="default" className="overflow-hidden mb-16">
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
                      { feature: "Price/month", us: "₹49-199", chatgpt: "$20", others: "₹1,500+" },
                    ].map((row, idx) => (
                      <tr key={idx} className={idx % 2 === 1 ? "bg-muted/20" : ""}>
                        <td className="p-4">{row.feature}</td>
                        <td className="text-center p-4">
                          {typeof row.us === "boolean" ? (
                            row.us ? <Check className="h-4 w-4 text-success mx-auto" /> : <X className="h-4 w-4 text-destructive mx-auto" />
                          ) : (
                            <span className="text-success font-medium">{row.us}</span>
                          )}
                        </td>
                        <td className="text-center p-4">
                          {typeof row.chatgpt === "boolean" ? (
                            row.chatgpt ? <Check className="h-4 w-4 text-success mx-auto" /> : <X className="h-4 w-4 text-muted-foreground mx-auto" />
                          ) : (
                            <span className="text-muted-foreground">{row.chatgpt}</span>
                          )}
                        </td>
                        <td className="text-center p-4">
                          {typeof row.others === "boolean" ? (
                            row.others ? <Check className="h-4 w-4 text-success mx-auto" /> : <X className="h-4 w-4 text-muted-foreground mx-auto" />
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
            <div className="text-center">
              <Link to="/how-it-works">
                <Button size="lg">
                  See How It Works →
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
