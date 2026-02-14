import { useState } from "react";
import { DashboardSidebar, DashboardView } from "./DashboardSidebar";
import { DashboardHome } from "./DashboardHome";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Menu, LogOut, MessageSquare, BookOpen, Target, Coins, Brain, Settings } from "lucide-react";
import { ThemeToggle } from "@/components/shared/ThemeToggle";
import { supabase } from "@/integrations/supabase/client";
import { useNavigate } from "react-router-dom";
import { toast } from "sonner";

// Import existing dashboard components
import ProgressAnalytics from "./ProgressAnalytics";
import { AdaptiveRoadmapDashboard } from "./AdaptiveRoadmapDashboard";
import { EduCoinsWallet } from "./EduCoinsWallet";
import { LearningDNADashboard } from "./LearningDNADashboard";
import { StudentHomeworkTab } from "./StudentHomeworkTab";
import LanguageSelector from "./LanguageSelector";
import PaymentIntegration from "./PaymentIntegration";
import BoardGradeDisplay from "./BoardGradeDisplay";

interface DashboardLayoutProps {
  profile: any;
}

export function DashboardLayout({ profile }: DashboardLayoutProps) {
  const navigate = useNavigate();
  const [currentView, setCurrentView] = useState<DashboardView>("home");
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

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

  const renderContent = () => {
    switch (currentView) {
      case "home":
        return <DashboardHome profile={profile} onNavigate={handleNavigate} />;

      case "learn":
        return (
          <div className="space-y-6">
            <div>
              <h1 className="text-2xl font-bold">Learn</h1>
              <p className="text-muted-foreground">
                Ask questions and learn from AI tutors
              </p>
            </div>
            <Card className="p-8 text-center">
              <MessageSquare className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
              <h3 className="text-lg font-semibold mb-2">Start a Learning Session</h3>
              <p className="text-muted-foreground mb-4">
                Select a subject and start chatting with your AI tutor
              </p>
              <Button onClick={() => navigate("/dashboard?view=student")}>
                Open Full Dashboard
              </Button>
            </Card>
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
          streak={0}
        />
      </div>

      {/* Mobile Sidebar Overlay */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 md:hidden">
          <div
            className="absolute inset-0 bg-background/80 backdrop-blur-sm"
            onClick={() => setMobileMenuOpen(false)}
          />
          <div className="absolute left-0 top-0 bottom-0 w-64 bg-card shadow-xl animate-slide-up">
            <DashboardSidebar
              currentView={currentView}
              onViewChange={(view) => {
                setCurrentView(view);
                setMobileMenuOpen(false);
              }}
              studentName={profile.full_name}
              streak={0}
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
          </div>

          <div className="flex items-center gap-2">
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
