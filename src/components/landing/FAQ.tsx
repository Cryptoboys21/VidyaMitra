import { Card } from "@/components/ui/card";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { HelpCircle } from "lucide-react";
import { useTranslation } from "@/hooks/useTranslation";

const faqs = [
  {
    question: "How is LearnAI different from ChatGPT?",
    answer: "ChatGPT gives direct answers, which encourages copying. LearnAI gives hints and guides students to solve problems themselves. This builds real understanding. Plus, we teach from YOUR textbook, not generic content."
  },
  {
    question: "Will my child get addicted to AI help?",
    answer: "No. We've designed the system to force independent thinking. Each hint impacts their score, and topics only unlock after passing tests. Students must understand, not just copy. The AI is a teacher, not a solution provider."
  },
  {
    question: "What if my child can't pass a topic test?",
    answer: "The AI will identify weak areas and provide additional practice questions. They can retake tests multiple times. We also send parents detailed reports so you know exactly where they're struggling and can provide additional support."
  },
  {
    question: "How do you ensure the AI teaches correctly?",
    answer: "Each subject has a specialized AI tutor trained on verified educational content. We align with major curricula (CBSE, ICSE, State Boards, IB, etc.). Every answer is fact-checked against authoritative sources. Plus, parents see everything in the daily dashboard."
  },
  {
    question: "Can I try before paying?",
    answer: "Yes! 7-day free trial. No credit card required. Upload your syllabus, see how the AI creates your learning path, and try a few topics. If you don't love it, cancel anytime."
  },
  {
    question: "What subjects do you support?",
    answer: "Math, Physics, Chemistry, Biology, Accounting, Economics, Computer Science, and more. Each subject has its own specialized AI tutor with subject-specific teaching methods."
  },
  {
    question: "What languages do you support?",
    answer: "Currently 10+ languages including English, Hindi, Spanish, French, Arabic, Portuguese, Bengali, Urdu, Tamil, and Telugu. Students can learn in their most comfortable language."
  },
  {
    question: "How does the daily parent dashboard work?",
    answer: "Every day, you get a summary showing: time spent studying, topics completed, test scores, areas where they struggled, and overall progress. You'll know exactly what your child is doing."
  },
  {
    question: "Can my child use this for homework help?",
    answer: "Yes, but we don't give answers. Students upload homework photos, and the AI provides step-by-step hints. This ensures they learn the process, not just copy solutions."
  },
  {
    question: "Is this only for India?",
    answer: "No! LearnAI is a global platform. We support curricula from 50+ countries and price fairly based on your location. Students from India to USA to Nigeria are using LearnAI."
  },
  {
    question: "What if we don't see improvement?",
    answer: "We offer a 60-day money-back guarantee. If your child doesn't show measurable improvement, we'll refund 100%. We're confident in our teaching method."
  },
  {
    question: "Do you have video lessons?",
    answer: "Currently, teaching is text-based with visual aids. Voice support is coming soon. Video explainers are planned for later this year. But our text-based teaching has proven highly effective."
  },
  {
    question: "What happens if I exceed my daily question limit?",
    answer: "You can upgrade to a higher plan instantly and continue studying right away. Or wait until tomorrow when your questions reset. Premium tier gets unlimited questions during exam mode, so you never have to stop during critical preparation."
  },
  {
    question: "Can I switch plans anytime?",
    answer: "Yes! Upgrades are instant - you can switch from Starter to Standard or Premium anytime and continue studying immediately. Downgrades take effect at the start of your next billing cycle, so you keep your current benefits until then."
  },
  {
    question: "Which plan should I choose?",
    answer: "Starter (₹49) is great for trying out 1-2 subjects. Standard (₹99) is our most popular - unlimited subjects, 50 questions/day covers full curriculum for most students. Premium (₹199) is for intensive exam prep with 100+ questions/day and weekly tutor calls. Start with Starter, upgrade when you need more."
  }
];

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
              {faqs.map((faq, index) => (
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
