import { Card } from "@/components/ui/card";
import { X, Check, ArrowRight } from "lucide-react";
import { useTranslation } from "@/hooks/useTranslation";

export const Comparison = () => {
  const { t } = useTranslation();
  
  return (
    <section className="py-32 relative overflow-hidden bg-muted/20">
      <div className="absolute top-1/2 left-0 w-96 h-96 bg-primary/10 rounded-full blur-3xl animate-float" />
      
      <div className="container mx-auto px-4 relative z-10">
        <div className="text-center max-w-3xl mx-auto mb-20 space-y-6">
          <div className="inline-block animate-fade-in">
            <span className="px-4 py-2 rounded-full bg-destructive/10 text-destructive text-sm font-semibold font-display">
              ⚠️ {t('comparison.badge')}
            </span>
          </div>
          <h2 className="text-4xl md:text-5xl lg:text-6xl font-bold font-display animate-fade-up">
            {t('comparison.title')}{" "}
            <span className="text-gradient">{t('comparison.titleHighlight')}</span>
          </h2>
          <p className="text-xl text-muted-foreground animate-fade-up leading-relaxed" style={{ animationDelay: '0.2s' }}>
            {t('comparison.subtitle')}
          </p>
        </div>

        <div className="grid md:grid-cols-2 gap-8 max-w-6xl mx-auto">
          {/* ChatGPT */}
          <Card className="p-8 bg-destructive/5 border-destructive/20 animate-fade-up" style={{ animationDelay: '0.3s' }}>
            <div className="space-y-6">
              <div className="flex items-center gap-3">
                <div className="p-3 rounded-full bg-destructive/10">
                  <X className="h-6 w-6 text-destructive" />
                </div>
                <h3 className="text-2xl font-bold font-display">{t('comparison.chatgptTitle')}</h3>
              </div>

              <div className="space-y-4">
                <div className="p-4 rounded-lg bg-background/50 space-y-2">
                  <p className="font-semibold text-sm">{t('comparison.studentAsks')}</p>
                  <p className="text-muted-foreground italic">"Solve: 2x + 5 = 15"</p>
                </div>

                <div className="flex justify-center">
                  <ArrowRight className="h-6 w-6 text-muted-foreground" />
                </div>

                <div className="p-4 rounded-lg bg-destructive/10 border border-destructive/20 space-y-2">
                  <p className="font-semibold text-sm text-destructive">{t('comparison.chatgptTitle')} {t('comparison.responds')}</p>
                  <p className="text-foreground">"x = 5"</p>
                  <p className="text-xs text-muted-foreground">Shows full solution instantly.</p>
                </div>

                <div className="flex justify-center">
                  <ArrowRight className="h-6 w-6 text-muted-foreground" />
                </div>

                <div className="p-4 rounded-lg bg-destructive/10 space-y-2">
                  <p className="font-semibold text-sm text-destructive">{t('comparison.result')}</p>
                  <ul className="space-y-2 text-sm">
                    <li className="flex items-start gap-2">
                      <X className="h-4 w-4 text-destructive mt-0.5 flex-shrink-0" />
                      <span>Student copies answer</span>
                    </li>
                    <li className="flex items-start gap-2">
                      <X className="h-4 w-4 text-destructive mt-0.5 flex-shrink-0" />
                      <span>Doesn't understand process</span>
                    </li>
                    <li className="flex items-start gap-2">
                      <X className="h-4 w-4 text-destructive mt-0.5 flex-shrink-0" />
                      <span>Fails exam (can't use ChatGPT there)</span>
                    </li>
                  </ul>
                </div>
              </div>
            </div>
          </Card>

          {/* LearnAI */}
          <Card className="p-8 bg-success/5 border-success/20 animate-fade-up" style={{ animationDelay: '0.4s' }}>
            <div className="space-y-6">
              <div className="flex items-center gap-3">
                <div className="p-3 rounded-full bg-success/10">
                  <Check className="h-6 w-6 text-success" />
                </div>
                <h3 className="text-2xl font-bold font-display">{t('comparison.learnaiTitle')}</h3>
              </div>

              <div className="space-y-4">
                <div className="p-4 rounded-lg bg-background/50 space-y-2">
                  <p className="font-semibold text-sm">{t('comparison.studentAsks')}</p>
                  <p className="text-muted-foreground italic">"Solve: 2x + 5 = 15"</p>
                </div>

                <div className="flex justify-center">
                  <ArrowRight className="h-6 w-6 text-muted-foreground" />
                </div>

                <div className="p-4 rounded-lg bg-primary/10 border border-primary/20 space-y-2">
                  <p className="font-semibold text-sm text-primary">{t('comparison.learnaiTitle')} {t('comparison.responds')}</p>
                  <p className="text-foreground">
                    <strong>Hint 1:</strong> "What operation is the opposite of adding 5?"
                  </p>
                  <p className="text-xs text-muted-foreground">No direct answer. Student thinks...</p>
                </div>

                <div className="flex justify-center">
                  <ArrowRight className="h-6 w-6 text-muted-foreground" />
                </div>

                <div className="p-4 rounded-lg bg-primary/10 border border-primary/20 space-y-2">
                  <p className="text-foreground">
                    <strong>Hint 2:</strong> "Try subtracting 5 from both sides. What do you get?"
                  </p>
                  <p className="text-xs text-muted-foreground">Student works it out: 2x = 10</p>
                </div>

                <div className="flex justify-center">
                  <ArrowRight className="h-6 w-6 text-muted-foreground" />
                </div>

                <div className="p-4 rounded-lg bg-success/10 space-y-2">
                  <p className="font-semibold text-sm text-success">{t('comparison.result')}</p>
                  <ul className="space-y-2 text-sm">
                    <li className="flex items-start gap-2">
                      <Check className="h-4 w-4 text-success mt-0.5 flex-shrink-0" />
                      <span>Student solves it themselves</span>
                    </li>
                    <li className="flex items-start gap-2">
                      <Check className="h-4 w-4 text-success mt-0.5 flex-shrink-0" />
                      <span>Understands the process</span>
                    </li>
                    <li className="flex items-start gap-2">
                      <Check className="h-4 w-4 text-success mt-0.5 flex-shrink-0" />
                      <span>Can solve similar problems in exam</span>
                    </li>
                  </ul>
                </div>
              </div>
            </div>
          </Card>
        </div>

        {/* Bottom Message */}
        <div className="text-center mt-16 animate-fade-up" style={{ animationDelay: '0.6s' }}>
          <Card className="inline-block p-8 bg-gradient-to-r from-primary/10 to-success/10 border-2 border-primary/20">
            <p className="text-2xl font-bold font-display mb-2">
              {t('comparison.bottomMessage')}
            </p>
            <p className="text-muted-foreground">
              {t('comparison.bottomStat')}
            </p>
          </Card>
        </div>
      </div>
    </section>
  );
};
