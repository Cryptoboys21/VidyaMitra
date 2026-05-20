import { useEffect, useState } from "react";
import { DashboardPageSkeleton } from "@/components/dashboard/DashboardSkeleton";
import { useNavigate, useSearchParams } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { Session } from "@supabase/supabase-js";
import StudentDashboard from "@/components/dashboard/StudentDashboard";
import ParentDashboard from "@/components/dashboard/ParentDashboard";
import DemoDashboard from "@/components/dashboard/DemoDashboard";
import { UPSCDashboard } from "@/components/dashboard/UPSCDashboard";
import { AdminDashboard } from "@/components/dashboard/AdminDashboard";
import { ExpertOnboardingFlow } from "@/components/dashboard/ExpertOnboardingFlow";
import { ExpertReviewDashboard } from "@/components/dashboard/ExpertReviewDashboard";
import { DashboardLayout } from "@/components/dashboard/DashboardLayout";
import { InstituteDashboard } from "@/components/dashboard/InstituteDashboard";
import { TeacherDashboard } from "@/components/dashboard/TeacherDashboard";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";
import OnboardingFlow from "@/components/dashboard/OnboardingFlow";
import LanguageSwitcher from "@/components/shared/LanguageSwitcher";
import { useTranslation } from '@/hooks/useTranslation';
import { LayoutDashboard, FileCheck } from "lucide-react";
import SEOHead from "@/components/shared/SEOHead";

