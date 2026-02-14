import { motion, useMotionValue, useTransform, animate, useInView } from "framer-motion";
import { useEffect, useRef } from "react";
import { FileCheck, Brain, HeartHandshake, Clock } from "lucide-react";

const stats = [
  { icon: FileCheck, target: 10000, suffix: "+", label: "Homework Assignments Graded by AI", color: "text-primary" },
  { icon: Brain, target: 28, suffix: "", label: "Subject-Specific AI Tutors", color: "text-accent" },
  { icon: HeartHandshake, target: 92, suffix: "%", label: "Parents Feel More Connected", color: "text-primary" },
  { icon: Clock, target: 10, suffix: " min", label: "Average Setup Time", color: "text-accent" },
];

const boards = ["CBSE", "ICSE", "Maharashtra Board", "Karnataka Board", "Tamil Nadu Board", "UPSC", "JEE", "NEET"];

const StatCard = ({ icon: Icon, target, suffix, label, color, index }: typeof stats[0] & { index: number }) => {
  const count = useMotionValue(0);
  const rounded = useTransform(count, (v) => `${Math.round(v).toLocaleString()}${suffix}`);
  const ref = useRef<HTMLDivElement>(null);
  const isInView = useInView(ref, { once: true });

  useEffect(() => {
    if (isInView) {
      const controls = animate(count, target, { duration: 2, ease: "easeOut", delay: index * 0.15 });
      return controls.stop;
    }
  }, [isInView, count, target, index]);

  return (
    <motion.div
      ref={ref}
      initial={{ opacity: 0, y: 20 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true }}
      transition={{ delay: index * 0.1, duration: 0.5 }}
      className="text-center space-y-3 p-6"
    >
      <Icon className={`w-8 h-8 mx-auto ${color}`} />
      <motion.span className="text-4xl md:text-5xl font-bold block">{rounded}</motion.span>
      <span className="text-sm text-muted-foreground block">{label}</span>
    </motion.div>
  );
};

export const PratibimbStats = () => {
  return (
    <section className="py-16 border-y border-border/50 bg-muted/20">
      <div className="container mx-auto px-4">
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {stats.map((stat, i) => (
            <StatCard key={stat.label} {...stat} index={i} />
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
