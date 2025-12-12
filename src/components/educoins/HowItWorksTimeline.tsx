import { motion } from "framer-motion";
import { BookOpen, Coins, Wallet, Gift, ArrowRight } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";

const steps = [
  {
    step: "01",
    title: "Learn & Achieve",
    description: "Complete mastery tests, maintain daily practice streaks, and master modules",
    icon: BookOpen,
    color: "from-blue-500 to-cyan-500",
    details: ["Pass tests", "Build streaks", "Master topics"]
  },
  {
    step: "02",
    title: "Earn Coins Instantly",
    description: "Get EduCoins automatically credited to your wallet after each achievement",
    icon: Coins,
    color: "from-amber-500 to-orange-500",
    details: ["Instant credit", "No waiting", "Track earnings"]
  },
  {
    step: "03",
    title: "Track Your Wallet",
    description: "Monitor your balance, view transaction history, and check expiry dates",
    icon: Wallet,
    color: "from-emerald-500 to-green-500",
    details: ["View balance", "See history", "Check expiry"]
  },
  {
    step: "04",
    title: "Redeem Rewards",
    description: "Exchange coins for vouchers from 50+ brands. Delivered in 24-48 hours!",
    icon: Gift,
    color: "from-purple-500 to-pink-500",
    details: ["50+ brands", "Fast delivery", "Real value"]
  }
];

export const HowItWorksTimeline = () => {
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
            How EduCoins Work
          </h2>
          <p className="text-muted-foreground max-w-2xl mx-auto">
            A simple 4-step journey from learning to earning real rewards
          </p>
        </motion.div>

        <div className="max-w-6xl mx-auto">
          {/* Desktop Timeline */}
          <div className="hidden lg:block relative">
            {/* Timeline Line - positioned at circle level */}
            <div className="absolute top-6 left-0 right-0 h-1 bg-gradient-to-r from-blue-500 via-amber-500 via-emerald-500 to-purple-500 rounded-full z-0" />
            
            <div className="grid grid-cols-4 gap-8 relative">
              {steps.map((step, index) => (
                <motion.div
                  key={index}
                  initial={{ opacity: 0, y: 30 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true }}
                  transition={{ delay: index * 0.15 }}
                  className="relative pt-14"
                >
                  {/* Step Number Circle - OUTSIDE the card */}
                  <div className="absolute top-0 left-1/2 -translate-x-1/2 z-20">
                    <div className={`w-12 h-12 rounded-full bg-gradient-to-br ${step.color} flex items-center justify-center shadow-lg border-4 border-background`}>
                      <span className="text-white font-bold">{step.step}</span>
                    </div>
                  </div>
                  
                  {/* Connector Arrow */}
                  {index < steps.length - 1 && (
                    <div className="absolute top-5 -right-4 z-30">
                      <ArrowRight className="w-6 h-6 text-muted-foreground/60" />
                    </div>
                  )}
                  
                  <Card className="relative group hover:shadow-xl transition-all duration-300 h-full border-2 border-transparent hover:border-amber-500/30 z-10">
                    <div className={`absolute top-0 left-0 w-full h-1.5 bg-gradient-to-r ${step.color} rounded-t-lg`} />
                    
                    <CardContent className="pt-6 pb-6 px-4 text-center">
                      <div className={`w-14 h-14 rounded-2xl bg-gradient-to-br ${step.color} flex items-center justify-center mx-auto mb-4 shadow-lg group-hover:scale-110 transition-transform`}>
                        <step.icon className="w-7 h-7 text-white" />
                      </div>
                      <h3 className="text-lg font-semibold mb-2">{step.title}</h3>
                      <p className="text-sm text-muted-foreground mb-4">{step.description}</p>
                      
                      <div className="flex flex-wrap gap-1.5 justify-center">
                        {step.details.map((detail, i) => (
                          <span key={i} className="text-xs bg-muted px-2 py-1 rounded-full">
                            {detail}
                          </span>
                        ))}
                      </div>
                    </CardContent>
                  </Card>
                </motion.div>
              ))}
            </div>
          </div>

          {/* Mobile Stack */}
          <div className="lg:hidden grid gap-6">
            {steps.map((step, index) => (
              <motion.div
                key={index}
                initial={{ opacity: 0, x: -20 }}
                whileInView={{ opacity: 1, x: 0 }}
                viewport={{ once: true }}
                transition={{ delay: index * 0.1 }}
              >
                <Card className="relative overflow-hidden">
                  <div className={`absolute top-0 left-0 w-1.5 h-full bg-gradient-to-b ${step.color}`} />
                  <CardContent className="p-6 pl-8 flex items-start gap-4">
                    <div className={`w-12 h-12 rounded-xl bg-gradient-to-br ${step.color} flex items-center justify-center shrink-0 shadow-lg`}>
                      <step.icon className="w-6 h-6 text-white" />
                    </div>
                    <div>
                      <div className="flex items-center gap-2 mb-1">
                        <span className={`text-xs font-bold bg-gradient-to-r ${step.color} bg-clip-text text-transparent`}>
                          STEP {step.step}
                        </span>
                      </div>
                      <h3 className="text-lg font-semibold mb-1">{step.title}</h3>
                      <p className="text-sm text-muted-foreground">{step.description}</p>
                    </div>
                  </CardContent>
                </Card>
              </motion.div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
};
