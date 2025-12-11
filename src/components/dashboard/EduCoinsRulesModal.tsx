import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Info,
  Coins,
  Gift,
  Clock,
  AlertTriangle,
  CheckCircle,
  XCircle,
  HelpCircle,
  ChevronDown,
  Calendar,
  Target,
  Shield
} from 'lucide-react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from '@/components/ui/accordion';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Separator } from '@/components/ui/separator';
import { useCurrency } from '@/contexts/CurrencyContext';

// Rules and FAQs are now defined inside the component to use dynamic currency

interface EduCoinsRulesModalProps {
  trigger?: React.ReactNode;
}

export const EduCoinsRulesModal: React.FC<EduCoinsRulesModalProps> = ({ trigger }) => {
  const { convertPrice } = useCurrency();

  const rules = [
    {
      id: 'earning',
      icon: Coins,
      title: 'Earning Rules',
      color: 'text-green-500',
      bgColor: 'bg-green-100 dark:bg-green-950/50',
      items: [
        { rule: 'Maximum 2,000 EduCoins can be earned per month', icon: Target },
        { rule: 'Mastery test coins vary by attempt (100/50/25/10)', icon: CheckCircle },
        { rule: 'Daily practice of 45+ minutes earns 15 coins', icon: Clock },
        { rule: 'Streak bonuses are awarded at 3, 7, and 30 day milestones', icon: Calendar },
        { rule: 'Module mastery requires minimum score thresholds (85%/90%/95%)', icon: Shield },
        { rule: 'Daily challenges are limited to once per day', icon: XCircle },
      ]
    },
    {
      id: 'redemption',
      icon: Gift,
      title: 'Redemption Rules',
      color: 'text-purple-500',
      bgColor: 'bg-purple-100 dark:bg-purple-950/50',
      items: [
        { rule: 'Minimum redemption: 500 EduCoins', icon: CheckCircle },
        { rule: 'Maximum 3 redemptions per month', icon: Target },
        { rule: 'Redemption amounts must be in multiples of 100', icon: Coins },
        { rule: `Conversion rate: 100 coins = ${convertPrice(10)}`, icon: Gift },
        { rule: 'Vouchers delivered within 24-48 hours to registered email', icon: Clock },
        { rule: 'Redemptions are non-refundable once processed', icon: Shield },
      ]
    },
    {
      id: 'expiry',
      icon: Clock,
      title: 'Expiry Rules',
      color: 'text-orange-500',
      bgColor: 'bg-orange-100 dark:bg-orange-950/50',
      items: [
        { rule: 'EduCoins expire 6 months from the date earned', icon: Calendar },
        { rule: 'First-earned coins are used first (FIFO)', icon: CheckCircle },
        { rule: 'Expiring coins cannot be recovered once expired', icon: XCircle },
        { rule: 'You will receive notifications before coins expire', icon: AlertTriangle },
      ]
    }
  ];

  const faqs = [
    {
      question: 'How do I earn EduCoins?',
      answer: 'You can earn EduCoins by completing mastery tests (up to 100 coins per test), maintaining daily practice streaks (15 coins/day), achieving module mastery (75-500 coins), and completing daily challenges (20-30 coins).'
    },
    {
      question: 'When do my EduCoins expire?',
      answer: 'EduCoins expire 6 months from the date they were earned. We follow a First-In-First-Out (FIFO) policy, meaning older coins are used first when you redeem. You\'ll receive notifications before your coins expire.'
    },
    {
      question: 'What is the minimum amount to redeem?',
      answer: `The minimum redemption amount is 500 EduCoins, which equals a voucher worth ${convertPrice(50)}. You can redeem in multiples of 100 coins.`
    },
    {
      question: 'How many times can I redeem per month?',
      answer: 'You can redeem up to 3 times per month. This limit resets on the 1st of each month.'
    },
    {
      question: 'What happens if I miss a day in my streak?',
      answer: 'Missing a day of practice (less than 45 minutes) will reset your streak to zero. You\'ll need to start building your streak again from day 1.'
    },
    {
      question: 'How long does it take to receive my voucher?',
      answer: 'Voucher codes are typically delivered to your registered email within 24-48 hours of redemption. In some cases, it may take up to 72 hours during peak times.'
    },
    {
      question: 'Can I cancel a redemption?',
      answer: 'Once a redemption is processed, it cannot be cancelled or refunded. Please ensure you\'ve selected the correct voucher and amount before confirming.'
    },
    {
      question: 'Why is there a monthly earning limit?',
      answer: 'The 2,000 EduCoins monthly limit ensures fair distribution of rewards and maintains the sustainability of our rewards program. It also encourages consistent learning throughout the month.'
    }
  ];

  return (
    <Dialog>
      <DialogTrigger asChild>
        {trigger || (
          <Button variant="ghost" size="sm" className="gap-2">
            <Info className="w-4 h-4" />
            Rules & FAQ
          </Button>
        )}
      </DialogTrigger>
      <DialogContent className="max-w-2xl max-h-[90vh]">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <div className="bg-amber-100 dark:bg-amber-950/50 rounded-full p-2">
              <Coins className="w-5 h-5 text-amber-500" />
            </div>
            EduCoins Rules & FAQ
          </DialogTitle>
        </DialogHeader>

        <ScrollArea className="h-[60vh] pr-4">
          <div className="space-y-6">
            {/* Rules Section */}
            <div className="space-y-4">
              <h3 className="font-semibold text-lg flex items-center gap-2">
                <Shield className="w-5 h-5 text-primary" />
                Program Rules
              </h3>

              {rules.map((section) => (
                <motion.div
                  key={section.id}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="rounded-lg border border-border overflow-hidden"
                >
                  <div className={`${section.bgColor} p-3 flex items-center gap-3`}>
                    <section.icon className={`w-5 h-5 ${section.color}`} />
                    <h4 className="font-semibold">{section.title}</h4>
                  </div>
                  <div className="p-3 space-y-2">
                    {section.items.map((item, index) => (
                      <div key={index} className="flex items-start gap-2 text-sm">
                        <item.icon className="w-4 h-4 text-muted-foreground mt-0.5 shrink-0" />
                        <span>{item.rule}</span>
                      </div>
                    ))}
                  </div>
                </motion.div>
              ))}
            </div>

            <Separator />

            {/* Quick Reference */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
              <div className="bg-green-50 dark:bg-green-950/30 rounded-lg p-3 text-center">
                <p className="text-2xl font-bold text-green-600">2,000</p>
                <p className="text-xs text-muted-foreground">Max Coins/Month</p>
              </div>
              <div className="bg-purple-50 dark:bg-purple-950/30 rounded-lg p-3 text-center">
                <p className="text-2xl font-bold text-purple-600">500</p>
                <p className="text-xs text-muted-foreground">Min Redemption</p>
              </div>
              <div className="bg-blue-50 dark:bg-blue-950/30 rounded-lg p-3 text-center">
                <p className="text-2xl font-bold text-blue-600">3x</p>
                <p className="text-xs text-muted-foreground">Max Redemptions/Month</p>
              </div>
              <div className="bg-orange-50 dark:bg-orange-950/30 rounded-lg p-3 text-center">
                <p className="text-2xl font-bold text-orange-600">6</p>
                <p className="text-xs text-muted-foreground">Months Validity</p>
              </div>
            </div>

            <Separator />

            {/* FAQ Section */}
            <div className="space-y-4">
              <h3 className="font-semibold text-lg flex items-center gap-2">
                <HelpCircle className="w-5 h-5 text-primary" />
                Frequently Asked Questions
              </h3>

              <Accordion type="single" collapsible className="w-full">
                {faqs.map((faq, index) => (
                  <AccordionItem key={index} value={`faq-${index}`}>
                    <AccordionTrigger className="text-left text-sm">
                      {faq.question}
                    </AccordionTrigger>
                    <AccordionContent className="text-sm text-muted-foreground">
                      {faq.answer}
                    </AccordionContent>
                  </AccordionItem>
                ))}
              </Accordion>
            </div>

            {/* Support Note */}
            <div className="bg-muted/50 rounded-lg p-4 text-center">
              <p className="text-sm text-muted-foreground">
                Need more help? Contact our support team at{' '}
                <a href="mailto:support@example.com" className="text-primary hover:underline">
                  support@example.com
                </a>
              </p>
            </div>
          </div>
        </ScrollArea>
      </DialogContent>
    </Dialog>
  );
};