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

interface ParentDashboardProps {
  profile: any;
}

export default function ParentDashboard({ profile }: ParentDashboardProps) {
  const [students, setStudents] = useState<any[]>([]);
  const [selectedStudent, setSelectedStudent] = useState<any>(null);
  const [progress, setProgress] = useState<any[]>([]);
  const [questions, setQuestions] = useState<any[]>([]);
  const [studentEmail, setStudentEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [realtimeNotifications, setRealtimeNotifications] = useState<any[]>([]);

  useEffect(() => {
    loadStudents();
  }, []);

  useEffect(() => {
    if (selectedStudent) {
      loadStudentData(selectedStudent.id);
      setupRealtimeSubscription(selectedStudent.id);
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
              message: `${selectedStudent.full_name} asked a ${newQuestion.subject} question`,
              timestamp: new Date()
            },
            ...prev.slice(0, 4)
          ]);
          toast.info(`${selectedStudent.full_name} asked a new question!`);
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

    return () => {
      supabase.removeChannel(questionsChannel);
      supabase.removeChannel(hintsChannel);
      supabase.removeChannel(progressChannel);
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
      toast.error("Failed to load students");
      console.error(error);
    }
  };

  const loadStudentData = async (studentId: string) => {
    try {
      // Load progress
      const { data: progressData, error: progressError } = await supabase
        .from('student_progress')
        .select('*')
        .eq('student_id', studentId)
        .order('date', { ascending: false })
        .limit(7);

      if (progressError) throw progressError;
      setProgress(progressData || []);

      // Load recent questions with hints
      const { data: questionsData, error: questionsError } = await supabase
        .from('questions')
        .select('*')
        .eq('student_id', studentId)
        .order('created_at', { ascending: false })
        .limit(10);

      if (questionsError) throw questionsError;

      // Generate signed URLs for images
      const questionsWithSignedUrls = await Promise.all(
        (questionsData || []).map(async (q) => {
          if (q.image_url) {
            const { data: signedUrlData } = await supabase.storage
              .from('question-images')
              .createSignedUrl(q.image_url, 3600); // Valid for 1 hour
            return { ...q, image_url: signedUrlData?.signedUrl || q.image_url };
          }
          return q;
        })
      );

      setQuestions(questionsWithSignedUrls);
    } catch (error: any) {
      toast.error("Failed to load student data");
      console.error(error);
    }
  };

  const linkStudent = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
      // Find student by email (case-insensitive)
      const { data: studentProfile, error: findError } = await supabase
        .from('profiles')
        .select('*')
        .ilike('email', studentEmail.trim())
        .maybeSingle();

      if (findError) {
        console.error('Error finding student:', findError);
        throw new Error("Failed to search for student account");
      }

      if (!studentProfile) {
        throw new Error(`No account found with email: ${studentEmail.trim()}. Please check the email address or ask your child to sign up first.`);
      }

      // Check if account is a student
      if (studentProfile.role !== 'student') {
        throw new Error("This account is not a student account");
      }

      // Check if already linked
      const { data: existingLink } = await supabase
        .from('parent_students')
        .select('id')
        .eq('parent_id', profile.id)
        .eq('student_id', studentProfile.id)
        .maybeSingle();

      if (existingLink) {
        throw new Error("This student is already linked to your account");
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
        throw new Error("Failed to link student. Please try again.");
      }

      toast.success("Successfully linked! You can now monitor their progress.");
      setStudentEmail('');
      loadStudents();
    } catch (error: any) {
      toast.error(error.message || "Failed to link student");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-3xl font-bold mb-2">Welcome, {profile.full_name}!</h2>
        <p className="text-muted-foreground">Monitor your child's learning progress</p>
      </div>

      {realtimeNotifications.length > 0 && (
        <Card className="bg-primary/5 border-primary/20">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-lg">
              <Bell className="w-5 h-5" />
              Recent Activity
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

      {students.length === 0 ? (
        <Card>
          <CardHeader>
            <CardTitle>Link Your Child's Account</CardTitle>
            <CardDescription>Enter your child's email to start monitoring their progress</CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={linkStudent} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="student-email">Student Email</Label>
                <Input
                  id="student-email"
                  type="email"
                  value={studentEmail}
                  onChange={(e) => setStudentEmail(e.target.value)}
                  placeholder="student@example.com"
                  required
                />
              </div>
              <Button type="submit" disabled={loading}>
                {loading ? 'Linking...' : 'Link Student'}
              </Button>
            </form>
          </CardContent>
        </Card>
      ) : (
        <>
          <Card>
            <CardHeader>
              <CardTitle>Your Children</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-2">
                {students.map((student) => (
                  <Button
                    key={student.id}
                    variant={selectedStudent?.id === student.id ? "default" : "outline"}
                    className="w-full"
                    onClick={() => setSelectedStudent(student)}
                  >
                    {student.full_name} (Grade {student.grade})
                  </Button>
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
              
              <Card>
                <CardHeader>
                  <CardTitle>Recent Questions - {selectedStudent.full_name}</CardTitle>
                </CardHeader>
                <CardContent>
                  {questions.length === 0 ? (
                    <p className="text-muted-foreground text-center py-4">No questions asked yet</p>
                  ) : (
                    <div className="space-y-3">
                      {questions.map((question) => (
                        <div key={question.id} className="p-4 border rounded-lg">
                          <div className="flex justify-between items-start mb-2">
                            <div className="font-semibold">{question.subject}</div>
                            <Badge variant={question.hints_used >= 2 ? "destructive" : "secondary"}>
                              {question.hints_used}/3 hints
                            </Badge>
                          </div>
                          <p className="text-sm text-muted-foreground mb-2">{question.question_text}</p>
                          {question.image_url && (
                            <img 
                              src={question.image_url} 
                              alt="Question" 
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
                  <CardTitle>Weekly Progress</CardTitle>
                </CardHeader>
                <CardContent>
                  {progress.length === 0 ? (
                    <p className="text-muted-foreground text-center py-4">No progress data yet</p>
                  ) : (
                    <div className="space-y-3">
                      {progress.map((day) => (
                        <div key={day.id} className="p-4 border rounded-lg">
                          <div className="flex justify-between items-center mb-2">
                            <span className="font-medium">{new Date(day.date).toLocaleDateString()}</span>
                            <Badge variant="secondary">
                              {day.questions_asked} questions
                            </Badge>
                          </div>
                          <div className="text-sm space-y-1">
                            <div className="flex justify-between">
                              <span className="text-muted-foreground">Hints used:</span>
                              <span>{day.hints_used}</span>
                            </div>
                            <div className="flex justify-between">
                              <span className="text-muted-foreground">Time spent:</span>
                              <span>{day.time_spent_minutes}m</span>
                            </div>
                            {day.subjects && day.subjects.length > 0 && (
                              <div className="mt-2 pt-2 border-t">
                                <div className="text-xs text-muted-foreground mb-1">Subjects:</div>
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