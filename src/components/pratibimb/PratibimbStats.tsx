import { motion } from "framer-motion";
import { Brain, Globe, FileCheck, Bell } from "lucide-react";

const capabilities = [
  { icon: Brain, label: "28 Subject-Specific AI Tutors", description: "From Math to UPSC Polity" },
  { icon: Globe, label: "35+ Boards & Curricula Supported", description: "CBSE, ICSE, All Indian State Boards, IB, IGCSE & Competitive Exams" },
  { icon: FileCheck, label: "Automated AI Grading", description: "Homework graded overnight by AI" },
  { icon: Bell, label: "Daily Parent Reports", description: "Learning DNA reports sent every morning" },
];

const boards = [
  "CBSE", "ICSE", "IB", "IGCSE",
  "Maharashtra", "Karnataka", "Tamil Nadu", "Kerala",
  "Andhra Pradesh", "Telangana", "Gujarat", "Rajasthan",
  "UP Board", "Bihar", "West Bengal", "MP Board",
  "UPSC", "JEE", "NEET",
];

export const PratibimbStats = () => {
  return (
    <section className="py-16 border-y border-border/50 bg-muted/20">
      <div className="container mx-auto px-4">
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {capabilities.map((cap, i) => (
            <motion.div
              key={cap.label}
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: i * 0.1, duration: 0.5 }}
              className="text-center space-y-3 p-6"
            >
              <cap.icon className="w-8 h-8 mx-auto text-primary" />
              <span className="text-lg font-bold block">{cap.label}</span>
              <span className="text-sm text-muted-foreground block">{cap.description}</span>
            </motion.div>
          ))}
        </div>

        {/* Board badges */}
        <div className="mt-12 flex flex-wrap items-center justify-center gap-3">
          <span className="text-sm text-muted-foreground mr-2">Supports:</span>
          {boards.map((board) => (
            <span
              key={board}
              className="px-3 py-1.5 rounded-full text-xs font-medium bg-primary/10 text-primary border border-primary/20"
            >
              {board}
            </span>
          ))}
        </div>
      </div>
    </section>
  );
};
