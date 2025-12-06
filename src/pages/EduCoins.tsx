import { motion } from "framer-motion";
import { Coins, Gift, Trophy, Zap, Target, Star, ArrowRight, Sparkles, TrendingUp, CheckCircle2, Clock, Flame } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { useNavigate } from "react-router-dom";
import { Navigation } from "@/components/landing/Navigation";
import { Footer } from "@/components/shared/Footer";
import SEOHead from "@/components/shared/SEOHead";

const EduCoinsPage = () => {
  const navigate = useNavigate();

  const earningMethods = [
    {
      icon: Trophy,
      title: "Mastery Tests",
      coins: "10-50",
      description: "Pass topic mastery tests with flying colors",
      gradient: "from-amber-500 to-orange-600",
      bonus: "Score 90%+ for bonus coins!"
    },
    {
      icon: Flame,
      title: "Learning Streaks",
      coins: "5-100",
      description: "Maintain daily learning consistency",
      gradient: "from-red-500 to-pink-600",
      bonus: "7-day streak = 50 coins!"
    },
    {
      icon: Target,
      title: "Module Mastery",
      coins: "100",
      description: "Complete entire learning modules",
      gradient: "from-emerald-500 to-teal-600",
      bonus: "First module = 150 coins!"
    },
    {
      icon: Zap,
      title: "Daily Challenges",
      coins: "15",
      description: "Complete daily practice challenges",
      gradient: "from-violet-500 to-purple-600",
      bonus: "All 3 challenges = 20 bonus!"
    }
  ];

  const rewardCategories = [
    {
      name: "Shopping",
      brands: ["Amazon", "Flipkart", "Myntra"],
      icon: "🛍️",
      minCoins: 500
    },
    {
      name: "Food & Drinks",
      brands: ["Swiggy", "Zomato", "Starbucks"],
      icon: "🍕",
      minCoins: 300
    },
    {
      name: "Entertainment",
      brands: ["Netflix", "Spotify", "BookMyShow"],
      icon: "🎬",
      minCoins: 400
    },
    {
      name: "Education",
      brands: ["Udemy", "Coursera", "Books"],
      icon: "📚",
      minCoins: 250
    }
  ];

  const stats = [
    { value: "50K+", label: "Coins Earned Daily", icon: Coins },
    { value: "₹10L+", label: "Rewards Redeemed", icon: Gift },
    { value: "95%", label: "User Satisfaction", icon: Star }
  ];

  return (
    <>
      <SEOHead
        title="EduCoins - Earn Rewards While Learning | LearnAI"
        description="Turn your learning achievements into real rewards. Earn EduCoins by completing mastery tests, maintaining streaks, and mastering modules. Redeem for Amazon, Netflix, and more!"
      />
      
      <div className="min-h-screen bg-background">
        <Navigation />
        
        {/* Hero Section */}
        <section className="relative pt-24 pb-20 overflow-hidden">
          {/* Animated Background */}
          <div className="absolute inset-0 overflow-hidden">
            <div className="absolute top-20 left-10 w-72 h-72 bg-primary/10 rounded-full blur-3xl animate-pulse" />
            <div className="absolute bottom-20 right-10 w-96 h-96 bg-amber-500/10 rounded-full blur-3xl animate-pulse delay-1000" />
            {/* Floating coins */}
            {[...Array(6)].map((_, i) => (
              <motion.div
                key={i}
                className="absolute"
                style={{
                  left: `${15 + i * 15}%`,
                  top: `${20 + (i % 3) * 20}%`
                }}
                animate={{
                  y: [0, -20, 0],
                  rotate: [0, 10, -10, 0],
                  scale: [1, 1.1, 1]
                }}
                transition={{
                  duration: 3 + i * 0.5,
                  repeat: Infinity,
                  delay: i * 0.3
                }}
              >
                <div className="w-8 h-8 md:w-12 md:h-12 bg-gradient-to-br from-amber-400 to-yellow-600 rounded-full shadow-lg flex items-center justify-center">
                  <span className="text-white font-bold text-xs md:text-sm">₹</span>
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
                <Badge className="mb-6 bg-gradient-to-r from-amber-500/20 to-yellow-500/20 text-amber-600 dark:text-amber-400 border-amber-500/30 px-4 py-2">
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
                className="text-lg md:text-xl text-muted-foreground mb-8 max-w-2xl mx-auto"
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.6, delay: 0.2 }}
              >
                Earn EduCoins for every achievement. Redeem them for Amazon vouchers, 
                Netflix subscriptions, food delivery, and more. Learning has never been 
                this rewarding!
              </motion.p>

              <motion.div
                className="flex flex-col sm:flex-row gap-4 justify-center"
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.6, delay: 0.3 }}
              >
                <Button 
                  size="lg" 
                  className="bg-gradient-to-r from-amber-500 to-orange-600 hover:from-amber-600 hover:to-orange-700 text-white shadow-lg shadow-amber-500/25"
                  onClick={() => navigate("/auth")}
                >
                  Start Earning Now
                  <Coins className="ml-2 w-5 h-5" />
                </Button>
                <Button 
                  size="lg" 
                  variant="outline"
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
                {stats.map((stat, index) => (
                  <div key={index} className="text-center">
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

        {/* How It Works */}
        <section className="py-20 bg-muted/30">
          <div className="container mx-auto px-4">
            <motion.div
              className="text-center mb-16"
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
            >
              <h2 className="text-3xl md:text-4xl font-bold mb-4">
                How EduCoins Work
              </h2>
              <p className="text-muted-foreground max-w-2xl mx-auto">
                A simple 3-step process to turn your learning efforts into real rewards
              </p>
            </motion.div>

            <div className="grid md:grid-cols-3 gap-8 max-w-5xl mx-auto">
              {[
                {
                  step: "01",
                  title: "Learn & Achieve",
                  description: "Complete mastery tests, maintain streaks, and finish modules",
                  icon: Target,
                  color: "from-blue-500 to-cyan-500"
                },
                {
                  step: "02",
                  title: "Earn Coins",
                  description: "Get EduCoins automatically credited to your wallet",
                  icon: Coins,
                  color: "from-amber-500 to-orange-500"
                },
                {
                  step: "03",
                  title: "Redeem Rewards",
                  description: "Exchange coins for vouchers from 50+ popular brands",
                  icon: Gift,
                  color: "from-emerald-500 to-green-500"
                }
              ].map((item, index) => (
                <motion.div
                  key={index}
                  initial={{ opacity: 0, y: 20 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true }}
                  transition={{ delay: index * 0.1 }}
                >
                  <Card className="relative overflow-hidden group hover:shadow-xl transition-all duration-300 h-full">
                    <div className={`absolute top-0 left-0 w-full h-1 bg-gradient-to-r ${item.color}`} />
                    <CardContent className="p-8 text-center">
                      <span className="text-6xl font-bold text-muted/20 absolute top-4 right-4">
                        {item.step}
                      </span>
                      <div className={`w-16 h-16 rounded-2xl bg-gradient-to-br ${item.color} flex items-center justify-center mx-auto mb-6 shadow-lg group-hover:scale-110 transition-transform`}>
                        <item.icon className="w-8 h-8 text-white" />
                      </div>
                      <h3 className="text-xl font-semibold mb-3">{item.title}</h3>
                      <p className="text-muted-foreground">{item.description}</p>
                    </CardContent>
                  </Card>
                </motion.div>
              ))}
            </div>
          </div>
        </section>

        {/* Earning Methods */}
        <section className="py-20">
          <div className="container mx-auto px-4">
            <motion.div
              className="text-center mb-16"
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
            >
              <h2 className="text-3xl md:text-4xl font-bold mb-4">
                Ways to Earn EduCoins
              </h2>
              <p className="text-muted-foreground max-w-2xl mx-auto">
                Multiple earning opportunities to maximize your rewards
              </p>
            </motion.div>

            <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6 max-w-6xl mx-auto">
              {earningMethods.map((method, index) => (
                <motion.div
                  key={index}
                  initial={{ opacity: 0, y: 20 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true }}
                  transition={{ delay: index * 0.1 }}
                >
                  <Card className="h-full hover:shadow-xl transition-all duration-300 group overflow-hidden">
                    <CardContent className="p-6">
                      <div className={`w-14 h-14 rounded-xl bg-gradient-to-br ${method.gradient} flex items-center justify-center mb-4 shadow-lg group-hover:scale-110 transition-transform`}>
                        <method.icon className="w-7 h-7 text-white" />
                      </div>
                      <h3 className="text-lg font-semibold mb-2">{method.title}</h3>
                      <p className="text-sm text-muted-foreground mb-4">{method.description}</p>
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-1">
                          <Coins className="w-4 h-4 text-amber-500" />
                          <span className="font-bold text-amber-600 dark:text-amber-400">{method.coins}</span>
                        </div>
                        <Badge variant="secondary" className="text-xs">
                          {method.bonus}
                        </Badge>
                      </div>
                    </CardContent>
                  </Card>
                </motion.div>
              ))}
            </div>
          </div>
        </section>

        {/* Reward Categories */}
        <section className="py-20 bg-gradient-to-br from-amber-500/5 via-background to-orange-500/5">
          <div className="container mx-auto px-4">
            <motion.div
              className="text-center mb-16"
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
            >
              <h2 className="text-3xl md:text-4xl font-bold mb-4">
                Redeem for What You Love
              </h2>
              <p className="text-muted-foreground max-w-2xl mx-auto">
                Choose from 50+ brands across shopping, food, entertainment, and more
              </p>
            </motion.div>

            <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6 max-w-6xl mx-auto">
              {rewardCategories.map((category, index) => (
                <motion.div
                  key={index}
                  initial={{ opacity: 0, scale: 0.95 }}
                  whileInView={{ opacity: 1, scale: 1 }}
                  viewport={{ once: true }}
                  transition={{ delay: index * 0.1 }}
                >
                  <Card className="h-full hover:shadow-xl transition-all duration-300 group cursor-pointer">
                    <CardContent className="p-6 text-center">
                      <div className="text-5xl mb-4 group-hover:scale-110 transition-transform">
                        {category.icon}
                      </div>
                      <h3 className="text-lg font-semibold mb-2">{category.name}</h3>
                      <div className="flex flex-wrap gap-2 justify-center mb-4">
                        {category.brands.map((brand, i) => (
                          <Badge key={i} variant="outline" className="text-xs">
                            {brand}
                          </Badge>
                        ))}
                      </div>
                      <p className="text-sm text-muted-foreground">
                        Starting from <span className="font-bold text-amber-600">{category.minCoins}</span> coins
                      </p>
                    </CardContent>
                  </Card>
                </motion.div>
              ))}
            </div>
          </div>
        </section>

        {/* Benefits Section */}
        <section className="py-20">
          <div className="container mx-auto px-4">
            <div className="grid lg:grid-cols-2 gap-12 items-center max-w-6xl mx-auto">
              <motion.div
                initial={{ opacity: 0, x: -20 }}
                whileInView={{ opacity: 1, x: 0 }}
                viewport={{ once: true }}
              >
                <h2 className="text-3xl md:text-4xl font-bold mb-6">
                  Why Students Love EduCoins
                </h2>
                
                <div className="space-y-4">
                  {[
                    "Instant coin credits - no waiting period",
                    "No minimum balance to start redeeming",
                    "Coins never expire (within active subscription)",
                    "Bonus coins for consistent learning",
                    "Real brands, real value - not fake rewards",
                    "Track every coin earned and spent"
                  ].map((benefit, index) => (
                    <motion.div
                      key={index}
                      className="flex items-start gap-3"
                      initial={{ opacity: 0, x: -20 }}
                      whileInView={{ opacity: 1, x: 0 }}
                      viewport={{ once: true }}
                      transition={{ delay: index * 0.1 }}
                    >
                      <CheckCircle2 className="w-5 h-5 text-emerald-500 mt-0.5 flex-shrink-0" />
                      <span className="text-muted-foreground">{benefit}</span>
                    </motion.div>
                  ))}
                </div>

                <Button 
                  size="lg" 
                  className="mt-8 bg-gradient-to-r from-amber-500 to-orange-600 hover:from-amber-600 hover:to-orange-700 text-white"
                  onClick={() => navigate("/auth")}
                >
                  Start Earning Today
                  <TrendingUp className="ml-2 w-5 h-5" />
                </Button>
              </motion.div>

              <motion.div
                className="relative"
                initial={{ opacity: 0, x: 20 }}
                whileInView={{ opacity: 1, x: 0 }}
                viewport={{ once: true }}
              >
                {/* Wallet Preview Card */}
                <div className="bg-gradient-to-br from-amber-500 to-orange-600 rounded-3xl p-8 text-white shadow-2xl shadow-amber-500/25">
                  <div className="flex items-center justify-between mb-8">
                    <div>
                      <p className="text-amber-100 text-sm">Your Balance</p>
                      <div className="flex items-baseline gap-2">
                        <Coins className="w-8 h-8" />
                        <span className="text-4xl font-bold">2,450</span>
                      </div>
                    </div>
                    <div className="text-right">
                      <p className="text-amber-100 text-sm">This Month</p>
                      <p className="text-xl font-semibold">+580 coins</p>
                    </div>
                  </div>

                  <div className="space-y-3">
                    <div className="flex items-center justify-between bg-white/20 rounded-xl p-3">
                      <div className="flex items-center gap-3">
                        <Trophy className="w-5 h-5" />
                        <span className="text-sm">Mastery Test Passed</span>
                      </div>
                      <span className="font-bold">+25</span>
                    </div>
                    <div className="flex items-center justify-between bg-white/20 rounded-xl p-3">
                      <div className="flex items-center gap-3">
                        <Flame className="w-5 h-5" />
                        <span className="text-sm">7-Day Streak!</span>
                      </div>
                      <span className="font-bold">+50</span>
                    </div>
                    <div className="flex items-center justify-between bg-white/20 rounded-xl p-3">
                      <div className="flex items-center gap-3">
                        <Target className="w-5 h-5" />
                        <span className="text-sm">Module Completed</span>
                      </div>
                      <span className="font-bold">+100</span>
                    </div>
                  </div>
                </div>

                {/* Floating Elements */}
                <motion.div
                  className="absolute -top-4 -right-4 bg-background rounded-xl shadow-lg p-3"
                  animate={{ y: [0, -5, 0] }}
                  transition={{ duration: 2, repeat: Infinity }}
                >
                  <div className="flex items-center gap-2">
                    <div className="w-8 h-8 bg-emerald-100 dark:bg-emerald-900 rounded-full flex items-center justify-center">
                      <CheckCircle2 className="w-5 h-5 text-emerald-600" />
                    </div>
                    <span className="text-sm font-medium">Instant Credit</span>
                  </div>
                </motion.div>

                <motion.div
                  className="absolute -bottom-4 -left-4 bg-background rounded-xl shadow-lg p-3"
                  animate={{ y: [0, 5, 0] }}
                  transition={{ duration: 2.5, repeat: Infinity }}
                >
                  <div className="flex items-center gap-2">
                    <div className="w-8 h-8 bg-amber-100 dark:bg-amber-900 rounded-full flex items-center justify-center">
                      <Clock className="w-5 h-5 text-amber-600" />
                    </div>
                    <span className="text-sm font-medium">Never Expires</span>
                  </div>
                </motion.div>
              </motion.div>
            </div>
          </div>
        </section>

        {/* CTA Section */}
        <section className="py-20 bg-gradient-to-r from-amber-500 to-orange-600">
          <div className="container mx-auto px-4">
            <motion.div
              className="text-center text-white max-w-3xl mx-auto"
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
            >
              <Sparkles className="w-12 h-12 mx-auto mb-6 opacity-80" />
              <h2 className="text-3xl md:text-4xl font-bold mb-4">
                Ready to Start Earning?
              </h2>
              <p className="text-lg text-amber-100 mb-8">
                Join thousands of students who are already turning their learning journey 
                into real rewards. Start earning EduCoins today!
              </p>
              <div className="flex flex-col sm:flex-row gap-4 justify-center">
                <Button 
                  size="lg" 
                  className="bg-white text-amber-600 hover:bg-amber-50"
                  onClick={() => navigate("/auth")}
                >
                  Create Free Account
                  <ArrowRight className="ml-2 w-5 h-5" />
                </Button>
                <Button 
                  size="lg" 
                  variant="outline"
                  className="border-white text-white hover:bg-white/10"
                  onClick={() => navigate("/pricing")}
                >
                  View Pricing Plans
                </Button>
              </div>
            </motion.div>
          </div>
        </section>

        <Footer />
      </div>
    </>
  );
};

export default EduCoinsPage;
