import { Button } from "@/components/ui/button";
import { useNavigate } from "react-router-dom";
import { Building2, ArrowRight } from "lucide-react";
import { motion } from "framer-motion";

export const PratibimbHero = () => {
  const navigate = useNavigate();

  return (
    <section className="relative pt-32 pb-20 overflow-hidden">
      {/* Background gradient */}
      <div className="absolute inset-0 bg-gradient-to-b from-primary/5 via-transparent to-transparent pointer-events-none" />
      
      <div className="container mx-auto px-4 relative">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6 }}
          className="text-center max-w-4xl mx-auto space-y-8"
        >
          {/* Badge */}
          <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-primary/10 text-primary text-sm font-semibold">
            <Building2 className="w-4 h-4" />
            <span>प्रतिबिम्ब — Digital Twin for Institutes</span>
          </div>

          {/* Title */}
          <h1 className="text-4xl md:text-5xl lg:text-6xl font-bold font-display leading-tight">
            Your Entire Institute,{" "}
            <span className="text-primary">Mirrored Digitally</span>
          </h1>

          {/* Subtitle */}
          <p className="text-xl text-muted-foreground max-w-2xl mx-auto leading-relaxed">
            Bring your school, college, or coaching class onto VidyaMitra. 
            Create digital classrooms, assign teachers, track every student's 
            Learning DNA, and let AI grade homework — all from one platform.
          </p>

          {/* CTA Buttons */}
          <div className="flex flex-col sm:flex-row items-center justify-center gap-4 pt-4">
            <Button
              size="lg"
              onClick={() => navigate("/auth")}
              className="text-lg px-8 py-6 gap-2"
            >
              Register Your Institute
              <ArrowRight className="w-5 h-5" />
            </Button>
            <Button
              variant="outline"
              size="lg"
              onClick={() => {
                document.getElementById("pratibimb-how-it-works")?.scrollIntoView({ behavior: "smooth" });
              }}
              className="text-lg px-8 py-6"
            >
              See How It Works
            </Button>
          </div>

          {/* Trust indicators */}
          <p className="text-sm text-muted-foreground pt-4">
            Built for Indian education • CBSE, ICSE, State Boards supported • No hardware required
          </p>
        </motion.div>
      </div>
    </section>
  );
};
