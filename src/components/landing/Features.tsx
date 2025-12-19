import { Card } from "@/components/ui/card";
import { Lock, Lightbulb, GraduationCap, BarChart3, Globe, Check, X } from "lucide-react";
import { useTranslation } from "@/hooks/useTranslation";

const featureIcons = [Lock, Lightbulb, GraduationCap, BarChart3, Globe];

export const Features = () => {
  const { t } = useTranslation();
  const featuresData = t('features.cards') as any[];
  
  return (
    <section className="py-24 relative">
      <div className="container mx-auto px-4 max-w-6xl">
        {/* Header */}
        <div className="text-center max-w-2xl mx-auto mb-16 space-y-4">
          <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-primary/10 text-primary text-sm font-medium">
            💡 {t('features.badge')}
          </span>
          <h2 className="text-3xl md:text-4xl font-bold text-foreground">
            {t('features.title')}{" "}
            <span className="text-primary">{t('features.titleHighlight')}</span>
          </h2>
          <p className="text-muted-foreground">
            {t('features.subtitle')}
          </p>
        </div>
        
        {/* Feature Cards */}
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6 mb-16">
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

        {/* Simple Comparison */}
        <Card variant="default" className="overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-muted/50">
                <tr>
                  <th className="text-left p-4 font-medium">{t('features.comparisonTable.feature')}</th>
                  <th className="text-center p-4 font-medium text-primary">{t('features.comparisonTable.learnai')}</th>
                  <th className="text-center p-4 font-medium text-muted-foreground">{t('features.comparisonTable.chatgpt')}</th>
                  <th className="text-center p-4 font-medium text-muted-foreground">{t('features.comparisonTable.byjus')}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                <tr>
                  <td className="p-4">{t('features.comparisonTable.textbook')}</td>
                  <td className="text-center p-4"><Check className="h-4 w-4 text-success mx-auto" /></td>
                  <td className="text-center p-4"><X className="h-4 w-4 text-muted-foreground mx-auto" /></td>
                  <td className="text-center p-4"><X className="h-4 w-4 text-muted-foreground mx-auto" /></td>
                </tr>
                <tr className="bg-muted/20">
                  <td className="p-4">{t('features.comparisonTable.noAnswers')}</td>
                  <td className="text-center p-4"><Check className="h-4 w-4 text-success mx-auto" /></td>
                  <td className="text-center p-4"><X className="h-4 w-4 text-muted-foreground mx-auto" /></td>
                  <td className="text-center p-4 text-muted-foreground">—</td>
                </tr>
                <tr>
                  <td className="p-4">{t('features.comparisonTable.unlocking')}</td>
                  <td className="text-center p-4"><Check className="h-4 w-4 text-success mx-auto" /></td>
                  <td className="text-center p-4"><X className="h-4 w-4 text-muted-foreground mx-auto" /></td>
                  <td className="text-center p-4"><X className="h-4 w-4 text-muted-foreground mx-auto" /></td>
                </tr>
                <tr className="bg-muted/20">
                  <td className="p-4">{t('features.comparisonTable.parentUpdates')}</td>
                  <td className="text-center p-4"><Check className="h-4 w-4 text-success mx-auto" /></td>
                  <td className="text-center p-4"><X className="h-4 w-4 text-muted-foreground mx-auto" /></td>
                  <td className="text-center p-4 text-muted-foreground">{t('features.comparisonTable.questionLimitsLimited')}</td>
                </tr>
                <tr>
                  <td className="p-4">{t('features.comparisonTable.price')}</td>
                  <td className="text-center p-4 text-success font-medium">{t('features.comparisonTable.priceLearnai')}</td>
                  <td className="text-center p-4 text-muted-foreground">{t('features.comparisonTable.priceChatgpt')}</td>
                  <td className="text-center p-4 text-muted-foreground">{t('features.comparisonTable.priceByjus')}</td>
                </tr>
              </tbody>
            </table>
          </div>
        </Card>
      </div>
    </section>
  );
};
