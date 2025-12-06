import { Card } from "@/components/ui/card";
import { Lock, Unlock, Lightbulb, GraduationCap, BarChart3, Globe, BookOpen, Target, TrendingUp, CheckCircle2 } from "lucide-react";
import { useTranslation } from "@/hooks/useTranslation";

const featureIcons = [
  { icon: <Lock className="h-7 w-7" />, color: "from-primary to-secondary", bgIcon: <BookOpen className="h-20 w-20" /> },
  { icon: <Lightbulb className="h-7 w-7" />, color: "from-secondary to-accent", bgIcon: <Target className="h-20 w-20" /> },
  { icon: <GraduationCap className="h-7 w-7" />, color: "from-accent to-success", bgIcon: <TrendingUp className="h-20 w-20" /> },
  { icon: <BarChart3 className="h-7 w-7" />, color: "from-success to-primary", bgIcon: <CheckCircle2 className="h-20 w-20" /> },
  { icon: <Globe className="h-7 w-7" />, color: "from-primary to-secondary", bgIcon: <Globe className="h-20 w-20" /> }
];

export const Features = () => {
  const { t } = useTranslation();
  
  return (
    <section className="py-24 relative overflow-hidden bg-gradient-to-b from-muted/20 to-background">
      {/* Subtle background pattern */}
      <div className="absolute inset-0 opacity-[0.02]" style={{
        backgroundImage: `url("data:image/svg+xml,%3Csvg width='40' height='40' viewBox='0 0 40 40' xmlns='http://www.w3.org/2000/svg'%3E%3Cg fill='%23000' fill-opacity='1' fill-rule='evenodd'%3E%3Cpath d='M0 38.59l2.83-2.83 1.41 1.41L1.41 40H0v-1.41zM0 1.4l2.83 2.83 1.41-1.41L1.41 0H0v1.41zM38.59 40l-2.83-2.83 1.41-1.41L40 38.59V40h-1.41zM40 1.41l-2.83 2.83-1.41-1.41L38.59 0H40v1.41zM20 18.6l2.83-2.83 1.41 1.41L21.41 20l2.83 2.83-1.41 1.41L20 21.41l-2.83 2.83-1.41-1.41L18.59 20l-2.83-2.83 1.41-1.41L20 18.59z'/%3E%3C/g%3E%3C/svg%3E")`,
      }} />
      
      <div className="container mx-auto px-4 relative z-10">
        <div className="text-center max-w-3xl mx-auto mb-16 space-y-5">
          <div className="inline-block animate-fade-in">
            <span className="px-4 py-2 rounded-full bg-primary/10 text-primary text-sm font-semibold font-display border border-primary/20">
              💡 {t('features.badge')}
            </span>
          </div>
          <h2 className="text-3xl md:text-4xl lg:text-5xl font-bold font-display animate-fade-up">
            {t('features.title')}{" "}
            <span className="text-gradient">{t('features.titleHighlight')}</span>
          </h2>
          <p className="text-lg text-muted-foreground animate-fade-up leading-relaxed" style={{ animationDelay: '0.2s' }}>
            {t('features.subtitle')}
          </p>
        </div>
        
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6 max-w-7xl mx-auto mb-16">
          {t('features.cards').map((feature: any, index: number) => {
            const iconData = featureIcons[index];
            return (
              <Card 
                key={index}
                className="group relative p-6 overflow-hidden hover:shadow-xl transition-all duration-500 border border-border/50 bg-card hover:-translate-y-1 animate-fade-up"
                style={{ animationDelay: `${index * 0.1}s` }}
              >
                {/* Decorative background icon */}
                <div className="absolute -top-4 -right-4 text-muted/5 group-hover:text-primary/5 transition-colors duration-500">
                  {iconData.bgIcon}
                </div>
                
                {/* Gradient overlay on hover */}
                <div className={`absolute inset-0 bg-gradient-to-br ${iconData.color} opacity-0 group-hover:opacity-[0.03] transition-opacity duration-500`} />
                
                <div className="relative space-y-5">
                  {/* Icon container */}
                  <div className={`p-3.5 rounded-xl bg-gradient-to-br ${iconData.color} w-fit shadow-md group-hover:shadow-lg transition-all duration-500 group-hover:scale-105`}>
                    <div className="text-primary-foreground">
                      {iconData.icon}
                    </div>
                  </div>
                  
                  <div className="space-y-4">
                    <h3 className="text-lg font-semibold font-display leading-snug pr-8">
                      {feature.title}
                    </h3>
                    
                    <div className="space-y-2.5">
                      <div className="p-3 rounded-lg bg-destructive/5 border border-destructive/10">
                        <p className="text-destructive text-sm">{feature.problem}</p>
                      </div>
                      
                      <div className="p-3 rounded-lg bg-primary/5 border border-primary/10">
                        <p className="text-primary text-sm font-medium">{feature.solution}</p>
                      </div>
                      
                      <div className="p-3 rounded-lg bg-success/5 border border-success/10">
                        <p className="text-success text-sm">{feature.benefit}</p>
                      </div>
                    </div>
                    
                    <div className="pt-1">
                      <div className="px-3 py-2 rounded-lg bg-muted/50 text-xs font-mono text-center text-muted-foreground border border-border/50">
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
          <h3 className="text-2xl font-bold text-center mb-8 font-display">
            {t('features.comparisonTitle')}
          </h3>
          <Card className="overflow-hidden border border-border/50 shadow-lg">
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-muted/30">
                  <tr>
                    <th className="text-left p-4 font-semibold text-sm">{t('features.comparisonTable.feature')}</th>
                    <th className="text-center p-4 font-semibold text-sm">
                      <span className="text-gradient">{t('features.comparisonTable.learnai')}</span>
                    </th>
                    <th className="text-center p-4 font-semibold text-sm text-muted-foreground">{t('features.comparisonTable.chatgpt')}</th>
                    <th className="text-center p-4 font-semibold text-sm text-muted-foreground">{t('features.comparisonTable.byjus')}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border/50">
                  <tr className="hover:bg-muted/20 transition-colors">
                    <td className="p-4 text-sm">{t('features.comparisonTable.textbook')}</td>
                    <td className="text-center p-4 text-success text-xl">✓</td>
                    <td className="text-center p-4 text-destructive/70 text-xl">✗</td>
                    <td className="text-center p-4 text-destructive/70 text-xl">✗</td>
                  </tr>
                  <tr className="bg-muted/10 hover:bg-muted/20 transition-colors">
                    <td className="p-4 text-sm">{t('features.comparisonTable.noAnswers')}</td>
                    <td className="text-center p-4 text-success text-xl">✓</td>
                    <td className="text-center p-4 text-destructive/70 text-xl">✗</td>
                    <td className="text-center p-4 text-muted-foreground">-</td>
                  </tr>
                  <tr className="hover:bg-muted/20 transition-colors">
                    <td className="p-4 text-sm">{t('features.comparisonTable.unlocking')}</td>
                    <td className="text-center p-4 text-success text-xl">✓</td>
                    <td className="text-center p-4 text-destructive/70 text-xl">✗</td>
                    <td className="text-center p-4 text-destructive/70 text-xl">✗</td>
                  </tr>
                  <tr className="bg-muted/10 hover:bg-muted/20 transition-colors">
                    <td className="p-4 text-sm">{t('features.comparisonTable.parentUpdates')}</td>
                    <td className="text-center p-4 text-success text-xl">✓</td>
                    <td className="text-center p-4 text-destructive/70 text-xl">✗</td>
                    <td className="text-center p-4 text-muted-foreground text-xs">{t('features.comparisonTable.questionLimitsLimited')}</td>
                  </tr>
                  <tr className="hover:bg-muted/20 transition-colors">
                    <td className="p-4 text-sm">{t('features.comparisonTable.questionLimits')}</td>
                    <td className="text-center p-4 font-bold text-success text-sm">{t('features.comparisonTable.questionLimitsLearnai')}</td>
                    <td className="text-center p-4 text-muted-foreground text-xs">{t('features.comparisonTable.questionLimitsOthers')}</td>
                    <td className="text-center p-4 text-muted-foreground text-xs">{t('features.comparisonTable.questionLimitsLimited')}</td>
                  </tr>
                  <tr className="bg-primary/5 hover:bg-primary/10 transition-colors">
                    <td className="p-4 text-sm font-medium">{t('features.comparisonTable.price')}</td>
                    <td className="text-center p-4 font-bold text-success">{t('features.comparisonTable.priceLearnai')}</td>
                    <td className="text-center p-4 text-muted-foreground text-sm">{t('features.comparisonTable.priceChatgpt')}</td>
                    <td className="text-center p-4 text-muted-foreground text-sm">{t('features.comparisonTable.priceByjus')}</td>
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