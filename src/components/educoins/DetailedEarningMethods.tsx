import { motion } from "framer-motion";
import { Trophy, Flame, Target, Zap, Star, AlertTriangle, Clock, CheckCircle2, Coins } from "lucide-react";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

const earningMethods = [
  {
    id: "mastery-tests",
    title: "Mastery Tests",
    icon: Trophy,
    color: "text-blue-500",
    bgColor: "bg-blue-500/10",
    borderColor: "border-blue-500/20",
    description: "Pass topic mastery tests to earn coins. First attempt rewards the most!",
    tiers: [
      { label: "1st Attempt Pass", coins: 100, highlight: true, icon: Star },
      { label: "2nd Attempt Pass", coins: 50, icon: CheckCircle2 },
      { label: "3rd Attempt Pass", coins: 25, icon: CheckCircle2 },
      { label: "4th+ Attempt Pass", coins: 10, icon: CheckCircle2 }
    ],
    requirement: "Minimum 70% score required to pass",
    tip: "Study thoroughly before your first attempt - it's worth 10x more coins!"
  },
  {
    id: "streaks",
    title: "Learning Streaks",
    icon: Flame,
    color: "text-orange-500",
    bgColor: "bg-orange-500/10",
    borderColor: "border-orange-500/20",
    description: "Maintain daily practice consistency for bonus coins and badges!",
    tiers: [
      { label: "Daily Practice (45+ mins)", coins: 15, icon: Clock },
      { label: "3-Day Streak Bonus", coins: 45, icon: Flame },
      { label: "7-Day Streak Bonus", coins: 105, icon: Flame },
      { label: "30-Day Streak Bonus", coins: 500, highlight: true, badge: "🏆 + Badge", icon: Star }
    ],
    requirement: "Minimum 45 minutes of active learning per day",
    warning: "Missing a single day resets your streak to zero!",
    tip: "Set a daily reminder to never break your streak."
  },
  {
    id: "module-mastery",
    title: "Module Mastery",
    icon: Target,
    color: "text-emerald-500",
    bgColor: "bg-emerald-500/10",
    borderColor: "border-emerald-500/20",
    description: "Achieve high average scores across topics, chapters, and subjects.",
    tiers: [
      { label: "Topic Mastery (85% avg)", coins: 75, icon: CheckCircle2 },
      { label: "Chapter Mastery (90% avg)", coins: 200, icon: CheckCircle2 },
      { label: "Subject Mastery (95% avg)", coins: 500, highlight: true, icon: Star }
    ],
    requirement: "Scores calculated from your mastery test performance",
    tip: "Focus on weak topics first to improve your overall average."
  },
  {
    id: "daily-challenges",
    title: "Daily Challenges",
    icon: Zap,
    color: "text-purple-500",
    bgColor: "bg-purple-500/10",
    borderColor: "border-purple-500/20",
    description: "Complete daily practice challenges for extra coins!",
    tiers: [
      { label: "10 Questions (90%+ accuracy)", coins: 20, icon: CheckCircle2 },
      { label: "Peak Hour Bonus (6-8 AM)", coins: 10, badge: "⏰ Morning", icon: Clock },
      { label: "Peak Hour Bonus (8-10 PM)", coins: 10, badge: "🌙 Evening", icon: Clock }
    ],
    requirement: "Limited to 1 challenge per day",
    tip: "Study during peak hours to earn the extra 10 coin bonus!"
  }
];

