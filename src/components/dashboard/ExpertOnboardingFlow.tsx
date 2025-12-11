import { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { Checkbox } from '@/components/ui/checkbox';
import { GraduationCap, Award, CheckCircle2, UserCheck } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import { useCurrency } from '@/contexts/CurrencyContext';

const UPSC_SUBJECTS = [
  'Polity & Governance',
  'History',
  'Geography',
  'Economy',
  'Environment & Ecology',
  'Science & Technology',
  'Ethics',
  'Current Affairs'
];

const MPSC_SUBJECTS = [
  'Maharashtra History',
  'Maharashtra Geography',
  'Maharashtra Polity',
  'Maharashtra Economy',
  'Marathi Language',
  'General Knowledge'
];

export const ExpertOnboardingFlow = () => {
  const { convertPrice } = useCurrency();
  const [step, setStep] = useState(1);
  const [formData, setFormData] = useState({
    expertName: '',
    email: '',
    phone: '',
    qualification: '',
    yearsOfExperience: '',
    specialization: [] as string[],
    currentRole: '',
    achievements: '',
    references: '',
    availability: '',
    agreeToTerms: false
  });
  const [loading, setLoading] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const { toast } = useToast();

  const handleSpecializationToggle = (subject: string) => {
    setFormData(prev => ({
      ...prev,
      specialization: prev.specialization.includes(subject)
        ? prev.specialization.filter(s => s !== subject)
        : [...prev.specialization, subject]
    }));
  };

  const handleSubmit = async () => {
    if (!formData.expertName || !formData.email || !formData.qualification || 
        formData.specialization.length === 0 || !formData.agreeToTerms) {
      toast({
        title: 'Incomplete Form',
        description: 'Please fill in all required fields',
        variant: 'destructive',
      });
      return;
    }

    setLoading(true);
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error('Not authenticated');

      const { error } = await supabase
        .from('expert_profiles')
        .insert({
          user_id: user.id,
          expert_name: formData.expertName,
          qualification: formData.qualification,
          specialization: formData.specialization,
          years_of_experience: parseInt(formData.yearsOfExperience) || 0,
          verification_status: 'pending',
          total_reviews_completed: 0,
          accuracy_rating: 0
        });

      if (error) throw error;

      // Send notification to admin
      await supabase.functions.invoke('send-email', {
        body: {
          to: 'admin@platform.com',
          subject: 'New Expert Application',
          html: `
            <h2>New Expert Application Received</h2>
            <p><strong>Name:</strong> ${formData.expertName}</p>
            <p><strong>Email:</strong> ${formData.email}</p>
            <p><strong>Qualification:</strong> ${formData.qualification}</p>
            <p><strong>Specialization:</strong> ${formData.specialization.join(', ')}</p>
            <p><strong>Experience:</strong> ${formData.yearsOfExperience} years</p>
          `
        }
      });

      setSubmitted(true);
      toast({
        title: 'Application Submitted',
        description: 'We will review your application and get back to you within 48 hours',
      });
    } catch (error) {
      console.error('Error submitting application:', error);
      toast({
        title: 'Submission Failed',
        description: 'Failed to submit application. Please try again.',
        variant: 'destructive',
      });
    } finally {
      setLoading(false);
    }
  };

  if (submitted) {
    return (
      <Card className="w-full max-w-2xl mx-auto">
        <CardContent className="p-12 text-center">
          <div className="flex justify-center mb-6">
            <CheckCircle2 className="h-20 w-20 text-green-500" />
          </div>
          <h2 className="text-2xl font-bold mb-4">Application Submitted Successfully!</h2>
          <p className="text-muted-foreground mb-6">
            Thank you for applying to become an expert reviewer. Our team will review your credentials
            and contact you within 48 hours.
          </p>
          <div className="bg-muted p-4 rounded-lg text-left space-y-2">
            <h3 className="font-semibold mb-3">Next Steps:</h3>
            <div className="flex items-start gap-3">
              <span className="text-primary font-semibold">1.</span>
              <p className="text-sm">We'll verify your qualifications and experience</p>
            </div>
            <div className="flex items-start gap-3">
              <span className="text-primary font-semibold">2.</span>
              <p className="text-sm">You'll receive an email with login credentials</p>
            </div>
            <div className="flex items-start gap-3">
              <span className="text-primary font-semibold">3.</span>
              <p className="text-sm">Complete a brief training session (30 minutes)</p>
            </div>
            <div className="flex items-start gap-3">
              <span className="text-primary font-semibold">4.</span>
              <p className="text-sm">Start reviewing evaluations and earning compensation</p>
            </div>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="w-full max-w-3xl mx-auto space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <GraduationCap className="h-6 w-6" />
            Become an Expert Reviewer
          </CardTitle>
          <CardDescription>
            Join our panel of UPSC/MPSC subject matter experts and help improve AI evaluation quality
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex justify-between mb-8">
            {[1, 2, 3].map((s) => (
              <div key={s} className="flex items-center">
                <div className={`h-10 w-10 rounded-full flex items-center justify-center ${
                  step >= s ? 'bg-primary text-primary-foreground' : 'bg-muted text-muted-foreground'
                }`}>
                  {s}
                </div>
                {s < 3 && <div className={`h-1 w-24 ${step > s ? 'bg-primary' : 'bg-muted'}`} />}
              </div>
            ))}
          </div>

          {step === 1 && (
            <div className="space-y-4">
              <h3 className="text-lg font-semibold mb-4">Personal Information</h3>
              <div>
                <Label htmlFor="expertName">Full Name *</Label>
                <Input
                  id="expertName"
                  value={formData.expertName}
                  onChange={(e) => setFormData({ ...formData, expertName: e.target.value })}
                  placeholder="Dr. Rajesh Kumar Sharma"
                />
              </div>
              <div>
                <Label htmlFor="email">Email Address *</Label>
                <Input
                  id="email"
                  type="email"
                  value={formData.email}
                  onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                  placeholder="rajesh.sharma@university.edu"
                />
              </div>
              <div>
                <Label htmlFor="phone">Phone Number</Label>
                <Input
                  id="phone"
                  value={formData.phone}
                  onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                  placeholder="+91 98765 43210"
                />
              </div>
              <div>
                <Label htmlFor="currentRole">Current Role/Position</Label>
                <Input
                  id="currentRole"
                  value={formData.currentRole}
                  onChange={(e) => setFormData({ ...formData, currentRole: e.target.value })}
                  placeholder="Professor of Political Science, Delhi University"
                />
              </div>
            </div>
          )}

          {step === 2 && (
            <div className="space-y-4">
              <h3 className="text-lg font-semibold mb-4">Qualifications & Expertise</h3>
              <div>
                <Label htmlFor="qualification">Highest Qualification *</Label>
                <Input
                  id="qualification"
                  value={formData.qualification}
                  onChange={(e) => setFormData({ ...formData, qualification: e.target.value })}
                  placeholder="PhD in Constitutional Law, Harvard University"
                />
              </div>
              <div>
                <Label htmlFor="yearsOfExperience">Years of Experience *</Label>
                <Input
                  id="yearsOfExperience"
                  type="number"
                  value={formData.yearsOfExperience}
                  onChange={(e) => setFormData({ ...formData, yearsOfExperience: e.target.value })}
                  placeholder="15"
                />
              </div>
              <div>
                <Label>Specialization (Select all that apply) *</Label>
                <div className="grid grid-cols-2 gap-3 mt-3">
                  <div>
                    <p className="text-sm font-medium mb-2">UPSC Subjects:</p>
                    {UPSC_SUBJECTS.map(subject => (
                      <div key={subject} className="flex items-center space-x-2 mb-2">
                        <Checkbox
                          id={subject}
                          checked={formData.specialization.includes(subject)}
                          onCheckedChange={() => handleSpecializationToggle(subject)}
                        />
                        <label htmlFor={subject} className="text-sm cursor-pointer">
                          {subject}
                        </label>
                      </div>
                    ))}
                  </div>
                  <div>
                    <p className="text-sm font-medium mb-2">MPSC Subjects:</p>
                    {MPSC_SUBJECTS.map(subject => (
                      <div key={subject} className="flex items-center space-x-2 mb-2">
                        <Checkbox
                          id={subject}
                          checked={formData.specialization.includes(subject)}
                          onCheckedChange={() => handleSpecializationToggle(subject)}
                        />
                        <label htmlFor={subject} className="text-sm cursor-pointer">
                          {subject}
                        </label>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
              <div>
                <Label htmlFor="achievements">Notable Achievements/Publications</Label>
                <Textarea
                  id="achievements"
                  value={formData.achievements}
                  onChange={(e) => setFormData({ ...formData, achievements: e.target.value })}
                  placeholder="Published 12 research papers on Indian federalism, Author of 'Constitutional Interpretation in India'"
                  rows={4}
                />
              </div>
            </div>
          )}

          {step === 3 && (
            <div className="space-y-4">
              <h3 className="text-lg font-semibold mb-4">Availability & Commitment</h3>
              <div>
                <Label htmlFor="availability">Weekly Availability *</Label>
                <Input
                  id="availability"
                  value={formData.availability}
                  onChange={(e) => setFormData({ ...formData, availability: e.target.value })}
                  placeholder="10-15 hours per week"
                />
              </div>
              <div>
                <Label htmlFor="references">Professional References (Optional)</Label>
                <Textarea
                  id="references"
                  value={formData.references}
                  onChange={(e) => setFormData({ ...formData, references: e.target.value })}
                  placeholder="Prof. Anil Verma, Delhi University, anil.verma@du.ac.in"
                  rows={3}
                />
              </div>
              <Card className="bg-muted">
                <CardContent className="p-4">
                  <h4 className="font-semibold mb-3">Compensation & Benefits</h4>
                  <ul className="space-y-2 text-sm">
                    <li className="flex items-start gap-2">
                      <CheckCircle2 className="h-4 w-4 text-green-500 mt-0.5" />
                      <span>{convertPrice(100)}-{convertPrice(150)} per evaluation reviewed (based on complexity)</span>
                    </li>
                    <li className="flex items-start gap-2">
                      <CheckCircle2 className="h-4 w-4 text-green-500 mt-0.5" />
                      <span>Flexible work hours - review at your convenience</span>
                    </li>
                    <li className="flex items-start gap-2">
                      <CheckCircle2 className="h-4 w-4 text-green-500 mt-0.5" />
                      <span>Monthly payouts via bank transfer</span>
                    </li>
                    <li className="flex items-start gap-2">
                      <CheckCircle2 className="h-4 w-4 text-green-500 mt-0.5" />
                      <span>Access to cutting-edge AI evaluation technology</span>
                    </li>
                    <li className="flex items-start gap-2">
                      <CheckCircle2 className="h-4 w-4 text-green-500 mt-0.5" />
                      <span>Certificate of recognition from platform</span>
                    </li>
                  </ul>
                </CardContent>
              </Card>
              <div className="flex items-center space-x-2">
                <Checkbox
                  id="terms"
                  checked={formData.agreeToTerms}
                  onCheckedChange={(checked) => setFormData({ ...formData, agreeToTerms: checked as boolean })}
                />
                <label htmlFor="terms" className="text-sm cursor-pointer">
                  I agree to the terms and conditions, and understand my responsibilities as an expert reviewer *
                </label>
              </div>
            </div>
          )}

          <div className="flex justify-between mt-8">
            <Button
              variant="outline"
              onClick={() => setStep(Math.max(1, step - 1))}
              disabled={step === 1}
            >
              Previous
            </Button>
            {step < 3 ? (
              <Button onClick={() => setStep(step + 1)}>
                Next
              </Button>
            ) : (
              <Button onClick={handleSubmit} disabled={loading}>
                {loading ? 'Submitting...' : 'Submit Application'}
              </Button>
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  );
};
