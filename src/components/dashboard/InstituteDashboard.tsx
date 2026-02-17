import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";
import { 
  Building2, Users, GraduationCap, BookOpen, Plus, Trash2, 
  School, BarChart3, UserPlus, Mail, RefreshCw, ClipboardList
} from "lucide-react";
import { ThemeToggle } from "@/components/shared/ThemeToggle";
import LanguageSwitcher from "@/components/shared/LanguageSwitcher";
import { useNavigate } from "react-router-dom";
import { DISPLAY_SUBJECTS } from "@/lib/subjectNameMapping";

interface InstituteDashboardProps {
  profile: any;
}

interface Institute {
  id: string;
  name: string;
  institute_type: string;
  board_affiliation: string | null;
  city: string | null;
  state: string | null;
  contact_email: string;
  is_active: boolean;
}

interface Classroom {
  id: string;
  name: string;
  grade: number;
  section: string;
  academic_year: string;
  is_active: boolean;
  institute_id: string;
}

interface ClassroomTeacher {
  id: string;
  classroom_id: string;
  teacher_id: string;
  subject: string;
  is_class_teacher: boolean;
  is_active: boolean;
}

interface ClassroomStudent {
  id: string;
  classroom_id: string;
  student_id: string;
  roll_number: string | null;
  is_active: boolean;
}

interface ProfileInfo {
  id: string;
  full_name: string;
  email: string;
}

interface HomeworkAssignment {
  id: string;
  title: string;
  subject: string;
  classroom_id: string;
  created_at: string;
  due_date: string | null;
  max_marks: number;
}

interface HomeworkSubmission {
  id: string;
  homework_id: string;
  student_id: string;
  status: string;
  ai_grade: number | null;
  teacher_override_grade: number | null;
}

