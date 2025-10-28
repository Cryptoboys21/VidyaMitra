import { Card } from "@/components/ui/card";
import { Lock, Unlock, Lightbulb, GraduationCap, BarChart3, Globe } from "lucide-react";
import { useTranslation } from "@/hooks/useTranslation";

const features = [
  {
    icon: <Lock className="h-8 w-8" />,
    number: "01",
    title: "Progressive Topic Unlocking",
    problem: '"My son jumps around YouTube videos, never finishes anything."',
    solution: "Topics unlock ONLY after passing the previous test (70%+)",
    benefit: "Forces completion. No skipping. Real understanding.",
    visual: "Lock → Test → Unlock",
    color: "from-primary to-secondary"
  },
  {
    icon: <Lightbulb className="h-8 w-8" />,
    number: "02",
    title: "Hint System (Not Answer System)",
    problem: '"She copies solutions from Google. Learns nothing."',
    solution: "Upload homework photo → Get 3 hint levels → Student solves",
    benefit: "Each hint impacts score. Forces thinking, not copying.",
    visual: "Question → Hint 1 → Hint 2 → You Solve",
    color: "from-secondary to-accent"
  },
  {
    icon: <GraduationCap className="h-8 w-8" />,
    number: "03",
    title: "Subject-Specific AI Tutors",
    problem: '"Generic AI gives wrong Math formulas."',
    solution: "Separate AI for Math, Physics, Chemistry, Biology, etc.",
    benefit: "Each subject has specialized teaching methods & visual aids.",
    visual: "Math AI ≠ Physics AI ≠ Accounting AI",
    color: "from-accent to-success"
  },
  {
    icon: <BarChart3 className="h-8 w-8" />,
    number: "04",
    title: "Daily Parent Dashboard",
    problem: '"I have no idea if he actually studies or just plays games."',
    solution: "Daily update: Time spent, topics completed, test scores, weak areas",
    benefit: "Know exactly what your child did today. No surprises.",
    visual: "Today: 45 mins, Score: 85%, Topic: Algebra",
    color: "from-success to-primary"
  },
  {
    icon: <Globe className="h-8 w-8" />,
    number: "05",
    title: "Global, Multi-Language, Affordable",
    problem: '"Private tutors cost ₹20,000/month. We can\'t afford it."',
    solution: "AI teaches in 10+ languages. Priced for your country.",
    benefit: "₹99 in India. $2 in US. One AI teaches millions.",
    visual: "India ₹99 | US $2 | Nigeria ₦800",
    color: "from-primary to-secondary"
  }
];

