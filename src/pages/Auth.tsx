import { useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { toast } from "sonner";

export default function Auth() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const referralCode = searchParams.get("ref");
  const redirectTo = searchParams.get("redirect");
  const [loading, setLoading] = useState(false);
  const [mode, setMode] = useState<'login' | 'signup'>('signup'); // Default to signup if ref code exists
  const [signupStep, setSignupStep] = useState(1);

  // Step 1: Basic Info
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [role, setRole] = useState<'student' | 'parent'>('student');

  // Step 2: Country & Education Level
  const [country, setCountry] = useState('India');
  const [educationLevel, setEducationLevel] = useState<'school' | 'undergraduate' | 'postgraduate' | 'professional'>('school');

  // Step 3a: School-specific
  const [grade, setGrade] = useState('10');
  const [board, setBoard] = useState('CBSE');
  const [state, setState] = useState('');

  // Step 3b: College/Professional-specific
  const [degreeProgram, setDegreeProgram] = useState('');
  const [specialization, setSpecialization] = useState('');
  const [yearOfStudy, setYearOfStudy] = useState('1');
  const [university, setUniversity] = useState('');

  // Step 4: Common
  const [medium, setMedium] = useState('English');

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
      const { error } = await supabase.auth.signInWithPassword({
        email,
        password,
      });

      if (error) {
        if (error.message.includes('Invalid login credentials')) {
          toast.error("Invalid email or password. Please try again.");
        } else if (error.message.includes('Email not confirmed')) {
          toast.error("Please confirm your email before logging in.");
        } else {
          toast.error(error.message);
        }
        throw error;
      }

      toast.success("Welcome back!");
      navigate(redirectTo || '/dashboard');
    } catch (error: any) {
      toast.error(error.message);
    } finally {
      setLoading(false);
    }
  };

  const handleSignup = async (e: React.FormEvent) => {
    e.preventDefault();
    
    // Validate current step before proceeding
    if (signupStep === 1 && (!fullName || !email || !password)) {
      toast.error("Please fill in all required fields.");
      return;
    }

    if (signupStep === 3 && educationLevel !== 'school' && !degreeProgram) {
      toast.error("Please enter your degree program.");
      return;
    }

    // If not on final step, move to next step
    if (signupStep < 4) {
      setSignupStep(signupStep + 1);
      return;
    }

    // Final step - create account
    setLoading(true);

    try {
      let finalBoard = board;
      if (educationLevel === 'school' && board === 'State Board' && state) {
        const stateBoards: Record<string, string> = {
          'Maharashtra': 'Maharashtra Board',
          'Karnataka': 'Karnataka Board',
          'Tamil Nadu': 'Tamil Nadu Board',
          'Uttar Pradesh': 'UP Board',
          'West Bengal': 'West Bengal Board',
          'Gujarat': 'Gujarat Board',
          'Rajasthan': 'Rajasthan Board',
          'Madhya Pradesh': 'MP Board',
          'Kerala': 'Kerala Board',
          'Telangana': 'Telangana Board',
        };
        finalBoard = stateBoards[state] || 'State Board';
      }

      const signupData: any = {
        full_name: fullName,
        role,
        country,
        education_level: educationLevel,
        medium,
      };

      if (educationLevel === 'school') {
        signupData.grade = parseInt(grade);
        signupData.curriculum_type = finalBoard;
        signupData.state = board === 'State Board' ? state : null;
      } else {
        signupData.degree_program = degreeProgram;
        signupData.specialization = specialization || null;
        signupData.year_of_study = parseInt(yearOfStudy);
        signupData.university = university || null;
        signupData.curriculum_type = degreeProgram; // For compatibility
      }

      const { data, error } = await supabase.auth.signUp({
        email,
        password,
        options: {
          data: signupData,
          emailRedirectTo: `${window.location.origin}/dashboard`,
        },
      });

      if (error) {
        if (error.message.includes('already registered')) {
          toast.error("This email is already registered. Please login instead.");
          setMode('login');
        } else if (error.message.includes('Password should be at least')) {
          toast.error("Password must be at least 6 characters long.");
        } else {
          toast.error(error.message);
        }
        throw error;
      }

      // Handle referral code if present
      if (referralCode && data.user) {
        try {
          const { data: referralData } = await supabase
            .from('referral_codes')
            .select('user_id, code')
            .eq('code', referralCode)
            .single();

          if (referralData && referralData.user_id !== data.user.id) {
            await supabase.from('referrals').insert({
              referrer_id: referralData.user_id,
              referred_user_id: data.user.id,
              referral_code: referralCode,
            });
            toast.success("🎉 Referral bonus applied! You got 20 free questions!");
          }
        } catch (refError) {
          console.error('Referral processing error:', refError);
        }
      }

      toast.success("Account created! Redirecting...");
      setTimeout(() => {
        navigate(redirectTo || '/dashboard');
      }, 1000);
    } catch (error: any) {
      toast.error(error.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-background via-secondary/5 to-primary/5 p-4">
      <Card className="w-full max-w-2xl">
        <CardHeader>
          <CardTitle className="text-2xl">LearnAI Global</CardTitle>
          <CardDescription>Empowering learners worldwide - from school to professional certifications</CardDescription>
        </CardHeader>
        <CardContent>
          <Tabs value={mode} onValueChange={(v) => setMode(v as 'login' | 'signup')}>
            <TabsList className="grid w-full grid-cols-2">
              <TabsTrigger value="login">Login</TabsTrigger>
              <TabsTrigger value="signup">Sign Up</TabsTrigger>
            </TabsList>

            <TabsContent value="login">
              <form onSubmit={handleLogin} className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="email">Email</Label>
                  <Input
                    id="email"
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    required
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="password">Password</Label>
                  <Input
                    id="password"
                    type="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    required
                  />
                </div>
                <Button type="submit" className="w-full" disabled={loading}>
                  {loading ? 'Logging in...' : 'Login'}
                </Button>
              </form>
            </TabsContent>

            <TabsContent value="signup">
              <form onSubmit={handleSignup} className="space-y-6">
                {/* Step Indicator */}
                <div className="flex justify-between mb-6">
                  {[1, 2, 3, 4].map((step) => (
                    <div key={step} className="flex items-center flex-1">
                      <div className={`w-8 h-8 rounded-full flex items-center justify-center font-medium transition-colors ${
                        signupStep >= step ? 'bg-primary text-primary-foreground' : 'bg-muted text-muted-foreground'
                      }`}>
                        {step}
                      </div>
                      {step < 4 && <div className={`flex-1 h-0.5 mx-2 transition-colors ${signupStep > step ? 'bg-primary' : 'bg-muted'}`} />}
                    </div>
                  ))}
                </div>

                {/* Step 1: Basic Info */}
                {signupStep === 1 && (
                  <div className="space-y-4">
                    <h3 className="font-semibold text-lg">Basic Information</h3>
                    <div className="space-y-2">
                      <Label htmlFor="signup-name">Full Name</Label>
                      <Input
                        id="signup-name"
                        type="text"
                        placeholder="Enter your full name"
                        value={fullName}
                        onChange={(e) => setFullName(e.target.value)}
                        required
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="signup-email">Email</Label>
                      <Input
                        id="signup-email"
                        type="email"
                        placeholder="Enter your email"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        required
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="signup-password">Password</Label>
                      <Input
                        id="signup-password"
                        type="password"
                        placeholder="Create a password (min 6 characters)"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        required
                        minLength={6}
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="role">I am a</Label>
                      <Select value={role} onValueChange={(v) => setRole(v as 'student' | 'parent')}>
                        <SelectTrigger>
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="student">Student</SelectItem>
                          <SelectItem value="parent">Parent</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  </div>
                )}

                {/* Step 2: Country & Education Level */}
                {signupStep === 2 && (
                  <div className="space-y-4">
                    <h3 className="font-semibold text-lg">Location & Education Level</h3>
                    <div className="space-y-2">
                      <Label htmlFor="country">Country</Label>
                      <Select value={country} onValueChange={setCountry}>
                        <SelectTrigger>
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="India">🇮🇳 India</SelectItem>
                          <SelectItem value="USA">🇺🇸 United States</SelectItem>
                          <SelectItem value="UK">🇬🇧 United Kingdom</SelectItem>
                          <SelectItem value="Australia">🇦🇺 Australia</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="education-level">Education Level</Label>
                      <Select value={educationLevel} onValueChange={(v: any) => setEducationLevel(v)}>
                        <SelectTrigger>
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="school">🎒 School (K-12)</SelectItem>
                          <SelectItem value="undergraduate">🎓 Undergraduate (Bachelor's)</SelectItem>
                          <SelectItem value="postgraduate">📚 Postgraduate (Master's/PhD)</SelectItem>
                          <SelectItem value="professional">💼 Professional Certification</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  </div>
                )}

                {/* Step 3: Context-specific fields */}
                {signupStep === 3 && (
                  <div className="space-y-4">
                    <h3 className="font-semibold text-lg">
                      {educationLevel === 'school' ? 'Academic Details' : 'Program Details'}
                    </h3>
                    
                    {educationLevel === 'school' ? (
                      <>
                        <div className="space-y-2">
                          <Label htmlFor="grade">Grade/Class</Label>
                          <Select value={grade} onValueChange={setGrade}>
                            <SelectTrigger>
                              <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                              {country === 'India' ? (
                                [3, 4, 5, 6, 7, 8, 9, 10, 11, 12].map((g) => (
                                  <SelectItem key={g} value={g.toString()}>Class {g}</SelectItem>
                                ))
                              ) : (
                                [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12].map((g) => (
                                  <SelectItem key={g} value={g.toString()}>Year {g} (Grade {g})</SelectItem>
                                ))
                              )}
                            </SelectContent>
                          </Select>
                        </div>
                        <div className="space-y-2">
                          <Label htmlFor="board">Curriculum</Label>
                          <Select value={board} onValueChange={setBoard}>
                            <SelectTrigger>
                              <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                              {country === 'India' && (
                                <>
                                  <SelectItem value="CBSE">CBSE</SelectItem>
                                  <SelectItem value="ICSE">ICSE</SelectItem>
                                  <SelectItem value="IB">IB (International Baccalaureate)</SelectItem>
                                  <SelectItem value="State Board">State Board</SelectItem>
                                </>
                              )}
                              {country === 'USA' && (
                                <>
                                  <SelectItem value="Common Core">Common Core</SelectItem>
                                  <SelectItem value="State Standards">State Standards</SelectItem>
                                  <SelectItem value="IB">IB</SelectItem>
                                  <SelectItem value="AP">AP (Advanced Placement)</SelectItem>
                                </>
                              )}
                              {country === 'UK' && (
                                <>
                                  <SelectItem value="National Curriculum">National Curriculum</SelectItem>
                                  <SelectItem value="GCSE">GCSE</SelectItem>
                                  <SelectItem value="A-Levels">A-Levels</SelectItem>
                                  <SelectItem value="IB">IB</SelectItem>
                                </>
                              )}
                              {country === 'Australia' && (
                                <>
                                  <SelectItem value="Australian Curriculum">Australian Curriculum</SelectItem>
                                  <SelectItem value="VCE">VCE (Victoria)</SelectItem>
                                  <SelectItem value="HSC">HSC (NSW)</SelectItem>
                                  <SelectItem value="IB">IB</SelectItem>
                                </>
                              )}
                            </SelectContent>
                          </Select>
                        </div>
                        {country === 'India' && board === 'State Board' && (
                          <div className="space-y-2">
                            <Label htmlFor="state">State</Label>
                            <Select value={state} onValueChange={setState}>
                              <SelectTrigger>
                                <SelectValue placeholder="Select your state" />
                              </SelectTrigger>
                              <SelectContent>
                                <SelectItem value="Maharashtra">Maharashtra</SelectItem>
                                <SelectItem value="Karnataka">Karnataka</SelectItem>
                                <SelectItem value="Tamil Nadu">Tamil Nadu</SelectItem>
                                <SelectItem value="Uttar Pradesh">Uttar Pradesh</SelectItem>
                                <SelectItem value="West Bengal">West Bengal</SelectItem>
                                <SelectItem value="Gujarat">Gujarat</SelectItem>
                                <SelectItem value="Rajasthan">Rajasthan</SelectItem>
                                <SelectItem value="Madhya Pradesh">Madhya Pradesh</SelectItem>
                                <SelectItem value="Kerala">Kerala</SelectItem>
                                <SelectItem value="Telangana">Telangana</SelectItem>
                              </SelectContent>
                            </Select>
                          </div>
                        )}
                      </>
                    ) : (
                      <>
                        <div className="space-y-2">
                          <Label htmlFor="degree-program">Degree Program *</Label>
                          <Input
                            id="degree-program"
                            placeholder={
                              educationLevel === 'professional' 
                                ? "e.g., CA, CPA, ACCA, CFA" 
                                : educationLevel === 'undergraduate'
                                ? "e.g., B.Tech CSE, MBBS, MBA, BBA, LLB"
                                : "e.g., M.Tech AI, MS CS, MBA Finance"
                            }
                            value={degreeProgram}
                            onChange={(e) => setDegreeProgram(e.target.value)}
                            required
                          />
                        </div>
                        <div className="space-y-2">
                          <Label htmlFor="specialization">Specialization (Optional)</Label>
                          <Input
                            id="specialization"
                            placeholder="e.g., Machine Learning, Cardiology, Corporate Law"
                            value={specialization}
                            onChange={(e) => setSpecialization(e.target.value)}
                          />
                        </div>
                        <div className="space-y-2">
                          <Label htmlFor="year-of-study">Year/Level</Label>
                          <Select value={yearOfStudy} onValueChange={setYearOfStudy}>
                            <SelectTrigger>
                              <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                              {educationLevel === 'professional' ? (
                                <>
                                  <SelectItem value="1">Level 1 / Foundation</SelectItem>
                                  <SelectItem value="2">Level 2 / Intermediate</SelectItem>
                                  <SelectItem value="3">Level 3 / Final</SelectItem>
                                </>
                              ) : (
                                [1, 2, 3, 4, 5, 6].map((y) => (
                                  <SelectItem key={y} value={y.toString()}>Year {y}</SelectItem>
                                ))
                              )}
                            </SelectContent>
                          </Select>
                        </div>
                        <div className="space-y-2">
                          <Label htmlFor="university">University/Institution (Optional)</Label>
                          <Input
                            id="university"
                            placeholder="e.g., MIT, Oxford, IIT Delhi, Stanford"
                            value={university}
                            onChange={(e) => setUniversity(e.target.value)}
                          />
                        </div>
                      </>
                    )}
                  </div>
                )}

                {/* Step 4: Preferences */}
                {signupStep === 4 && (
                  <div className="space-y-4">
                    <h3 className="font-semibold text-lg">Preferences</h3>
                    <div className="space-y-2">
                      <Label htmlFor="medium">Medium of Instruction</Label>
                      <Select value={medium} onValueChange={setMedium}>
                        <SelectTrigger>
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="English">English</SelectItem>
                          {country === 'India' && (
                            <>
                              <SelectItem value="Hindi">Hindi</SelectItem>
                              <SelectItem value="Regional">Regional Language</SelectItem>
                            </>
                          )}
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="p-4 bg-muted rounded-lg space-y-2">
                      <p className="font-medium">Ready to get started! 🎉</p>
                      <p className="text-sm text-muted-foreground">
                        Click "Create Account" to join thousands of learners across {country} mastering {
                          educationLevel === 'school' ? `Class ${grade}` : degreeProgram
                        } with AI-powered tutoring.
                      </p>
                    </div>
                  </div>
                )}

                {/* Navigation Buttons */}
                <div className="flex gap-2">
                  {signupStep > 1 && (
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => setSignupStep(signupStep - 1)}
                      className="flex-1"
                      disabled={loading}
                    >
                      Back
                    </Button>
                  )}
                  <Button type="submit" className="flex-1" disabled={loading}>
                    {loading ? "Creating account..." : signupStep === 4 ? "Create Account" : "Next"}
                  </Button>
                </div>
              </form>
            </TabsContent>
          </Tabs>
        </CardContent>
      </Card>
    </div>
  );
}
