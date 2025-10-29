import { Card } from "@/components/ui/card";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { HelpCircle } from "lucide-react";
import { useTranslation } from "@/hooks/useTranslation";


export const FAQ = () => {
  const { t } = useTranslation();
  
  return (
    <section className="py-32 relative overflow-hidden bg-muted/20">
      <div className="absolute top-1/2 right-0 w-96 h-96 bg-accent/10 rounded-full blur-3xl animate-float" style={{ animationDelay: '2s' }} />
      
      <div className="container mx-auto px-4 relative z-10">
        <div className="text-center max-w-3xl mx-auto mb-20 space-y-6">
          <div className="inline-block animate-fade-in">
            <span className="px-4 py-2 rounded-full bg-accent/10 text-accent text-sm font-semibold font-display">
              ❓ {t('faq.badge')}
            </span>
          </div>
          <h2 className="text-4xl md:text-5xl lg:text-6xl font-bold font-display animate-fade-up">
            {t('faq.title')}{" "}
            <span className="text-gradient">{t('faq.titleHighlight')}</span>
          </h2>
          <p className="text-xl text-muted-foreground animate-fade-up leading-relaxed" style={{ animationDelay: '0.2s' }}>
            {t('faq.subtitle')}
          </p>
        </div>

        <div className="max-w-4xl mx-auto animate-fade-up" style={{ animationDelay: '0.3s' }}>
          <Card className="p-8 bg-card/80 backdrop-blur">
            <Accordion type="single" collapsible className="w-full space-y-4">
              {t('faq.questions').map((faq: any, index: number) => (
                <AccordionItem key={index} value={`item-${index}`} className="border-b-0">
                  <AccordionTrigger className="text-left hover:no-underline p-4 rounded-lg hover:bg-muted/50 transition-colors">
                    <div className="flex items-start gap-3">
                      <HelpCircle className="h-5 w-5 text-primary mt-1 flex-shrink-0" />
                      <span className="font-semibold">{faq.question}</span>
                    </div>
                  </AccordionTrigger>
                  <AccordionContent className="text-muted-foreground pl-12 pr-4 pb-4">
                    {faq.answer}
                  </AccordionContent>
                </AccordionItem>
              ))}
            </Accordion>
          </Card>

          {/* Still have questions CTA */}
          <div className="text-center mt-12">
            <Card className="inline-block p-6 bg-gradient-to-r from-primary/10 to-secondary/10 border-2 border-primary/20">
              <p className="text-lg font-semibold mb-2">{t('faq.stillHaveQuestions')}</p>
              <p className="text-muted-foreground mb-4">
                {t('faq.stillHaveQuestionsDesc')}
              </p>
              <div className="flex flex-wrap justify-center gap-4">
                <a href="#" className="text-primary hover:underline font-semibold">
                  {t('faq.contactSupport')}
                </a>
                <a href="#" className="text-primary hover:underline font-semibold">
                  {t('faq.joinDemo')}
                </a>
              </div>
            </Card>
          </div>
        </div>
      </div>
    </section>
  );
};
