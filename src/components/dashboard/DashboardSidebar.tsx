import { useState } from "react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import {
  Home,
  MessageSquare,
  BookOpen,
  BarChart3,
  Coins,
  Settings,
  ChevronLeft,
  ChevronRight,
  Brain,
  Target,
  GraduationCap,
  Eye,
  type LucideIcon,
} from "lucide-react";

export type DashboardView =
  | "home"
  | "learn"
  | "progress"
  | "roadmap"
  | "rewards"
  | "dna"
  | "homework"
  | "drishti"
  | "settings";

interface NavItem {
  id: DashboardView;
  label: string;
  icon: LucideIcon;
  badge?: string | number;
}

const navItems: NavItem[] = [
  { id: "home", label: "Home", icon: Home },
  { id: "learn", label: "Learn", icon: MessageSquare },
  { id: "drishti", label: "Drishti", icon: Eye, badge: "NEW" },
  { id: "roadmap", label: "Roadmap", icon: Target },
  { id: "progress", label: "Progress", icon: BarChart3 },
  { id: "dna", label: "Learning DNA", icon: Brain },
  { id: "homework", label: "Homework", icon: BookOpen },
  { id: "rewards", label: "EduCoins", icon: Coins },
  { id: "settings", label: "Settings", icon: Settings },
];

interface DashboardSidebarProps {
  currentView: DashboardView;
  onViewChange: (view: DashboardView) => void;
  studentName?: string;
  streak?: number;
}

export function DashboardSidebar({
  currentView,
  onViewChange,
  studentName,
  streak = 0,
}: DashboardSidebarProps) {
  const [collapsed, setCollapsed] = useState(false);

  return (
    <aside
      className={cn(
        "flex flex-col h-full bg-card border-r border-border transition-all duration-300",
        collapsed ? "w-16" : "w-64"
      )}
    >
      {/* Header */}
      <div className="flex items-center justify-between p-4 border-b border-border">
        {!collapsed && (
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-primary flex items-center justify-center">
              <GraduationCap className="h-4 w-4 text-primary-foreground" />
            </div>
            <span className="font-semibold">VidyaMitra</span>
          </div>
        )}
        <Button
          variant="ghost"
          size="icon"
          onClick={() => setCollapsed(!collapsed)}
          className="h-8 w-8"
        >
          {collapsed ? (
            <ChevronRight className="h-4 w-4" />
          ) : (
            <ChevronLeft className="h-4 w-4" />
          )}
        </Button>
      </div>

      {/* Streak Badge */}
      {streak > 0 && (
        <div
          className={cn(
            "mx-3 mt-4 p-3 rounded-lg bg-accent/10 border border-accent/20",
            collapsed && "mx-2 p-2"
          )}
        >
          <div className="flex items-center gap-2">
            <span className="text-lg">🔥</span>
            {!collapsed && (
              <div>
                <p className="text-sm font-medium text-accent">{streak} day streak</p>
                <p className="text-xs text-muted-foreground">Keep it up!</p>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Navigation */}
      <nav className="flex-1 p-3 space-y-1">
        {navItems.map((item) => {
          const isActive = currentView === item.id;
          const Icon = item.icon;

          return (
            <button
              key={item.id}
              onClick={() => onViewChange(item.id)}
              className={cn(
                "w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors",
                isActive
                  ? "bg-primary text-primary-foreground"
                  : "text-muted-foreground hover:text-foreground hover:bg-muted",
                collapsed && "justify-center px-2"
              )}
            >
              <Icon className="h-5 w-5 shrink-0" />
              {!collapsed && <span>{item.label}</span>}
              {!collapsed && item.badge && (
                <span className="ml-auto px-2 py-0.5 text-xs rounded-full bg-accent text-accent-foreground">
                  {item.badge}
                </span>
              )}
            </button>
          );
        })}
      </nav>

      {/* User Info */}
      {studentName && !collapsed && (
        <div className="p-4 border-t border-border">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-full bg-muted flex items-center justify-center">
              <span className="text-sm font-medium">
                {studentName.charAt(0).toUpperCase()}
              </span>
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium truncate">{studentName}</p>
              <p className="text-xs text-muted-foreground">Student</p>
            </div>
          </div>
        </div>
      )}
    </aside>
  );
}