export default function Dashboard() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const [session, setSession] = useState<Session | null>(null);
  const [profile, setProfile] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [showOnboarding, setShowOnboarding] = useState(false);
  const [showUPSCDashboard, setShowUPSCDashboard] = useState(false);
  const [view, setView] = useState<string>('default');

  useEffect(() => {
    // Get initial session
    supabase.auth.getSession().then(({ data: { session } }) => {
      setSession(session);
      if (!session) {
        navigate('/auth');
      } else {
        loadProfile(session.user.id);
      }
    });

    // Listen for auth changes
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      setSession(session);
      if (!session) {
        navigate('/auth');
      } else {
        loadProfile(session.user.id);
      }
    });

    return () => subscription.unsubscribe();
  }, [navigate]);

  useEffect(() => {
    // Handle URL-based routing
    const viewParam = searchParams.get('view');
    if (viewParam) {
      setView(viewParam);
    }
  }, [searchParams]);

  const loadProfile = async (userId: string) => {
    try {
      const { data, error } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', userId)
        .single();

      if (error) throw error;
      
      // Fetch ALL user roles from user_roles table (secure, prevents privilege escalation)
      const { data: roleData } = await supabase
        .from('user_roles')
        .select('role')
        .eq('user_id', userId);
      
      // Check if user has admin, reviewer, institute_admin, teacher, or parent role
      // Priority: admin > institute_admin > reviewer > teacher > parent > student
      const hasAdminRole = roleData?.some(r => r.role === 'admin');
      const hasInstituteAdminRole = roleData?.some(r => r.role === 'institute_admin');
      const hasReviewerRole = roleData?.some(r => r.role === 'reviewer');
      const hasTeacherRole = roleData?.some(r => r.role === 'teacher');
      const hasParentRole = roleData?.some(r => r.role === 'parent');
      
      // Merge role into profile data with priority hierarchy
      const resolvedRole = hasAdminRole ? 'admin' 
        : hasInstituteAdminRole ? 'institute_admin'
        : hasReviewerRole ? 'reviewer' 
        : hasTeacherRole ? 'teacher'
        : hasParentRole ? 'parent' 
        : 'student';
      
      const profileWithRole = {
        ...data,
        role: resolvedRole,
        allRoles: roleData?.map(r => r.role) || ['student']
      };
      
      setProfile(profileWithRole);
      
      // Check if this is UPSC/MPSC student
      const isUPSCStudent = 
        profileWithRole.role === 'student' && 
        profileWithRole.education_level === 'competitive_exam';
      
      setShowUPSCDashboard(isUPSCStudent);
      
      // Check if onboarding is needed (persistent flag)
      const isNewUser = data.onboarding_completed === false;
      setShowOnboarding(isNewUser);
    } catch (error: any) {
      toast.error("Failed to load profile");
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  const handleLogout = async () => {
    await supabase.auth.signOut();
    toast.success("Logged out successfully");
    navigate('/');
  };

  const handleUpgrade = () => {
    toast.info("Payment integration coming soon! You'll be able to upgrade to unlock unlimited questions and full features.");
  };

  if (loading) {
    return <DashboardPageSkeleton />;
  }

  // Handle expert onboarding for new expert accounts
  if (view === 'expert-onboarding' || (showOnboarding && profile?.role === 'reviewer')) {
    return <ExpertOnboardingFlow />;
  }

  // Handle admin panel access
  if (view === 'admin') {
    if (profile?.role !== 'admin') {
      toast.error("Unauthorized: Admin access required");
      setView('default');
      setSearchParams({});
      return null;
    }
    return (
      <div className="min-h-screen bg-background">
        <header className="border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
          <div className="container mx-auto px-4 py-4 flex justify-between items-center">
            <h1 className="text-2xl font-bold">Admin Control Panel</h1>
            <div className="flex items-center gap-3">
              <Button 
                variant="outline" 
                size="sm"
                onClick={() => setSearchParams({})}
              >
                Back to Dashboard
              </Button>
              <LanguageSwitcher variant="minimal" />
              <Button onClick={handleLogout} variant="outline" size="sm">
                {t('dashboard.logout')}
              </Button>
            </div>
          </div>
        </header>
        <AdminDashboard />
      </div>
    );
  }

  // Handle expert review dashboard
  if (view === 'expert-review') {
    if (profile?.role !== 'reviewer' && profile?.role !== 'admin') {
      toast.error("Unauthorized: Expert access required");
      setView('default');
      setSearchParams({});
      return null;
    }
    return (
      <div className="min-h-screen bg-background">
        <header className="border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
          <div className="container mx-auto px-4 py-4 flex justify-between items-center">
            <h1 className="text-2xl font-bold">Expert Review Dashboard</h1>
            <div className="flex items-center gap-3">
              {profile?.role === 'admin' && (
                <Button 
                  variant="outline" 
                  size="sm"
                  onClick={() => setSearchParams({ view: 'admin' })}
                >
                  <LayoutDashboard className="h-4 w-4 mr-2" />
                  Admin Panel
                </Button>
              )}
              <Button 
                variant="outline" 
                size="sm"
                onClick={() => setSearchParams({})}
              >
                Back to Dashboard
              </Button>
              <LanguageSwitcher variant="minimal" />
              <Button onClick={handleLogout} variant="outline" size="sm">
                {t('dashboard.logout')}
              </Button>
            </div>
          </div>
        </header>
        <ExpertReviewDashboard />
      </div>
    );
  }

  if (showOnboarding && profile?.role === 'student') {
    return (
      <OnboardingFlow 
        profile={profile} 
        onComplete={() => setShowOnboarding(false)} 
      />
    );
  }

  // Show Institute Admin Dashboard
  if (profile?.role === 'institute_admin') {
    return <InstituteDashboard profile={profile} />;
  }

  // Show Teacher Dashboard
  if (profile?.role === 'teacher') {
    return <TeacherDashboard profile={profile} />;
  }

  // Show UPSC Dashboard for UPSC/MPSC students
  if (showUPSCDashboard) {
    return (
      <div className="min-h-screen bg-background">
        <header className="border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
          <div className="container mx-auto px-4 py-4 flex justify-between items-center">
            <h1 className="text-2xl font-bold">UPSC/MPSC Dashboard</h1>
            <div className="flex items-center gap-3">
              <LanguageSwitcher variant="minimal" />
              <Button variant="outline" onClick={handleLogout}>
                {t('dashboard.logout')}
              </Button>
            </div>
          </div>
        </header>
        <div className="container mx-auto px-4 py-8">
          <UPSCDashboard />
        </div>
      </div>
    );
  }

  // Use new sidebar layout for students by default
  if (profile?.role === 'student' && profile?.account_type !== 'demo') {
    // Check if using legacy view
    if (view === 'student' || view === 'legacy') {
      return (
        <div className="min-h-screen bg-background">
          <header className="border-b bg-card">
            <div className="container mx-auto px-4 py-4 flex justify-between items-center">
              <h1 className="text-2xl font-bold">{t('dashboard.title')}</h1>
              <div className="flex items-center gap-3">
                <Button 
                  variant="outline" 
                  size="sm"
                  onClick={() => setSearchParams({})}
                >
                  New Dashboard
                </Button>
                <LanguageSwitcher variant="minimal" />
                <Button onClick={handleLogout} variant="outline" size="sm">
                  {t('dashboard.logout')}
                </Button>
              </div>
            </div>
          </header>
          <main className="container mx-auto px-4 py-8">
            <StudentDashboard profile={profile} />
          </main>
        </div>
      );
    }
    
    // New sidebar-based dashboard
    return <DashboardLayout profile={profile} />;
  }

  // Parent and demo dashboards
  return (
    <div className="min-h-screen bg-background">
      <SEOHead
        title="Dashboard — VidyaMitra"
        description="Your VidyaMitra learning dashboard."
        canonical="https://tutorai-flow.lovable.app/dashboard"
        noIndex
      />
      <header className="border-b bg-card">
        <div className="container mx-auto px-4 py-4 flex justify-between items-center">
          <h1 className="text-2xl font-bold">{t('dashboard.title')}</h1>
          <div className="flex items-center gap-3">
            {profile?.role === 'admin' && (
              <Button 
                variant="outline" 
                size="sm"
                onClick={() => setSearchParams({ view: 'admin' })}
              >
                <LayoutDashboard className="h-4 w-4 mr-2" />
                Admin Panel
              </Button>
            )}
            {(profile?.role === 'reviewer' || profile?.role === 'admin') && (
              <Button 
                variant="outline" 
                size="sm"
                onClick={() => setSearchParams({ view: 'expert-review' })}
              >
                <FileCheck className="h-4 w-4 mr-2" />
                Expert Reviews
              </Button>
            )}
            <LanguageSwitcher variant="minimal" />
            <Button onClick={handleLogout} variant="outline" size="sm">
              {t('dashboard.logout')}
            </Button>
          </div>
        </div>
      </header>

      <main className="container mx-auto px-4 py-8">
        {profile?.account_type === 'demo' ? (
          <DemoDashboard profile={profile} onUpgrade={handleUpgrade} />
        ) : (
          <ParentDashboard profile={profile} />
        )}
      </main>
    </div>
  );
}