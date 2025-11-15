import { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { CheckCircle, AlertCircle, Clock, TrendingUp } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';

interface Review {
  id: string;
  evaluation_type: string;
  subject: string;
  topic: string;
  question_text: string;
  student_answer: string;
  ai_evaluation: string;
  ai_score: number;
  ai_confidence: number;
  priority: string;
  sample_reason: string;
  review_status: string;
}

export const ExpertReviewDashboard = () => {
  const [reviews, setReviews] = useState<Review[]>([]);
  const [currentReview, setCurrentReview] = useState<Review | null>(null);
  const [expertScore, setExpertScore] = useState<string>('');
  const [expertFeedback, setExpertFeedback] = useState('');
  const [agreesWithAI, setAgreesWithAI] = useState<string>('');
  const [disagreementReason, setDisagreementReason] = useState('');
  const [loading, setLoading] = useState(false);
  const { toast } = useToast();

  useEffect(() => {
    fetchReviews();
  }, []);

  const fetchReviews = async () => {
    setLoading(true);
    try {
      const { data, error } = await supabase
        .from('ai_evaluation_review_queue')
        .select('*')
        .in('review_status', ['in_review', 'pending'])
        .order('priority', { ascending: false })
        .order('sampled_at', { ascending: true })
        .limit(20);

      if (error) throw error;
      setReviews(data || []);
    } catch (error) {
      console.error('Error fetching reviews:', error);
      toast({
        title: 'Error',
        description: 'Failed to load reviews',
        variant: 'destructive',
      });
    } finally {
      setLoading(false);
    }
  };

  const handleSelectReview = (review: Review) => {
    setCurrentReview(review);
    setExpertScore('');
    setExpertFeedback('');
    setAgreesWithAI('');
    setDisagreementReason('');
  };

  const handleSubmitReview = async () => {
    if (!currentReview || !expertScore || !expertFeedback || !agreesWithAI) {
      toast({
        title: 'Incomplete Review',
        description: 'Please fill in all required fields',
        variant: 'destructive',
      });
      return;
    }

    if (agreesWithAI === 'no' && !disagreementReason) {
      toast({
        title: 'Missing Reason',
        description: 'Please explain why you disagree with AI evaluation',
        variant: 'destructive',
      });
      return;
    }

    setLoading(true);
    try {
      const { error } = await supabase.functions.invoke('submit-expert-review', {
        body: {
          review_id: currentReview.id,
          expert_score: parseFloat(expertScore),
          expert_feedback: expertFeedback,
          agrees_with_ai: agreesWithAI === 'yes',
          disagreement_reason: agreesWithAI === 'no' ? disagreementReason : null,
        },
      });

      if (error) throw error;

      toast({
        title: 'Review Submitted',
        description: 'Your expert review has been recorded successfully',
      });

      setCurrentReview(null);
      fetchReviews();
    } catch (error) {
      console.error('Error submitting review:', error);
      toast({
        title: 'Error',
        description: 'Failed to submit review',
        variant: 'destructive',
      });
    } finally {
      setLoading(false);
    }
  };

  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case 'urgent': return 'destructive';
      case 'high': return 'default';
      case 'normal': return 'secondary';
      default: return 'outline';
    }
  };

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <CheckCircle className="h-6 w-6" />
            Expert Review Dashboard
          </CardTitle>
          <CardDescription>
            Review AI evaluations to improve accuracy and calibrate confidence scores
          </CardDescription>
        </CardHeader>
      </Card>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {/* Review Queue */}
        <Card className="md:col-span-1">
          <CardHeader>
            <CardTitle className="text-lg">Review Queue</CardTitle>
            <CardDescription>{reviews.length} pending reviews</CardDescription>
          </CardHeader>
          <CardContent className="space-y-2 max-h-[600px] overflow-y-auto">
            {reviews.map((review) => (
              <Card 
                key={review.id} 
                className={`p-3 cursor-pointer transition-colors ${
                  currentReview?.id === review.id ? 'border-primary bg-accent' : ''
                }`}
                onClick={() => handleSelectReview(review)}
              >
                <div className="space-y-2">
                  <div className="flex justify-between items-start gap-2">
                    <Badge variant={getPriorityColor(review.priority)} className="text-xs">
                      {review.priority}
                    </Badge>
                    <Badge variant="outline" className="text-xs">
                      {review.subject}
                    </Badge>
                  </div>
                  <p className="text-sm font-medium line-clamp-2">
                    {review.question_text}
                  </p>
                  <div className="flex items-center gap-2 text-xs text-muted-foreground">
                    <Clock className="h-3 w-3" />
                    {review.sample_reason}
                  </div>
                  {review.ai_confidence && (
                    <div className="text-xs">
                      AI Confidence: <strong>{review.ai_confidence}%</strong>
                    </div>
                  )}
                </div>
              </Card>
            ))}
          </CardContent>
        </Card>

        {/* Review Form */}
        <Card className="md:col-span-2">
          <CardHeader>
            <CardTitle className="text-lg">
              {currentReview ? 'Expert Review Form' : 'Select a Review'}
            </CardTitle>
          </CardHeader>
          <CardContent>
            {currentReview ? (
              <div className="space-y-6">
                <div>
                  <Label className="text-sm font-semibold">Question</Label>
                  <p className="mt-2 text-sm bg-muted p-4 rounded-md">
                    {currentReview.question_text}
                  </p>
                </div>

                <div>
                  <Label className="text-sm font-semibold">Student Answer</Label>
                  <p className="mt-2 text-sm bg-muted p-4 rounded-md whitespace-pre-wrap">
                    {currentReview.student_answer}
                  </p>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label className="text-sm font-semibold">AI Score</Label>
                    <p className="mt-2 text-2xl font-bold">{currentReview.ai_score || 'N/A'}</p>
                  </div>
                  <div>
                    <Label className="text-sm font-semibold">AI Confidence</Label>
                    <p className="mt-2 text-2xl font-bold">{currentReview.ai_confidence}%</p>
                  </div>
                </div>

                <div>
                  <Label className="text-sm font-semibold">AI Evaluation</Label>
                  <p className="mt-2 text-sm bg-muted p-4 rounded-md whitespace-pre-wrap">
                    {currentReview.ai_evaluation}
                  </p>
                </div>

                <div className="border-t pt-6">
                  <h3 className="font-semibold mb-4">Your Expert Review</h3>
                  
                  <div className="space-y-4">
                    <div>
                      <Label htmlFor="expert-score">Your Score *</Label>
                      <Input
                        id="expert-score"
                        type="number"
                        min="0"
                        max="100"
                        value={expertScore}
                        onChange={(e) => setExpertScore(e.target.value)}
                        placeholder="Enter score (0-100)"
                      />
                    </div>

                    <div>
                      <Label htmlFor="expert-feedback">Your Feedback *</Label>
                      <Textarea
                        id="expert-feedback"
                        value={expertFeedback}
                        onChange={(e) => setExpertFeedback(e.target.value)}
                        placeholder="Provide detailed feedback on the answer quality..."
                        rows={4}
                      />
                    </div>

                    <div>
                      <Label>Do you agree with AI's evaluation? *</Label>
                      <RadioGroup value={agreesWithAI} onValueChange={setAgreesWithAI} className="mt-2">
                        <div className="flex items-center space-x-2">
                          <RadioGroupItem value="yes" id="agree-yes" />
                          <Label htmlFor="agree-yes">Yes, AI evaluation is accurate</Label>
                        </div>
                        <div className="flex items-center space-x-2">
                          <RadioGroupItem value="no" id="agree-no" />
                          <Label htmlFor="agree-no">No, AI evaluation needs improvement</Label>
                        </div>
                      </RadioGroup>
                    </div>

                    {agreesWithAI === 'no' && (
                      <div>
                        <Label htmlFor="disagreement-reason">Reason for Disagreement *</Label>
                        <Textarea
                          id="disagreement-reason"
                          value={disagreementReason}
                          onChange={(e) => setDisagreementReason(e.target.value)}
                          placeholder="Explain why you disagree with AI's evaluation..."
                          rows={3}
                        />
                      </div>
                    )}

                    <Button 
                      onClick={handleSubmitReview} 
                      disabled={loading}
                      className="w-full"
                    >
                      Submit Expert Review
                    </Button>
                  </div>
                </div>
              </div>
            ) : (
              <div className="text-center py-12 text-muted-foreground">
                <AlertCircle className="h-12 w-12 mx-auto mb-4 opacity-50" />
                <p>Select a review from the queue to begin</p>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
};