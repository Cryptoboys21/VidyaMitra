import { useState, useEffect } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { Mail, Bell, TrendingUp, Gift } from "lucide-react";

interface EmailPreferencesProps {
  userId: string;
}

interface Preferences {
  daily_reports: boolean;
  weekly_summary: boolean;
  marketing: boolean;
  achievements: boolean;
}

export default function EmailPreferences({ userId }: EmailPreferencesProps) {
  const [preferences, setPreferences] = useState<Preferences>({
    daily_reports: true,
    weekly_summary: true,
    marketing: false,
    achievements: true,
  });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    loadPreferences();
  }, [userId]);

  const loadPreferences = async () => {
    try {
      const { data, error } = await supabase
        .from('email_preferences')
        .select('*')
        .eq('user_id', userId)
        .single();

      if (error && error.code !== 'PGRST116') {
        throw error;
      }

      if (data) {
        setPreferences({
          daily_reports: data.daily_reports,
          weekly_summary: data.weekly_summary,
          marketing: data.marketing,
          achievements: data.achievements,
        });
      }
    } catch (error: any) {
      console.error('Error loading preferences:', error);
      toast.error('Failed to load email preferences');
    } finally {
      setLoading(false);
    }
  };

  const savePreferences = async () => {
    setSaving(true);
    try {
      const { error } = await supabase
        .from('email_preferences')
        .upsert({
          user_id: userId,
          ...preferences,
        });

      if (error) throw error;

      toast.success('Email preferences updated successfully');
    } catch (error: any) {
      console.error('Error saving preferences:', error);
      toast.error('Failed to save email preferences');
    } finally {
      setSaving(false);
    }
  };

  const updatePreference = (key: keyof Preferences, value: boolean) => {
    setPreferences(prev => ({ ...prev, [key]: value }));
  };

  if (loading) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Email Preferences</CardTitle>
          <CardDescription>Loading...</CardDescription>
        </CardHeader>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Mail className="w-5 h-5" />
          Email Preferences
        </CardTitle>
        <CardDescription>
          Manage which email notifications you want to receive
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-6">
        {/* Daily Reports */}
        <div className="flex items-start justify-between gap-4">
          <div className="space-y-1 flex-1">
            <div className="flex items-center gap-2">
              <TrendingUp className="w-4 h-4 text-primary" />
              <Label htmlFor="daily-reports" className="text-base font-medium">
                Daily Progress Reports
              </Label>
            </div>
            <p className="text-sm text-muted-foreground">
              Receive a summary of daily learning activity every evening at 8 PM
            </p>
          </div>
          <Switch
            id="daily-reports"
            checked={preferences.daily_reports}
            onCheckedChange={(value) => updatePreference('daily_reports', value)}
          />
        </div>

        {/* Weekly Summary */}
        <div className="flex items-start justify-between gap-4">
          <div className="space-y-1 flex-1">
            <div className="flex items-center gap-2">
              <TrendingUp className="w-4 h-4 text-primary" />
              <Label htmlFor="weekly-summary" className="text-base font-medium">
                Weekly Summary
              </Label>
            </div>
            <p className="text-sm text-muted-foreground">
              Get a comprehensive weekly report with insights and recommendations
            </p>
          </div>
          <Switch
            id="weekly-summary"
            checked={preferences.weekly_summary}
            onCheckedChange={(value) => updatePreference('weekly_summary', value)}
          />
        </div>

        {/* Achievement Notifications */}
        <div className="flex items-start justify-between gap-4">
          <div className="space-y-1 flex-1">
            <div className="flex items-center gap-2">
              <Gift className="w-4 h-4 text-primary" />
              <Label htmlFor="achievements" className="text-base font-medium">
                Achievement Notifications
              </Label>
            </div>
            <p className="text-sm text-muted-foreground">
              Get notified when you unlock badges, complete milestones, or earn rewards
            </p>
          </div>
          <Switch
            id="achievements"
            checked={preferences.achievements}
            onCheckedChange={(value) => updatePreference('achievements', value)}
          />
        </div>

        {/* Marketing Emails */}
        <div className="flex items-start justify-between gap-4">
          <div className="space-y-1 flex-1">
            <div className="flex items-center gap-2">
              <Bell className="w-4 h-4 text-primary" />
              <Label htmlFor="marketing" className="text-base font-medium">
                Product Updates & Tips
              </Label>
            </div>
            <p className="text-sm text-muted-foreground">
              Receive news about new features, learning tips, and special offers
            </p>
          </div>
          <Switch
            id="marketing"
            checked={preferences.marketing}
            onCheckedChange={(value) => updatePreference('marketing', value)}
          />
        </div>

        <Button 
          onClick={savePreferences} 
          disabled={saving}
          className="w-full"
        >
          {saving ? "Saving..." : "Save Preferences"}
        </Button>
      </CardContent>
    </Card>
  );
}
