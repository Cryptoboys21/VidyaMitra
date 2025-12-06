import { Card } from "@/components/ui/card";
import { Lock, Unlock, Lightbulb, GraduationCap, BarChart3, Globe } from "lucide-react";
import { useTranslation } from "@/hooks/useTranslation";

const featureIcons = [
  { icon: <Lock className="h-8 w-8" />, color: "from-primary to-secondary", number: "01" },
  { icon: <Lightbulb className="h-8 w-8" />, color: "from-secondary to-accent", number: "02" },
  { icon: <GraduationCap className="h-8 w-8" />, color: "from-accent to-success", number: "03" },
  { icon: <BarChart3 className="h-8 w-8" />, color: "from-success to-primary", number: "04" },
  { icon: <Globe className="h-8 w-8" />, color: "from-primary to-secondary", number: "05" }
];

export const Features = () => {
  const { t } = useTranslation();
  
  return (
    <section className="py-32 relative overflow-hidden">
      <div className="absolute top-0 right-0 w-96 h-96 bg-accent/10 rounded-full blur-3xl animate-float" />
      
      <div className="container mx-auto px-4 relative z-10">
        <div className="text-center max-w-3xl mx-auto mb-20 space-y-6">
          <div className="inline-block animate-fade-in">
            <span className="px-4 py-2 rounded-full bg-primary/10 text-primary text-sm font-semibold font-display">
              💡 {t('features.badge')}
            </span>
          </div>
          <h2 className="text-4xl md:text-5xl lg:text-6xl font-bold font-display animate-fade-up">
            {t('features.title')}{" "}
            <span className="text-gradient">{t('features.titleHighlight')}</span>
          </h2>
          <p className="text-xl text-muted-foreground animate-fade-up leading-relaxed" style={{ animationDelay: '0.2s' }}>
            {t('features.subtitle')}
          </p>
        </div>
        
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-8 max-w-7xl mx-auto mb-20">
          {t('features.cards').map((feature: any, index: number) => {
            const iconData = featureIcons[index];
            return (
              <Card 
                key={index}
                className="group relative p-8 overflow-hidden hover:shadow-xl transition-all duration-500 border-0 bg-card/80 backdrop-blur hover:-translate-y-2 animate-fade-up"
                style={{ animationDelay: `${index * 0.1}s` }}
              >
                <div className="absolute top-0 right-0 text-[120px] font-bold opacity-5 leading-none font-display select-none">
                  {iconData.number}
                </div>
                
                <div className={`absolute inset-0 bg-gradient-to-br ${iconData.color} opacity-0 group-hover:opacity-10 transition-opacity duration-500`} />
                
                <div className="relative space-y-6">
                  <div className={`p-4 rounded-xl bg-gradient-to-br ${iconData.color} w-fit shadow-soft group-hover:shadow-glow transition-all duration-500 group-hover:scale-110`}>
                    <div className="text-primary-foreground">
                      {iconData.icon}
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
        <div className="max-w-5xl mx-auto animate-fade-up" style={{ animationDelay: '0.6s' }}>
          <h3 className="text-3xl font-bold text-center mb-12 font-display">
            {t('features.comparisonTitle')}
          </h3>
          <Card className="overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-muted/50">
                  <tr>
                    <th className="text-left p-4 font-semibold">{t('features.comparisonTable.feature')}</th>
                    <th className="text-center p-4 font-semibold">{t('features.comparisonTable.learnai')}</th>
                    <th className="text-center p-4 font-semibold text-muted-foreground">{t('features.comparisonTable.chatgpt')}</th>
                    <th className="text-center p-4 font-semibold text-muted-foreground">{t('features.comparisonTable.byjus')}</th>
                  </tr>
                </thead>
                <tbody className="divide-y">
                  <tr>
                    <td className="p-4">{t('features.comparisonTable.textbook')}</td>
                    <td className="text-center p-4 text-success text-2xl">✓</td>
                    <td className="text-center p-4 text-destructive text-2xl">✗</td>
                    <td className="text-center p-4 text-destructive text-2xl">✗</td>
                  </tr>
                  <tr className="bg-muted/20">
                    <td className="p-4">{t('features.comparisonTable.noAnswers')}</td>
                    <td className="text-center p-4 text-success text-2xl">✓</td>
                    <td className="text-center p-4 text-destructive text-2xl">✗</td>
                    <td className="text-center p-4 text-muted-foreground">-</td>
                  </tr>
                  <tr>
                    <td className="p-4">{t('features.comparisonTable.unlocking')}</td>
                    <td className="text-center p-4 text-success text-2xl">✓</td>
                    <td className="text-center p-4 text-destructive text-2xl">✗</td>
                    <td className="text-center p-4 text-destructive text-2xl">✗</td>
                  </tr>
                  <tr className="bg-muted/20">
                    <td className="p-4">{t('features.comparisonTable.parentUpdates')}</td>
                    <td className="text-center p-4 text-success text-2xl">✓</td>
                    <td className="text-center p-4 text-destructive text-2xl">✗</td>
                    <td className="text-center p-4 text-muted-foreground">{t('features.comparisonTable.questionLimitsLimited')}</td>
                  </tr>
                  <tr>
                    <td className="p-4">{t('features.comparisonTable.questionLimits')}</td>
                    <td className="text-center p-4 font-bold text-success">{t('features.comparisonTable.questionLimitsLearnai')}</td>
                    <td className="text-center p-4 text-muted-foreground">{t('features.comparisonTable.questionLimitsOthers')}</td>
                    <td className="text-center p-4 text-muted-foreground">{t('features.comparisonTable.questionLimitsLimited')}</td>
                  </tr>
                  <tr className="bg-muted/20">
                    <td className="p-4">{t('features.comparisonTable.price')}</td>
                    <td className="text-center p-4 font-bold text-success">{t('features.comparisonTable.priceLearnai')}</td>
                    <td className="text-center p-4 text-muted-foreground">{t('features.comparisonTable.priceChatgpt')}</td>
                    <td className="text-center p-4 text-muted-foreground">{t('features.comparisonTable.priceByjus')}</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </Card>
        </div>
      </div>
    </section>
  );
};
