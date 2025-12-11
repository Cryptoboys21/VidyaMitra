import { motion } from "framer-motion";
import { ShoppingBag, UtensilsCrossed, Tv, Smartphone, Coins, Sparkles } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { useCurrency } from "@/contexts/CurrencyContext";

const categories = [
  {
    name: "Shopping",
    icon: ShoppingBag,
    emoji: "🛍️",
    brands: [
      { name: "Amazon", popular: true },
      { name: "Flipkart", popular: true },
      { name: "Myntra" },
      { name: "Ajio" },
      { name: "Nykaa" }
    ],
    minCoins: 500,
    maxCoins: 5000,
    discount: "15%",
    gradient: "from-orange-500 via-amber-500 to-yellow-500",
    lightBg: "from-orange-50 to-amber-50/50",
    darkBg: "from-orange-950/30 to-amber-950/20",
    accentColor: "orange",
    borderHover: "hover:border-orange-400/50",
    shadowHover: "hover:shadow-orange-500/20"
  },
  {
    name: "Food & Drinks",
    icon: UtensilsCrossed,
    emoji: "🍕",
    brands: [
      { name: "Swiggy", popular: true },
      { name: "Zomato", popular: true },
      { name: "Starbucks" },
      { name: "Dominos" },
      { name: "Pizza Hut" }
    ],
    minCoins: 300,
    maxCoins: 2000,
    discount: "20%",
    gradient: "from-red-500 via-pink-500 to-rose-500",
    lightBg: "from-red-50 to-pink-50/50",
    darkBg: "from-red-950/30 to-pink-950/20",
    accentColor: "red",
    borderHover: "hover:border-red-400/50",
    shadowHover: "hover:shadow-red-500/20"
  },
  {
    name: "Entertainment",
    icon: Tv,
    emoji: "🎬",
    brands: [
      { name: "Netflix", popular: true },
      { name: "Spotify", popular: true },
      { name: "BookMyShow" },
      { name: "Disney+" },
      { name: "Hotstar" }
    ],
    minCoins: 500,
    maxCoins: 3000,
    discount: "25%",
    gradient: "from-purple-500 via-violet-500 to-indigo-500",
    lightBg: "from-purple-50 to-violet-50/50",
    darkBg: "from-purple-950/30 to-violet-950/20",
    accentColor: "purple",
    borderHover: "hover:border-purple-400/50",
    shadowHover: "hover:shadow-purple-500/20"
  },
  {
    name: "Mobile & Recharge",
    icon: Smartphone,
    emoji: "📱",
    brands: [
      { name: "Jio", popular: true },
      { name: "Airtel", popular: true },
      { name: "Vi" },
      { name: "BSNL" },
      { name: "Paytm" }
    ],
    minCoins: 500,
    maxCoins: 2000,
    discount: "10%",
    gradient: "from-blue-500 via-cyan-500 to-teal-500",
    lightBg: "from-blue-50 to-cyan-50/50",
    darkBg: "from-blue-950/30 to-cyan-950/20",
    accentColor: "blue",
    borderHover: "hover:border-blue-400/50",
    shadowHover: "hover:shadow-blue-500/20"
  }
];

