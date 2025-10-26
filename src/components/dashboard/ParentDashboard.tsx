import { useEffect, useState } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";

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

  useEffect(() => {
    loadStudents();
  }, []);

  useEffect(() => {
    if (selectedStudent) {
      loadStudentData(selectedStudent.id);
    }
  }, [selectedStudent]);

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

      // Load recent questions
      const { data: questionsData, error: questionsError } = await supabase
        .from('questions')
        .select('*')
        .eq('student_id', studentId)
        .order('created_at', { ascending: false })
        .limit(10);

      if (questionsError) throw questionsError;
      setQuestions(questionsData || []);
    } catch (error: any) {
      toast.error("Failed to load student data");
      console.error(error);
    }
  };

  const linkStudent = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
      // Find student by email
      const { data: studentProfile, error: findError } = await supabase
        .from('profiles')
        .select('*')
        .eq('email', studentEmail)
        .eq('role', 'student')
        .single();

      if (findError) throw new Error("Student not found");

      // Create relationship
      const { error: linkError } = await supabase
        .from('parent_students')
        .insert({
          parent_id: profile.id,
          student_id: studentProfile.id
        });

      if (linkError) throw linkError;

      toast.success("Student linked successfully!");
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
              <Card>
                <CardHeader>
                  <CardTitle>Recent Activity - {selectedStudent.full_name}</CardTitle>
                </CardHeader>
                <CardContent>
                  {questions.length === 0 ? (
                    <p className="text-muted-foreground text-center py-4">No questions asked yet</p>
                  ) : (
                    <div className="space-y-3">
                      {questions.map((question) => (
                        <div key={question.id} className="p-4 border rounded-lg">
                          <div className="font-semibold">{question.subject}</div>
                          <p className="text-sm text-muted-foreground">{question.question_text}</p>
                          <div className="text-xs text-muted-foreground mt-2">
                            Hints used: {question.hints_used}/3 • {new Date(question.created_at).toLocaleDateString()}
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
                    <div className="space-y-2">
                      {progress.map((day) => (
                        <div key={day.id} className="flex justify-between items-center p-3 border rounded">
                          <span className="font-medium">{new Date(day.date).toLocaleDateString()}</span>
                          <div className="text-sm text-muted-foreground">
                            {day.questions_asked} questions • {day.hints_used} hints • {day.time_spent_minutes}m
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