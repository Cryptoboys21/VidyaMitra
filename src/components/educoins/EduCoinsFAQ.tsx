import { motion } from "framer-motion";
import { HelpCircle, MessageCircle } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { Button } from "@/components/ui/button";
import { useNavigate } from "react-router-dom";
import { useCurrency } from "@/contexts/CurrencyContext";

export const EduCoinsFAQ = () => {
  const navigate = useNavigate();
  const { convertPrice } = useCurrency();

  const faqs = [
    {
      question: "How do I earn EduCoins?",
      answer: "You can earn EduCoins through 4 main activities: (1) Mastery Tests - up to 100 coins per test on first attempt, (2) Daily Practice Streaks - 15 coins/day plus streak bonuses at 3, 7, and 30 days, (3) Module Mastery - 75-500 coins for achieving high averages in topics/chapters/subjects, and (4) Daily Challenges - 20-30 coins for completing practice sessions."
    },
    {
      question: "When do my EduCoins expire?",
      answer: "EduCoins expire 6 months from the date they were earned. We follow a First-In-First-Out (FIFO) policy, meaning your oldest coins are used first when you redeem. You'll receive email notifications before your coins expire so you can redeem them in time."
    },
    {
      question: "What is the minimum amount to redeem?",
      answer: `The minimum redemption amount is 500 EduCoins, which equals a voucher worth ${convertPrice(50)}. You can only redeem in multiples of 100 coins (e.g., 500, 600, 700 coins etc.).`
    },
    {
      question: "How many times can I redeem per month?",
      answer: "You can redeem up to 3 times per month. This limit resets on the 1st of each calendar month. Plan your redemptions wisely - some users prefer to save up and redeem larger amounts!"
    },
    {
      question: "What happens if I miss a day in my streak?",
      answer: "Missing a day of practice (less than 45 minutes of active learning) will reset your streak to zero. You'll need to start building your streak again from day 1. We recommend setting daily reminders to maintain your streak!"
    },
    {
      question: "How long does it take to receive my voucher?",
      answer: "Voucher codes are typically delivered to your registered email within 24-48 hours of redemption. During peak times (month-end, festivals), it may take up to 72 hours. Always check your spam/junk folder if you don't see the email."
    },
    {
      question: "Can I cancel or refund a redemption?",
      answer: "Once a redemption is processed, it cannot be cancelled or refunded. This is because we immediately purchase the voucher from our partners. Please double-check your selection and coin amount before confirming redemption."
    },
    {
      question: "Why is there a monthly earning limit?",
      answer: "The 2,000 EduCoins monthly limit ensures fair distribution of rewards across all students and maintains the sustainability of our rewards program. It also encourages consistent learning throughout the month rather than cramming."
    },
    {
      question: "What brands can I redeem vouchers for?",
      answer: "We offer vouchers from 50+ popular brands including Amazon, Flipkart, Swiggy, Zomato, Netflix, Spotify, BookMyShow, Myntra, and many more across categories like Shopping, Food, Entertainment, and Education."
    },
    {
      question: "Can I transfer EduCoins to another user?",
      answer: "No, EduCoins are non-transferable and tied to your account. Each student earns and redeems their own coins. This prevents any misuse of the rewards system."
    }
  ];

  return (
    <section className="py-20">
      <div className="container mx-auto px-4">
        <motion.div
          className="text-center mb-16"
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
        >
          <Badge className="mb-4 bg-primary/10 text-primary border-primary/30">
            <HelpCircle className="w-3 h-3 mr-1" />
            Got Questions?
          </Badge>
          <h2 className="text-3xl md:text-4xl font-bold mb-4">
            Frequently Asked Questions
          </h2>
          <p className="text-muted-foreground max-w-2xl mx-auto">
            Everything you need to know about EduCoins, earning, and redeeming
          </p>
        </motion.div>

        <div className="max-w-4xl mx-auto">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
          >
            <Card className="overflow-hidden">
              <CardContent className="p-0">
                <Accordion type="single" collapsible className="w-full">
                  {faqs.map((faq, index) => (
                    <AccordionItem 
                      key={index} 
                      value={`faq-${index}`}
                      className="border-b last:border-0"
                    >
                      <AccordionTrigger className="px-6 py-4 text-left hover:no-underline hover:bg-muted/50 transition-colors">
                        <span className="font-medium pr-4">{faq.question}</span>
                      </AccordionTrigger>
                      <AccordionContent className="px-6 pb-4 text-muted-foreground">
                        {faq.answer}
                      </AccordionContent>
                    </AccordionItem>
                  ))}
                </Accordion>
              </CardContent>
            </Card>
          </motion.div>

          {/* Still Need Help */}
          <motion.div
            className="mt-8 text-center"
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
          >
            <Card className="bg-muted/50">
              <CardContent className="p-6">
                <MessageCircle className="w-10 h-10 text-primary mx-auto mb-4" />
                <h3 className="font-semibold mb-2">Still have questions?</h3>
                <p className="text-sm text-muted-foreground mb-4">
                  Our support team is here to help you 24/7
                </p>
                <Button 
                  variant="outline"
                  onClick={() => navigate("/contact")}
                >
                  Contact Support
                </Button>
              </CardContent>
            </Card>
          </motion.div>
        </div>
      </div>
    </section>
  );
};
