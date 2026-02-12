import { Card, CardContent } from "@/components/ui/card";
import { X, Check } from "lucide-react";
import { motion } from "framer-motion";

const problems = [
  "Manual attendance and grade tracking in registers",
  "No visibility into individual student learning patterns",
  "Teachers spend hours grading homework",
  "Parents get updates only during PTMs",
  "No data to identify struggling students early",
  "Disconnected tools — WhatsApp groups, email, paper",
];

const solutions = [
  "All classrooms, grades, and sections in one digital platform",
  "Learning DNA reveals each student's cognitive patterns",
  "AI grades homework instantly with detailed feedback",
  "Parents get daily reports via the parent dashboard",
  "Real-time analytics identify at-risk students immediately",
  "One unified platform for the entire institute",
];

export const PratibimbProblemSolution = () => {
  return (
    <section className="py-20">
      <div className="container mx-auto px-4">
        <div className="text-center mb-16 space-y-4">
          <h2 className="text-3xl md:text-4xl font-bold font-display">
            Why Institutes Choose{" "}
            <span className="text-primary">Pratibimb</span>
          </h2>
          <p className="text-lg text-muted-foreground max-w-2xl mx-auto">
            The gap between how institutes operate and how they could operate.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-8 max-w-5xl mx-auto">
          {/* Problems */}
          <motion.div
            initial={{ opacity: 0, x: -20 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.5 }}
          >
            <Card variant="muted" className="h-full">
              <CardContent className="p-8 space-y-6">
                <div className="space-y-2">
                  <span className="text-sm font-semibold text-destructive uppercase tracking-wider">
                    Without Pratibimb
                  </span>
                  <h3 className="text-xl font-bold">The Old Way</h3>
                </div>
                <ul className="space-y-4">
                  {problems.map((problem) => (
                    <li key={problem} className="flex items-start gap-3">
                      <div className="flex-shrink-0 w-5 h-5 rounded-full bg-destructive/10 flex items-center justify-center mt-0.5">
                        <X className="w-3 h-3 text-destructive" />
                      </div>
                      <span className="text-sm text-muted-foreground">{problem}</span>
                    </li>
                  ))}
                </ul>
              </CardContent>
            </Card>
          </motion.div>

          {/* Solutions */}
          <motion.div
            initial={{ opacity: 0, x: 20 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.5 }}
          >
            <Card variant="featured" className="h-full">
              <CardContent className="p-8 space-y-6">
                <div className="space-y-2">
                  <span className="text-sm font-semibold text-primary uppercase tracking-wider">
                    With Pratibimb
                  </span>
                  <h3 className="text-xl font-bold">The Digital Twin Way</h3>
                </div>
                <ul className="space-y-4">
                  {solutions.map((solution) => (
                    <li key={solution} className="flex items-start gap-3">
                      <div className="flex-shrink-0 w-5 h-5 rounded-full bg-success/10 flex items-center justify-center mt-0.5">
                        <Check className="w-3 h-3 text-success" />
                      </div>
                      <span className="text-sm">{solution}</span>
                    </li>
                  ))}
                </ul>
              </CardContent>
            </Card>
          </motion.div>
        </div>
      </div>
    </section>
  );
};
