import { motion } from "framer-motion";
import { Building2, LayoutGrid, UserPlus, GraduationCap, Rocket } from "lucide-react";

const steps = [
  {
    icon: Building2,
    step: "1",
    title: "Register Your Institute",
    description: "Sign up as an Institute Admin. Add your school name, board affiliation, and contact details.",
  },
  {
    icon: LayoutGrid,
    step: "2",
    title: "Create Classrooms",
    description: "Mirror your physical structure: Grade 10-A, 10-B, 10-C — any sections your institute has.",
  },
  {
    icon: UserPlus,
    step: "3",
    title: "Add Teachers & Students",
    description: "Invite teachers by email and assign them to subjects. Enroll students into their classrooms.",
  },
  {
    icon: GraduationCap,
    step: "4",
    title: "Teachers Take Over",
    description: "Teachers issue homework, monitor mastery tests, view Learning DNA, and track student progress.",
  },
  {
    icon: Rocket,
    step: "5",
    title: "AI Does the Rest",
    description: "AI grades homework, identifies weak students, and gives each student a personalized learning experience.",
  },
];

export const PratibimbHowItWorks = () => {
  return (
    <section id="pratibimb-how-it-works" className="py-20 bg-muted/30">
      <div className="container mx-auto px-4">
        <div className="text-center mb-16 space-y-4">
          <h2 className="text-3xl md:text-4xl font-bold font-display">
            How <span className="text-primary">Pratibimb</span> Works
          </h2>
          <p className="text-lg text-muted-foreground max-w-2xl mx-auto">
            Five simple steps to digitize your entire institute.
          </p>
        </div>

        <div className="max-w-3xl mx-auto space-y-0">
          {steps.map((step, index) => (
            <motion.div
              key={step.step}
              initial={{ opacity: 0, x: -20 }}
              whileInView={{ opacity: 1, x: 0 }}
              viewport={{ once: true }}
              transition={{ delay: index * 0.15, duration: 0.5 }}
              className="relative flex gap-6 pb-12 last:pb-0"
            >
              {/* Vertical line */}
              {index < steps.length - 1 && (
                <div className="absolute left-6 top-14 bottom-0 w-px bg-border" />
              )}

              {/* Step circle */}
              <div className="flex-shrink-0 w-12 h-12 rounded-full bg-primary text-primary-foreground flex items-center justify-center font-bold text-lg z-10">
                {step.step}
              </div>

              {/* Content */}
              <div className="pt-1 space-y-2">
                <div className="flex items-center gap-2">
                  <step.icon className="w-5 h-5 text-primary" />
                  <h3 className="text-lg font-semibold">{step.title}</h3>
                </div>
                <p className="text-muted-foreground leading-relaxed">
                  {step.description}
                </p>
              </div>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
};
