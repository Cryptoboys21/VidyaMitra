import { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { 
  Brain, 
  Calendar, 
  Flame, 
  Clock, 
  CheckCircle2, 
  AlertCircle,
  RefreshCw,
  Star,
  TrendingUp,
  BookOpen,
  Dna
} from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';

interface ReviewItem {
  id: string;
  topic: string;
  subject: string;
  next_review_date: string;
  current_interval_days: number;
  streak: number;
  review_count: number;
  ease_factor: number;
}

interface ReviewStats {
  totalTopics: number;
  dueToday: number;
  totalReviews: number;
  avgStreak: number;
  masteredTopics: number;
  // DNA-related stats
  dnaApplied?: boolean;
  dnaMultiplier?: number;
  dnaReason?: string;
  dnaPatterns?: string[];
}

export const SpacedRepetitionDashboard = () => {
  const [dueReviews, setDueReviews] = useState<ReviewItem[]>([]);
  const [upcomingReviews, setUpcomingReviews] = useState<ReviewItem[]>([]);
  const [stats, setStats] = useState<ReviewStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [activeReview, setActiveReview] = useState<ReviewItem | null>(null);
  const [reviewMode, setReviewMode] = useState(false);

  const fetchReviews = async () => {
    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) return;

      const response = await supabase.functions.invoke('calculate-review-schedule', {
        body: { action: 'get-due-reviews' }
      });

      if (response.error) throw response.error;
      
      setDueReviews(response.data.dueReviews || []);
      setUpcomingReviews(response.data.upcomingReviews || []);

      // Fetch stats
      const statsResponse = await supabase.functions.invoke('calculate-review-schedule', {
        body: { action: 'get-stats' }
      });

      if (!statsResponse.error) {
        setStats(statsResponse.data);
      }
    } catch (error) {
      console.error('Error fetching reviews:', error);
      toast.error('Failed to load review schedule');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchReviews();
  }, []);

  const startReview = (item: ReviewItem) => {
    setActiveReview(item);
    setReviewMode(true);
  };

  const completeReview = async (rating: number) => {
    if (!activeReview) return;

    try {
      const response = await supabase.functions.invoke('calculate-review-schedule', {
        body: {
          action: 'complete-review',
          topicId: activeReview.id,
          performanceRating: rating
        }
      });

      if (response.error) throw response.error;

      toast.success(`Review completed! Next review: ${response.data.nextReviewDate}`);
      setReviewMode(false);
      setActiveReview(null);
      fetchReviews();
    } catch (error) {
      console.error('Error completing review:', error);
      toast.error('Failed to complete review');
    }
  };

  const getIntervalLabel = (days: number) => {
    if (days === 1) return '1 day';
    if (days < 7) return `${days} days`;
    if (days < 30) return `${Math.round(days / 7)} week${days >= 14 ? 's' : ''}`;
    return `${Math.round(days / 30)} month${days >= 60 ? 's' : ''}`;
  };

  const getMasteryLevel = (interval: number) => {
    if (interval >= 60) return { label: 'Mastered', color: 'bg-green-500' };
    if (interval >= 30) return { label: 'Strong', color: 'bg-emerald-500' };
    if (interval >= 14) return { label: 'Good', color: 'bg-blue-500' };
    if (interval >= 7) return { label: 'Learning', color: 'bg-yellow-500' };
    return { label: 'New', color: 'bg-orange-500' };
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center p-8">
        <RefreshCw className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  if (reviewMode && activeReview) {
    return (
      <Card className="max-w-2xl mx-auto">
        <CardHeader className="text-center">
          <CardTitle className="flex items-center justify-center gap-2">
            <Brain className="h-6 w-6 text-primary" />
            Review: {activeReview.topic}
          </CardTitle>
          <CardDescription>{activeReview.subject}</CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="text-center p-8 bg-muted rounded-lg">
            <BookOpen className="h-12 w-12 mx-auto mb-4 text-primary" />
            <p className="text-lg font-medium mb-2">Review this topic</p>
            <p className="text-muted-foreground">
              Take a moment to recall everything you know about "{activeReview.topic}"
            </p>
          </div>

          <div className="space-y-3">
            <p className="text-center font-medium">How well did you remember?</p>
            <div className="grid grid-cols-2 md:grid-cols-3 gap-2">
              <Button 
                variant="outline" 
                className="flex flex-col py-4 h-auto border-red-200 hover:bg-red-50"
                onClick={() => completeReview(1)}
              >
                <span className="text-2xl mb-1">😵</span>
                <span className="text-xs">Complete Blank</span>
              </Button>
              <Button 
                variant="outline" 
                className="flex flex-col py-4 h-auto border-orange-200 hover:bg-orange-50"
                onClick={() => completeReview(2)}
              >
                <span className="text-2xl mb-1">😕</span>
                <span className="text-xs">Hard to Recall</span>
              </Button>
              <Button 
                variant="outline" 
                className="flex flex-col py-4 h-auto border-yellow-200 hover:bg-yellow-50"
                onClick={() => completeReview(3)}
              >
                <span className="text-2xl mb-1">🤔</span>
                <span className="text-xs">With Effort</span>
              </Button>
              <Button 
                variant="outline" 
                className="flex flex-col py-4 h-auto border-blue-200 hover:bg-blue-50"
                onClick={() => completeReview(4)}
              >
                <span className="text-2xl mb-1">🙂</span>
                <span className="text-xs">Good</span>
              </Button>
              <Button 
                variant="outline" 
                className="flex flex-col py-4 h-auto border-green-200 hover:bg-green-50 md:col-span-2"
                onClick={() => completeReview(5)}
              >
                <span className="text-2xl mb-1">😎</span>
                <span className="text-xs">Perfect!</span>
              </Button>
            </div>
          </div>

          <div className="flex justify-between text-sm text-muted-foreground">
            <span>Current streak: {activeReview.streak} 🔥</span>
            <span>Reviews: {activeReview.review_count}</span>
          </div>

          <Button 
            variant="ghost" 
            className="w-full"
            onClick={() => {
              setReviewMode(false);
              setActiveReview(null);
            }}
          >
            Cancel
          </Button>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      {/* Stats Cards */}
      {stats && (
        <div className="space-y-4">
          {/* DNA Status Banner */}
          {stats.dnaApplied && (
            <Card className="border-primary/30 bg-primary/5">
              <CardContent className="py-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Dna className="h-5 w-5 text-primary" />
                    <span className="font-medium text-sm">Learning DNA Active</span>
                    <Badge variant="secondary" className="text-xs">
                      {stats.dnaMultiplier && stats.dnaMultiplier < 1 
                        ? `${Math.round((1 - stats.dnaMultiplier) * 100)}% shorter intervals`
                        : stats.dnaMultiplier && stats.dnaMultiplier > 1
                        ? `${Math.round((stats.dnaMultiplier - 1) * 100)}% longer intervals`
                        : 'Optimized'}
                    </Badge>
                  </div>
                  {stats.dnaPatterns && stats.dnaPatterns.length > 0 && (
                    <div className="flex items-center gap-1">
                      {stats.dnaPatterns.slice(0, 2).map((pattern, i) => (
                        <Badge key={i} variant="outline" className="text-xs capitalize">
                          {pattern.replace(/_/g, ' ')}
                        </Badge>
                      ))}
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>
          )}

          <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
            <Card>
              <CardContent className="pt-4">
                <div className="flex items-center gap-2">
                  <Brain className="h-5 w-5 text-primary" />
                  <div>
                    <p className="text-2xl font-bold">{stats.totalTopics}</p>
                    <p className="text-xs text-muted-foreground">Topics</p>
                  </div>
                </div>
              </CardContent>
            </Card>
            <Card className={stats.dueToday > 0 ? 'border-orange-500' : ''}>
              <CardContent className="pt-4">
                <div className="flex items-center gap-2">
                  <AlertCircle className={`h-5 w-5 ${stats.dueToday > 0 ? 'text-orange-500' : 'text-muted-foreground'}`} />
                  <div>
                    <p className="text-2xl font-bold">{stats.dueToday}</p>
                    <p className="text-xs text-muted-foreground">Due Today</p>
                  </div>
                </div>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="pt-4">
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="h-5 w-5 text-green-500" />
                  <div>
                    <p className="text-2xl font-bold">{stats.totalReviews}</p>
                    <p className="text-xs text-muted-foreground">Reviews</p>
                  </div>
                </div>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="pt-4">
                <div className="flex items-center gap-2">
                  <Flame className="h-5 w-5 text-orange-500" />
                  <div>
                    <p className="text-2xl font-bold">{stats.avgStreak}</p>
                    <p className="text-xs text-muted-foreground">Avg Streak</p>
                  </div>
                </div>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="pt-4">
                <div className="flex items-center gap-2">
                  <Star className="h-5 w-5 text-yellow-500" />
                  <div>
                    <p className="text-2xl font-bold">{stats.masteredTopics}</p>
                    <p className="text-xs text-muted-foreground">Mastered</p>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      )}

      <Tabs defaultValue="due" className="w-full">
        <TabsList className="grid w-full grid-cols-2">
          <TabsTrigger value="due" className="flex items-center gap-2">
            <AlertCircle className="h-4 w-4" />
            Due Now ({dueReviews.length})
          </TabsTrigger>
          <TabsTrigger value="upcoming" className="flex items-center gap-2">
            <Calendar className="h-4 w-4" />
            Upcoming ({upcomingReviews.length})
          </TabsTrigger>
        </TabsList>

        <TabsContent value="due" className="space-y-4">
          {dueReviews.length === 0 ? (
            <Card>
              <CardContent className="py-8 text-center">
                <CheckCircle2 className="h-12 w-12 mx-auto mb-4 text-green-500" />
                <p className="text-lg font-medium">All caught up!</p>
                <p className="text-muted-foreground">No reviews due right now</p>
              </CardContent>
            </Card>
          ) : (
            <div className="grid gap-3">
              {dueReviews.map((item) => {
                const mastery = getMasteryLevel(item.current_interval_days);
                return (
                  <Card key={item.id} className="hover:shadow-md transition-shadow">
                    <CardContent className="py-4">
                      <div className="flex items-center justify-between">
                        <div className="flex-1">
                          <div className="flex items-center gap-2 mb-1">
                            <h4 className="font-medium">{item.topic}</h4>
                            <Badge variant="outline" className="text-xs">
                              {item.subject}
                            </Badge>
                          </div>
                          <div className="flex items-center gap-4 text-sm text-muted-foreground">
                            <span className="flex items-center gap-1">
                              <Clock className="h-3 w-3" />
                              {getIntervalLabel(item.current_interval_days)}
                            </span>
                            <span className="flex items-center gap-1">
                              <Flame className="h-3 w-3" />
                              {item.streak} streak
                            </span>
                            <span className={`px-2 py-0.5 rounded text-xs text-white ${mastery.color}`}>
                              {mastery.label}
                            </span>
                          </div>
                        </div>
                        <Button onClick={() => startReview(item)}>
                          Review
                        </Button>
                      </div>
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          )}
        </TabsContent>

        <TabsContent value="upcoming" className="space-y-4">
          {upcomingReviews.length === 0 ? (
            <Card>
              <CardContent className="py-8 text-center">
                <Calendar className="h-12 w-12 mx-auto mb-4 text-muted-foreground" />
                <p className="text-lg font-medium">No upcoming reviews</p>
                <p className="text-muted-foreground">Add topics to start building your review schedule</p>
              </CardContent>
            </Card>
          ) : (
            <div className="grid gap-3">
              {upcomingReviews.map((item) => {
                const mastery = getMasteryLevel(item.current_interval_days);
                const daysUntil = Math.ceil(
                  (new Date(item.next_review_date).getTime() - new Date().getTime()) / (1000 * 60 * 60 * 24)
                );
                return (
                  <Card key={item.id}>
                    <CardContent className="py-4">
                      <div className="flex items-center justify-between">
                        <div className="flex-1">
                          <div className="flex items-center gap-2 mb-1">
                            <h4 className="font-medium">{item.topic}</h4>
                            <Badge variant="outline" className="text-xs">
                              {item.subject}
                            </Badge>
                          </div>
                          <div className="flex items-center gap-4 text-sm text-muted-foreground">
                            <span className="flex items-center gap-1">
                              <Calendar className="h-3 w-3" />
                              In {daysUntil} day{daysUntil !== 1 ? 's' : ''}
                            </span>
                            <span className={`px-2 py-0.5 rounded text-xs text-white ${mastery.color}`}>
                              {mastery.label}
                            </span>
                          </div>
                        </div>
                        <Badge variant="secondary">
                          {new Date(item.next_review_date).toLocaleDateString()}
                        </Badge>
                      </div>
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          )}
        </TabsContent>
      </Tabs>
    </div>
  );
};
