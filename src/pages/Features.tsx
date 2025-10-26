import { Navigation } from "@/components/landing/Navigation";
import { Footer } from "@/components/shared/Footer";
import { PageHero } from "@/components/shared/PageHero";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { CTA } from "@/components/landing/CTA";
import { Lock, Lightbulb, GraduationCap, BarChart3, Globe, X, Check, ArrowRight } from "lucide-react";
import { Link } from "react-router-dom";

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
    benefit: "₹49-₹199 in India. $1.99-$7.99 globally. One AI teaches millions.",
    visual: "India ₹49 | US $1.99 | Nigeria ₦800",
    color: "from-primary to-secondary"
  }
];

const Features = () => {
  return (
    <div className="min-h-screen">
      <Navigation />
      <main className="pt-32 pb-16">
        <section className="py-20 relative overflow-hidden">
          <div className="absolute top-0 right-0 w-96 h-96 bg-accent/10 rounded-full blur-3xl animate-float" />
          
          <div className="container mx-auto px-4 relative z-10">
            <PageHero 
              badge="How We're Different"
              badgeIcon="💡"
              title="Real Problems."
              titleHighlight="Real Solutions."
              subtitle="Every parent says 'AI tutor.' Here's what makes us actually different."
              badgeColor="bg-primary/10 text-primary"
            />
            
            {/* Feature Cards */}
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
            <div className="max-w-5xl mx-auto mb-20 animate-fade-up" style={{ animationDelay: '0.6s' }}>
              <h3 className="text-3xl font-bold text-center mb-12 font-display">
                LearnAI vs Others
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

            {/* ChatGPT vs LearnAI Side-by-Side */}
            <div className="max-w-6xl mx-auto mb-20">
              <h3 className="text-3xl font-bold text-center mb-12 font-display">
                Why Parents Choose Us <span className="text-gradient">Over ChatGPT</span>
              </h3>
              <div className="grid md:grid-cols-2 gap-8">
                {/* ChatGPT */}
                <Card className="p-8 bg-destructive/5 border-destructive/20">
                  <div className="space-y-6">
                    <div className="flex items-center gap-3">
                      <div className="p-3 rounded-full bg-destructive/10">
                        <X className="h-6 w-6 text-destructive" />
                      </div>
                      <h3 className="text-2xl font-bold font-display">ChatGPT / Perplexity</h3>
                    </div>

                    <div className="space-y-4">
                      <div className="p-4 rounded-lg bg-background/50 space-y-2">
                        <p className="font-semibold text-sm">Student asks:</p>
                        <p className="text-muted-foreground italic">"Solve: 2x + 5 = 15"</p>
                      </div>

                      <div className="flex justify-center">
                        <ArrowRight className="h-6 w-6 text-muted-foreground" />
                      </div>

                      <div className="p-4 rounded-lg bg-destructive/10 border border-destructive/20 space-y-2">
                        <p className="font-semibold text-sm text-destructive">ChatGPT responds:</p>
                        <p className="text-foreground">"x = 5"</p>
                        <p className="text-xs text-muted-foreground">Shows full solution instantly.</p>
                      </div>

                      <div className="p-4 rounded-lg bg-destructive/10 space-y-2">
                        <p className="font-semibold text-sm text-destructive">Result:</p>
                        <ul className="space-y-2 text-sm">
                          <li className="flex items-start gap-2">
                            <X className="h-4 w-4 text-destructive mt-0.5 flex-shrink-0" />
                            <span>Student copies answer</span>
                          </li>
                          <li className="flex items-start gap-2">
                            <X className="h-4 w-4 text-destructive mt-0.5 flex-shrink-0" />
                            <span>Doesn't understand process</span>
                          </li>
                          <li className="flex items-start gap-2">
                            <X className="h-4 w-4 text-destructive mt-0.5 flex-shrink-0" />
                            <span>Fails exam (can't use ChatGPT there)</span>
                          </li>
                        </ul>
                      </div>
                    </div>
                  </div>
                </Card>

                {/* LearnAI */}
                <Card className="p-8 bg-success/5 border-success/20">
                  <div className="space-y-6">
                    <div className="flex items-center gap-3">
                      <div className="p-3 rounded-full bg-success/10">
                        <Check className="h-6 w-6 text-success" />
                      </div>
                      <h3 className="text-2xl font-bold font-display">LearnAI</h3>
                    </div>

                    <div className="space-y-4">
                      <div className="p-4 rounded-lg bg-background/50 space-y-2">
                        <p className="font-semibold text-sm">Student uploads:</p>
                        <p className="text-muted-foreground italic">"Solve: 2x + 5 = 15"</p>
                      </div>

                      <div className="flex justify-center">
                        <ArrowRight className="h-6 w-6 text-muted-foreground" />
                      </div>

                      <div className="p-4 rounded-lg bg-primary/10 border border-primary/20 space-y-2">
                        <p className="font-semibold text-sm text-primary">LearnAI responds:</p>
                        <p className="text-foreground">
                          <strong>Hint 1:</strong> "What operation is the opposite of adding 5?"
                        </p>
                        <p className="text-xs text-muted-foreground">No direct answer. Student thinks...</p>
                      </div>

                      <div className="p-4 rounded-lg bg-primary/10 border border-primary/20 space-y-2">
                        <p className="text-foreground">
                          <strong>Hint 2:</strong> "Try subtracting 5 from both sides. What do you get?"
                        </p>
                        <p className="text-xs text-muted-foreground">Student works it out: 2x = 10</p>
                      </div>

                      <div className="p-4 rounded-lg bg-success/10 space-y-2">
                        <p className="font-semibold text-sm text-success">Result:</p>
                        <ul className="space-y-2 text-sm">
                          <li className="flex items-start gap-2">
                            <Check className="h-4 w-4 text-success mt-0.5 flex-shrink-0" />
                            <span>Student solves it themselves</span>
                          </li>
                          <li className="flex items-start gap-2">
                            <Check className="h-4 w-4 text-success mt-0.5 flex-shrink-0" />
                            <span>Understands the process</span>
                          </li>
                          <li className="flex items-start gap-2">
                            <Check className="h-4 w-4 text-success mt-0.5 flex-shrink-0" />
                            <span>Can solve similar problems in exam</span>
                          </li>
                        </ul>
                      </div>
                    </div>
                  </div>
                </Card>
              </div>

              {/* Bottom Message */}
              <div className="text-center mt-16">
                <Card className="inline-block p-8 bg-gradient-to-r from-primary/10 to-success/10 border-2 border-primary/20">
                  <p className="text-2xl font-bold font-display mb-2">
                    We don't just give fish. We teach how to fish.
                  </p>
                  <p className="text-muted-foreground">
                    That's why students using LearnAI score 92% higher than those using ChatGPT.
                  </p>
                </Card>
              </div>
            </div>

            {/* CTA to How It Works */}
            <div className="text-center">
              <Link to="/how-it-works">
                <Button size="lg" className="bg-gradient-primary hover:shadow-glow transition-all duration-300 font-semibold hover:scale-105">
                  See How It Works →
                </Button>
              </Link>
            </div>
          </div>
        </section>

        <CTA />
      </main>
      <Footer />
    </div>
  );
};

export default Features;
