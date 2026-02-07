import { useEffect, useState } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Bell } from "lucide-react";
import DailyReportSettings from "./DailyReportSettings";
import EmailPreferences from "./EmailPreferences";
import { BaselineGradeDisplay } from "./BaselineGradeDisplay";
import { LearningVelocityReport } from "./LearningVelocityReport";
import { GradeTrendChart } from "./GradeTrendChart";
import { ParentLearningInsights } from "./ParentLearningInsights";
import { useTranslation } from '@/hooks/useTranslation';

interface ParentDashboardProps {
  profile: any;
}

export default function ParentDashboard({ profile }: ParentDashboardProps) {
  const { t } = useTranslation();
  const [students, setStudents] = useState<any[]>([]);
  const [selectedStudent, setSelectedStudent] = useState<any>(null);
  const [progress, setProgress] = useState<any[]>([]);
  const [questions, setQuestions] = useState<any[]>([]);
  const [studentEmail, setStudentEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [realtimeNotifications, setRealtimeNotifications] = useState<any[]>([]);
  const [showLinkForm, setShowLinkForm] = useState(false);

  useEffect(() => {
    loadStudents();
  }, []);

  useEffect(() => {
    if (selectedStudent) {
      loadStudentData(selectedStudent.id);
      const cleanup = setupRealtimeSubscription(selectedStudent.id);
      return cleanup;
    }
  }, [selectedStudent]);

  const setupRealtimeSubscription = (studentId: string) => {
    // Subscribe to new questions
    const questionsChannel = supabase
      .channel(`questions-${studentId}`)
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'questions',
          filter: `student_id=eq.${studentId}`
        },
        (payload) => {
          const newQuestion = payload.new as any;
          setRealtimeNotifications(prev => [
            {
              type: 'question',
              message: t('parentDashboard.askedQuestion').replace('{name}', selectedStudent.full_name).replace('{subject}', newQuestion.subject),
              timestamp: new Date()
            },
            ...prev.slice(0, 4)
          ]);
          toast.info(t('parentDashboard.askedNewQuestion').replace('{name}', selectedStudent.full_name));
          loadStudentData(studentId);
        }
      )
      .subscribe();

    // Subscribe to hint usage
    const hintsChannel = supabase
      .channel(`hints-${studentId}`)
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'hints',
        },
        () => {
          loadStudentData(studentId);
        }
      )
      .subscribe();

    // Subscribe to progress updates
    const progressChannel = supabase
      .channel(`progress-${studentId}`)
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'student_progress',
          filter: `student_id=eq.${studentId}`
        },
        () => {
          loadStudentData(studentId);
        }
      )
      .subscribe();

    // PHASE 3: Subscribe to grade updates (real-time grade tracking)
    const gradesChannel = supabase
      .channel(`grades-${studentId}`)
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'student_grades',
          filter: `student_id=eq.${studentId}`
        },
        (payload) => {
          const grade = payload.new as any;
          if (payload.eventType === 'INSERT') {
            setRealtimeNotifications(prev => [
              {
                type: 'grade',
                message: `${selectedStudent.full_name} received a new ${grade.grade_type} grade in ${grade.subject}: ${grade.percentage}%`,
                timestamp: new Date()
              },
              ...prev.slice(0, 4)
            ]);
            toast.success(`New grade uploaded for ${selectedStudent.full_name}!`);
          }
          loadStudentData(studentId);
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(questionsChannel);
      supabase.removeChannel(hintsChannel);
      supabase.removeChannel(progressChannel);
      supabase.removeChannel(gradesChannel);
    };
  };

  const loadStudents = async () => {
    try {
      const { data: relationships, error } = await supabase
        .from('parent_students')
        .select('student:profiles!parent_students_student_id_fkey(*)')
        .eq('parent_id', profile.id);

      if (error) throw error;
      setStudents(relationships?.map(r => r.student) || []);
    } catch (error: any) {
      console.error('Error loading students:', error);
      
      if (error.message?.includes('network') || error.message?.includes('fetch')) {
        toast.error('Network error loading linked students. Please check your connection.');
      } else if (error.message?.includes('authenticated')) {
        toast.error('Session expired. Please log in again to view your children.');
      } else {
        toast.error(t('parentDashboard.failedLoadStudents'));
      }
    }
  };

  const loadStudentData = async (studentId: string) => {
    try {
      // Aggregate weekly progress from raw questions + sessions (student_progress table is unreliable)
      const sevenDaysAgo = new Date();
      sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);

      const { data: recentQuestions, error: rqError } = await supabase
        .from('questions')
        .select('created_at, hints_used, subject')
        .eq('student_id', studentId)
        .gte('created_at', sevenDaysAgo.toISOString())
        .order('created_at', { ascending: false });

      if (rqError) throw rqError;

      const { data: recentSessions } = await supabase
        .from('teaching_sessions')
        .select('created_at, last_interaction_at')
        .eq('student_id', studentId)
        .gte('created_at', sevenDaysAgo.toISOString());

      // Aggregate by date
      const dailyMap = new Map<string, { date: string; questions_asked: number; hints_used: number; time_spent_minutes: number; subjects: Map<string, { name: string; questions_asked: number }> }>();
      recentQuestions?.forEach(q => {
        const date = q.created_at.split('T')[0];
        if (!dailyMap.has(date)) {
          dailyMap.set(date, { date, questions_asked: 0, hints_used: 0, time_spent_minutes: 0, subjects: new Map() });
        }
        const day = dailyMap.get(date)!;
        day.questions_asked++;
        day.hints_used += q.hints_used || 0;
        const subj = day.subjects.get(q.subject) || { name: q.subject, questions_asked: 0 };
        subj.questions_asked++;
        day.subjects.set(q.subject, subj);
      });

      recentSessions?.forEach(s => {
        const date = s.created_at.split('T')[0];
        if (!dailyMap.has(date)) {
          dailyMap.set(date, { date, questions_asked: 0, hints_used: 0, time_spent_minutes: 0, subjects: new Map() });
        }
        const day = dailyMap.get(date)!;
        const minutes = s.last_interaction_at
          ? Math.min(Math.round((new Date(s.last_interaction_at).getTime() - new Date(s.created_at).getTime()) / 60000), 120)
          : 5;
        day.time_spent_minutes += minutes;
      });

      const progressArray = Array.from(dailyMap.values())
        .sort((a, b) => b.date.localeCompare(a.date))
        .map(day => ({
          id: day.date,
          date: day.date,
          questions_asked: day.questions_asked,
          hints_used: day.hints_used,
          time_spent_minutes: day.time_spent_minutes,
          subjects: Array.from(day.subjects.values())
        }));

      setProgress(progressArray);

      // Load recent questions with hints
      const { data: questionsData, error: questionsError } = await supabase
        .from('questions')
        .select('*')
        .eq('student_id', studentId)
        .order('created_at', { ascending: false })
        .limit(10);

      if (questionsError) throw questionsError;

      // Use public URLs for images (bucket is now public, no expiration)
      const questionsWithPublicUrls = (questionsData || []).map((q) => {
        if (q.image_url) {
          // Get public URL for the image (never expires)
          const { data: publicUrlData } = supabase.storage
            .from('question-images')
            .getPublicUrl(q.image_url);
          return { ...q, image_url: publicUrlData.publicUrl };
        }
        return q;
      });

      setQuestions(questionsWithPublicUrls);
    } catch (error: any) {
      console.error('Error loading student data:', error);
      
      if (error.message?.includes('network') || error.message?.includes('fetch')) {
        toast.error('Network error loading student progress. Please refresh the page.');
      } else if (error.message?.includes('permission')) {
        toast.error('You do not have permission to view this student\'s data.');
      } else {
        toast.error(t('parentDashboard.failedLoadData'));
      }
    }
  };

  const linkStudent = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
      // Validate email format
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      const trimmedEmail = studentEmail.trim().toLowerCase();
      
      if (!emailRegex.test(trimmedEmail)) {
        throw new Error('Please enter a valid email address.');
      }

      // Call edge function to find student (bypasses RLS securely)
      const { data: response, error: findError } = await supabase.functions.invoke(
        'find-student-by-email',
        {
          body: { email: trimmedEmail }
        }
      );

      if (findError) {
        console.error('Error finding student:', findError);
        
        if (findError.message?.includes('network')) {
          throw new Error("Network error searching for student. Please check your connection and try again.");
        } else if (findError.message?.includes('timeout')) {
          throw new Error("Search timed out. Please try again.");
        } else {
          throw new Error("Failed to search for student account. Please try again.");
        }
      }

      if (!response?.student) {
        throw new Error(response?.error || t('parentDashboard.noAccountFound').replace('{email}', trimmedEmail));
      }

      const studentProfile = response.student;

      // PREVENT SELF-LINKING: Check if parent is trying to link themselves
      if (studentProfile.id === profile.id) {
        throw new Error('You cannot link your own account as a student. Please enter your child\'s email address.');
      }

      // Check if account is a student
      if (studentProfile.role !== 'student') {
        throw new Error(t('parentDashboard.notStudentAccount'));
      }

      // Check if already linked
      const { data: existingLink } = await supabase
        .from('parent_students')
        .select('id')
        .eq('parent_id', profile.id)
        .eq('student_id', studentProfile.id)
        .maybeSingle();

      if (existingLink) {
        throw new Error(t('parentDashboard.alreadyLinked'));
      }

      // Create relationship
      const { error: linkError } = await supabase
        .from('parent_students')
        .insert({
          parent_id: profile.id,
          student_id: studentProfile.id
        });

      if (linkError) {
        console.error('Link error:', linkError);
        
        if (linkError.message?.includes('duplicate') || linkError.code === '23505') {
          throw new Error(t('parentDashboard.alreadyLinked'));
        } else if (linkError.message?.includes('network')) {
          throw new Error("Network error creating link. Please try again.");
        } else {
          throw new Error(t('parentDashboard.failedLink'));
        }
      }

      toast.success(t('parentDashboard.successLinked'));
      setStudentEmail('');
      loadStudents();
    } catch (error: any) {
      toast.error(error.message || t('parentDashboard.failedLink'));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-3xl font-bold mb-2">{t('parentDashboard.welcome').replace('{name}', profile.full_name)}</h2>
        <p className="text-muted-foreground">{t('parentDashboard.monitorDesc')}</p>
      </div>

      {realtimeNotifications.length > 0 && (
        <Card className="bg-primary/5 border-primary/20">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-lg">
              <Bell className="w-5 h-5" />
              {t('parentDashboard.recentActivity')}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-2">
              {realtimeNotifications.map((notif, idx) => (
                <div key={idx} className="text-sm flex justify-between items-center">
                  <span>{notif.message}</span>
                  <span className="text-muted-foreground text-xs">
                    {notif.timestamp.toLocaleTimeString()}
                  </span>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {students.length === 0 || showLinkForm ? (
        <Card>
          <CardHeader>
            <CardTitle>{t('parentDashboard.linkChildAccount')}</CardTitle>
            <CardDescription>{t('parentDashboard.linkChildDesc')}</CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={linkStudent} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="student-email">{t('parentDashboard.studentEmail')}</Label>
                <Input
                  id="student-email"
                  type="email"
                  value={studentEmail}
                  onChange={(e) => setStudentEmail(e.target.value)}
                  placeholder={t('parentDashboard.emailPlaceholder')}
                  required
                />
              </div>
              <div className="flex gap-2">
                <Button type="submit" disabled={loading}>
                  {loading ? t('parentDashboard.linking') : t('parentDashboard.linkStudent')}
                </Button>
                {students.length > 0 && (
                  <Button type="button" variant="outline" onClick={() => setShowLinkForm(false)}>
                    Cancel
                  </Button>
                )}
              </div>
            </form>
          </CardContent>
        </Card>
      ) : null}

      {students.length > 0 && (
        <>
          <Card>
            <CardHeader>
              <CardTitle className="flex justify-between items-center">
                <span>{t('parentDashboard.yourChildren')}</span>
                {!showLinkForm && (
                  <Button variant="outline" size="sm" onClick={() => setShowLinkForm(true)}>
                    + Add Another Child
                  </Button>
                )}
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-2">
                {students.map((student) => (
                  <div key={student.id} className="flex items-center gap-2">
                    <Button
                      variant={selectedStudent?.id === student.id ? "default" : "outline"}
                      className="flex-1"
                      onClick={() => setSelectedStudent(student)}
                    >
                      {student.full_name} ({t('parentDashboard.grade')} {student.grade})
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={async () => {
                        if (confirm(`Are you sure you want to unlink ${student.full_name}? You can link them again later.`)) {
                          try {
                            const { error } = await supabase
                              .from('parent_students')
                              .delete()
                              .eq('parent_id', profile.id)
                              .eq('student_id', student.id);
                            
                            if (error) throw error;
                            
                            toast.success(`${student.full_name} has been unlinked from your account`);
                            
                            if (selectedStudent?.id === student.id) {
                              setSelectedStudent(null);
                            }
                            
                            loadStudents();
                          } catch (error) {
                            console.error('Error unlinking student:', error);
                            toast.error('Failed to unlink student. Please try again.');
                          }
                        }
                      }}
                      className="text-destructive hover:text-destructive"
                    >
                      Unlink
                    </Button>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>

          {selectedStudent && (
            <>
              <DailyReportSettings 
                parentId={profile.id}
                studentId={selectedStudent.id}
                studentName={selectedStudent.full_name}
              />
              
              <EmailPreferences userId={profile.id} />

              <BaselineGradeDisplay 
                studentId={selectedStudent.id}
                onUpdateClick={() => {
                  toast.info(t('parentDashboard.askChildUpload'));
                }}
              />

              <GradeTrendChart 
                studentId={selectedStudent.id}
                showControls={true}
              />

              <ParentLearningInsights 
                studentId={selectedStudent.id}
                studentName={selectedStudent.full_name}
              />

              <LearningVelocityReport studentId={selectedStudent.id} />
              
              <Card>
                <CardHeader>
                  <CardTitle>{t('parentDashboard.recentQuestions')} - {selectedStudent.full_name}</CardTitle>
                </CardHeader>
                <CardContent>
                  {questions.length === 0 ? (
                    <p className="text-muted-foreground text-center py-4">{t('parentDashboard.noQuestionsYet')}</p>
                  ) : (
                    <div className="space-y-3">
                      {questions.map((question) => (
                        <div key={question.id} className="p-4 border rounded-lg">
                          <div className="flex justify-between items-start mb-2">
                            <div className="font-semibold">{question.subject}</div>
                            <Badge variant={question.hints_used >= 2 ? "destructive" : "secondary"}>
                              {question.hints_used}/3 {t('parentDashboard.hints')}
                            </Badge>
                          </div>
                          <p className="text-sm text-muted-foreground mb-2">{question.question_text}</p>
                          {question.image_url && (
                            <img 
                              src={question.image_url} 
                              alt={t('parentDashboard.questionImage')}
                              className="max-w-xs rounded border mt-2"
                            />
                          )}
                          <div className="text-xs text-muted-foreground mt-2">
                            {new Date(question.created_at).toLocaleString()}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle>{t('parentDashboard.weeklyProgress')}</CardTitle>
                </CardHeader>
                <CardContent>
                  {progress.length === 0 ? (
                    <p className="text-muted-foreground text-center py-4">{t('parentDashboard.noProgressYet')}</p>
                  ) : (
                    <div className="space-y-3">
                      {progress.map((day) => (
                        <div key={day.id} className="p-4 border rounded-lg">
                          <div className="flex justify-between items-center mb-2">
                            <span className="font-medium">{new Date(day.date).toLocaleDateString()}</span>
                            <Badge variant="secondary">
                              {day.questions_asked} {t('parentDashboard.questions')}
                            </Badge>
                          </div>
                          <div className="text-sm space-y-1">
                            <div className="flex justify-between">
                              <span className="text-muted-foreground">{t('parentDashboard.hintsUsed')}:</span>
                              <span>{day.hints_used}</span>
                            </div>
                            <div className="flex justify-between">
                              <span className="text-muted-foreground">{t('parentDashboard.timeSpent')}:</span>
                              <span>{day.time_spent_minutes}m</span>
                            </div>
                            {day.subjects && day.subjects.length > 0 && (
                              <div className="mt-2 pt-2 border-t">
                                <div className="text-xs text-muted-foreground mb-1">{t('parentDashboard.subjects')}:</div>
                                <div className="flex flex-wrap gap-1">
                                  {day.subjects.map((subj: any, idx: number) => (
                                    <Badge key={idx} variant="outline" className="text-xs">
                                      {subj.name}: {subj.questions_asked}q
                                    </Badge>
                                  ))}
                                </div>
                              </div>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </CardContent>
              </Card>
            </>
          )}
        </>
      )}
    </div>
  );
}