export const DetailedEarningMethods = () => {
  return (
    <section className="py-20">
      <div className="container mx-auto px-4">
        <motion.div
          className="text-center mb-16"
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
        >
          <Badge className="mb-4 bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/30">
            <Coins className="w-3 h-3 mr-1" />
            Detailed Breakdown
          </Badge>
          <h2 className="text-3xl md:text-4xl font-bold mb-4">
            Exactly How to Earn EduCoins
          </h2>
          <p className="text-muted-foreground max-w-2xl mx-auto">
            Every coin value, every bonus, every rule - all in one place. No hidden surprises!
          </p>
        </motion.div>

        <div className="grid md:grid-cols-2 gap-8 max-w-6xl mx-auto">
          {earningMethods.map((method, index) => (
            <motion.div
              key={method.id}
              initial={{ opacity: 0, y: 30 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: index * 0.1 }}
            >
              <Card className="h-full hover:shadow-lg transition-all duration-300 overflow-hidden group border-2 border-transparent hover:border-primary/20">
                {/* Header */}
                <CardHeader className={`${method.bgColor} p-6 border-b ${method.borderColor}`}>
                  <div className="flex items-start justify-between">
                    <div className="flex items-center gap-4">
                      <div className={`w-14 h-14 rounded-2xl ${method.bgColor} border ${method.borderColor} flex items-center justify-center shadow-sm group-hover:scale-110 transition-transform`}>
                        <method.icon className={`w-7 h-7 ${method.color}`} />
                      </div>
                      <div>
                        <h3 className="text-xl font-bold">{method.title}</h3>
                        <p className="text-sm text-muted-foreground">{method.description}</p>
                      </div>
                    </div>
                  </div>
                </CardHeader>

                <CardContent className="p-6 space-y-4">
                  {/* Reward Tiers */}
                  <div className="space-y-2">
                    {method.tiers.map((tier, i) => (
                      <motion.div
                        key={i}
                        initial={{ opacity: 0, x: -10 }}
                        whileInView={{ opacity: 1, x: 0 }}
                        viewport={{ once: true }}
                        transition={{ delay: 0.3 + i * 0.1 }}
                        className={`flex items-center justify-between p-3 rounded-lg ${
                          tier.highlight 
                            ? 'bg-amber-500/10 border border-amber-500/30' 
                            : 'bg-muted/50'
                        }`}
                      >
                        <div className="flex items-center gap-2">
                          <tier.icon className={`w-4 h-4 ${tier.highlight ? 'text-amber-500' : 'text-muted-foreground'}`} />
                          <span className="text-sm font-medium">{tier.label}</span>
                          {tier.badge && (
                            <Badge variant="secondary" className="text-xs">
                              {tier.badge}
                            </Badge>
                          )}
                        </div>
                        <div className="flex items-center gap-1">
                          <Coins className={`w-4 h-4 ${tier.highlight ? 'text-amber-500' : 'text-muted-foreground'}`} />
                          <span className={`font-bold ${tier.highlight ? 'text-amber-600 dark:text-amber-400 text-lg' : ''}`}>
                            +{tier.coins}
                          </span>
                        </div>
                      </motion.div>
                    ))}
                  </div>

                  {/* Requirement */}
                  <div className="flex items-start gap-2 p-3 bg-blue-500/5 rounded-lg border border-blue-500/20">
                    <CheckCircle2 className="w-4 h-4 text-blue-500 mt-0.5 shrink-0" />
                    <p className="text-xs text-muted-foreground">{method.requirement}</p>
                  </div>

                  {/* Warning (if exists) */}
                  {method.warning && (
                    <div className="flex items-start gap-2 p-3 bg-destructive/5 rounded-lg border border-destructive/20">
                      <AlertTriangle className="w-4 h-4 text-destructive mt-0.5 shrink-0" />
                      <p className="text-xs text-destructive">{method.warning}</p>
                    </div>
                  )}

                  {/* Pro Tip */}
                  <div className="flex items-start gap-2 p-3 bg-amber-500/5 rounded-lg border border-amber-500/20">
                    <Star className="w-4 h-4 text-amber-500 mt-0.5 shrink-0" />
                    <p className="text-xs text-amber-700 dark:text-amber-300">
                      <strong>Pro Tip:</strong> {method.tip}
                    </p>
                  </div>
                </CardContent>
              </Card>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
};
