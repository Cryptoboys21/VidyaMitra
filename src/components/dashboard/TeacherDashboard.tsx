import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";
import {
  School, Users, BookOpen, Brain, BarChart3, RefreshCw,
  GraduationCap, Clock, Activity, Target, ChevronRight, FileText
} from "lucide-react";
import { ThemeToggle } from "@/components/shared/ThemeToggle";
import LanguageSwitcher from "@/components/shared/LanguageSwitcher";
import { useNavigate } from "react-router-dom";
import { TeacherHomeworkTab } from "./TeacherHomeworkTab";

interface TeacherDashboardProps {
  profile: any;
}

interface Classroom {
  id: string;
  name: string;
  grade: number;
  section: string;
  academic_year: string;
  institute_id: string;
}

interface StudentInfo {
  student_id: string;
  roll_number: string | null;
  classroom_id: string;
  email?: string;
  full_name?: string;
}

interface SessionInfo {
  id: string;
  student_id: string;
  subject: string;
  topic: string;
  started_at: string;
  completed_at: string | null;
  session_duration_minutes: number | null;
}

interface MasterySession {
  id: string;
  student_id: string;
  subject: string;
  topic: string;
  status: string;
  score: number | null;
  total_questions: number;
  correct_answers: number | null;
  completed_at: string | null;
}

