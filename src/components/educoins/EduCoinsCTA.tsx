import { motion } from "framer-motion";
import { Sparkles, ArrowRight, Coins } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useNavigate } from "react-router-dom";

export const EduCoinsCTA = () => {
  const navigate = useNavigate();

  return (
    <section className="py-20 bg-gradient-to-r from-amber-500 to-orange-600 relative overflow-hidden">
      {/* Background Pattern */}
      <div className="absolute inset-0 opacity-10">
        <div className="absolute inset-0" style={{
          backgroundImage: `radial-gradient(circle at 25% 25%, white 2px, transparent 2px),
                           radial-gradient(circle at 75% 75%, white 2px, transparent 2px)`,
          backgroundSize: '60px 60px'
        }} />
      </div>

      {/* Floating Coins */}
      {[...Array(5)].map((_, i) => (
        <motion.div
          key={i}
          className="absolute"
          style={{
            left: `${10 + i * 20}%`,
            top: `${20 + (i % 3) * 30}%`
          }}
          animate={{
            y: [0, -15, 0],
            rotate: [0, 10, -10, 0]
          }}
          transition={{
            duration: 3 + i * 0.5,
            repeat: Infinity,
            delay: i * 0.3
          }}
        >
          <div className="w-8 h-8 bg-white/20 rounded-full flex items-center justify-center backdrop-blur-sm">
            <Coins className="w-4 h-4 text-white" />
          </div>
        </motion.div>
      ))}

      <div className="container mx-auto px-4 relative z-10">
        <motion.div
          className="text-center text-white max-w-3xl mx-auto"
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
        >
          <motion.div
            initial={{ scale: 0 }}
            whileInView={{ scale: 1 }}
            viewport={{ once: true }}
            transition={{ type: "spring", duration: 0.6 }}
          >
            <Sparkles className="w-14 h-14 mx-auto mb-6 opacity-90" />
          </motion.div>
          
          <h2 className="text-3xl md:text-5xl font-bold mb-4">
            Ready to Start Earning?
          </h2>
          <p className="text-lg md:text-xl text-amber-100 mb-8 max-w-xl mx-auto">
            Join thousands of students who are already turning their learning journey 
            into real rewards. Start earning EduCoins today!
          </p>

          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <Button 
              size="lg" 
              className="bg-white text-amber-600 hover:bg-amber-50 shadow-lg text-base px-8"
              onClick={() => navigate("/auth")}
            >
              Create Free Account
              <ArrowRight className="ml-2 w-5 h-5" />
            </Button>
            <Button 
              size="lg" 
              variant="outline"
              className="border-white/50 text-white hover:bg-white/10 hover:border-white"
              onClick={() => navigate("/pricing")}
            >
              View Pricing Plans
            </Button>
          </div>

          <motion.p
            className="mt-8 text-amber-100/80 text-sm"
            initial={{ opacity: 0 }}
            whileInView={{ opacity: 1 }}
            viewport={{ once: true }}
            transition={{ delay: 0.5 }}
          >
            No credit card required • Start earning immediately • Cancel anytime
          </motion.p>
        </motion.div>
      </div>
    </section>
  );
};
