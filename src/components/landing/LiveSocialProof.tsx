import React, { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Users, TrendingUp, Globe, Star } from "lucide-react";
import { useTranslation } from "@/hooks/useTranslation";

export default function LiveSocialProof() {
  const { t } = useTranslation();
  const [stats, setStats] = useState({
    activeStudents: 0,
    questionsAsked: 0,
    countries: 15,
    rating: 0,
  });

  useEffect(() => {
    loadRealStats();
    
    // Update stats every 30 seconds
    const interval = setInterval(loadRealStats, 30000);
    return () => clearInterval(interval);
  }, []);

  const loadRealStats = async () => {
    try {
      // Get total students
      const { count: studentCount } = await supabase
        .from("profiles")
        .select("*", { count: "exact", head: true })
        .eq("role", "student");

      // Get total questions
      const { count: questionCount } = await supabase
        .from("questions")
        .select("*", { count: "exact", head: true });

      setStats({
        activeStudents: studentCount || 0,
        questionsAsked: questionCount || 0,
        countries: 0,
        rating: 0,
      });
    } catch (error) {
      console.error("Error loading stats:", error);
    }
  };

  return (
    <div className="bg-muted/40 py-12 border-y border-border">
      <div className="container mx-auto px-4">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-8">
          <div className="text-center space-y-2">
            <div className="flex items-center justify-center text-4xl md:text-5xl font-bold text-primary">
              <Users className="h-8 w-8 mr-2" />
              {stats.activeStudents.toLocaleString()}+
            </div>
            <p className="text-sm md:text-base text-muted-foreground">
              {t('liveSocialProof.activeStudents')}
            </p>
          </div>

          <div className="text-center space-y-2">
            <div className="flex items-center justify-center text-4xl md:text-5xl font-bold text-green-600">
              <TrendingUp className="h-8 w-8 mr-2" />
              {stats.questionsAsked.toLocaleString()}+
            </div>
            <p className="text-sm md:text-base text-muted-foreground">
              {t('liveSocialProof.questionsSolved')}
            </p>
          </div>

          <div className="text-center space-y-2">
            <div className="flex items-center justify-center text-4xl md:text-5xl font-bold text-blue-600">
              <Globe className="h-8 w-8 mr-2" />
              Early Access
            </div>
            <p className="text-sm md:text-base text-muted-foreground">
              Growing Community
            </p>
          </div>

          <div className="text-center space-y-2">
            <div className="flex items-center justify-center text-4xl md:text-5xl font-bold text-yellow-600">
              <Star className="h-8 w-8 mr-2 fill-yellow-600" />
              Early Access
            </div>
            <p className="text-sm md:text-base text-muted-foreground">
              Beta Program
            </p>
          </div>
        </div>

        {/* Live Activity Ticker */}
        <div className="mt-8 text-center">
          <p className="text-sm text-muted-foreground animate-pulse">
            {stats.activeStudents > 0
              ? `${t('liveSocialProof.liveActivity')} ${stats.activeStudents} students learning right now`
              : `${t('liveSocialProof.liveActivity')} Join our growing community of learners`}
          </p>
        </div>
      </div>
    </div>
  );
}
