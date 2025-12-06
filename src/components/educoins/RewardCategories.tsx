import { motion } from "framer-motion";
import { ShoppingBag, UtensilsCrossed, Tv, BookOpen, Smartphone, Coins } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

const categories = [
  {
    name: "Shopping",
    icon: ShoppingBag,
    emoji: "🛍️",
    brands: [
      { name: "Amazon", popular: true },
      { name: "Flipkart", popular: true },
      { name: "Myntra" },
      { name: "Ajio" }
    ],
    minCoins: 500,
    maxCoins: 5000,
    color: "from-orange-500 to-amber-500"
  },
  {
    name: "Food & Drinks",
    icon: UtensilsCrossed,
    emoji: "🍕",
    brands: [
      { name: "Swiggy", popular: true },
      { name: "Zomato", popular: true },
      { name: "Starbucks" },
      { name: "Dominos" }
    ],
    minCoins: 300,
    maxCoins: 2000,
    color: "from-red-500 to-pink-500"
  },
  {
    name: "Entertainment",
    icon: Tv,
    emoji: "🎬",
    brands: [
      { name: "Netflix", popular: true },
      { name: "Spotify", popular: true },
      { name: "BookMyShow" },
      { name: "Disney+" }
    ],
    minCoins: 500,
    maxCoins: 3000,
    color: "from-purple-500 to-indigo-500"
  },
  {
    name: "Education",
    icon: BookOpen,
    emoji: "📚",
    brands: [
      { name: "Udemy", popular: true },
      { name: "Coursera" },
      { name: "Kindle Books" },
      { name: "Skillshare" }
    ],
    minCoins: 500,
    maxCoins: 5000,
    color: "from-emerald-500 to-teal-500"
  },
  {
    name: "Mobile & Recharge",
    icon: Smartphone,
    emoji: "📱",
    brands: [
      { name: "Jio", popular: true },
      { name: "Airtel" },
      { name: "Vi" },
      { name: "BSNL" }
    ],
    minCoins: 500,
    maxCoins: 2000,
    color: "from-blue-500 to-cyan-500"
  }
];

export const RewardCategories = () => {
  return (
    <section className="py-20 bg-muted/30">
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

        <div className="grid md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-6 max-w-7xl mx-auto">
          {categories.map((category, index) => (
            <motion.div
              key={index}
              initial={{ opacity: 0, scale: 0.95 }}
              whileInView={{ opacity: 1, scale: 1 }}
              viewport={{ once: true }}
              transition={{ delay: index * 0.1 }}
            >
              <Card className="h-full hover:shadow-xl transition-all duration-300 group cursor-pointer overflow-hidden">
                <div className={`h-2 bg-gradient-to-r ${category.color}`} />
                <CardContent className="p-5">
                  {/* Icon & Title */}
                  <div className="text-center mb-4">
                    <div className="text-4xl mb-2 group-hover:scale-110 transition-transform inline-block">
                      {category.emoji}
                    </div>
                    <h3 className="font-semibold">{category.name}</h3>
                  </div>

                  {/* Brands */}
                  <div className="space-y-2 mb-4">
                    {category.brands.map((brand, i) => (
                      <div 
                        key={i} 
                        className="flex items-center justify-between text-sm"
                      >
                        <span className="text-muted-foreground">{brand.name}</span>
                        {brand.popular && (
                          <Badge variant="secondary" className="text-xs px-1.5 py-0">
                            Popular
                          </Badge>
                        )}
                      </div>
                    ))}
                  </div>

                  {/* Coin Range */}
                  <div className="pt-3 border-t border-border">
                    <div className="flex items-center justify-between text-xs text-muted-foreground">
                      <span>Starting from</span>
                      <div className="flex items-center gap-1">
                        <Coins className="w-3 h-3 text-amber-500" />
                        <span className="font-bold text-amber-600 dark:text-amber-400">
                          {category.minCoins}
                        </span>
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </motion.div>
          ))}
        </div>

        <motion.p
          className="text-center text-sm text-muted-foreground mt-8"
          initial={{ opacity: 0 }}
          whileInView={{ opacity: 1 }}
          viewport={{ once: true }}
        >
          + Many more brands added regularly! Check your wallet for the full list.
        </motion.p>
      </div>
    </section>
  );
};
