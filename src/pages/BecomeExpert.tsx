import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import SEOHead from "@/components/shared/SEOHead";
import { Navigation } from "@/components/landing/Navigation";
import { Footer } from "@/components/shared/Footer";
import { 
  GraduationCap, 
  IndianRupee, 
  Clock, 
  MapPin, 
  CheckCircle2,
  Users,
  TrendingUp,
  Award
} from "lucide-react";
import { useCurrency } from "@/contexts/CurrencyContext";

export default function BecomeExpert() {
  const navigate = useNavigate();
  const [showApplication, setShowApplication] = useState(false);
  const { convertPrice } = useCurrency();

  const benefits = [
    {
      icon: <IndianRupee className="h-6 w-6" />,
      title: "Competitive Compensation",
      description: `${convertPrice(100)}-${convertPrice(150)} per evaluation reviewed. Flexible payment schedule with monthly payouts.`
    },
    {
      icon: <Clock className="h-6 w-6" />,
      title: "Flexible Hours",
      description: "Work 10-15 hours per week on your schedule. Review evaluations at your convenience."
    },
    {
      icon: <MapPin className="h-6 w-6" />,
      title: "Remote Work",
      description: "Work from anywhere in India. No commute, no office politics, pure flexibility."
    },
    {
      icon: <TrendingUp className="h-6 w-6" />,
      title: "Impact Education",
      description: "Help thousands of UPSC/MPSC aspirants achieve their dreams through quality feedback."
    },
    {
      icon: <Users className="h-6 w-6" />,
      title: "Expert Network",
      description: "Connect with fellow subject matter experts and contribute to India's civil services."
    },
    {
      icon: <Award className="h-6 w-6" />,
      title: "Professional Recognition",
      description: "Build your profile as a verified expert in competitive exam preparation."
    }
  ];

  const requirements = [
    "PhD or Master's degree in relevant subject OR 10+ years teaching experience",
    "Deep knowledge of UPSC/MPSC syllabus and exam patterns",
    "Experience in evaluating subjective answers",
    "Commitment to quality and accuracy in evaluations",
    "Available for 10-15 hours per week consistently",
    "Good internet connection and computer access"
  ];

  const process = [
    {
      step: "1",
      title: "Apply Online",
      description: "Fill the application form with your qualifications and experience"
    },
    {
      step: "2",
      title: "Verification",
      description: "We verify your credentials and conduct a 15-minute interview"
    },
    {
      step: "3",
      title: "Training",
      description: "Complete our 30-minute training module and sample review exercises"
    },
    {
      step: "4",
      title: "Start Reviewing",
      description: "Begin reviewing AI evaluations and earning immediately"
    }
  ];

  const handleApply = () => {
    // Navigate to dashboard with expert onboarding view
    navigate('/dashboard?view=expert-onboarding');
  };

  return (
    <>
      <SEOHead 
        title="Become an Expert Reviewer | UPSC/MPSC Platform"
        description="Join our expert network and help shape the future of civil services preparation. Flexible hours, competitive pay, work from home."
      />
      
      <Navigation />

      <div className="min-h-screen bg-gradient-to-b from-background to-muted/20">
        {/* Hero Section */}
        <section className="container mx-auto px-4 py-20">
          <div className="max-w-4xl mx-auto text-center">
            <Badge className="mb-4" variant="secondary">
              We're Hiring Subject Matter Experts
            </Badge>
            <h1 className="text-5xl font-bold mb-6">
              Shape the Future of UPSC/MPSC Preparation
            </h1>
            <p className="text-xl text-muted-foreground mb-8">
              Join our expert network and help thousands of aspirants achieve their civil services dreams. 
              Earn {convertPrice(100)}-{convertPrice(150)} per review while working from home on your schedule.
            </p>
            <Button size="lg" onClick={handleApply} className="mr-4">
              <GraduationCap className="mr-2 h-5 w-5" />
              Apply Now
            </Button>
            <Button size="lg" variant="outline">
              Learn More
            </Button>
          </div>
        </section>

        {/* Benefits Section */}
        <section className="container mx-auto px-4 py-16">
          <h2 className="text-3xl font-bold text-center mb-12">Why Join Us?</h2>
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6 max-w-6xl mx-auto">
            {benefits.map((benefit, idx) => (
              <Card key={idx}>
                <CardHeader>
                  <div className="mb-2 text-primary">{benefit.icon}</div>
                  <CardTitle className="text-xl">{benefit.title}</CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-muted-foreground">{benefit.description}</p>
                </CardContent>
              </Card>
            ))}
          </div>
        </section>

        {/* Requirements Section */}
        <section className="container mx-auto px-4 py-16 bg-muted/30">
          <div className="max-w-4xl mx-auto">
            <h2 className="text-3xl font-bold text-center mb-4">Requirements</h2>
            <p className="text-center text-muted-foreground mb-12">
              We're looking for passionate subject matter experts who meet these criteria:
            </p>
            <Card>
              <CardContent className="pt-6">
                <ul className="space-y-3">
                  {requirements.map((req, idx) => (
                    <li key={idx} className="flex items-start gap-3">
                      <CheckCircle2 className="h-5 w-5 text-green-600 mt-0.5 flex-shrink-0" />
                      <span className="text-muted-foreground">{req}</span>
                    </li>
                  ))}
                </ul>
              </CardContent>
            </Card>
          </div>
        </section>

        {/* Process Section */}
        <section className="container mx-auto px-4 py-16">
          <h2 className="text-3xl font-bold text-center mb-12">Application Process</h2>
          <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6 max-w-6xl mx-auto">
            {process.map((item, idx) => (
              <Card key={idx} className="relative">
                <CardHeader>
                  <div className="absolute -top-4 -left-4 w-12 h-12 bg-primary text-primary-foreground rounded-full flex items-center justify-center text-xl font-bold">
                    {item.step}
                  </div>
                  <CardTitle className="text-lg mt-4">{item.title}</CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-sm text-muted-foreground">{item.description}</p>
                </CardContent>
              </Card>
            ))}
          </div>
        </section>

        {/* Compensation Section */}
        <section className="container mx-auto px-4 py-16 bg-muted/30">
          <div className="max-w-4xl mx-auto">
            <h2 className="text-3xl font-bold text-center mb-12">Compensation Structure</h2>
            <div className="grid md:grid-cols-3 gap-6">
              <Card>
                <CardHeader>
                  <CardTitle className="text-center">Per Review</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="text-4xl font-bold text-center text-primary mb-2">{convertPrice(100)}-{convertPrice(150)}</div>
                  <p className="text-center text-sm text-muted-foreground">
                    Based on complexity and quality
                  </p>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle className="text-center">Weekly Potential</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="text-4xl font-bold text-center text-primary mb-2">{convertPrice(5000)}+</div>
                  <p className="text-center text-sm text-muted-foreground">
                    For 10-15 hours/week
                  </p>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle className="text-center">Monthly Earning</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="text-4xl font-bold text-center text-primary mb-2">{convertPrice(20000)}+</div>
                  <p className="text-center text-sm text-muted-foreground">
                    Consistent reviewing
                  </p>
                </CardContent>
              </Card>
            </div>
          </div>
        </section>

        {/* CTA Section */}
        <section className="container mx-auto px-4 py-20">
          <Card className="max-w-3xl mx-auto border-primary">
            <CardHeader className="text-center">
              <CardTitle className="text-3xl mb-4">Ready to Make an Impact?</CardTitle>
              <CardDescription className="text-lg">
                Join our growing network of expert reviewers and help shape the future of civil services education in India
              </CardDescription>
            </CardHeader>
            <CardContent className="text-center">
              <Button size="lg" onClick={handleApply}>
                <GraduationCap className="mr-2 h-5 w-5" />
                Apply to Become an Expert
              </Button>
              <p className="text-sm text-muted-foreground mt-4">
                Application review within 48 hours • No application fee
              </p>
            </CardContent>
          </Card>
        </section>
      </div>

      <Footer />
    </>
  );
}