export const RewardCategories = () => {
  const { convertPrice } = useCurrency();
  
  return (
    <section className="py-24 bg-gradient-to-b from-muted/30 via-background to-muted/30 relative overflow-hidden">
      {/* Background decorations */}
      <div className="absolute inset-0 pointer-events-none">
        <div className="absolute top-20 left-10 w-72 h-72 bg-primary/5 rounded-full blur-3xl" />
        <div className="absolute bottom-20 right-10 w-96 h-96 bg-amber-500/5 rounded-full blur-3xl" />
      </div>

      <div className="container mx-auto px-4 relative z-10">
        <motion.div
          className="text-center mb-16"
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
        >
          <motion.div
            className="inline-flex items-center gap-2 bg-primary/10 text-primary px-4 py-2 rounded-full text-sm font-medium mb-6"
            initial={{ opacity: 0, scale: 0.9 }}
            whileInView={{ opacity: 1, scale: 1 }}
            viewport={{ once: true }}
          >
            <Sparkles className="w-4 h-4" />
            50+ Popular Brands
          </motion.div>
          
          <h2 className="text-3xl md:text-5xl font-bold mb-4 bg-gradient-to-r from-foreground via-foreground to-foreground/70 bg-clip-text">
            Redeem for What You Love
          </h2>
          <p className="text-muted-foreground max-w-2xl mx-auto text-lg">
            Convert your EduCoins into gift cards from top brands across shopping, food, entertainment, and more
          </p>
        </motion.div>

        <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6 max-w-6xl mx-auto">
          {categories.map((category, index) => (
            <motion.div
              key={index}
              initial={{ opacity: 0, y: 30 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: index * 0.1, duration: 0.5 }}
            >
              <Card className={`h-full overflow-hidden group cursor-pointer 
                bg-gradient-to-br ${category.lightBg} dark:${category.darkBg}
                border-2 border-border/50 ${category.borderHover}
                hover:shadow-2xl ${category.shadowHover}
                transition-all duration-500 hover:-translate-y-2`}
              >
                {/* Gradient Header */}
                <div className={`h-24 bg-gradient-to-r ${category.gradient} 
                  flex items-center justify-center relative overflow-hidden`}
                >
                  {/* Decorative circles */}
                  <div className="absolute -right-6 -top-6 w-24 h-24 bg-white/10 rounded-full" />
                  <div className="absolute -left-4 -bottom-4 w-16 h-16 bg-white/10 rounded-full" />
                  
                  {/* Icon */}
                  <motion.div 
                    className="text-5xl relative z-10"
                    whileHover={{ scale: 1.2, rotate: [0, -10, 10, 0] }}
                    transition={{ duration: 0.4 }}
                  >
                    {category.emoji}
                  </motion.div>
                  
                  {/* Discount badge */}
                  <div className="absolute top-3 right-3 bg-white/90 dark:bg-black/70 
                    text-xs font-bold px-2 py-1 rounded-full shadow-lg">
                    Save {category.discount}
                  </div>
                </div>

                <CardContent className="p-5">
                  {/* Title */}
                  <h3 className="font-bold text-lg text-center mb-4 group-hover:text-primary transition-colors">
                    {category.name}
                  </h3>

                  {/* Brand Pills */}
                  <div className="flex flex-wrap gap-1.5 justify-center mb-5">
                    {category.brands.slice(0, 4).map((brand, i) => (
                      <Badge 
                        key={i} 
                        variant="secondary"
                        className={`text-xs px-2 py-0.5 
                          ${brand.popular 
                            ? 'bg-primary/10 text-primary border border-primary/20' 
                            : 'bg-muted text-muted-foreground'
                          }
                          transition-all duration-300 hover:scale-105`}
                      >
                        {brand.name}
                      </Badge>
                    ))}
                    {category.brands.length > 4 && (
                      <Badge 
                        variant="outline"
                        className="text-xs px-2 py-0.5 text-muted-foreground"
                      >
                        +{category.brands.length - 4} more
                      </Badge>
                    )}
                  </div>

                  {/* Coin Range */}
                  <div className="pt-4 border-t border-border/50">
                    <div className="flex items-center justify-center gap-2">
                      <motion.div
                        animate={{ rotate: [0, 10, -10, 0] }}
                        transition={{ duration: 2, repeat: Infinity, delay: index * 0.3 }}
                      >
                        <Coins className="w-5 h-5 text-amber-500" />
                      </motion.div>
                      <span className="text-lg font-bold bg-gradient-to-r from-amber-500 to-orange-500 bg-clip-text text-transparent">
                        {category.minCoins}+ Coins
                      </span>
                    </div>
                    <p className="text-xs text-muted-foreground text-center mt-1">
                      Up to {convertPrice(Math.round(category.maxCoins / 10))} value
                    </p>
                  </div>
                </CardContent>
              </Card>
            </motion.div>
          ))}
        </div>

        <motion.div
          className="text-center mt-12"
          initial={{ opacity: 0 }}
          whileInView={{ opacity: 1 }}
          viewport={{ once: true }}
          transition={{ delay: 0.5 }}
        >
          <p className="text-muted-foreground">
            <span className="inline-flex items-center gap-1.5">
              <Sparkles className="w-4 h-4 text-amber-500" />
              New brands added every month! Check your wallet for the full catalog.
            </span>
          </p>
        </motion.div>
      </div>
    </section>
  );
};
