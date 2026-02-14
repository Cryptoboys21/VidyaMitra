import { Button } from "@/components/ui/button";
import { useNavigate } from "react-router-dom";
import { ArrowRight, Shield, Zap, HeartHandshake, CreditCard, Users, CheckCircle2 } from "lucide-react";
import { motion } from "framer-motion";

export const PratibimbCTA = () => {
  const navigate = useNavigate();

  return (
    <section className="py-20 bg-muted/30">
      <div className="container mx-auto px-4">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.6 }}
          className="max-w-3xl mx-auto text-center space-y-8"
        >
          <h2 className="text-3xl md:text-4xl font-bold font-display">
            Start Your Free Pilot —{" "}
            <span className="text-primary">Onboard Your First Classroom Today</span>
          </h2>
          <p className="text-lg text-muted-foreground">
            Join schools and coaching classes already using Pratibimb to transform
            how they teach, track, and grow their students.
          </p>

          <Button
            size="lg"
            onClick={() => navigate("/auth")}
            className="text-lg px-10 py-6 gap-2"
          >
            Register Your Institute — Free
            <ArrowRight className="w-5 h-5" />
          </Button>

          {/* Trust badges */}
          <div className="flex flex-wrap items-center justify-center gap-6 pt-4 text-sm text-muted-foreground">
            {[
              { icon: CreditCard, text: "No credit card required" },
              { icon: Users, text: "Free for first 50 students" },
              { icon: Shield, text: "Student data encrypted" },
              { icon: Zap, text: "Setup in under 10 minutes" },
              { icon: CheckCircle2, text: "CBSE & State Board ready" },
            ].map((badge) => (
              <div key={badge.text} className="flex items-center gap-1.5">
                <badge.icon className="w-4 h-4 text-primary" />
                <span>{badge.text}</span>
              </div>
            ))}
          </div>

          {/* Testimonial */}
          <motion.div
            initial={{ opacity: 0 }}
            whileInView={{ opacity: 1 }}
            viewport={{ once: true }}
            transition={{ delay: 0.3 }}
            className="mt-8 p-6 rounded-2xl border border-border/50 bg-card/50 max-w-lg mx-auto"
          >
            <p className="text-sm italic text-muted-foreground leading-relaxed">
              "We used to spend 2 hours daily just tracking homework. With Pratibimb, 
              AI grades everything overnight and parents get reports before school starts."
            </p>
            <div className="mt-3 flex items-center justify-center gap-2">
              <HeartHandshake className="w-4 h-4 text-primary" />
              <span className="text-xs font-medium">— Principal, Pune CBSE School</span>
            </div>
          </motion.div>
        </motion.div>
      </div>
    </section>
  );
};
