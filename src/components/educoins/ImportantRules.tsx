import { motion } from "framer-motion";
import { 
  Target, 
  Gift, 
  Clock, 
  Repeat, 
  Coins, 
  AlertCircle,
  Shield,
  Calculator
} from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { useCurrency } from "@/contexts/CurrencyContext";

// Rules are now defined inside the component to use dynamic currency

export const ImportantRules = () => {
  const { convertPrice } = useCurrency();
  
  const rules = [
    {
      icon: Target,
      title: "Monthly Earning Cap",
      value: "2,000",
      unit: "coins/month",
      description: "Maximum coins you can earn in a calendar month. Resets on the 1st.",
      color: "from-emerald-500 to-green-500",
      bgColor: "bg-emerald-500/10"
    },
    {
      icon: Coins,
      title: "Minimum Redemption",
      value: "500",
      unit: "coins",
      description: `The minimum balance required to redeem for vouchers (= ${convertPrice(50)}).`,
      color: "from-amber-500 to-orange-500",
      bgColor: "bg-amber-500/10"
    },
    {
      icon: Repeat,
      title: "Maximum Redemptions",
      value: "3",
      unit: "per month",
      description: "You can redeem up to 3 times per month. Plan your redemptions!",
      color: "from-purple-500 to-pink-500",
      bgColor: "bg-purple-500/10"
    },
    {
      icon: Clock,
      title: "Coin Validity",
      value: "6",
      unit: "months",
      description: "Coins expire 6 months after earning. First earned = First used (FIFO).",
      color: "from-blue-500 to-cyan-500",
      bgColor: "bg-blue-500/10"
    },
    {
      icon: Calculator,
      title: "Conversion Rate",
      value: "100",
      unit: `coins = ${convertPrice(10)}`,
      description: `Fixed exchange rate. 1000 coins = ${convertPrice(100)} voucher value.`,
      color: "from-rose-500 to-red-500",
      bgColor: "bg-rose-500/10"
    },
    {
      icon: Gift,
      title: "Voucher Delivery",
      value: "24-48",
      unit: "hours",
      description: "Vouchers delivered to your registered email. Check spam folder!",
      color: "from-indigo-500 to-violet-500",
      bgColor: "bg-indigo-500/10"
    }
  ];

  return (
    <section className="py-20 bg-gradient-to-br from-amber-500/5 via-background to-orange-500/5">
      <div className="container mx-auto px-4">
        <motion.div
          className="text-center mb-16"
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
        >
          <Badge className="mb-4 bg-destructive/10 text-destructive border-destructive/30">
            <AlertCircle className="w-3 h-3 mr-1" />
            Must Know
          </Badge>
          <h2 className="text-3xl md:text-4xl font-bold mb-4">
            Important Rules & Limits
          </h2>
          <p className="text-muted-foreground max-w-2xl mx-auto">
            Understand these limits before you start earning to maximize your rewards
          </p>
        </motion.div>

        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6 max-w-6xl mx-auto">
          {rules.map((rule, index) => (
            <motion.div
              key={index}
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: index * 0.1 }}
            >
              <Card className="h-full hover:shadow-lg transition-all duration-300 group overflow-hidden">
                <CardContent className="p-6">
                  <div className="flex items-start gap-4">
                    <div className={`w-12 h-12 rounded-xl bg-gradient-to-br ${rule.color} flex items-center justify-center shrink-0 shadow-lg group-hover:scale-110 transition-transform`}>
                      <rule.icon className="w-6 h-6 text-white" />
                    </div>
                    <div className="flex-1">
                      <h3 className="font-semibold text-sm text-muted-foreground mb-1">
                        {rule.title}
                      </h3>
                      <div className="flex items-baseline gap-2 mb-2">
                        <span className={`text-3xl font-bold bg-gradient-to-r ${rule.color} bg-clip-text text-transparent`}>
                          {rule.value}
                        </span>
                        <span className="text-sm text-muted-foreground">{rule.unit}</span>
                      </div>
                      <p className="text-xs text-muted-foreground">{rule.description}</p>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </motion.div>
          ))}
        </div>

        {/* Summary Card */}
        <motion.div
          className="mt-12 max-w-4xl mx-auto"
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
        >
          <Card className="bg-gradient-to-r from-amber-500/10 via-yellow-500/10 to-orange-500/10 border-amber-500/30">
            <CardContent className="p-6">
              <div className="flex items-center gap-4 flex-wrap justify-center">
                <Shield className="w-8 h-8 text-amber-500" />
                <div className="text-center sm:text-left">
                  <h4 className="font-bold text-lg">Quick Math</h4>
                  <p className="text-sm text-muted-foreground">
                    At maximum earning: <strong className="text-amber-600 dark:text-amber-400">2,000 coins/month = {convertPrice(200)}</strong> in vouchers. 
                    That's <strong className="text-emerald-600 dark:text-emerald-400">{convertPrice(2400)}/year</strong> just for learning!
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>
        </motion.div>
      </div>
    </section>
  );
};
