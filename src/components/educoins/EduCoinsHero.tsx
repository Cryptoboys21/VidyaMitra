import { motion } from "framer-motion";
import { Coins, Sparkles, ArrowRight, TrendingUp, Gift, Star } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { useNavigate } from "react-router-dom";

export const EduCoinsHero = () => {
  const navigate = useNavigate();

  return (
    <section className="relative pt-24 pb-20 overflow-hidden">
      {/* Animated Background */}
      <div className="absolute inset-0 overflow-hidden">
        <div className="absolute top-20 left-10 w-72 h-72 bg-amber-500/10 rounded-full blur-3xl animate-pulse" />
        <div className="absolute bottom-20 right-10 w-96 h-96 bg-orange-500/10 rounded-full blur-3xl animate-pulse delay-1000" />
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[600px] bg-yellow-500/5 rounded-full blur-3xl" />
        
        {/* Floating coins - positioned at edges only, subtle */}
        {[
          { left: '3%', top: '25%' },
          { left: '6%', top: '70%' },
          { right: '3%', top: '20%' },
          { right: '7%', top: '60%' },
          { left: '12%', top: '85%' },
        ].map((pos, i) => (
          <motion.div
            key={i}
            className="absolute opacity-25 pointer-events-none"
            style={pos}
            animate={{
              y: [0, -15, 0],
              rotate: [0, 8, -8, 0],
            }}
            transition={{
              duration: 5 + i * 0.5,
              repeat: Infinity,
              delay: i * 0.3
            }}
          >
            <div className="w-5 h-5 md:w-7 md:h-7 bg-gradient-to-br from-amber-400 via-yellow-500 to-orange-500 rounded-full shadow-md shadow-amber-500/15 flex items-center justify-center">
              <span className="text-white font-bold text-[9px] md:text-[11px]">₹</span>
            </div>
          </motion.div>
        ))}
      </div>

      <div className="container mx-auto px-4 relative z-10">
        <div className="max-w-4xl mx-auto text-center">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6 }}
          >
            <Badge className="mb-6 bg-gradient-to-r from-amber-500/20 to-yellow-500/20 text-amber-600 dark:text-amber-400 border-amber-500/30 px-4 py-2 text-sm">
              <Sparkles className="w-4 h-4 mr-2 inline" />
              India's First Learning Rewards Program
            </Badge>
          </motion.div>

          <motion.h1
            className="text-4xl md:text-6xl lg:text-7xl font-bold mb-6"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.1 }}
          >
            Turn Learning Into
            <span className="block bg-gradient-to-r from-amber-500 via-yellow-500 to-orange-500 bg-clip-text text-transparent">
              Real Rewards
            </span>
          </motion.h1>

          <motion.p
            className="text-lg md:text-xl text-muted-foreground mb-6 max-w-2xl mx-auto"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.2 }}
          >
            Earn EduCoins for every achievement. Redeem them for Amazon vouchers, 
            Netflix subscriptions, food delivery, and more!
          </motion.p>

          {/* Conversion Rate Highlight */}
          <motion.div
            className="flex flex-wrap items-center justify-center gap-4 mb-8"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.25 }}
          >
            <div className="flex items-center gap-3 bg-gradient-to-r from-amber-500/10 to-orange-500/10 border border-amber-500/30 rounded-full px-6 py-3">
              <div className="w-10 h-10 bg-gradient-to-br from-amber-400 to-orange-500 rounded-full flex items-center justify-center">
                <Coins className="w-5 h-5 text-white" />
              </div>
              <div className="text-left">
                <p className="text-xs text-muted-foreground">Conversion Rate</p>
                <p className="font-bold text-amber-600 dark:text-amber-400 text-lg">100 Coins = ₹10</p>
              </div>
            </div>
            <div className="flex items-center gap-3 bg-gradient-to-r from-emerald-500/10 to-green-500/10 border border-emerald-500/30 rounded-full px-6 py-3">
              <div className="w-10 h-10 bg-gradient-to-br from-emerald-400 to-green-500 rounded-full flex items-center justify-center">
                <TrendingUp className="w-5 h-5 text-white" />
              </div>
              <div className="text-left">
                <p className="text-xs text-muted-foreground">Earn Up To</p>
                <p className="font-bold text-emerald-600 dark:text-emerald-400 text-lg">₹200/month</p>
              </div>
            </div>
          </motion.div>

          <motion.div
            className="flex flex-col sm:flex-row gap-4 justify-center"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.3 }}
          >
            <Button 
              size="lg" 
              className="bg-gradient-to-r from-amber-500 to-orange-600 hover:from-amber-600 hover:to-orange-700 text-white shadow-lg shadow-amber-500/25 text-base px-8"
              onClick={() => navigate("/auth")}
            >
              Start Earning Now
              <Coins className="ml-2 w-5 h-5" />
            </Button>
            <Button 
              size="lg" 
              variant="outline"
              className="border-amber-500/30 hover:bg-amber-500/10"
              onClick={() => navigate("/demo")}
            >
              Try Demo First
              <ArrowRight className="ml-2 w-5 h-5" />
            </Button>
          </motion.div>

          {/* Stats Row */}
          <motion.div
            className="grid grid-cols-3 gap-4 mt-16 max-w-2xl mx-auto"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.4 }}
          >
            {[
              { value: "50K+", label: "Coins Earned Daily", icon: Coins },
              { value: "₹10L+", label: "Rewards Redeemed", icon: Gift },
              { value: "95%", label: "User Satisfaction", icon: Star }
            ].map((stat, index) => (
              <div key={index} className="text-center p-4 rounded-xl bg-card/50 border border-border/50">
                <div className="flex items-center justify-center mb-2">
                  <stat.icon className="w-5 h-5 text-amber-500 mr-1" />
                  <span className="text-2xl md:text-3xl font-bold text-foreground">{stat.value}</span>
                </div>
                <p className="text-xs md:text-sm text-muted-foreground">{stat.label}</p>
              </div>
            ))}
          </motion.div>
        </div>
      </div>
    </section>
  );
};
