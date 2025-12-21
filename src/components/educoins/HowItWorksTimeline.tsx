import { motion } from "framer-motion";
import { BookOpen, Coins, Wallet, Gift } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";

const steps = [
  {
    step: "01",
    title: "Learn & Achieve",
    description: "Complete mastery tests, maintain daily practice streaks, and master modules",
    icon: BookOpen,
    color: "text-blue-500",
    bgColor: "bg-blue-500/10",
    borderColor: "border-blue-500/30",
    details: ["Pass tests", "Build streaks", "Master topics"]
  },
  {
    step: "02",
    title: "Earn Coins Instantly",
    description: "Get EduCoins automatically credited to your wallet after each achievement",
    icon: Coins,
    color: "text-amber-500",
    bgColor: "bg-amber-500/10",
    borderColor: "border-amber-500/30",
    details: ["Instant credit", "No waiting", "Track earnings"]
  },
  {
    step: "03",
    title: "Track Your Wallet",
    description: "Monitor your balance, view transaction history, and check expiry dates",
    icon: Wallet,
    color: "text-emerald-500",
    bgColor: "bg-emerald-500/10",
    borderColor: "border-emerald-500/30",
    details: ["View balance", "See history", "Check expiry"]
  },
  {
    step: "04",
    title: "Redeem Rewards",
    description: "Exchange coins for vouchers from 50+ brands. Delivered in 24-48 hours!",
    icon: Gift,
    color: "text-purple-500",
    bgColor: "bg-purple-500/10",
    borderColor: "border-purple-500/30",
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
            {/* Timeline Line */}
            <div className="absolute top-[22px] left-[12%] right-[12%] h-1 bg-border rounded-full" />
            
            <div className="grid grid-cols-4 gap-6 relative">
              {steps.map((step, index) => (
                <motion.div
                  key={index}
                  initial={{ opacity: 0, y: 20 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true }}
                  transition={{ delay: index * 0.1 }}
                  className="relative pt-14"
                >
                  {/* Step Number Circle */}
                  <div className="absolute top-0 left-1/2 -translate-x-1/2 z-10">
                    <div className={`w-11 h-11 rounded-full ${step.bgColor} ${step.borderColor} border-2 flex items-center justify-center shadow-sm bg-card`}>
                      <span className={`font-bold text-sm ${step.color}`}>{step.step}</span>
                    </div>
                  </div>
                  
                  <Card className="relative group hover:shadow-lg transition-all duration-300 h-full border border-border hover:border-primary/30 bg-card">
                    <div className={`absolute top-0 left-0 w-full h-1 ${step.bgColor} rounded-t-lg`} />
                    
                    <CardContent className="pt-5 pb-5 px-4 text-center">
                      <div className={`w-12 h-12 rounded-xl ${step.bgColor} flex items-center justify-center mx-auto mb-3 shadow-sm group-hover:scale-105 transition-transform`}>
                        <step.icon className={`w-6 h-6 ${step.color}`} />
                      </div>
                      <h3 className="text-base font-semibold mb-2">{step.title}</h3>
                      <p className="text-sm text-muted-foreground mb-3 leading-relaxed">{step.description}</p>
                      
                      <div className="flex flex-wrap gap-1 justify-center">
                        {step.details.map((detail, i) => (
                          <span key={i} className="text-xs bg-muted text-muted-foreground px-2 py-0.5 rounded-full">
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
                  <div className={`absolute top-0 left-0 w-1.5 h-full ${step.bgColor}`} />
                  <CardContent className="p-6 pl-8 flex items-start gap-4">
                    <div className={`w-12 h-12 rounded-xl ${step.bgColor} flex items-center justify-center shrink-0 shadow-sm`}>
                      <step.icon className={`w-6 h-6 ${step.color}`} />
                    </div>
                    <div>
                      <div className="flex items-center gap-2 mb-1">
                        <span className={`text-xs font-bold ${step.color}`}>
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
