import { Card, CardContent } from "@/components/ui/card";
import { 
  School, Users, BookOpen, Brain, 
  ClipboardCheck, BarChart3 
} from "lucide-react";
import { motion } from "framer-motion";

const features = [
  {
    icon: School,
    title: "Digital Classrooms",
    description: "Mirror your physical structure — grades, sections (10-A, 10-B, 10-C), and academic years. Exactly as your institute runs offline.",
  },
  {
    icon: Users,
    title: "Teacher Assignment",
    description: "Assign teachers to specific subjects and classrooms. Designate class teachers. Each teacher gets their own dashboard.",
  },
  {
    icon: BookOpen,
    title: "AI-Powered Homework",
    description: "Teachers issue homework, students submit answers, and our subject-specific AI tutors grade each submission with detailed feedback.",
  },
  {
    icon: Brain,
    title: "Learning DNA per Student",
    description: "Teachers see each student's cognitive patterns, strengths, weaknesses, and learning style — the same Learning DNA parents already trust.",
  },
  {
    icon: ClipboardCheck,
    title: "Mastery Test Monitoring",
    description: "Track every student's mastery test results across subjects. Identify who needs help before exam season, not after.",
  },
  {
    icon: BarChart3,
    title: "Institute Analytics",
    description: "Aggregated views: classroom averages, homework completion rates, student engagement — data-driven decisions for your institute.",
  },
];

export const PratibimbFeatures = () => {
  return (
    <section className="py-20">
      <div className="container mx-auto px-4">
        <div className="text-center mb-16 space-y-4">
          <h2 className="text-3xl md:text-4xl font-bold font-display">
            Everything Your Institute Needs,{" "}
            <span className="text-primary">One Platform</span>
          </h2>
          <p className="text-lg text-muted-foreground max-w-2xl mx-auto">
            From classroom management to AI-driven insights — Pratibimb covers it all.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {features.map((feature, index) => (
            <motion.div
              key={feature.title}
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: index * 0.1, duration: 0.5 }}
            >
              <Card variant="interactive" className="h-full">
                <CardContent className="p-6 space-y-4">
                  <div className="w-12 h-12 rounded-xl bg-primary/10 flex items-center justify-center">
                    <feature.icon className="w-6 h-6 text-primary" />
                  </div>
                  <h3 className="text-lg font-semibold">{feature.title}</h3>
                  <p className="text-muted-foreground text-sm leading-relaxed">
                    {feature.description}
                  </p>
                </CardContent>
              </Card>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
};
