import { useState, useEffect } from "react";
import { DashboardSidebar, DashboardView } from "./DashboardSidebar";
import { DashboardHome } from "./DashboardHome";
import { Button } from "@/components/ui/button";
import { Menu, LogOut, LayoutDashboard, FileCheck } from "lucide-react";
import { ThemeToggle } from "@/components/shared/ThemeToggle";
import { supabase } from "@/integrations/supabase/client";
import { useNavigate, useSearchParams } from "react-router-dom";
import { toast } from "sonner";

// Import existing dashboard components
import ProgressAnalytics from "./ProgressAnalytics";
import { AdaptiveRoadmapDashboard } from "./AdaptiveRoadmapDashboard";
import { EduCoinsWallet } from "./EduCoinsWallet";
import { LearningDNADashboard } from "./LearningDNADashboard";
import { StudentHomeworkTab } from "./StudentHomeworkTab";
import StudentDashboard from "./StudentDashboard";
import LanguageSelector from "./LanguageSelector";
import PaymentIntegration from "./PaymentIntegration";
import BoardGradeDisplay from "./BoardGradeDisplay";

interface DashboardLayoutProps {
  profile: any;
}

export function DashboardLayout({ profile }: DashboardLayoutProps) {
  const navigate = useNavigate();
  const [, setSearchParams] = useSearchParams();
  const [currentView, setCurrentView] = useState<DashboardView>("home");
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [streak, setStreak] = useState(0);
  const [subscription, setSubscription] = useState<any>(null);

  // Calculate streak at layout level so sidebar can show it
  useEffect(() => {
    loadStreak();
    loadSubscription();
  }, [profile.id]);

  const loadStreak = async () => {
    try {
      const { data: recentDays } = await supabase
        .from("questions")
        .select("created_at")
        .eq("student_id", profile.id)
        .order("created_at", { ascending: false })
        .limit(30);

      if (recentDays && recentDays.length > 0) {
        let currentStreak = 0;
        const uniqueDays = new Set(
          recentDays.map((q) => q.created_at.split("T")[0])
        );
        const sortedDays = Array.from(uniqueDays).sort().reverse();
        const todayStr = new Date().toISOString().split("T")[0];
        const yesterdayStr = new Date(Date.now() - 86400000).toISOString().split("T")[0];

        if (sortedDays[0] === todayStr || sortedDays[0] === yesterdayStr) {
          currentStreak = 1;
          for (let i = 1; i < sortedDays.length; i++) {
            const prevDate = new Date(sortedDays[i - 1]);
            const currDate = new Date(sortedDays[i]);
            const diffDays = Math.round((prevDate.getTime() - currDate.getTime()) / 86400000);
            if (diffDays === 1) {
              currentStreak++;
            } else {
              break;
            }
          }
        }
        setStreak(currentStreak);
      }
    } catch (error) {
      console.error("Error loading streak:", error);
    }
  };

  const loadSubscription = async () => {
    try {
      let { data } = await supabase
        .from("subscriptions")
        .select("*")
        .eq("user_id", profile.id)
        .maybeSingle();
      
      // Create free subscription if none exists
      if (!data) {
        const { data: newSub } = await supabase
          .from('subscriptions')
          .insert({
            user_id: profile.id,
            plan_type: 'free',
            questions_limit: 10,
            questions_used: 0,
            status: 'active'
          })
          .select()
          .single();
        data = newSub;
      }
      
      setSubscription(data);
    } catch (error) {
      console.error("Error loading subscription:", error);
    }
  };

  const handleLogout = async () => {
    try {
      await supabase.auth.signOut();
      navigate("/");
      toast.success("Logged out successfully");
    } catch (error) {
      toast.error("Failed to log out");
    }
  };

  const handleNavigate = (view: string) => {
    setCurrentView(view as DashboardView);
    setMobileMenuOpen(false);
  };

  const isAdmin = profile?.role === 'admin';
  const isReviewer = profile?.role === 'reviewer' || isAdmin;

  const renderContent = () => {
    switch (currentView) {
      case "home":
        return <DashboardHome profile={profile} onNavigate={handleNavigate} />;

      case "learn":
        return (
          <div className="space-y-6">
            <StudentDashboard profile={profile} />
          </div>
        );

      case "roadmap":
        return (
          <div className="space-y-6">
            <div>
              <h1 className="text-2xl font-bold">Study Roadmap</h1>
              <p className="text-muted-foreground">
                Your personalized learning path
              </p>
            </div>
            <AdaptiveRoadmapDashboard studentId={profile.id} />
          </div>
        );

      case "progress":
        return (
          <div className="space-y-6">
            <div>
              <h1 className="text-2xl font-bold">Progress</h1>
              <p className="text-muted-foreground">
                Track your learning journey
              </p>
            </div>
            <ProgressAnalytics profile={profile} />
          </div>
        );

      case "dna":
        return (
          <div className="space-y-6">
            <div>
              <h1 className="text-2xl font-bold">Learning DNA</h1>
              <p className="text-muted-foreground">
                Understand your learning patterns
              </p>
            </div>
            <LearningDNADashboard />
          </div>
        );

      case "rewards":
        return (
          <div className="space-y-6">
            <div>
              <h1 className="text-2xl font-bold">EduCoins</h1>
              <p className="text-muted-foreground">
                Earn rewards for learning
              </p>
            </div>
            <EduCoinsWallet userId={profile.id} />
          </div>
        );

      case "homework":
        return (
          <div className="space-y-6">
            <div>
              <h1 className="text-2xl font-bold">Homework</h1>
              <p className="text-muted-foreground">
                View and submit your assigned homework
              </p>
            </div>
            <StudentHomeworkTab studentId={profile.id} />
          </div>
        );

      case "settings":
        return (
          <div className="space-y-6">
            <div>
              <h1 className="text-2xl font-bold">Settings</h1>
              <p className="text-muted-foreground">
                Manage your account and preferences
              </p>
            </div>
            <div className="grid gap-6 md:grid-cols-2">
              <BoardGradeDisplay profile={profile} />
              <LanguageSelector profile={profile} />
            </div>
            <PaymentIntegration profile={profile} onSuccess={() => {}} />
          </div>
        );

      default:
        return <DashboardHome profile={profile} onNavigate={handleNavigate} />;
    }
  };

  return (
    <div className="flex h-screen bg-background">
      {/* Desktop Sidebar */}
      <div className="hidden md:flex">
        <DashboardSidebar
          currentView={currentView}
          onViewChange={setCurrentView}
          studentName={profile.full_name}
          streak={streak}
        />
      </div>

      {/* Mobile Sidebar Overlay */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 md:hidden">
          <div
            className="absolute inset-0 bg-background/80 backdrop-blur-sm"
            onClick={() => setMobileMenuOpen(false)}
          />
          <div className="absolute left-0 top-0 bottom-0 w-64 bg-card shadow-xl animate-in slide-in-from-left duration-300">
            <DashboardSidebar
              currentView={currentView}
              onViewChange={(view) => {
                setCurrentView(view);
                setMobileMenuOpen(false);
              }}
              studentName={profile.full_name}
              streak={streak}
            />
          </div>
        </div>
      )}

      {/* Main Content */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top Bar */}
        <header className="h-14 border-b border-border flex items-center justify-between px-4 bg-card">
          <div className="flex items-center gap-3">
            <Button
              variant="ghost"
              size="icon"
              className="md:hidden"
              onClick={() => setMobileMenuOpen(true)}
            >
              <Menu className="h-5 w-5" />
            </Button>
            <h2 className="font-medium capitalize">{currentView}</h2>
            {/* Quota indicator */}
            {subscription && (
              <span className="text-xs text-muted-foreground hidden sm:inline">
                {subscription.questions_used}/{subscription.questions_limit} questions used
              </span>
            )}
          </div>

          <div className="flex items-center gap-2">
            {isAdmin && (
              <Button variant="ghost" size="sm" onClick={() => setSearchParams({ view: 'admin' })}>
                <LayoutDashboard className="h-4 w-4 mr-2" />
                Admin
              </Button>
            )}
            {isReviewer && (
              <Button variant="ghost" size="sm" onClick={() => setSearchParams({ view: 'expert-review' })}>
                <FileCheck className="h-4 w-4 mr-2" />
                Reviews
              </Button>
            )}
            <ThemeToggle />
            <Button variant="ghost" size="sm" onClick={handleLogout}>
              <LogOut className="h-4 w-4 mr-2" />
              Logout
            </Button>
          </div>
        </header>

        {/* Content Area */}
        <main className="flex-1 overflow-y-auto p-4 md:p-6 lg:p-8">
          <div className="max-w-6xl mx-auto">{renderContent()}</div>
        </main>
      </div>
    </div>
  );
}
