import { useEffect, useState } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { supabase } from "@/integrations/supabase/client";
import { MessageSquare, ThumbsUp, ThumbsDown, AlertCircle, TrendingUp } from "lucide-react";

interface Feedback {
  id: string;
  user_id: string;
  feedback_text: string;
  sentiment: 'positive' | 'negative' | 'neutral';
  category: 'accuracy' | 'ux' | 'feature' | 'bug';
  created_at: string;
  profiles?: {
    email: string;
    full_name: string;
  };
}

export const FeedbackDashboard = () => {
  const [feedbacks, setFeedbacks] = useState<Feedback[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    fetchFeedback();

    const channel = supabase
      .channel('beta_user_feedback_changes')
      .on('postgres_changes', {
        event: '*',
        schema: 'public',
        table: 'beta_user_feedback'
      }, () => {
        fetchFeedback();
      })
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, []);

  const fetchFeedback = async () => {
    try {
      const { data, error } = await supabase
        .from('beta_user_feedback' as any)
        .select(`
          *,
          profiles (
            email,
            full_name
          )
        `)
        .order('created_at', { ascending: false })
        .limit(50);

      if (error) throw error;
      setFeedbacks((data as any) || []);
    } catch (error) {
      console.error("Error fetching feedback:", error);
    } finally {
      setIsLoading(false);
    }
  };

  const sentimentCounts = {
    positive: feedbacks.filter(f => f.sentiment === 'positive').length,
    negative: feedbacks.filter(f => f.sentiment === 'negative').length,
    neutral: feedbacks.filter(f => f.sentiment === 'neutral').length,
  };

  const categoryCounts = {
    accuracy: feedbacks.filter(f => f.category === 'accuracy').length,
    ux: feedbacks.filter(f => f.category === 'ux').length,
    feature: feedbacks.filter(f => f.category === 'feature').length,
    bug: feedbacks.filter(f => f.category === 'bug').length,
  };

  const totalFeedback = feedbacks.length;
  const positivePercentage = totalFeedback > 0 ? Math.round((sentimentCounts.positive / totalFeedback) * 100) : 0;

  const getSentimentBadge = (sentiment: string) => {
    switch (sentiment) {
      case 'positive':
        return <Badge variant="default" className="bg-green-600">Positive</Badge>;
      case 'negative':
        return <Badge variant="destructive">Negative</Badge>;
      case 'neutral':
        return <Badge variant="secondary">Neutral</Badge>;
      default:
        return <Badge variant="outline">{sentiment}</Badge>;
    }
  };

  const getCategoryBadge = (category: string) => {
    const variants: Record<string, any> = {
      accuracy: 'destructive',
      ux: 'secondary',
      feature: 'default',
      bug: 'destructive'
    };
    return <Badge variant={variants[category] || 'outline'}>{category.toUpperCase()}</Badge>;
  };

  if (isLoading) {
    return <div className="text-center py-8 text-muted-foreground">Loading feedback...</div>;
  }

  return (
    <div className="space-y-6">
      {/* Summary Cards */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium flex items-center gap-2">
              <MessageSquare className="h-4 w-4" />
              Total Feedback
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{totalFeedback}</div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium flex items-center gap-2">
              <ThumbsUp className="h-4 w-4 text-green-600" />
              Positive
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-green-600">{sentimentCounts.positive}</div>
            <Progress value={positivePercentage} className="mt-2" />
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium flex items-center gap-2">
              <ThumbsDown className="h-4 w-4 text-red-600" />
              Negative
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-red-600">{sentimentCounts.negative}</div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium flex items-center gap-2">
              <AlertCircle className="h-4 w-4 text-orange-600" />
              Bugs Reported
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-orange-600">{categoryCounts.bug}</div>
          </CardContent>
        </Card>
      </div>

      {/* Category Breakdown */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <TrendingUp className="h-5 w-5" />
            Feedback by Category
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            {Object.entries(categoryCounts).map(([category, count]) => (
              <div key={category} className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-sm font-medium capitalize">{category}</span>
                  <span className="text-sm text-muted-foreground">{count}</span>
                </div>
                <Progress 
                  value={totalFeedback > 0 ? (count / totalFeedback) * 100 : 0} 
                />
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Recent Feedback */}
      <Card>
        <CardHeader>
          <CardTitle>Recent Feedback</CardTitle>
          <CardDescription>
            Latest user feedback and bug reports from beta testing
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {feedbacks.length === 0 ? (
            <p className="text-center text-muted-foreground py-8">No feedback yet</p>
          ) : (
            feedbacks.map((feedback) => (
              <div key={feedback.id} className="border-l-4 border-primary pl-4 py-3 space-y-2">
                <div className="flex items-start justify-between gap-4">
                  <div className="flex-1 space-y-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      {getSentimentBadge(feedback.sentiment)}
                      {getCategoryBadge(feedback.category)}
                      <span className="text-xs text-muted-foreground">
                        {new Date(feedback.created_at).toLocaleDateString('en-IN', {
                          day: 'numeric',
                          month: 'short',
                          year: 'numeric',
                          hour: '2-digit',
                          minute: '2-digit'
                        })}
                      </span>
                    </div>
                    <p className="text-sm text-muted-foreground">
                      From: {feedback.profiles?.full_name || feedback.profiles?.email || 'Anonymous'}
                    </p>
                  </div>
                </div>
                <p className="text-sm">{feedback.feedback_text}</p>
              </div>
            ))
          )}
        </CardContent>
      </Card>

      {/* Action Items */}
      {categoryCounts.bug > 0 && (
        <Card className="border-orange-500">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-orange-600">
              <AlertCircle className="h-5 w-5" />
              Critical Action Required
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-sm mb-4">
              {categoryCounts.bug} bug report(s) need immediate attention. 
              Review and prioritize fixes before wider release.
            </p>
            <Button variant="outline" size="sm">
              View All Bug Reports
            </Button>
          </CardContent>
        </Card>
      )}
    </div>
  );
};