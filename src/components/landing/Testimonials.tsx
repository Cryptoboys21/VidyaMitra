import { Card } from "@/components/ui/card";
import { Star, Quote } from "lucide-react";
import { useTranslation } from "@/hooks/useTranslation";

const testimonials = [
  {
    type: "parent",
    name: "Priya Sharma",
    location: "Mumbai, India",
    role: "Mother of 10th grader",
    quote: "My daughter was failing Math. Private tutors cost ₹18,000/month and she was still confused. With LearnAI, she's scoring 85%+ now. The daily reports show me exactly what she's learning. Best ₹99 I've ever spent.",
    rating: 5,
    improvement: "Failed → 85%"
  },
  {
    type: "student",
    name: "Arjun Patel",
    location: "Delhi, India",
    role: "Class 12 Science Student",
    quote: "I used to use ChatGPT for homework and just copy answers. Failed miserably in exams. LearnAI forces me to think. The hints system is genius - I actually understand now instead of memorizing.",
    rating: 5,
    improvement: "ChatGPT user → Top scorer"
  },
  {
    type: "parent",
    name: "David Chen",
    location: "California, USA",
    role: "Father of 9th grader",
    quote: "Spent $500/month on tutors. My son would nod along but didn't retain anything. LearnAI's progressive unlocking means he can't skip ahead until he masters each concept. Game changer for $2/month.",
    rating: 5,
    improvement: "Saved $5,976/year"
  },
  {
    type: "student",
    name: "Fatima Ahmed",
    location: "Lagos, Nigeria",
    role: "Secondary School Student",
    quote: "No good tutors in my area. YouTube videos too fast or too slow. LearnAI teaches at MY pace, in my language. I can study at 11pm when I'm free. Already improved 2 grades.",
    rating: 5,
    improvement: "2 grades up in 3 months"
  },
  {
    type: "parent",
    name: "Rajesh Kumar",
    location: "Bangalore, India",
    role: "Father of 11th grader",
    quote: "My son was addicted to gaming. I had no idea if he was studying. Now I get daily updates showing exactly what he did, his scores, and weak topics. Finally, I have visibility and he's improving.",
    rating: 5,
    improvement: "Daily accountability"
  },
  {
    type: "student",
    name: "Maria Santos",
    location: "Manila, Philippines",
    quote: "I was too shy to ask teachers questions in class. Fell behind quickly. With LearnAI, I can ask anything without fear. The AI never judges, explains patiently, and I'm catching up fast.",
    rating: 5,
    role: "Grade 10 Student",
    improvement: "Overcame learning gap"
  }
];

export const Testimonials = () => {
  const { t } = useTranslation();
  
  return (
    <section className="py-32 relative overflow-hidden">
      <div className="absolute top-0 left-0 w-96 h-96 bg-primary/10 rounded-full blur-3xl animate-float" />
      
      <div className="container mx-auto px-4 relative z-10">
        <div className="text-center max-w-3xl mx-auto mb-20 space-y-6">
          <div className="inline-block animate-fade-in">
            <span className="px-4 py-2 rounded-full bg-success/10 text-success text-sm font-semibold font-display">
              ⭐ {t('testimonials.badge')}
            </span>
          </div>
          <h2 className="text-4xl md:text-5xl lg:text-6xl font-bold font-display animate-fade-up">
            {t('testimonials.title')}{" "}
            <span className="text-gradient">{t('testimonials.titleHighlight')}</span>
          </h2>
          <p className="text-xl text-muted-foreground animate-fade-up leading-relaxed" style={{ animationDelay: '0.2s' }}>
            {t('testimonials.subtitle')}
          </p>
        </div>

        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-8 max-w-7xl mx-auto">
          {testimonials.map((testimonial, index) => (
            <Card 
              key={index}
              className="p-8 relative overflow-hidden hover:shadow-xl transition-all duration-500 bg-card/80 backdrop-blur hover:-translate-y-2 animate-fade-up"
              style={{ animationDelay: `${index * 0.1}s` }}
            >
              {/* Quote Icon */}
              <div className="absolute top-4 right-4 opacity-10">
                <Quote className="h-16 w-16" />
              </div>

              <div className="relative space-y-4">
                {/* Rating */}
                <div className="flex gap-1">
                  {[...Array(testimonial.rating)].map((_, i) => (
                    <Star key={i} className="h-4 w-4 fill-primary text-primary" />
                  ))}
                </div>

                {/* Quote */}
                <p className="text-sm text-foreground leading-relaxed italic">
                  "{testimonial.quote}"
                </p>

                {/* Improvement Badge */}
                <div className="inline-block px-3 py-1 rounded-full bg-success/10 text-success text-xs font-semibold">
                  {testimonial.improvement}
                </div>

                {/* Author */}
                <div className="pt-4 border-t space-y-1">
                  <p className="font-semibold">{testimonial.name}</p>
                  <p className="text-sm text-muted-foreground">{testimonial.role}</p>
                  <p className="text-xs text-muted-foreground">{testimonial.location}</p>
                  <div className="inline-block px-2 py-1 rounded-full bg-primary/10 text-primary text-xs font-semibold">
                    {testimonial.type === "parent" ? "👨‍👩‍👧‍👦 Parent" : "🎓 Student"}
                  </div>
                </div>
              </div>
            </Card>
          ))}
        </div>

        {/* Bottom CTA */}
        <div className="text-center mt-16 animate-fade-up" style={{ animationDelay: '0.8s' }}>
          <Card className="inline-block p-8 bg-gradient-to-r from-primary/10 to-secondary/10 border-2 border-primary/20">
            <p className="text-2xl font-bold font-display mb-2">
              {t('testimonials.bottomCta')}
            </p>
            <p className="text-muted-foreground mb-4">
              {t('testimonials.bottomCtaDesc')}
            </p>
            <p className="text-sm text-muted-foreground">
              <span className="text-success font-semibold">{t('testimonials.bottomCtaStat')}</span>
            </p>
          </Card>
        </div>
      </div>
    </section>
  );
};
