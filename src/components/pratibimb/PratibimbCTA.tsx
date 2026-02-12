import { Button } from "@/components/ui/button";
import { useNavigate } from "react-router-dom";
import { ArrowRight, Shield, Zap, HeartHandshake } from "lucide-react";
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
            Ready to Digitize Your{" "}
            <span className="text-primary">Institute?</span>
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
            Get Started — It's Free to Set Up
            <ArrowRight className="w-5 h-5" />
          </Button>

          {/* Trust indicators */}
          <div className="flex flex-col sm:flex-row items-center justify-center gap-8 pt-8 text-sm text-muted-foreground">
            <div className="flex items-center gap-2">
              <Shield className="w-4 h-4 text-success" />
              <span>Student data encrypted</span>
            </div>
            <div className="flex items-center gap-2">
              <Zap className="w-4 h-4 text-accent" />
              <span>Set up in under 10 minutes</span>
            </div>
            <div className="flex items-center gap-2">
              <HeartHandshake className="w-4 h-4 text-primary" />
              <span>Dedicated support for institutes</span>
            </div>
          </div>
        </motion.div>
      </div>
    </section>
  );
};
