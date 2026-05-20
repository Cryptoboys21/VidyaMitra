import { useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Select, SelectContent, SelectGroup, SelectItem, SelectLabel, SelectTrigger, SelectValue } from "@/components/ui/select";
import { toast } from "sonner";
import { useTranslation } from "@/hooks/useTranslation";
import { INDIAN_STATES_AND_UTS, getStateBoardName, getStatesGroupedByRegion } from "@/lib/indianStatesBoards";
import SEOHead from "@/components/shared/SEOHead";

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
  const [role, setRole] = useState<'student' | 'parent' | 'institute_admin' | 'teacher'>('student');

  // Step 2: Country & Education Level (student/parent only)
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

  // Step 4: Common (student/parent)
  const [medium, setMedium] = useState('English');

  // Institute Admin fields
  const [instituteName, setInstituteName] = useState('');
  const [instituteType, setInstituteType] = useState('');
  const [instituteBoardAffiliation, setInstituteBoardAffiliation] = useState('');
  const [instituteCity, setInstituteCity] = useState('');
  const [instituteState, setInstituteState] = useState('');
  const [institutePhone, setInstitutePhone] = useState('');

  // Teacher fields
  const [teacherSubject, setTeacherSubject] = useState('');
  const [teacherExperience, setTeacherExperience] = useState('');

  const isInstitutionalRole = role === 'institute_admin' || role === 'teacher';
  const totalSteps = isInstitutionalRole ? 3 : 4;

  const handleDemoConversion = async () => {
    try {
      const demoSessionId = localStorage.getItem('demo_session_id');
      if (!demoSessionId) return;

      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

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
        setLoading(false);
        return;
      }

      toast.success(t('auth.success.welcomeBack'));
      await handleDemoConversion();
      navigate(redirectTo || '/dashboard');
    } catch (error: any) {
      console.error('Login error:', error.message);
    } finally {
      setLoading(false);
    }
  };

  const handleSignup = async (e: React.FormEvent) => {
    e.preventDefault();
    
    // Validate step 1
    if (signupStep === 1 && (!fullName || !email || !password)) {
      toast.error(t('auth.errors.fillAllFields'));
      return;
    }

    // Validate step 2 for institute_admin
    if (signupStep === 2 && role === 'institute_admin' && (!instituteName || !instituteType)) {
      toast.error('Please enter institute name and type.');
      return;
    }

    // Validate step 2 for teacher
    if (signupStep === 2 && role === 'teacher' && !teacherSubject) {
      toast.error('Please select your primary subject.');
      return;
    }

    // Validate step 3 for student/parent (degree program)
    if (signupStep === 3 && !isInstitutionalRole && educationLevel !== 'school' && educationLevel !== 'competitive_exam' && !degreeProgram) {
      toast.error(t('auth.errors.enterDegreeProgram'));
      return;
    }

    // If not on final step, move to next step
    if (signupStep < totalSteps) {
      setSignupStep(signupStep + 1);
      return;
    }

    // Final step - create account
    setLoading(true);

    try {
      const signupData: any = {
        full_name: fullName,
        role,
        account_type: source === 'demo' ? 'demo' : 'trial',
      };

      if (role === 'institute_admin') {
        signupData.institute_name = instituteName;
        signupData.institute_type = instituteType;
        signupData.board_affiliation = instituteBoardAffiliation || null;
        signupData.city = instituteCity || null;
        signupData.state = instituteState || null;
        signupData.contact_phone = institutePhone || null;
        signupData.country = 'India';
      } else if (role === 'teacher') {
        signupData.primary_subject = teacherSubject;
        signupData.experience_level = teacherExperience || null;
        signupData.country = 'India';
      } else {
        // Student / Parent flow
        signupData.country = country;
        signupData.education_level = educationLevel;
        signupData.medium = medium;

        let finalBoard = board;
        if (educationLevel === 'school' && board === 'State Board' && state) {
          finalBoard = getStateBoardName(state);
        }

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
          signupData.curriculum_type = degreeProgram;
        }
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
        setLoading(false);
        return;
      }

      // Handle referral code if present
      if (referralCode && data.user) {
        try {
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
            console.warn(`User ${data.user.id} attempted self-referral with code ${referralCode}`);
            toast.error('You cannot use your own referral code.');
          } else {
            const { error: insertError } = await supabase.from('referrals').insert({
              referrer_id: referralData.user_id,
              referred_user_id: data.user.id,
              referral_code: referralCode.toUpperCase().trim(),
            });
            
            if (insertError) {
              if (insertError.code === '23505') {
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
      await handleDemoConversion();
      
      setTimeout(() => {
        navigate(redirectTo || '/dashboard');
      }, 1000);
    } catch (error: any) {
      console.error('Signup error:', error.message);
    } finally {
      setLoading(false);
    }
  };

  const renderStep2InstituteAdmin = () => (
    <div className="space-y-4 animate-in">
      <div className="space-y-2">
        <Label className="text-sm font-medium">Institute Name *</Label>
        <Input
          placeholder="e.g., Delhi Public School"
          value={instituteName}
          onChange={(e) => setInstituteName(e.target.value)}
          className="h-11"
          required
        />
      </div>
      <div className="space-y-2">
        <Label className="text-sm font-medium">Institute Type *</Label>
        <Select value={instituteType} onValueChange={setInstituteType}>
          <SelectTrigger className="h-11">
            <SelectValue placeholder="Select type" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="school">School (K-12)</SelectItem>
            <SelectItem value="college">College</SelectItem>
            <SelectItem value="coaching">Coaching Institute</SelectItem>
            <SelectItem value="university">University</SelectItem>
          </SelectContent>
        </Select>
      </div>
      <div className="space-y-2">
        <Label className="text-sm font-medium">Board Affiliation</Label>
        <Select value={instituteBoardAffiliation} onValueChange={setInstituteBoardAffiliation}>
          <SelectTrigger className="h-11">
            <SelectValue placeholder="Select board (optional)" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="CBSE">CBSE</SelectItem>
            <SelectItem value="ICSE">ICSE</SelectItem>
            <SelectItem value="IB">IB</SelectItem>
            <SelectItem value="Cambridge">Cambridge</SelectItem>
            <SelectItem value="State Board">State Board</SelectItem>
            <SelectItem value="Multiple">Multiple Boards</SelectItem>
          </SelectContent>
        </Select>
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div className="space-y-2">
          <Label className="text-sm font-medium">City</Label>
          <Input
            placeholder="City"
            value={instituteCity}
            onChange={(e) => setInstituteCity(e.target.value)}
            className="h-11"
          />
        </div>
        <div className="space-y-2">
          <Label className="text-sm font-medium">State</Label>
          <Select value={instituteState} onValueChange={setInstituteState}>
            <SelectTrigger className="h-11">
              <SelectValue placeholder="State" />
            </SelectTrigger>
            <SelectContent className="max-h-[300px]">
              {INDIAN_STATES_AND_UTS.map((s) => (
                <SelectItem key={s.code} value={s.name}>{s.name}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>
      <div className="space-y-2">
        <Label className="text-sm font-medium">Contact Phone</Label>
        <Input
          placeholder="+91 XXXXX XXXXX"
          value={institutePhone}
          onChange={(e) => setInstitutePhone(e.target.value)}
          className="h-11"
        />
      </div>
    </div>
  );

  const renderStep2Teacher = () => (
    <div className="space-y-4 animate-in">
      <div className="space-y-2">
        <Label className="text-sm font-medium">Primary Subject *</Label>
        <Select value={teacherSubject} onValueChange={setTeacherSubject}>
          <SelectTrigger className="h-11">
            <SelectValue placeholder="Select your subject" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="Mathematics">Mathematics</SelectItem>
            <SelectItem value="Physics">Physics</SelectItem>
            <SelectItem value="Chemistry">Chemistry</SelectItem>
            <SelectItem value="Biology">Biology</SelectItem>
            <SelectItem value="English">English</SelectItem>
            <SelectItem value="Hindi">Hindi</SelectItem>
            <SelectItem value="Social Science">Social Science</SelectItem>
            <SelectItem value="History">History</SelectItem>
            <SelectItem value="Geography">Geography</SelectItem>
            <SelectItem value="Economics">Economics</SelectItem>
            <SelectItem value="Computer Science">Computer Science</SelectItem>
            <SelectItem value="Accountancy">Accountancy</SelectItem>
            <SelectItem value="Business Studies">Business Studies</SelectItem>
            <SelectItem value="Science">Science (General)</SelectItem>
            <SelectItem value="Other">Other</SelectItem>
          </SelectContent>
        </Select>
      </div>
      <div className="space-y-2">
        <Label className="text-sm font-medium">Experience Level</Label>
        <Select value={teacherExperience} onValueChange={setTeacherExperience}>
          <SelectTrigger className="h-11">
            <SelectValue placeholder="Select experience" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="0-2">0–2 years</SelectItem>
            <SelectItem value="3-5">3–5 years</SelectItem>
            <SelectItem value="6-10">6–10 years</SelectItem>
            <SelectItem value="10+">10+ years</SelectItem>
          </SelectContent>
        </Select>
      </div>
      <div className="p-3 bg-muted/50 rounded-lg">
        <p className="text-xs text-muted-foreground">
          💡 After signup, your Institute Admin can invite you to their institute from their dashboard.
        </p>
      </div>
    </div>
  );

  const renderConfirmationStep = () => {
    if (role === 'institute_admin') {
      return (
        <div className="space-y-4 animate-in">
          <div className="p-4 bg-success/10 border border-success/20 rounded-lg">
            <p className="font-medium text-success text-sm">✓ Ready to create your institute account!</p>
            <p className="text-xs text-muted-foreground mt-1">
              🏫 {instituteName} {instituteBoardAffiliation ? `• ${instituteBoardAffiliation}` : ''}
            </p>
            {instituteCity && (
              <p className="text-xs text-muted-foreground">
                📍 {instituteCity}{instituteState ? `, ${instituteState}` : ''}
              </p>
            )}
          </div>
        </div>
      );
    }
    if (role === 'teacher') {
      return (
        <div className="space-y-4 animate-in">
          <div className="p-4 bg-success/10 border border-success/20 rounded-lg">
            <p className="font-medium text-success text-sm">✓ Ready to create your teacher account!</p>
            <p className="text-xs text-muted-foreground mt-1">
              👩‍🏫 {teacherSubject} Teacher {teacherExperience ? `• ${teacherExperience} years exp.` : ''}
            </p>
          </div>
        </div>
      );
    }
    return null;
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-background p-4">
      <SEOHead
        title="Sign in or Sign up — VidyaMitra"
        description="Sign in or create your VidyaMitra account to access AI tutors, Learning DNA, and parent dashboards."
        canonical="https://tutorai-flow.lovable.app/auth"
        noIndex
      />
      {/* Subtle background pattern */}
      <div className="fixed inset-0 bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-primary/5 via-transparent to-transparent pointer-events-none" />
      
      <div className="w-full max-w-md relative z-10">
        {/* Logo/Brand */}
        <div className="text-center mb-8">
          <h1 className="text-2xl font-bold text-foreground">VidyaMitra</h1>
          <p className="text-muted-foreground text-sm mt-1">AI-powered learning platform</p>
        </div>

        <Card variant="default" className="border-border/50">
          <CardHeader className="space-y-1 pb-4">
            <CardTitle className="text-xl font-semibold text-center">
              {mode === 'login' ? t('auth.login') : t('auth.signup')}
            </CardTitle>
            <CardDescription className="text-center">
              {mode === 'login' 
                ? 'Welcome back! Enter your credentials.' 
                : `Step ${signupStep} of ${totalSteps}`}
            </CardDescription>
          </CardHeader>
          <CardContent>
            {/* Mode Toggle */}
            <Tabs value={mode} onValueChange={(v) => { setMode(v as 'login' | 'signup'); setSignupStep(1); }} className="w-full">
              <TabsList className="grid w-full grid-cols-2 mb-6 bg-muted/50">
                <TabsTrigger value="login" className="data-[state=active]:bg-card data-[state=active]:shadow-sm">
                  {t('auth.login')}
                </TabsTrigger>
                <TabsTrigger value="signup" className="data-[state=active]:bg-card data-[state=active]:shadow-sm">
                  {t('auth.signup')}
                </TabsTrigger>
              </TabsList>

              <TabsContent value="login" className="mt-0">
                <form onSubmit={handleLogin} className="space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor="email" className="text-sm font-medium">{t('auth.email')}</Label>
                    <Input
                      id="email"
                      type="email"
                      placeholder="you@example.com"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      className="h-11"
                      required
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="password" className="text-sm font-medium">{t('auth.password')}</Label>
                    <Input
                      id="password"
                      type="password"
                      placeholder="••••••••"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      className="h-11"
                      required
                    />
                  </div>
                  <Button type="submit" className="w-full h-11" disabled={loading}>
                    {loading ? t('auth.loggingIn') : t('auth.login')}
                  </Button>
                </form>
              </TabsContent>

              <TabsContent value="signup" className="mt-0">
                <form onSubmit={handleSignup} className="space-y-6">
                  {/* Dynamic Step Indicator */}
                  <div className="flex justify-center gap-2 mb-4">
                    {Array.from({ length: totalSteps }, (_, i) => i + 1).map((step) => (
                      <div
                        key={step}
                        className={`h-1.5 rounded-full transition-all duration-300 ${
                          signupStep >= step 
                            ? 'w-8 bg-primary' 
                            : 'w-4 bg-muted'
                        }`}
                      />
                    ))}
                  </div>

                  {/* Step 1: Basic Info (all roles) */}
                  {signupStep === 1 && (
                    <div className="space-y-4 animate-in">
                      <div className="space-y-2">
                        <Label htmlFor="signup-name" className="text-sm font-medium">{t('auth.fullName')}</Label>
                        <Input
                          id="signup-name"
                          type="text"
                          placeholder="Your full name"
                          value={fullName}
                          onChange={(e) => setFullName(e.target.value)}
                          className="h-11"
                          required
                        />
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="signup-email" className="text-sm font-medium">{t('auth.email')}</Label>
                        <Input
                          id="signup-email"
                          type="email"
                          placeholder="you@example.com"
                          value={email}
                          onChange={(e) => setEmail(e.target.value)}
                          className="h-11"
                          required
                        />
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="signup-password" className="text-sm font-medium">{t('auth.password')}</Label>
                        <Input
                          id="signup-password"
                          type="password"
                          placeholder="At least 6 characters"
                          value={password}
                          onChange={(e) => setPassword(e.target.value)}
                          className="h-11"
                          required
                          minLength={6}
                        />
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="role" className="text-sm font-medium">{t('auth.role')}</Label>
                        <div className="grid grid-cols-2 gap-3">
                          {[
                            { value: 'student', icon: '🎓', label: t('auth.student') },
                            { value: 'parent', icon: '👨‍👩‍👧', label: t('auth.parent') },
                            { value: 'institute_admin', icon: '🏫', label: 'Institute Admin' },
                            { value: 'teacher', icon: '👩‍🏫', label: 'Teacher' },
                          ].map((r) => (
                            <button
                              key={r.value}
                              type="button"
                              onClick={() => setRole(r.value as typeof role)}
                              className={`p-3 rounded-lg border text-sm font-medium transition-all ${
                                role === r.value
                                  ? 'border-primary bg-primary/10 text-primary' 
                                  : 'border-border bg-transparent text-muted-foreground hover:border-primary/50'
                              }`}
                            >
                              {r.icon} {r.label}
                            </button>
                          ))}
                        </div>
                      </div>
                    </div>
                  )}

                  {/* Step 2: Role-specific */}
                  {signupStep === 2 && (
                    <>
                      {role === 'institute_admin' && renderStep2InstituteAdmin()}
                      {role === 'teacher' && renderStep2Teacher()}
                      {(role === 'student' || role === 'parent') && (
                        <div className="space-y-4 animate-in">
                          <div className="space-y-2">
                            <Label htmlFor="country" className="text-sm font-medium">{t('auth.country')}</Label>
                            <Select value={country} onValueChange={setCountry}>
                              <SelectTrigger className="h-11">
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
                            <Label htmlFor="education-level" className="text-sm font-medium">{t('auth.educationLevel')}</Label>
                            <div className="grid grid-cols-1 gap-2">
                              {[
                                { value: 'school', label: t('auth.school'), icon: '📚' },
                                { value: 'undergraduate', label: t('auth.undergraduate'), icon: '🎓' },
                                { value: 'postgraduate', label: t('auth.postgraduate'), icon: '📖' },
                                { value: 'professional', label: t('auth.professional'), icon: '💼' },
                                { value: 'competitive_exam', label: 'Civil Services', icon: '🏛️' },
                              ].map((level) => (
                                <button
                                  key={level.value}
                                  type="button"
                                  onClick={() => setEducationLevel(level.value as any)}
                                  className={`p-3 rounded-lg border text-left text-sm font-medium transition-all flex items-center gap-3 ${
                                    educationLevel === level.value 
                                      ? 'border-primary bg-primary/10 text-primary' 
                                      : 'border-border bg-transparent text-muted-foreground hover:border-primary/50'
                                  }`}
                                >
                                  <span className="text-lg">{level.icon}</span>
                                  {level.label}
                                </button>
                              ))}
                            </div>
                          </div>
                        </div>
                      )}
                    </>
                  )}

                  {/* Step 3: For institutional roles = confirmation; for student/parent = context-specific fields */}
                  {signupStep === 3 && (
                    <>
                      {isInstitutionalRole ? (
                        renderConfirmationStep()
                      ) : (
                        <div className="space-y-4 animate-in">
                          {educationLevel === 'competitive_exam' ? (
                            <>
                              <div className="space-y-2">
                                <Label htmlFor="examType" className="text-sm font-medium">Exam Type</Label>
                                <Select value={examType} onValueChange={setExamType}>
                                  <SelectTrigger className="h-11">
                                    <SelectValue placeholder="Select exam type" />
                                  </SelectTrigger>
                                  <SelectContent>
                                    <SelectItem value="UPSC">UPSC</SelectItem>
                                    <SelectItem value="MPSC">MPSC</SelectItem>
                                    <SelectItem value="UPSC+MPSC">Both UPSC & MPSC</SelectItem>
                                  </SelectContent>
                                </Select>
                              </div>
                              <div className="space-y-2">
                                <Label htmlFor="prepStage" className="text-sm font-medium">Preparation Stage</Label>
                                <Select value={prepStage} onValueChange={setPrepStage}>
                                  <SelectTrigger className="h-11">
                                    <SelectValue placeholder="Select stage" />
                                  </SelectTrigger>
                                  <SelectContent>
                                    <SelectItem value="beginner">Beginner</SelectItem>
                                    <SelectItem value="prelims">Prelims Prep</SelectItem>
                                    <SelectItem value="mains">Mains Prep</SelectItem>
                                    <SelectItem value="interview">Interview Prep</SelectItem>
                                  </SelectContent>
                                </Select>
                              </div>
                              <div className="space-y-2">
                                <Label htmlFor="targetYear" className="text-sm font-medium">Target Year</Label>
                                <Input
                                  id="targetYear"
                                  type="number"
                                  placeholder="e.g., 2025"
                                  min={new Date().getFullYear()}
                                  max={new Date().getFullYear() + 5}
                                  value={targetYear || ''}
                                  onChange={(e) => setTargetYear(parseInt(e.target.value) || undefined)}
                                  className="h-11"
                                />
                              </div>
                            </>
                          ) : educationLevel === 'school' ? (
                            <>
                              <div className="space-y-2">
                                <Label htmlFor="grade" className="text-sm font-medium">{t('auth.grade')}</Label>
                                <Select value={grade} onValueChange={setGrade}>
                                  <SelectTrigger className="h-11">
                                    <SelectValue />
                                  </SelectTrigger>
                                  <SelectContent>
                                    {country === 'India' 
                                      ? [3, 4, 5, 6, 7, 8, 9, 10, 11, 12].map((g) => (
                                          <SelectItem key={g} value={g.toString()}>Class {g}</SelectItem>
                                        ))
                                      : [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12].map((g) => (
                                          <SelectItem key={g} value={g.toString()}>Year {g}</SelectItem>
                                        ))
                                    }
                                  </SelectContent>
                                </Select>
                              </div>
                              <div className="space-y-2">
                                <Label htmlFor="board" className="text-sm font-medium">{t('auth.curriculum')}</Label>
                                <Select value={board} onValueChange={setBoard}>
                                  <SelectTrigger className="h-11">
                                    <SelectValue />
                                  </SelectTrigger>
                                  <SelectContent>
                                    {country === 'India' && (
                                      <>
                                        <SelectItem value="CBSE">CBSE</SelectItem>
                                        <SelectItem value="ICSE">ICSE</SelectItem>
                                        <SelectItem value="IB">IB</SelectItem>
                                        <SelectItem value="State Board">State Board</SelectItem>
                                      </>
                                    )}
                                    {country === 'USA' && (
                                      <>
                                        <SelectItem value="Common Core">Common Core</SelectItem>
                                        <SelectItem value="State Standards">State Standards</SelectItem>
                                        <SelectItem value="IB">IB</SelectItem>
                                        <SelectItem value="AP">AP</SelectItem>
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
                                        <SelectItem value="VCE">VCE</SelectItem>
                                        <SelectItem value="HSC">HSC</SelectItem>
                                        <SelectItem value="IB">IB</SelectItem>
                                      </>
                                    )}
                                  </SelectContent>
                                </Select>
                              </div>
                              {country === 'India' && board === 'State Board' && (
                                <div className="space-y-2">
                                  <Label htmlFor="state" className="text-sm font-medium">{t('auth.state')}</Label>
                                  <Select value={state} onValueChange={setState}>
                                    <SelectTrigger className="h-11">
                                      <SelectValue placeholder={t('auth.selectState')} />
                                    </SelectTrigger>
                                    <SelectContent className="max-h-[300px]">
                                      {Object.entries(getStatesGroupedByRegion()).map(([region, states]) => (
                                        <SelectGroup key={region}>
                                          <SelectLabel className="font-semibold text-primary">{region}</SelectLabel>
                                          {states.map((stateInfo) => (
                                            <SelectItem key={stateInfo.code} value={stateInfo.name}>
                                              {stateInfo.name}
                                            </SelectItem>
                                          ))}
                                        </SelectGroup>
                                      ))}
                                    </SelectContent>
                                  </Select>
                                  {state && (
                                    <p className="text-xs text-muted-foreground">
                                      Board: {getStateBoardName(state)}
                                    </p>
                                  )}
                                </div>
                              )}
                            </>
                          ) : (
                            <>
                              <div className="space-y-2">
                                <Label htmlFor="degree-program" className="text-sm font-medium">{t('auth.degreeProgram')}</Label>
                                <Input
                                  id="degree-program"
                                  placeholder="e.g., B.Tech, B.Com, MBBS"
                                  value={degreeProgram}
                                  onChange={(e) => setDegreeProgram(e.target.value)}
                                  className="h-11"
                                  required
                                />
                              </div>
                              <div className="space-y-2">
                                <Label htmlFor="specialization" className="text-sm font-medium">{t('auth.specialization')}</Label>
                                <Input
                                  id="specialization"
                                  placeholder="Optional"
                                  value={specialization}
                                  onChange={(e) => setSpecialization(e.target.value)}
                                  className="h-11"
                                />
                              </div>
                              <div className="space-y-2">
                                <Label htmlFor="year-of-study" className="text-sm font-medium">{t('auth.yearOfStudy')}</Label>
                                <Select value={yearOfStudy} onValueChange={setYearOfStudy}>
                                  <SelectTrigger className="h-11">
                                    <SelectValue />
                                  </SelectTrigger>
                                  <SelectContent>
                                    {educationLevel === 'professional' ? (
                                      <>
                                        <SelectItem value="1">Level 1</SelectItem>
                                        <SelectItem value="2">Level 2</SelectItem>
                                        <SelectItem value="3">Level 3</SelectItem>
                                      </>
                                    ) : (
                                      [1, 2, 3, 4, 5, 6].map((y) => (
                                        <SelectItem key={y} value={y.toString()}>Year {y}</SelectItem>
                                      ))
                                    )}
                                  </SelectContent>
                                </Select>
                              </div>
                            </>
                          )}
                        </div>
                      )}
                    </>
                  )}

                  {/* Step 4: Preferences (student/parent only) */}
                  {signupStep === 4 && !isInstitutionalRole && (
                    <div className="space-y-4 animate-in">
                      <div className="space-y-2">
                        <Label htmlFor="medium" className="text-sm font-medium">{t('auth.mediumOfInstruction')}</Label>
                        <Select value={medium} onValueChange={setMedium}>
                          <SelectTrigger className="h-11">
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
                      <div className="p-4 bg-success/10 border border-success/20 rounded-lg">
                        <p className="font-medium text-success text-sm">✓ {t('auth.readyMessage')}</p>
                        <p className="text-xs text-muted-foreground mt-1">
                          {educationLevel === 'school' ? `Class ${grade}` : degreeProgram} • {country}
                        </p>
                      </div>
                    </div>
                  )}

                  {/* Navigation Buttons */}
                  <div className="flex gap-3 pt-2">
                    {signupStep > 1 && (
                      <Button
                        type="button"
                        variant="outline"
                        onClick={() => setSignupStep(signupStep - 1)}
                        className="flex-1 h-11"
                        disabled={loading}
                      >
                        {t('auth.back')}
                      </Button>
                    )}
                    <Button type="submit" className="flex-1 h-11" disabled={loading}>
                      {loading ? t('auth.creatingAccount') : signupStep === totalSteps ? t('auth.createAccount') : t('auth.next')}
                    </Button>
                  </div>
                </form>
              </TabsContent>
            </Tabs>
          </CardContent>
        </Card>

        {/* Footer link */}
        <p className="text-center text-sm text-muted-foreground mt-6">
          {mode === 'login' ? "Don't have an account? " : "Already have an account? "}
          <button 
            onClick={() => { setMode(mode === 'login' ? 'signup' : 'login'); setSignupStep(1); }}
            className="text-primary hover:underline font-medium"
          >
            {mode === 'login' ? 'Sign up' : 'Log in'}
          </button>
        </p>
      </div>
    </div>
  );
}