export const Features = () => {
  const { t } = useTranslation();
  
  return (
    <section className="py-32 relative overflow-hidden">
      <div className="absolute top-0 right-0 w-96 h-96 bg-accent/10 rounded-full blur-3xl animate-float" />
      
      <div className="container mx-auto px-4 relative z-10">
        <div className="text-center max-w-3xl mx-auto mb-20 space-y-6">
          <div className="inline-block animate-fade-in">
            <span className="px-4 py-2 rounded-full bg-primary/10 text-primary text-sm font-semibold font-display">
              💡 {t('features.badge')}
            </span>
          </div>
          <h2 className="text-4xl md:text-5xl lg:text-6xl font-bold font-display animate-fade-up">
            {t('features.title')}{" "}
            <span className="text-gradient">{t('features.titleHighlight')}</span>
          </h2>
          <p className="text-xl text-muted-foreground animate-fade-up leading-relaxed" style={{ animationDelay: '0.2s' }}>
            {t('features.subtitle')}
          </p>
        </div>
        
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-8 max-w-7xl mx-auto mb-20">
          {features.map((feature, index) => (
            <Card 
              key={index}
              className="group relative p-8 overflow-hidden hover:shadow-xl transition-all duration-500 border-0 bg-card/80 backdrop-blur hover:-translate-y-2 animate-fade-up"
              style={{ animationDelay: `${index * 0.1}s` }}
            >
              <div className="absolute top-0 right-0 text-[120px] font-bold opacity-5 leading-none font-display select-none">
                {feature.number}
              </div>
              
              <div className={`absolute inset-0 bg-gradient-to-br ${feature.color} opacity-0 group-hover:opacity-10 transition-opacity duration-500`} />
              
              <div className="relative space-y-6">
                <div className={`p-4 rounded-xl bg-gradient-to-br ${feature.color} w-fit shadow-soft group-hover:shadow-glow transition-all duration-500 group-hover:scale-110`}>
                  <div className="text-primary-foreground">
                    {feature.icon}
                  </div>
                </div>
                
                <div className="space-y-4">
                  <h3 className="text-xl font-semibold font-display leading-snug">
                    {feature.title}
                  </h3>
                  
                  <div className="space-y-3 text-sm">
                    <div className="p-3 rounded-lg bg-destructive/5 border border-destructive/20">
                      <p className="text-destructive italic">{feature.problem}</p>
                    </div>
                    
                    <div className="p-3 rounded-lg bg-primary/5 border border-primary/20">
                      <p className="text-primary font-semibold">{feature.solution}</p>
                    </div>
                    
                    <div className="p-3 rounded-lg bg-success/5 border border-success/20">
                      <p className="text-success">{feature.benefit}</p>
                    </div>
                  </div>
                  
                  <div className="pt-2">
                    <div className="px-3 py-2 rounded-lg bg-muted text-xs font-mono text-center">
                      {feature.visual}
                    </div>
                  </div>
                </div>
              </div>
            </Card>
          ))}
        </div>

        {/* Comparison Table */}
        <div className="max-w-5xl mx-auto animate-fade-up" style={{ animationDelay: '0.6s' }}>
          <h3 className="text-3xl font-bold text-center mb-12 font-display">
            {t('features.comparisonTitle')}
          </h3>
          <Card className="overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-muted/50">
                  <tr>
                    <th className="text-left p-4 font-semibold">Feature</th>
                    <th className="text-center p-4 font-semibold">LearnAI</th>
                    <th className="text-center p-4 font-semibold text-muted-foreground">ChatGPT/Perplexity</th>
                    <th className="text-center p-4 font-semibold text-muted-foreground">Byju's/Khan Academy</th>
                  </tr>
                </thead>
                <tbody className="divide-y">
                  <tr>
                    <td className="p-4">Teaches from YOUR textbook</td>
                    <td className="text-center p-4 text-success text-2xl">✓</td>
                    <td className="text-center p-4 text-destructive text-2xl">✗</td>
                    <td className="text-center p-4 text-destructive text-2xl">✗</td>
                  </tr>
                  <tr className="bg-muted/20">
                    <td className="p-4">Never gives direct answers</td>
                    <td className="text-center p-4 text-success text-2xl">✓</td>
                    <td className="text-center p-4 text-destructive text-2xl">✗</td>
                    <td className="text-center p-4 text-muted-foreground">-</td>
                  </tr>
                  <tr>
                    <td className="p-4">Progressive unlocking (can't skip)</td>
                    <td className="text-center p-4 text-success text-2xl">✓</td>
                    <td className="text-center p-4 text-destructive text-2xl">✗</td>
                    <td className="text-center p-4 text-destructive text-2xl">✗</td>
                  </tr>
                  <tr className="bg-muted/20">
                    <td className="p-4">Daily parent updates</td>
                    <td className="text-center p-4 text-success text-2xl">✓</td>
                    <td className="text-center p-4 text-destructive text-2xl">✗</td>
                    <td className="text-center p-4 text-muted-foreground">Limited</td>
                  </tr>
                  <tr>
                    <td className="p-4">Question limits per day</td>
                    <td className="text-center p-4 font-bold text-success">20-100+</td>
                    <td className="text-center p-4 text-muted-foreground">Unlimited</td>
                    <td className="text-center p-4 text-muted-foreground">Limited</td>
                  </tr>
                  <tr className="bg-muted/20">
                    <td className="p-4">Price per month</td>
                    <td className="text-center p-4 font-bold text-success">₹49-₹199</td>
                    <td className="text-center p-4 text-muted-foreground">$20</td>
                    <td className="text-center p-4 text-muted-foreground">₹1,500+</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </Card>
        </div>
      </div>
    </section>
  );
};
