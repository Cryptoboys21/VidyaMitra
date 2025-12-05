import React from 'react';
import { motion } from 'framer-motion';
import { 
  BookOpen, 
  Flame, 
  Target, 
  Zap, 
  Clock,
  Award,
  TrendingUp,
  Sparkles
} from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';

const earningCategories = [
  {
    id: 'mastery_test',
    title: 'Mastery Tests',
    icon: BookOpen,
    color: 'from-blue-500 to-cyan-500',
    bgColor: 'bg-blue-100 dark:bg-blue-950/50',
    iconColor: 'text-blue-500',
    percentage: '50%',
    description: 'Earn coins by passing topic mastery tests',
    rewards: [
      { label: '1st Attempt', coins: 100, highlight: true },
      { label: '2nd Attempt', coins: 50 },
      { label: '3rd Attempt', coins: 25 },
      { label: '4th+ Attempt', coins: 10 },
    ],
    tip: 'Pro tip: Study well and pass on the first attempt for maximum coins!'
  },
  {
    id: 'streaks',
    title: 'Consistency Streaks',
    icon: Flame,
    color: 'from-orange-500 to-red-500',
    bgColor: 'bg-orange-100 dark:bg-orange-950/50',
    iconColor: 'text-orange-500',
    percentage: '20%',
    description: 'Keep your learning streak alive for bonus coins',
    rewards: [
      { label: 'Daily Practice (45+ mins)', coins: 15 },
      { label: '3-Day Streak Bonus', coins: 45 },
      { label: '7-Day Streak Bonus', coins: 105 },
      { label: '30-Day Streak Bonus', coins: 500, highlight: true, badge: '+ Badge 🏆' },
    ],
    tip: 'Warning: Missing a day resets your streak!'
  },
  {
    id: 'module_mastery',
    title: 'Module Mastery',
    icon: Target,
    color: 'from-green-500 to-emerald-500',
    bgColor: 'bg-green-100 dark:bg-green-950/50',
    iconColor: 'text-green-500',
    percentage: '20%',
    description: 'Master topics, chapters, and subjects for big rewards',
    rewards: [
      { label: 'Topic Mastery (85% avg)', coins: 75 },
      { label: 'Chapter Mastery (90% avg)', coins: 200 },
      { label: 'Subject Mastery (95% avg)', coins: 500, highlight: true },
    ],
    tip: 'Higher scores = More recognition + Maximum coins!'
  },
  {
    id: 'daily_challenge',
    title: 'Daily Challenges',
    icon: Zap,
    color: 'from-purple-500 to-pink-500',
    bgColor: 'bg-purple-100 dark:bg-purple-950/50',
    iconColor: 'text-purple-500',
    percentage: 'Bonus',
    description: 'Complete daily challenges for extra coins',
    rewards: [
      { label: '10 Questions (90%+ accuracy)', coins: 20 },
      { label: 'Peak Hour Bonus (6-8 AM / 8-10 PM)', coins: 10, badge: '⏰' },
    ],
    tip: 'Limited to 1x per day - make it count!'
  },
];

const containerVariants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: {
      staggerChildren: 0.1
    }
  }
};

const itemVariants = {
  hidden: { opacity: 0, y: 20 },
  visible: { opacity: 1, y: 0 }
};

export const EduCoinsEarningGuide: React.FC = () => {
  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="text-center">
        <motion.div
          initial={{ scale: 0 }}
          animate={{ scale: 1 }}
          transition={{ type: 'spring', duration: 0.6 }}
          className="inline-flex items-center gap-2 bg-gradient-to-r from-amber-100 to-orange-100 dark:from-amber-950/50 dark:to-orange-950/50 rounded-full px-4 py-2 mb-4"
        >
          <Sparkles className="w-5 h-5 text-amber-500" />
          <span className="font-semibold text-amber-700 dark:text-amber-400">How to Earn EduCoins</span>
        </motion.div>
        <p className="text-muted-foreground max-w-xl mx-auto">
          Learn more, earn more! Here's everything you need to know about earning EduCoins
        </p>
      </div>

      {/* Earning Categories */}
      <motion.div
        variants={containerVariants}
        initial="hidden"
        animate="visible"
        className="grid grid-cols-1 md:grid-cols-2 gap-4"
      >
        {earningCategories.map((category) => (
          <motion.div key={category.id} variants={itemVariants}>
            <Card className="h-full hover:shadow-lg transition-shadow duration-300 overflow-hidden">
              {/* Gradient Header */}
              <div className={`bg-gradient-to-r ${category.color} p-4`}>
                <div className="flex items-center justify-between text-white">
                  <div className="flex items-center gap-3">
                    <div className="bg-white/20 backdrop-blur-sm rounded-xl p-2">
                      <category.icon className="w-6 h-6" />
                    </div>
                    <div>
                      <h3 className="font-bold text-lg">{category.title}</h3>
                      <p className="text-white/80 text-sm">{category.description}</p>
                    </div>
                  </div>
                  <Badge className="bg-white/20 text-white border-0">
                    {category.percentage}
                  </Badge>
                </div>
              </div>

              <CardContent className="p-4">
                {/* Rewards List */}
                <div className="space-y-2 mb-4">
                  {category.rewards.map((reward, index) => (
                    <motion.div
                      key={index}
                      initial={{ opacity: 0, x: -10 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: 0.2 + index * 0.1 }}
                      className={`flex items-center justify-between p-2 rounded-lg ${
                        reward.highlight 
                          ? 'bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800' 
                          : 'bg-muted/50'
                      }`}
                    >
                      <div className="flex items-center gap-2">
                        <span className="text-sm">{reward.label}</span>
                        {reward.badge && (
                          <span className="text-xs">{reward.badge}</span>
                        )}
                      </div>
                      <div className="flex items-center gap-1">
                        <span className={`font-bold ${reward.highlight ? 'text-amber-600 dark:text-amber-400' : ''}`}>
                          +{reward.coins}
                        </span>
                        <span className="text-xs text-muted-foreground">coins</span>
                      </div>
                    </motion.div>
                  ))}
                </div>

                {/* Tip */}
                <div className="flex items-start gap-2 p-3 bg-primary/5 rounded-lg border border-primary/10">
                  <TrendingUp className="w-4 h-4 text-primary mt-0.5 shrink-0" />
                  <p className="text-xs text-muted-foreground">{category.tip}</p>
                </div>
              </CardContent>
            </Card>
          </motion.div>
        ))}
      </motion.div>

      {/* Monthly Limit Info */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.5 }}
      >
        <Card className="bg-gradient-to-r from-slate-50 to-slate-100 dark:from-slate-900 dark:to-slate-800 border-slate-200 dark:border-slate-700">
          <CardContent className="p-4">
            <div className="flex items-center gap-4">
              <div className="bg-slate-200 dark:bg-slate-700 rounded-full p-3">
                <Clock className="w-6 h-6 text-slate-600 dark:text-slate-300" />
              </div>
              <div className="flex-1">
                <h4 className="font-semibold">Monthly Earning Limit</h4>
                <p className="text-sm text-muted-foreground">
                  Maximum <span className="font-bold text-foreground">2,000 EduCoins</span> can be earned per month.
                  Counter resets on the 1st of every month.
                </p>
              </div>
              <Badge variant="outline" className="text-lg px-4 py-2">
                2,000/month
              </Badge>
            </div>
          </CardContent>
        </Card>
      </motion.div>
    </div>
  );
};