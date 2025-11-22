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
import { useTranslation } from "@/hooks/useTranslation";

export default function Auth() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { t } = useTranslation();
  const referralCode = searchParams.get("ref");
  const redirectTo = searchParams.get("redirect");
  const source = searchParams.get("source");
  const [loading, setLoading] = useState(false);
  const [mode, setMode] = useState<'login' | 'signup'>('signup');
  const [signupStep, setSignupStep] = useState(1);

  // Step 1: Basic Info
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [role, setRole] = useState<'student' | 'parent'>('student');

  // Step 2: Country & Education Level
  const [country, setCountry] = useState('India');
  const [educationLevel, setEducationLevel] = useState<'school' | 'undergraduate' | 'postgraduate' | 'professional' | 'competitive_exam'>('school');
  
  // Step 3c: Competitive Exam-specific
  const [examType, setExamType] = useState('');
  const [prepStage, setPrepStage] = useState('');
  const [targetYear, setTargetYear] = useState<number | undefined>(undefined);
  const [preferredServices, setPreferredServices] = useState<string[]>([]);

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

  const handleDemoConversion = async () => {
    try {
      const demoSessionId = localStorage.getItem('demo_session_id');
      if (!demoSessionId) return;

      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      // Update demo session with converted user ID
      const { error } = await supabase
        .from('demo_sessions')
        .update({ converted_to_user_id: user.id })
        .eq('session_id', demoSessionId);

      if (error) {
        console.error('Failed to track demo conversion:', error);
      } else {
        console.log('Demo conversion tracked successfully');
        localStorage.removeItem('demo_session_id');
      }
    } catch (error) {
      console.error('Demo conversion tracking error:', error);
    }
  };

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
          toast.error(t('auth.errors.invalidCredentials'));
        } else if (error.message.includes('Email not confirmed')) {
          toast.error(t('auth.errors.emailNotConfirmed'));
        } else {
          toast.error(error.message);
        }
        throw error;
      }

      toast.success(t('auth.success.welcomeBack'));
      
      // Check for demo session conversion
      await handleDemoConversion();
      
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
      toast.error(t('auth.errors.fillAllFields'));
      return;
    }

    if (signupStep === 3 && educationLevel !== 'school' && !degreeProgram) {
      toast.error(t('auth.errors.enterDegreeProgram'));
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
        account_type: source === 'demo' ? 'demo' : 'trial',
      };

      if (educationLevel === 'competitive_exam') {
        signupData.curriculum_type = examType;
        signupData.exam_prep_stage = prepStage;
        signupData.target_exam_year = targetYear;
        signupData.preferred_services = preferredServices.length > 0 ? preferredServices : null;
      } else if (educationLevel === 'school') {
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
          toast.error(t('auth.errors.alreadyRegistered'));
          setMode('login');
        } else if (error.message.includes('Password should be at least')) {
          toast.error(t('auth.errors.passwordTooShort'));
        } else {
          toast.error(error.message);
        }
        throw error;
      }

      // Handle referral code if present
      if (referralCode && data.user) {
        try {
          // Validate referral code exists and is not user's own code
          const { data: referralData, error: referralError } = await supabase
            .from('referral_codes')
            .select('user_id, code')
            .eq('code', referralCode.toUpperCase().trim())
            .maybeSingle();

          if (referralError) {
            console.error('Error fetching referral code:', referralError);
            toast.warning('Referral code could not be validated. Proceeding without referral bonus.');
          } else if (!referralData) {
            toast.warning('Invalid referral code. Proceeding without referral bonus.');
          } else if (referralData.user_id === data.user.id) {
            // PREVENT SELF-REFERRAL EXPLOIT
            console.warn(`User ${data.user.id} attempted self-referral with code ${referralCode}`);
            toast.error('You cannot use your own referral code.');
          } else {
            // Valid referral - create relationship
            const { error: insertError } = await supabase.from('referrals').insert({
              referrer_id: referralData.user_id,
              referred_user_id: data.user.id,
              referral_code: referralCode.toUpperCase().trim(),
            });
            
            if (insertError) {
              if (insertError.code === '23505') {
                // Duplicate - already used this code
                toast.warning('This referral code has already been applied to your account.');
              } else {
                console.error('Error creating referral:', insertError);
                toast.warning('Referral bonus could not be applied. Contact support if needed.');
              }
            } else {
              toast.success(t('auth.success.referralApplied'));
            }
          }
        } catch (refError) {
          console.error('Referral processing error:', refError);
          toast.warning('Referral processing failed. Your account was created successfully.');
        }
      }

      toast.success(t('auth.success.accountCreated'));
      
      // Check for demo session conversion
      await handleDemoConversion();
      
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
          <CardTitle className="text-2xl">{t('auth.title')}</CardTitle>
          <CardDescription>{t('auth.subtitle')}</CardDescription>
        </CardHeader>
        <CardContent>
          <Tabs value={mode} onValueChange={(v) => setMode(v as 'login' | 'signup')}>
            <TabsList className="grid w-full grid-cols-2">
              <TabsTrigger value="login">{t('auth.login')}</TabsTrigger>
              <TabsTrigger value="signup">{t('auth.signup')}</TabsTrigger>
            </TabsList>

            <TabsContent value="login">
              <form onSubmit={handleLogin} className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="email">{t('auth.email')}</Label>
                  <Input
                    id="email"
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    required
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="password">{t('auth.password')}</Label>
                  <Input
                    id="password"
                    type="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    required
                  />
                </div>
                <Button type="submit" className="w-full" disabled={loading}>
                  {loading ? t('auth.loggingIn') : t('auth.login')}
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
                    <h3 className="font-semibold text-lg">{t('auth.basicInfo')}</h3>
                    <div className="space-y-2">
                      <Label htmlFor="signup-name">{t('auth.fullName')}</Label>
                      <Input
                        id="signup-name"
                        type="text"
                        placeholder={t('auth.fullNamePlaceholder')}
                        value={fullName}
                        onChange={(e) => setFullName(e.target.value)}
                        required
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="signup-email">{t('auth.email')}</Label>
                      <Input
                        id="signup-email"
                        type="email"
                        placeholder={t('auth.emailPlaceholder')}
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        required
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="signup-password">{t('auth.password')}</Label>
                      <Input
                        id="signup-password"
                        type="password"
                        placeholder={t('auth.passwordPlaceholder')}
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        required
                        minLength={6}
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="role">{t('auth.role')}</Label>
                      <Select value={role} onValueChange={(v) => setRole(v as 'student' | 'parent')}>
                        <SelectTrigger>
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="student">{t('auth.student')}</SelectItem>
                          <SelectItem value="parent">{t('auth.parent')}</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  </div>
                )}

                {/* Step 2: Country & Education Level */}
                {signupStep === 2 && (
                  <div className="space-y-4">
                    <h3 className="font-semibold text-lg">{t('auth.locationEducation')}</h3>
                    <div className="space-y-2">
                      <Label htmlFor="country">{t('auth.country')}</Label>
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
                      <Label htmlFor="education-level">{t('auth.educationLevel')}</Label>
                      <Select value={educationLevel} onValueChange={(v: any) => setEducationLevel(v)}>
                        <SelectTrigger>
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="school">{t('auth.school')}</SelectItem>
                          <SelectItem value="undergraduate">{t('auth.undergraduate')}</SelectItem>
                          <SelectItem value="postgraduate">{t('auth.postgraduate')}</SelectItem>
                          <SelectItem value="professional">{t('auth.professional')}</SelectItem>
                          <SelectItem value="competitive_exam">🏛️ Civil Services (UPSC/MPSC)</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  </div>
                )}

                {/* Step 3: Context-specific fields */}
                {signupStep === 3 && (
                  <div className="space-y-4">
                    <h3 className="font-semibold text-lg">
                      {educationLevel === 'competitive_exam' ? 'Competitive Exam Details' : 
                       educationLevel === 'school' ? t('auth.academicDetails') : t('auth.programDetails')}
                    </h3>
                    
                    {educationLevel === 'competitive_exam' ? (
                      <>
                        <div className="space-y-2">
                          <Label htmlFor="examType">Exam Type</Label>
                          <Select value={examType} onValueChange={setExamType}>
                            <SelectTrigger>
                              <SelectValue placeholder="Select exam type" />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="UPSC">UPSC (Union Public Service Commission)</SelectItem>
                              <SelectItem value="MPSC">MPSC (Maharashtra Public Service Commission)</SelectItem>
                              <SelectItem value="UPSC+MPSC">Both UPSC & MPSC</SelectItem>
                            </SelectContent>
                          </Select>
                        </div>

                        <div className="space-y-2">
                          <Label htmlFor="prepStage">Preparation Stage</Label>
                          <Select value={prepStage} onValueChange={setPrepStage}>
                            <SelectTrigger>
                              <SelectValue placeholder="Select preparation stage" />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="beginner">Beginner - Just Starting</SelectItem>
                              <SelectItem value="prelims">Preparing for Prelims</SelectItem>
                              <SelectItem value="mains">Preparing for Mains</SelectItem>
                              <SelectItem value="interview">Preparing for Interview</SelectItem>
                            </SelectContent>
                          </Select>
                        </div>

                        <div className="space-y-2">
                          <Label htmlFor="targetYear">Target Exam Year</Label>
                          <Input
                            id="targetYear"
                            type="number"
                            placeholder="e.g., 2025"
                            min={new Date().getFullYear()}
                            max={new Date().getFullYear() + 5}
                            value={targetYear || ''}
                            onChange={(e) => setTargetYear(parseInt(e.target.value) || undefined)}
                          />
                        </div>

                        <div className="space-y-2">
                          <Label htmlFor="preferredServices">Preferred Services (Optional)</Label>
                          <Select 
                            value={preferredServices[0] || ''} 
                            onValueChange={(value) => {
                              if (value && !preferredServices.includes(value)) {
                                setPreferredServices([...preferredServices, value]);
                              }
                            }}
                          >
                            <SelectTrigger>
                              <SelectValue placeholder="Select services" />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="IAS">IAS - Indian Administrative Service</SelectItem>
                              <SelectItem value="IPS">IPS - Indian Police Service</SelectItem>
                              <SelectItem value="IFS">IFS - Indian Foreign Service</SelectItem>
                              <SelectItem value="IRS">IRS - Indian Revenue Service</SelectItem>
                              <SelectItem value="Other">Other Services</SelectItem>
                            </SelectContent>
                          </Select>
                          {preferredServices.length > 0 && (
                            <div className="flex flex-wrap gap-2 mt-2">
                              {preferredServices.map((service) => (
                                <span key={service} className="px-2 py-1 bg-primary/10 text-primary rounded-md text-sm flex items-center gap-1">
                                  {service}
                                  <button 
                                    type="button"
                                    onClick={() => setPreferredServices(preferredServices.filter(s => s !== service))}
                                    className="ml-1 hover:text-destructive"
                                  >
                                    ×
                                  </button>
                                </span>
                              ))}
                            </div>
                          )}
                        </div>
                      </>
                    ) : educationLevel === 'school' ? (
                      <>
                        <div className="space-y-2">
                          <Label htmlFor="grade">{t('auth.grade')}</Label>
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
                          <Label htmlFor="board">{t('auth.curriculum')}</Label>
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
                            <Label htmlFor="state">{t('auth.state')}</Label>
                            <Select value={state} onValueChange={setState}>
                              <SelectTrigger>
                                <SelectValue placeholder={t('auth.selectState')} />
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
                          <Label htmlFor="degree-program">{t('auth.degreeProgram')}</Label>
                          <Input
                            id="degree-program"
                            placeholder={t('auth.degreePlaceholder')}
                            value={degreeProgram}
                            onChange={(e) => setDegreeProgram(e.target.value)}
                            required
                          />
                        </div>
                        <div className="space-y-2">
                          <Label htmlFor="specialization">{t('auth.specialization')}</Label>
                          <Input
                            id="specialization"
                            placeholder={t('auth.specializationPlaceholder')}
                            value={specialization}
                            onChange={(e) => setSpecialization(e.target.value)}
                          />
                        </div>
                        <div className="space-y-2">
                          <Label htmlFor="year-of-study">{t('auth.yearOfStudy')}</Label>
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
                          <Label htmlFor="university">{t('auth.university')}</Label>
                          <Input
                            id="university"
                            placeholder={t('auth.universityPlaceholder')}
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
                    <h3 className="font-semibold text-lg">{t('auth.preferences')}</h3>
                    <div className="space-y-2">
                      <Label htmlFor="medium">{t('auth.mediumOfInstruction')}</Label>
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
                      <p className="font-medium">{t('auth.readyMessage')}</p>
                      <p className="text-sm text-muted-foreground">
                        {t('auth.readySubtext')} {country} {
                          educationLevel === 'school' ? `Class ${grade}` : degreeProgram
                        }.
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
                      {t('auth.back')}
                    </Button>
                  )}
                  <Button type="submit" className="flex-1" disabled={loading}>
                    {loading ? t('auth.creatingAccount') : signupStep === 4 ? t('auth.createAccount') : t('auth.next')}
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