export function TeacherDashboard({ profile }: TeacherDashboardProps) {
  const navigate = useNavigate();
  const [classrooms, setClassrooms] = useState<Classroom[]>([]);
  const [students, setStudents] = useState<StudentInfo[]>([]);
  const [studentProfiles, setStudentProfiles] = useState<Record<string, any>>({});
  const [sessions, setSessions] = useState<SessionInfo[]>([]);
  const [masteryTests, setMasteryTests] = useState<MasterySession[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState("classrooms");
  const [selectedClassroom, setSelectedClassroom] = useState<string | null>(null);
  const [selectedStudent, setSelectedStudent] = useState<string | null>(null);
  const [dnaData, setDnaData] = useState<any>(null);
  const [dnaLoading, setDnaLoading] = useState(false);

  useEffect(() => {
    loadTeacherData();
  }, []);

  const loadTeacherData = async () => {
    try {
      setLoading(true);
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      // Get classrooms assigned to this teacher
      const { data: assignments, error: assignErr } = await supabase
        .from("classroom_teachers")
        .select("classroom_id, subject, is_class_teacher")
        .eq("teacher_id", user.id)
        .eq("is_active", true);

      if (assignErr) throw assignErr;
      if (!assignments || assignments.length === 0) {
        setLoading(false);
        return;
      }

      const classroomIds = [...new Set(assignments.map(a => a.classroom_id))];

      // Load classrooms and students in parallel
      const [classroomRes, studentRes] = await Promise.all([
        supabase.from("classrooms").select("*").in("id", classroomIds).eq("is_active", true).order("grade").order("section"),
        supabase.from("classroom_students").select("student_id, roll_number, classroom_id").in("classroom_id", classroomIds).eq("is_active", true),
      ]);

      setClassrooms(classroomRes.data || []);
      setStudents(studentRes.data || []);

      // Load student profiles for names
      const studentIds = [...new Set((studentRes.data || []).map(s => s.student_id))];
      if (studentIds.length > 0) {
        const { data: profiles } = await supabase
          .from("profiles")
          .select("id, full_name, email")
          .in("id", studentIds);

        const profileMap: Record<string, any> = {};
        (profiles || []).forEach(p => { profileMap[p.id] = p; });
        setStudentProfiles(profileMap);

        // Load recent sessions and mastery tests
        const [sessRes, masteryRes] = await Promise.all([
          supabase.from("teaching_sessions")
            .select("id, student_id, subject, topic, started_at, completed_at, session_duration_minutes")
            .in("student_id", studentIds)
            .order("started_at", { ascending: false })
            .limit(100),
          supabase.from("mastery_test_sessions")
            .select("id, student_id, subject, topic, status, score, total_questions, correct_answers, completed_at")
            .in("student_id", studentIds)
            .order("completed_at", { ascending: false })
            .limit(100),
        ]);

        setSessions(sessRes.data || []);
        setMasteryTests(masteryRes.data || []);
      }
    } catch (error: any) {
      console.error("Error loading teacher data:", error);
      toast.error("Failed to load dashboard data");
    } finally {
      setLoading(false);
    }
  };

  const loadStudentDNA = async (studentId: string) => {
    setDnaLoading(true);
    setSelectedStudent(studentId);
    try {
      const { data, error } = await supabase
        .from("student_learning_dna")
        .select("*")
        .eq("student_id", studentId)
        .maybeSingle();

      if (error) throw error;
      setDnaData(data);
    } catch (error) {
      console.error("Error loading DNA:", error);
      setDnaData(null);
    } finally {
      setDnaLoading(false);
    }
  };

  const handleLogout = async () => {
    await supabase.auth.signOut();
    toast.success("Logged out");
    navigate("/");
  };

  const getClassroomStudents = (classroomId: string) =>
    students.filter(s => s.classroom_id === classroomId);

  const getStudentSessions = (studentId: string) =>
    sessions.filter(s => s.student_id === studentId);

  const getStudentMasteryTests = (studentId: string) =>
    masteryTests.filter(m => m.student_id === studentId);

  const formatDate = (dateStr: string | null) => {
    if (!dateStr) return "—";
    return new Date(dateStr).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });
  };

  const formatDuration = (mins: number | null) => {
    if (!mins) return "—";
    if (mins < 60) return `${mins}m`;
    return `${Math.floor(mins / 60)}h ${mins % 60}m`;
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <RefreshCw className="h-6 w-6 animate-spin text-muted-foreground" />
      </div>
    );
  }

  if (classrooms.length === 0) {
    return (
      <div className="min-h-screen bg-background">
        <header className="border-b bg-background/95 backdrop-blur">
          <div className="container mx-auto px-4 py-4 flex justify-between items-center">
            <h1 className="text-xl font-bold flex items-center gap-2">
              <GraduationCap className="h-6 w-6 text-primary" /> Teacher Dashboard
            </h1>
            <div className="flex items-center gap-2">
              <ThemeToggle />
              <LanguageSwitcher variant="minimal" />
              <Button variant="outline" size="sm" onClick={handleLogout}>Logout</Button>
            </div>
          </div>
        </header>
        <div className="container mx-auto px-4 py-16 text-center">
          <School className="h-16 w-16 text-muted-foreground mx-auto mb-4" />
          <h2 className="text-2xl font-bold mb-2">No Classrooms Assigned</h2>
          <p className="text-muted-foreground max-w-md mx-auto">
            Your institute admin hasn't assigned you to any classrooms yet.
            Please contact your institute administrator to get started.
          </p>
        </div>
      </div>
    );
  }

  // Aggregate stats
  const totalStudents = new Set(students.map(s => s.student_id)).size;
  const totalSessions = sessions.length;
  const completedMastery = masteryTests.filter(m => m.status === "completed");
  const avgMasteryScore = completedMastery.length > 0
    ? Math.round(completedMastery.reduce((sum, m) => sum + (m.score || 0), 0) / completedMastery.length)
    : 0;

  // Render top 5 DNA patterns
  const renderDNAPatterns = () => {
    if (!dnaData) return <p className="text-muted-foreground text-sm">No Learning DNA data available for this student yet.</p>;

    const topPatterns = dnaData.top_5_patterns || [];
    const categoryLabels: Record<string, string> = {
      cognitive: "Cognitive", error_mastery: "Error Mastery", behavioral: "Behavioral",
      affective: "Affective", meta_cognitive: "Meta-Cognitive", performance: "Performance"
    };

    return (
      <div className="space-y-4">
        <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
          <Card>
            <CardContent className="pt-4 text-center">
              <p className="text-xs text-muted-foreground">Total Interactions</p>
              <p className="text-2xl font-bold">{dnaData.total_interactions || 0}</p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="pt-4 text-center">
              <p className="text-xs text-muted-foreground">Engagement Score</p>
              <p className="text-2xl font-bold">{Math.round((dnaData.engagement_score || 0) * 100)}%</p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="pt-4 text-center">
              <p className="text-xs text-muted-foreground">DNA Version</p>
              <p className="text-2xl font-bold">v{dnaData.dna_version || 1}</p>
            </CardContent>
          </Card>
        </div>

        {topPatterns.length > 0 ? (
          <div>
            <h4 className="font-semibold mb-2">Top Learning Patterns</h4>
            <div className="space-y-2">
              {topPatterns.map((p: any, i: number) => (
                <div key={i} className="flex items-center justify-between p-2 rounded-md bg-muted/50">
                  <div className="flex items-center gap-2">
                    <Badge variant="outline" className="text-xs">{categoryLabels[p.category] || p.category}</Badge>
                    <span className="text-sm capitalize">{p.pattern_name?.replace(/_/g, " ")}</span>
                  </div>
                  <span className="text-sm font-medium">{Math.round(p.confidence * 100)}%</span>
                </div>
              ))}
            </div>
          </div>
        ) : (
          <p className="text-sm text-muted-foreground">Not enough data to identify patterns yet.</p>
        )}
      </div>
    );
  };

  return (
    <div className="min-h-screen bg-background">
      <header className="border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
        <div className="container mx-auto px-4 py-4 flex justify-between items-center">
          <div className="flex items-center gap-3">
            <GraduationCap className="h-6 w-6 text-primary" />
            <div>
              <h1 className="text-xl font-bold">{profile?.full_name || "Teacher"}</h1>
              <p className="text-xs text-muted-foreground">{classrooms.length} classroom{classrooms.length !== 1 ? "s" : ""} • {totalStudents} students</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <ThemeToggle />
            <LanguageSwitcher variant="minimal" />
            <Button variant="outline" size="sm" onClick={handleLogout}>Logout</Button>
          </div>
        </div>
      </header>

      <div className="container mx-auto px-4 py-6">
        <Tabs value={activeTab} onValueChange={setActiveTab}>
          <TabsList className="mb-6">
            <TabsTrigger value="classrooms"><School className="h-4 w-4 mr-1.5" />My Classrooms</TabsTrigger>
            <TabsTrigger value="homework"><FileText className="h-4 w-4 mr-1.5" />Homework</TabsTrigger>
            <TabsTrigger value="activity"><Activity className="h-4 w-4 mr-1.5" />Student Activity</TabsTrigger>
            <TabsTrigger value="dna"><Brain className="h-4 w-4 mr-1.5" />Learning DNA</TabsTrigger>
            <TabsTrigger value="mastery"><Target className="h-4 w-4 mr-1.5" />Mastery Tests</TabsTrigger>
          </TabsList>

          {/* My Classrooms Tab */}
          <TabsContent value="classrooms">
            <div className="grid gap-4 md:grid-cols-4 mb-6">
              <Card>
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm font-medium text-muted-foreground">Classrooms</CardTitle>
                </CardHeader>
                <CardContent><div className="text-3xl font-bold">{classrooms.length}</div></CardContent>
              </Card>
              <Card>
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm font-medium text-muted-foreground">Total Students</CardTitle>
                </CardHeader>
                <CardContent><div className="text-3xl font-bold">{totalStudents}</div></CardContent>
              </Card>
              <Card>
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm font-medium text-muted-foreground">Recent Sessions</CardTitle>
                </CardHeader>
                <CardContent><div className="text-3xl font-bold">{totalSessions}</div></CardContent>
              </Card>
              <Card>
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm font-medium text-muted-foreground">Avg Mastery Score</CardTitle>
                </CardHeader>
                <CardContent><div className="text-3xl font-bold">{avgMasteryScore}%</div></CardContent>
              </Card>
            </div>

            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
              {classrooms.map(classroom => {
                const clStudents = getClassroomStudents(classroom.id);
                return (
                  <Card key={classroom.id} className="hover:shadow-md transition-shadow">
                    <CardHeader>
                      <CardTitle className="flex items-center justify-between">
                        <span className="flex items-center gap-2">
                          <School className="h-5 w-5 text-primary" />
                          {classroom.name}
                        </span>
                        <Badge variant="secondary">Grade {classroom.grade}</Badge>
                      </CardTitle>
                      <CardDescription>{classroom.academic_year}</CardDescription>
                    </CardHeader>
                    <CardContent>
                      <div className="flex items-center justify-between">
                        <span className="text-sm text-muted-foreground">
                          <Users className="h-4 w-4 inline mr-1" />
                          {clStudents.length} student{clStudents.length !== 1 ? "s" : ""}
                        </span>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => {
                            setSelectedClassroom(classroom.id);
                            setActiveTab("activity");
                          }}
                        >
                          View Activity <ChevronRight className="h-4 w-4 ml-1" />
                        </Button>
                      </div>
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          </TabsContent>

          {/* Homework Tab */}
          <TabsContent value="homework">
            <TeacherHomeworkTab classrooms={classrooms} studentProfiles={studentProfiles} />
          </TabsContent>

          {/* Student Activity Tab */}
          <TabsContent value="activity">
            <div className="mb-4 flex items-center gap-3 flex-wrap">
              <span className="text-sm font-medium">Filter by classroom:</span>
              <Button
                variant={selectedClassroom === null ? "default" : "outline"}
                size="sm"
                onClick={() => setSelectedClassroom(null)}
              >
                All
              </Button>
              {classrooms.map(c => (
                <Button
                  key={c.id}
                  variant={selectedClassroom === c.id ? "default" : "outline"}
                  size="sm"
                  onClick={() => setSelectedClassroom(c.id)}
                >
                  {c.name}
                </Button>
              ))}
            </div>

            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Student Study Sessions</CardTitle>
                <CardDescription>Recent learning activity from your students</CardDescription>
              </CardHeader>
              <CardContent>
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Student</TableHead>
                      <TableHead>Subject</TableHead>
                      <TableHead>Topic</TableHead>
                      <TableHead>Date</TableHead>
                      <TableHead>Duration</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {sessions
                      .filter(s => {
                        if (!selectedClassroom) return true;
                        const clStudentIds = getClassroomStudents(selectedClassroom).map(st => st.student_id);
                        return clStudentIds.includes(s.student_id);
                      })
                      .slice(0, 25)
                      .map(s => (
                        <TableRow key={s.id}>
                          <TableCell className="font-medium">
                            {studentProfiles[s.student_id]?.full_name || "Unknown"}
                          </TableCell>
                          <TableCell>{s.subject}</TableCell>
                          <TableCell className="max-w-[200px] truncate">{s.topic}</TableCell>
                          <TableCell>{formatDate(s.started_at)}</TableCell>
                          <TableCell>{formatDuration(s.session_duration_minutes)}</TableCell>
                        </TableRow>
                      ))}
                    {sessions.length === 0 && (
                      <TableRow>
                        <TableCell colSpan={5} className="text-center text-muted-foreground py-8">
                          No student sessions yet
                        </TableCell>
                      </TableRow>
                    )}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Learning DNA Tab */}
          <TabsContent value="dna">
            <div className="grid gap-6 md:grid-cols-[300px_1fr]">
              {/* Student list */}
              <Card>
                <CardHeader>
                  <CardTitle className="text-lg">Students</CardTitle>
                  <CardDescription>Select a student to view their Learning DNA</CardDescription>
                </CardHeader>
                <CardContent className="space-y-1 max-h-[500px] overflow-y-auto">
                  {[...new Set(students.map(s => s.student_id))].map(studentId => (
                    <Button
                      key={studentId}
                      variant={selectedStudent === studentId ? "default" : "ghost"}
                      className="w-full justify-start text-sm"
                      size="sm"
                      onClick={() => loadStudentDNA(studentId)}
                    >
                      {studentProfiles[studentId]?.full_name || "Unknown Student"}
                    </Button>
                  ))}
                  {students.length === 0 && (
                    <p className="text-sm text-muted-foreground">No students enrolled</p>
                  )}
                </CardContent>
              </Card>

              {/* DNA details */}
              <Card>
                <CardHeader>
                  <CardTitle className="text-lg flex items-center gap-2">
                    <Brain className="h-5 w-5 text-primary" />
                    {selectedStudent
                      ? `${studentProfiles[selectedStudent]?.full_name || "Student"}'s Learning DNA`
                      : "Select a Student"}
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  {dnaLoading ? (
                    <div className="flex items-center justify-center py-8">
                      <RefreshCw className="h-5 w-5 animate-spin text-muted-foreground" />
                    </div>
                  ) : selectedStudent ? (
                    renderDNAPatterns()
                  ) : (
                    <p className="text-muted-foreground text-sm py-8 text-center">
                      Select a student from the list to view their Learning DNA profile.
                    </p>
                  )}
                </CardContent>
              </Card>
            </div>
          </TabsContent>

          {/* Mastery Tests Tab */}
          <TabsContent value="mastery">
            <div className="mb-4 flex items-center gap-3 flex-wrap">
              <span className="text-sm font-medium">Filter by classroom:</span>
              <Button
                variant={selectedClassroom === null ? "default" : "outline"}
                size="sm"
                onClick={() => setSelectedClassroom(null)}
              >
                All
              </Button>
              {classrooms.map(c => (
                <Button
                  key={c.id}
                  variant={selectedClassroom === c.id ? "default" : "outline"}
                  size="sm"
                  onClick={() => setSelectedClassroom(c.id)}
                >
                  {c.name}
                </Button>
              ))}
            </div>

            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Mastery Test Results</CardTitle>
                <CardDescription>Track how your students perform on mastery assessments</CardDescription>
              </CardHeader>
              <CardContent>
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Student</TableHead>
                      <TableHead>Subject</TableHead>
                      <TableHead>Topic</TableHead>
                      <TableHead>Score</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead>Date</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {masteryTests
                      .filter(m => {
                        if (!selectedClassroom) return true;
                        const clStudentIds = getClassroomStudents(selectedClassroom).map(st => st.student_id);
                        return clStudentIds.includes(m.student_id);
                      })
                      .slice(0, 30)
                      .map(m => (
                        <TableRow key={m.id}>
                          <TableCell className="font-medium">
                            {studentProfiles[m.student_id]?.full_name || "Unknown"}
                          </TableCell>
                          <TableCell>{m.subject}</TableCell>
                          <TableCell className="max-w-[200px] truncate">{m.topic}</TableCell>
                          <TableCell>
                            {m.score !== null ? (
                              <span className={m.score >= 70 ? "text-green-600 font-semibold" : "text-orange-600 font-semibold"}>
                                {Math.round(m.score)}%
                              </span>
                            ) : "—"}
                          </TableCell>
                          <TableCell>
                            <Badge variant={m.status === "completed" ? (m.score && m.score >= 70 ? "default" : "destructive") : "secondary"}>
                              {m.status === "completed" ? (m.score && m.score >= 70 ? "Passed" : "Failed") : m.status}
                            </Badge>
                          </TableCell>
                          <TableCell>{formatDate(m.completed_at)}</TableCell>
                        </TableRow>
                      ))}
                    {masteryTests.length === 0 && (
                      <TableRow>
                        <TableCell colSpan={6} className="text-center text-muted-foreground py-8">
                          No mastery tests taken yet
                        </TableCell>
                      </TableRow>
                    )}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
}
