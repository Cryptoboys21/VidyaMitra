import { motion } from "framer-motion";
import { Lightbulb, Clock, Target, Flame, Trophy, Zap } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

const tips = [
  {
    icon: Trophy,
    title: "Ace Your First Attempt",
    description: "Passing a mastery test on your first try gives you 100 coins - that's 10x more than the 4th attempt!",
    action: "Study well before testing",
    color: "text-amber-500",
    bgColor: "bg-amber-500/10"
  },
  {
    icon: Clock,
    title: "Study During Peak Hours",
    description: "Complete daily challenges between 6-8 AM or 8-10 PM to earn an extra 10 coin bonus.",
    action: "Set your schedule",
    color: "text-blue-500",
    bgColor: "bg-blue-500/10"
  },
  {
    icon: Flame,
    title: "Never Break Your Streak",
    description: "A 30-day streak gives you 500 bonus coins + a badge. One missed day resets everything!",
    action: "Set daily reminders",
    color: "text-red-500",
    bgColor: "bg-red-500/10"
  },
  {
    icon: Target,
    title: "Focus on Weak Topics First",
    description: "Improving weak areas boosts your overall average faster, unlocking chapter and subject mastery rewards.",
    action: "Check analytics",
    color: "text-emerald-500",
    bgColor: "bg-emerald-500/10"
  },
  {
    icon: Zap,
    title: "Don't Wait to Redeem",
    description: "Coins expire in 6 months! Redeem regularly instead of hoarding to avoid losing your earnings.",
    action: "Redeem wisely",
    color: "text-purple-500",
    bgColor: "bg-purple-500/10"
  }
];

export const ProTips = () => {
  return (
    <section className="py-20">
      <div className="container mx-auto px-4">
        <motion.div
          className="text-center mb-16"
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
        >
          <Badge className="mb-4 bg-yellow-500/10 text-yellow-600 dark:text-yellow-400 border-yellow-500/30">
            <Lightbulb className="w-3 h-3 mr-1" />
            Maximize Your Earnings
          </Badge>
          <h2 className="text-3xl md:text-4xl font-bold mb-4">
            Pro Tips for Maximum Coins
          </h2>
          <p className="text-muted-foreground max-w-2xl mx-auto">
            Smart strategies from top earners to help you get the most out of EduCoins
          </p>
        </motion.div>

        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6 max-w-5xl mx-auto">
          {tips.map((tip, index) => (
            <motion.div
              key={index}
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: index * 0.1 }}
              className={index === tips.length - 1 && tips.length % 3 !== 0 ? "md:col-span-2 lg:col-span-1" : ""}
            >
              <Card className="h-full hover:shadow-lg transition-all duration-300 group overflow-hidden border-2 border-transparent hover:border-primary/20">
                <CardContent className="p-6">
                  <div className="flex items-start gap-4">
                    <div className={`w-12 h-12 rounded-xl ${tip.bgColor} flex items-center justify-center shrink-0 shadow-sm group-hover:scale-110 transition-transform`}>
                      <tip.icon className={`w-6 h-6 ${tip.color}`} />
                    </div>
                    <div className="flex-1">
                      <h3 className="font-semibold mb-2">{tip.title}</h3>
                      <p className="text-sm text-muted-foreground mb-3">{tip.description}</p>
                      <Badge variant="outline" className="text-xs">
                        💡 {tip.action}
                      </Badge>
                    </div>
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