export function InstituteDashboard({ profile }: InstituteDashboardProps) {
  const navigate = useNavigate();
  const [institute, setInstitute] = useState<Institute | null>(null);
  const [classrooms, setClassrooms] = useState<Classroom[]>([]);
  const [teachers, setTeachers] = useState<ClassroomTeacher[]>([]);
  const [students, setStudents] = useState<ClassroomStudent[]>([]);
  const [profilesMap, setProfilesMap] = useState<Record<string, ProfileInfo>>({});
  const [homeworkAssignments, setHomeworkAssignments] = useState<HomeworkAssignment[]>([]);
  const [homeworkSubmissions, setHomeworkSubmissions] = useState<HomeworkSubmission[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState("overview");

  // Create institute state
  const [showCreateInstitute, setShowCreateInstitute] = useState(false);
  const [newInstitute, setNewInstitute] = useState({
    name: "", institute_type: "school", board_affiliation: "", 
    city: "", state: "", contact_email: profile?.email || ""
  });

  // Create classroom state
  const [showCreateClassroom, setShowCreateClassroom] = useState(false);
  const [newClassroom, setNewClassroom] = useState({
    grade: "10", section: "A", academic_year: "2025-2026"
  });

  // Invite teacher state
  const [showInviteTeacher, setShowInviteTeacher] = useState(false);
  const [inviteTeacher, setInviteTeacher] = useState({
    email: "", subject: "", classroom_id: "", is_class_teacher: false
  });

  // Add student state
  const [showAddStudent, setShowAddStudent] = useState(false);
  const [addStudent, setAddStudent] = useState({
    email: "", classroom_id: "", roll_number: ""
  });

  useEffect(() => {
    loadInstituteData();
  }, []);

  const loadInstituteData = async () => {
    try {
      setLoading(true);
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      // Load institute owned by this user
      const { data: inst, error: instError } = await supabase
        .from("institutes")
        .select("*")
        .eq("owner_user_id", user.id)
        .eq("is_active", true)
        .maybeSingle();

      if (instError) throw instError;

      if (!inst) {
        // Pre-fill institute form from signup metadata
        const meta = user.user_metadata || {};
        setNewInstitute({
          name: meta.institute_name || "",
          institute_type: meta.institute_type || "school",
          board_affiliation: meta.board_affiliation || "",
          city: meta.city || "",
          state: meta.state || "",
          contact_email: meta.contact_email || user.email || profile?.email || "",
        });
        setShowCreateInstitute(true);
        setLoading(false);
        return;
      }

      setInstitute(inst);

      // Load classrooms first
      const { data: classroomData } = await supabase
        .from("classrooms")
        .select("*")
        .eq("institute_id", inst.id)
        .eq("is_active", true)
        .order("grade")
        .order("section");

      const cls = classroomData || [];
      setClassrooms(cls);
      const classroomIds = cls.map(c => c.id);

      if (classroomIds.length === 0) {
        setTeachers([]);
        setStudents([]);
        setHomeworkAssignments([]);
        setHomeworkSubmissions([]);
        setLoading(false);
        return;
      }

      // Load teachers, students, homework in parallel
      const [teachersRes, studentsRes, homeworkRes] = await Promise.all([
        supabase.from("classroom_teachers").select("*").in("classroom_id", classroomIds).eq("is_active", true),
        supabase.from("classroom_students").select("*").in("classroom_id", classroomIds).eq("is_active", true),
        supabase.from("homework_assignments").select("id, title, subject, classroom_id, created_at, due_date, max_marks").in("classroom_id", classroomIds).order("created_at", { ascending: false }),
      ]);

      const teacherData = teachersRes.data || [];
      const studentData = studentsRes.data || [];
      const hwData = homeworkRes.data || [];

      setTeachers(teacherData);
      setStudents(studentData);
      setHomeworkAssignments(hwData);

      // Fetch profiles for all teacher and student IDs
      const allUserIds = [
        ...new Set([
          ...teacherData.map(t => t.teacher_id),
          ...studentData.map(s => s.student_id),
        ])
      ];

      if (allUserIds.length > 0) {
        const { data: profiles } = await supabase
          .from("profiles")
          .select("id, full_name, email")
          .in("id", allUserIds);

        const pMap: Record<string, ProfileInfo> = {};
        (profiles || []).forEach(p => { pMap[p.id] = p; });
        setProfilesMap(pMap);
      }

      // Fetch submissions for homework
      if (hwData.length > 0) {
        const hwIds = hwData.map(h => h.id);
        const { data: subs } = await supabase
          .from("homework_submissions")
          .select("id, homework_id, student_id, status, ai_grade, teacher_override_grade")
          .in("homework_id", hwIds);
        setHomeworkSubmissions(subs || []);
      }

    } catch (error: any) {
      console.error("Error loading institute data:", error);
      toast.error("Failed to load institute data");
    } finally {
      setLoading(false);
    }
  };

  const handleCreateInstitute = async () => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      if (!newInstitute.name || !newInstitute.contact_email) {
        toast.error("Please fill in required fields");
        return;
      }

      const { data, error } = await supabase.from("institutes").insert({
        name: newInstitute.name,
        institute_type: newInstitute.institute_type,
        board_affiliation: newInstitute.board_affiliation || null,
        city: newInstitute.city || null,
        state: newInstitute.state || null,
        contact_email: newInstitute.contact_email,
        owner_user_id: user.id,
      }).select().single();

      if (error) throw error;

      await supabase.from("institute_members").insert({
        institute_id: data.id,
        user_id: user.id,
        role: "admin",
      });

      toast.success("Institute created successfully!");
      setShowCreateInstitute(false);
      loadInstituteData();
    } catch (error: any) {
      console.error("Error creating institute:", error);
      toast.error(error.message || "Failed to create institute");
    }
  };

  const handleCreateClassroom = async () => {
    if (!institute) return;

    try {
      const name = `${newClassroom.grade}-${newClassroom.section}`;
      const { error } = await supabase.from("classrooms").insert({
        institute_id: institute.id,
        name,
        grade: parseInt(newClassroom.grade),
        section: newClassroom.section,
        academic_year: newClassroom.academic_year,
      });

      if (error) throw error;
      toast.success(`Classroom ${name} created!`);
      setShowCreateClassroom(false);
      setNewClassroom({ grade: "10", section: "A", academic_year: "2025-2026" });
      loadInstituteData();
    } catch (error: any) {
      toast.error(error.message || "Failed to create classroom");
    }
  };

  const handleInviteTeacher = async () => {
    if (!inviteTeacher.email || !inviteTeacher.subject || !inviteTeacher.classroom_id) {
      toast.error("Please fill all required fields");
      return;
    }

    try {
      const { data: result, error: fnError } = await supabase.functions.invoke("find-student-by-email", {
        body: { email: inviteTeacher.email }
      });

      if (fnError || !result?.user_id) {
        toast.error("User not found. They must create a VidyaMitra account first.");
        return;
      }

      const { error } = await supabase.from("classroom_teachers").insert({
        classroom_id: inviteTeacher.classroom_id,
        teacher_id: result.user_id,
        subject: inviteTeacher.subject,
        is_class_teacher: inviteTeacher.is_class_teacher,
      });

      if (error) {
        if (error.code === "23505") {
          toast.error("This teacher is already assigned to this subject in this classroom");
        } else {
          throw error;
        }
        return;
      }

      await supabase.from("institute_members").insert({
        institute_id: institute!.id,
        user_id: result.user_id,
        role: "teacher",
      }).then(() => {});

      toast.success("Teacher added successfully!");
      setShowInviteTeacher(false);
      setInviteTeacher({ email: "", subject: "", classroom_id: "", is_class_teacher: false });
      loadInstituteData();
    } catch (error: any) {
      toast.error(error.message || "Failed to add teacher");
    }
  };

  const handleAddStudent = async () => {
    if (!addStudent.email || !addStudent.classroom_id) {
      toast.error("Please fill all required fields");
      return;
    }

    try {
      const { data: result, error: fnError } = await supabase.functions.invoke("find-student-by-email", {
        body: { email: addStudent.email }
      });

      if (fnError || !result?.user_id) {
        toast.error("Student not found. They must create a VidyaMitra account first.");
        return;
      }

      const { error } = await supabase.from("classroom_students").insert({
        classroom_id: addStudent.classroom_id,
        student_id: result.user_id,
        roll_number: addStudent.roll_number || null,
      });

      if (error) {
        if (error.code === "23505") {
          toast.error("This student is already in this classroom");
        } else {
          throw error;
        }
        return;
      }

      await supabase.from("institute_members").insert({
        institute_id: institute!.id,
        user_id: result.user_id,
        role: "student",
      }).then(() => {});

      toast.success("Student added successfully!");
      setShowAddStudent(false);
      setAddStudent({ email: "", classroom_id: "", roll_number: "" });
      loadInstituteData();
    } catch (error: any) {
      toast.error(error.message || "Failed to add student");
    }
  };

  const handleLogout = async () => {
    await supabase.auth.signOut();
    toast.success("Logged out");
    navigate("/");
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <RefreshCw className="h-6 w-6 animate-spin text-muted-foreground" />
      </div>
    );
  }

  // Show create institute flow
  if (showCreateInstitute && !institute) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center p-4">
        <Card className="w-full max-w-lg">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Building2 className="h-6 w-6 text-primary" />
              Create Your Institute
            </CardTitle>
            <CardDescription>
              Set up your institute's digital twin on VidyaMitra
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <Label>Institute Name *</Label>
              <Input 
                placeholder="e.g., Delhi Public School, Pune"
                value={newInstitute.name}
                onChange={e => setNewInstitute({ ...newInstitute, name: e.target.value })}
              />
            </div>
            <div className="space-y-2">
              <Label>Institute Type *</Label>
              <Select value={newInstitute.institute_type} onValueChange={v => setNewInstitute({ ...newInstitute, institute_type: v })}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="school">School</SelectItem>
                  <SelectItem value="college">College</SelectItem>
                  <SelectItem value="coaching">Coaching Institute</SelectItem>
                  <SelectItem value="university">University</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>Board Affiliation</Label>
              <Select value={newInstitute.board_affiliation} onValueChange={v => setNewInstitute({ ...newInstitute, board_affiliation: v })}>
                <SelectTrigger><SelectValue placeholder="Select board" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="CBSE">CBSE</SelectItem>
                  <SelectItem value="ICSE">ICSE</SelectItem>
                  <SelectItem value="State Board">State Board</SelectItem>
                  <SelectItem value="IB">IB</SelectItem>
                  <SelectItem value="IGCSE">IGCSE</SelectItem>
                  <SelectItem value="Other">Other</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>City</Label>
                <Input 
                  placeholder="e.g., Pune"
                  value={newInstitute.city}
                  onChange={e => setNewInstitute({ ...newInstitute, city: e.target.value })}
                />
              </div>
              <div className="space-y-2">
                <Label>State</Label>
                <Input 
                  placeholder="e.g., Maharashtra"
                  value={newInstitute.state}
                  onChange={e => setNewInstitute({ ...newInstitute, state: e.target.value })}
                />
              </div>
            </div>
            <div className="space-y-2">
              <Label>Contact Email *</Label>
              <Input 
                type="email"
                placeholder="admin@school.com"
                value={newInstitute.contact_email}
                onChange={e => setNewInstitute({ ...newInstitute, contact_email: e.target.value })}
              />
            </div>
            <Button onClick={handleCreateInstitute} className="w-full">
              <Building2 className="h-4 w-4 mr-2" />
              Create Institute
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  const getClassroomTeachers = (classroomId: string) => teachers.filter(t => t.classroom_id === classroomId);
  const getClassroomStudents = (classroomId: string) => students.filter(s => s.classroom_id === classroomId);
  const getProfileName = (userId: string) => profilesMap[userId]?.full_name || "Unknown";
  const getProfileEmail = (userId: string) => profilesMap[userId]?.email || "";

  // Homework analytics helpers
  const getSubmissionsForHomework = (hwId: string) => homeworkSubmissions.filter(s => s.homework_id === hwId);
  const totalSubmissions = homeworkSubmissions.length;
  const aiGradedCount = homeworkSubmissions.filter(s => s.ai_grade !== null).length;
  const teacherReviewedCount = homeworkSubmissions.filter(s => s.teacher_override_grade !== null).length;
  const pendingCount = homeworkSubmissions.filter(s => s.status === 'submitted' && s.ai_grade === null).length;

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
        <div className="container mx-auto px-4 py-4 flex justify-between items-center">
          <div className="flex items-center gap-3">
            <Building2 className="h-6 w-6 text-primary" />
            <div>
              <h1 className="text-xl font-bold">{institute?.name}</h1>
              <p className="text-xs text-muted-foreground capitalize">{institute?.institute_type} • {institute?.board_affiliation || "No Board"}</p>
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
            <TabsTrigger value="overview"><BarChart3 className="h-4 w-4 mr-1.5" />Overview</TabsTrigger>
            <TabsTrigger value="classrooms"><School className="h-4 w-4 mr-1.5" />Classrooms</TabsTrigger>
            <TabsTrigger value="teachers"><GraduationCap className="h-4 w-4 mr-1.5" />Teachers</TabsTrigger>
            <TabsTrigger value="students"><Users className="h-4 w-4 mr-1.5" />Students</TabsTrigger>
            <TabsTrigger value="homework"><ClipboardList className="h-4 w-4 mr-1.5" />Homework</TabsTrigger>
          </TabsList>

          {/* Overview Tab */}
          <TabsContent value="overview">
            <div className="grid gap-4 md:grid-cols-4">
              <Card>
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm font-medium text-muted-foreground">Total Classrooms</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="text-3xl font-bold">{classrooms.length}</div>
                </CardContent>
              </Card>
              <Card>
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm font-medium text-muted-foreground">Total Teachers</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="text-3xl font-bold">{new Set(teachers.map(t => t.teacher_id)).size}</div>
                </CardContent>
              </Card>
              <Card>
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm font-medium text-muted-foreground">Total Students</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="text-3xl font-bold">{new Set(students.map(s => s.student_id)).size}</div>
                </CardContent>
              </Card>
              <Card>
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm font-medium text-muted-foreground">Homework Assigned</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="text-3xl font-bold">{homeworkAssignments.length}</div>
                </CardContent>
              </Card>
            </div>

            {/* Classroom summary */}
            <div className="mt-6 grid gap-4 md:grid-cols-2 lg:grid-cols-3">
              {classrooms.map(classroom => (
                <Card key={classroom.id} className="hover:shadow-md transition-shadow">
                  <CardHeader className="pb-2">
                    <CardTitle className="text-lg flex items-center justify-between">
                      <span>Class {classroom.name}</span>
                      <Badge variant="outline">Grade {classroom.grade}</Badge>
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="flex justify-between text-sm text-muted-foreground">
                      <span>{getClassroomTeachers(classroom.id).length} teachers</span>
                      <span>{getClassroomStudents(classroom.id).length} students</span>
                    </div>
                  </CardContent>
                </Card>
              ))}
              {classrooms.length === 0 && (
                <Card className="col-span-full p-8 text-center">
                  <School className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
                  <p className="text-muted-foreground">No classrooms yet. Create your first classroom to get started.</p>
                  <Button className="mt-4" onClick={() => { setActiveTab("classrooms"); setShowCreateClassroom(true); }}>
                    <Plus className="h-4 w-4 mr-2" />Create Classroom
                  </Button>
                </Card>
              )}
            </div>
          </TabsContent>

          {/* Classrooms Tab */}
          <TabsContent value="classrooms">
            <div className="flex justify-between items-center mb-4">
              <h2 className="text-lg font-semibold">Classrooms</h2>
              <Button onClick={() => setShowCreateClassroom(true)}>
                <Plus className="h-4 w-4 mr-2" />Add Classroom
              </Button>
            </div>
            <div className="rounded-md border">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Classroom</TableHead>
                    <TableHead>Grade</TableHead>
                    <TableHead>Section</TableHead>
                    <TableHead>Academic Year</TableHead>
                    <TableHead>Teachers</TableHead>
                    <TableHead>Students</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {classrooms.map(classroom => (
                    <TableRow key={classroom.id}>
                      <TableCell className="font-medium">{classroom.name}</TableCell>
                      <TableCell>{classroom.grade}</TableCell>
                      <TableCell>{classroom.section}</TableCell>
                      <TableCell>{classroom.academic_year}</TableCell>
                      <TableCell>{getClassroomTeachers(classroom.id).length}</TableCell>
                      <TableCell>{getClassroomStudents(classroom.id).length}</TableCell>
                    </TableRow>
                  ))}
                  {classrooms.length === 0 && (
                    <TableRow>
                      <TableCell colSpan={6} className="text-center text-muted-foreground py-8">
                        No classrooms created yet
                      </TableCell>
                    </TableRow>
                  )}
                </TableBody>
              </Table>
            </div>
          </TabsContent>

          {/* Teachers Tab */}
          <TabsContent value="teachers">
            <div className="flex justify-between items-center mb-4">
              <h2 className="text-lg font-semibold">Teachers</h2>
              <Button onClick={() => setShowInviteTeacher(true)} disabled={classrooms.length === 0}>
                <UserPlus className="h-4 w-4 mr-2" />Add Teacher
              </Button>
            </div>
            {classrooms.length === 0 ? (
              <Card className="p-8 text-center">
                <p className="text-muted-foreground">Create classrooms first, then assign teachers to them.</p>
              </Card>
            ) : (
              <div className="rounded-md border">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Name</TableHead>
                      <TableHead>Email</TableHead>
                      <TableHead>Classroom</TableHead>
                      <TableHead>Subject</TableHead>
                      <TableHead>Class Teacher</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {teachers.map(teacher => {
                      const classroom = classrooms.find(c => c.id === teacher.classroom_id);
                      return (
                        <TableRow key={teacher.id}>
                          <TableCell className="font-medium">{getProfileName(teacher.teacher_id)}</TableCell>
                          <TableCell className="text-muted-foreground text-sm">{getProfileEmail(teacher.teacher_id)}</TableCell>
                          <TableCell>{classroom?.name || "Unknown"}</TableCell>
                          <TableCell>{teacher.subject}</TableCell>
                          <TableCell>
                            {teacher.is_class_teacher ? <Badge>Class Teacher</Badge> : <span className="text-muted-foreground">No</span>}
                          </TableCell>
                        </TableRow>
                      );
                    })}
                    {teachers.length === 0 && (
                      <TableRow>
                        <TableCell colSpan={5} className="text-center text-muted-foreground py-8">
                          No teachers assigned yet
                        </TableCell>
                      </TableRow>
                    )}
                  </TableBody>
                </Table>
              </div>
            )}
          </TabsContent>

          {/* Students Tab */}
          <TabsContent value="students">
            <div className="flex justify-between items-center mb-4">
              <h2 className="text-lg font-semibold">Students</h2>
              <Button onClick={() => setShowAddStudent(true)} disabled={classrooms.length === 0}>
                <UserPlus className="h-4 w-4 mr-2" />Add Student
              </Button>
            </div>
            {classrooms.length === 0 ? (
              <Card className="p-8 text-center">
                <p className="text-muted-foreground">Create classrooms first, then enroll students.</p>
              </Card>
            ) : (
              <div className="rounded-md border">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Name</TableHead>
                      <TableHead>Email</TableHead>
                      <TableHead>Classroom</TableHead>
                      <TableHead>Roll Number</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {students.map(student => {
                      const classroom = classrooms.find(c => c.id === student.classroom_id);
                      return (
                        <TableRow key={student.id}>
                          <TableCell className="font-medium">{getProfileName(student.student_id)}</TableCell>
                          <TableCell className="text-muted-foreground text-sm">{getProfileEmail(student.student_id)}</TableCell>
                          <TableCell>{classroom?.name || "Unknown"}</TableCell>
                          <TableCell>{student.roll_number || "-"}</TableCell>
                        </TableRow>
                      );
                    })}
                    {students.length === 0 && (
                      <TableRow>
                        <TableCell colSpan={4} className="text-center text-muted-foreground py-8">
                          No students enrolled yet
                        </TableCell>
                      </TableRow>
                    )}
                  </TableBody>
                </Table>
              </div>
            )}
          </TabsContent>

          <TabsContent value="homework">
            <div className="mb-6">
              <h2 className="text-lg font-semibold mb-4">Homework Analytics — Classroom View</h2>
              
              {/* Summary Metrics */}
              <div className="grid gap-4 md:grid-cols-4 mb-6">
                <Card>
                  <CardHeader className="pb-2">
                    <CardTitle className="text-sm font-medium text-muted-foreground">Total Assignments</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="text-3xl font-bold">{homeworkAssignments.length}</div>
                  </CardContent>
                </Card>
                <Card>
                  <CardHeader className="pb-2">
                    <CardTitle className="text-sm font-medium text-muted-foreground">Total Submissions</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="text-3xl font-bold">{totalSubmissions}</div>
                  </CardContent>
                </Card>
                <Card>
                  <CardHeader className="pb-2">
                    <CardTitle className="text-sm font-medium text-muted-foreground">AI Graded</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="text-3xl font-bold text-primary">{aiGradedCount}</div>
                  </CardContent>
                </Card>
                <Card>
                  <CardHeader className="pb-2">
                    <CardTitle className="text-sm font-medium text-muted-foreground">Classrooms Falling Behind</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="text-3xl font-bold text-destructive">
                      {classrooms.filter(c => {
                        const clsStudents = getClassroomStudents(c.id);
                        const clsHw = homeworkAssignments.filter(h => h.classroom_id === c.id);
                        if (clsHw.length === 0 || clsStudents.length === 0) return false;
                        const clsSubs = homeworkSubmissions.filter(s => clsHw.some(h => h.id === s.homework_id));
                        const expectedSubs = clsHw.length * clsStudents.length;
                        const rate = expectedSubs > 0 ? (clsSubs.length / expectedSubs) * 100 : 0;
                        const graded = clsSubs.filter(s => s.ai_grade !== null);
                        const avgGrade = graded.length > 0 ? graded.reduce((a, s) => a + (s.ai_grade || 0), 0) / graded.length : 100;
                        return rate < 60 || avgGrade < 50;
                      }).length}
                    </div>
                  </CardContent>
                </Card>
              </div>

              {/* Classroom Cards */}
              <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3 mb-6">
                {classrooms.map(classroom => {
                  const clsStudents = getClassroomStudents(classroom.id);
                  const clsHw = homeworkAssignments.filter(h => h.classroom_id === classroom.id);
                  const clsSubs = homeworkSubmissions.filter(s => clsHw.some(h => h.id === s.homework_id));
                  const expectedSubs = clsHw.length * clsStudents.length;
                  const submissionRate = expectedSubs > 0 ? Math.round((clsSubs.length / expectedSubs) * 100) : 0;
                  const gradedSubs = clsSubs.filter(s => s.ai_grade !== null);
                  const avgGrade = gradedSubs.length > 0
                    ? Math.round(gradedSubs.reduce((a, s) => a + (s.ai_grade || 0), 0) / gradedSubs.length)
                    : 0;
                  const isFalling = (submissionRate < 60 || (gradedSubs.length > 0 && avgGrade < 50)) && clsHw.length > 0;
                  const statusColor = isFalling ? "border-destructive" : submissionRate >= 80 ? "border-primary/50" : "";

                  return (
                    <Card key={classroom.id} className={`${statusColor} border-2`}>
                      <CardHeader className="pb-2">
                        <div className="flex items-center justify-between">
                          <CardTitle className="text-base">Class {classroom.name}</CardTitle>
                          {isFalling && <Badge variant="destructive" className="text-xs">Falling Behind</Badge>}
                        </div>
                        <CardDescription>{clsStudents.length} students • {clsHw.length} assignments</CardDescription>
                      </CardHeader>
                      <CardContent className="space-y-2">
                        <div className="flex justify-between text-sm">
                          <span className="text-muted-foreground">Submission Rate</span>
                          <span className="font-semibold">{submissionRate}%</span>
                        </div>
                        <div className="flex justify-between text-sm">
                          <span className="text-muted-foreground">Avg Grade</span>
                          <span className="font-semibold">{gradedSubs.length > 0 ? avgGrade : "—"}</span>
                        </div>
                        <div className="flex justify-between text-sm">
                          <span className="text-muted-foreground">Submissions</span>
                          <span>{clsSubs.length}/{expectedSubs}</span>
                        </div>
                      </CardContent>
                    </Card>
                  );
                })}
              </div>

              {/* Detailed Homework Table */}
              <h3 className="text-sm font-semibold mb-3">All Assignments</h3>
              <div className="rounded-md border">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Title</TableHead>
                      <TableHead>Subject</TableHead>
                      <TableHead>Classroom</TableHead>
                      <TableHead>Max Marks</TableHead>
                      <TableHead>Submissions</TableHead>
                      <TableHead>AI Graded</TableHead>
                      <TableHead>Teacher Reviewed</TableHead>
                      <TableHead>Created</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {homeworkAssignments.map(hw => {
                      const subs = getSubmissionsForHomework(hw.id);
                      const classroom = classrooms.find(c => c.id === hw.classroom_id);
                      const aiCount = subs.filter(s => s.ai_grade !== null).length;
                      const teacherCount = subs.filter(s => s.teacher_override_grade !== null).length;
                      return (
                        <TableRow key={hw.id}>
                          <TableCell className="font-medium">{hw.title}</TableCell>
                          <TableCell>{hw.subject}</TableCell>
                          <TableCell>{classroom?.name || "Unknown"}</TableCell>
                          <TableCell>{hw.max_marks}</TableCell>
                          <TableCell>{subs.length}</TableCell>
                          <TableCell>
                            <Badge variant={aiCount === subs.length && subs.length > 0 ? "default" : "outline"}>
                              {aiCount}/{subs.length}
                            </Badge>
                          </TableCell>
                          <TableCell>
                            <Badge variant={teacherCount === subs.length && subs.length > 0 ? "default" : "outline"}>
                              {teacherCount}/{subs.length}
                            </Badge>
                          </TableCell>
                          <TableCell className="text-muted-foreground text-sm">
                            {new Date(hw.created_at).toLocaleDateString()}
                          </TableCell>
                        </TableRow>
                      );
                    })}
                    {homeworkAssignments.length === 0 && (
                      <TableRow>
                        <TableCell colSpan={8} className="text-center text-muted-foreground py-8">
                          No homework assignments yet. Teachers can create homework from their dashboard.
                        </TableCell>
                      </TableRow>
                    )}
                  </TableBody>
                </Table>
              </div>
            </div>
          </TabsContent>
        </Tabs>
      </div>

      {/* Create Classroom Dialog */}
      <Dialog open={showCreateClassroom} onOpenChange={setShowCreateClassroom}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Create Classroom</DialogTitle>
            <DialogDescription>Add a new classroom section to your institute</DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Grade *</Label>
                <Select value={newClassroom.grade} onValueChange={v => setNewClassroom({ ...newClassroom, grade: v })}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {Array.from({ length: 12 }, (_, i) => i + 1).map(g => (
                      <SelectItem key={g} value={String(g)}>Grade {g}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label>Section *</Label>
                <Select value={newClassroom.section} onValueChange={v => setNewClassroom({ ...newClassroom, section: v })}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {["A", "B", "C", "D", "E", "F"].map(s => (
                      <SelectItem key={s} value={s}>Section {s}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div className="space-y-2">
              <Label>Academic Year</Label>
              <Input value={newClassroom.academic_year} onChange={e => setNewClassroom({ ...newClassroom, academic_year: e.target.value })} />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowCreateClassroom(false)}>Cancel</Button>
            <Button onClick={handleCreateClassroom}>Create</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Invite Teacher Dialog */}
      <Dialog open={showInviteTeacher} onOpenChange={setShowInviteTeacher}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Add Teacher</DialogTitle>
            <DialogDescription>Add a teacher to a classroom by their email</DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-2">
              <Label>Teacher Email *</Label>
              <Input 
                type="email" 
                placeholder="teacher@example.com"
                value={inviteTeacher.email}
                onChange={e => setInviteTeacher({ ...inviteTeacher, email: e.target.value })}
              />
            </div>
            <div className="space-y-2">
              <Label>Classroom *</Label>
              <Select value={inviteTeacher.classroom_id} onValueChange={v => setInviteTeacher({ ...inviteTeacher, classroom_id: v })}>
                <SelectTrigger><SelectValue placeholder="Select classroom" /></SelectTrigger>
                <SelectContent>
                  {classrooms.map(c => (
                    <SelectItem key={c.id} value={c.id}>Class {c.name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>Subject *</Label>
              <Select value={inviteTeacher.subject} onValueChange={v => setInviteTeacher({ ...inviteTeacher, subject: v })}>
                <SelectTrigger><SelectValue placeholder="Select subject" /></SelectTrigger>
                <SelectContent>
                  {DISPLAY_SUBJECTS.map(s => (
                    <SelectItem key={s} value={s}>{s}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="flex items-center gap-2">
              <input 
                type="checkbox" 
                id="class-teacher"
                checked={inviteTeacher.is_class_teacher}
                onChange={e => setInviteTeacher({ ...inviteTeacher, is_class_teacher: e.target.checked })}
              />
              <Label htmlFor="class-teacher">Class Teacher</Label>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowInviteTeacher(false)}>Cancel</Button>
            <Button onClick={handleInviteTeacher}><Mail className="h-4 w-4 mr-2" />Add Teacher</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Add Student Dialog */}
      <Dialog open={showAddStudent} onOpenChange={setShowAddStudent}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Add Student</DialogTitle>
            <DialogDescription>Enroll a student in a classroom by their email</DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-2">
              <Label>Student Email *</Label>
              <Input 
                type="email" 
                placeholder="student@example.com"
                value={addStudent.email}
                onChange={e => setAddStudent({ ...addStudent, email: e.target.value })}
              />
            </div>
            <div className="space-y-2">
              <Label>Classroom *</Label>
              <Select value={addStudent.classroom_id} onValueChange={v => setAddStudent({ ...addStudent, classroom_id: v })}>
                <SelectTrigger><SelectValue placeholder="Select classroom" /></SelectTrigger>
                <SelectContent>
                  {classrooms.map(c => (
                    <SelectItem key={c.id} value={c.id}>Class {c.name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>Roll Number</Label>
              <Input 
                placeholder="e.g., 42"
                value={addStudent.roll_number}
                onChange={e => setAddStudent({ ...addStudent, roll_number: e.target.value })}
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowAddStudent(false)}>Cancel</Button>
            <Button onClick={handleAddStudent}><UserPlus className="h-4 w-4 mr-2" />Add Student</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
