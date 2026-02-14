import { Card, CardContent } from "@/components/ui/card";
import { School, BookOpen, GraduationCap, Users } from "lucide-react";
import { motion } from "framer-motion";

const instituteTypes = [
  {
    icon: School,
    title: "Schools (CBSE / ICSE / State / IB / IGCSE)",
    description: "Mirror your grades, sections, and subjects. AI tutors aligned to your board's syllabus — including international curricula like IB and Cambridge IGCSE. Automated homework grading saves teachers 3+ hours daily.",
    highlight: "Board-aligned AI tutors",
  },
  {
    icon: BookOpen,
    title: "Coaching Classes",
    description: "Track batches, assign practice tests, and let AI identify which students need extra attention. Built for competitive exam prep — JEE, NEET, UPSC.",
    highlight: "Batch management + AI analytics",
  },
  {
    icon: GraduationCap,
    title: "Colleges & Universities",
    description: "Department-level analytics, course-wise tracking, and automated assignment grading. Perfect for B.Com, B.Sc, BBA, and professional degree programs.",
    highlight: "Department-level insights",
  },
  {
    icon: Users,
    title: "Tuition Centers",
    description: "Small batches, personalized tracking, parent reports — all automated. Even a single-teacher tuition center can run like a professional institute.",
    highlight: "Works for 1 teacher or 100",
  },
];

export const PratibimbForWhom = () => {
  return (
    <section className="py-20 bg-muted/20">
      <div className="container mx-auto px-4">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          className="text-center mb-14 space-y-4"
        >
          <h2 className="text-3xl md:text-4xl font-bold font-display">
            Who Is Pratibimb{" "}
            <span className="text-primary">Built For?</span>
          </h2>
          <p className="text-lg text-muted-foreground max-w-2xl mx-auto">
            Whether you have 10 students or 10,000 — Pratibimb scales with you.
          </p>
        </motion.div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 max-w-5xl mx-auto">
          {instituteTypes.map((type, i) => (
            <motion.div
              key={type.title}
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: i * 0.1, duration: 0.5 }}
            >
              <Card className="h-full border-border/50 hover:border-primary/30 transition-all hover:shadow-lg hover:shadow-primary/5 group">
                <CardContent className="p-6 space-y-4">
                  <div className="flex items-start justify-between">
                    <div className="w-12 h-12 rounded-xl bg-primary/10 flex items-center justify-center group-hover:bg-primary/20 transition-colors">
                      <type.icon className="w-6 h-6 text-primary" />
                    </div>
                    <span className="text-xs font-medium text-primary bg-primary/10 px-3 py-1 rounded-full">
                      {type.highlight}
                    </span>
                  </div>
                  <h3 className="text-lg font-semibold">{type.title}</h3>
                  <p className="text-sm text-muted-foreground leading-relaxed">{type.description}</p>
                </CardContent>
              </Card>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
};
