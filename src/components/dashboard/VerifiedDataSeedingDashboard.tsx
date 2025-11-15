import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { ArrowLeft, Database, Plus, Upload } from "lucide-react";

export const VerifiedDataSeedingDashboard = () => {
  const navigate = useNavigate();
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Constitutional Facts State
  const [constFact, setConstFact] = useState({
    fact_type: "Article",
    reference_number: "",
    title: "",
    description: "",
    enacted_date: "",
    source_citation: "",
  });

  // Historical Facts State
  const [histFact, setHistFact] = useState({
    event_name: "",
    event_type: "Political",
    event_date: "",
    event_year: "",
    location: "",
    description: "",
    significance: "",
    source_citation: "",
  });

  // Case Law State
  const [caseLaw, setCaseLaw] = useState({
    case_name: "",
    case_citation: "",
    court: "Supreme Court of India",
    judgment_date: "",
    judgment_year: "",
    bench_strength: 5,
    key_issue: "",
    judgment_summary: "",
    importance_level: "high",
    source_citation: "",
  });

  // Economic Data State
  const [economicData, setEconomicData] = useState({
    data_type: "GDP",
    title: "",
    description: "",
    value: "",
    unit: "",
    year: "",
    period: "",
    source_organization: "",
    source_citation: "",
  });

  // UPSC Question State
  const [upscQuestion, setUpscQuestion] = useState({
    subject: "Polity",
    topic: "",
    question_type: "MCQ",
    question_text: "",
    correct_answer: "",
    explanation: "",
    difficulty: "medium",
    year: "",
    paper_name: "",
    question_number: "",
  });

  const handleSubmitConstitutionalFact = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);

    try {
      const { error } = await supabase.from('constitutional_facts').insert({
        ...constFact,
        verification_status: 'verified',
        verified_at: new Date().toISOString(),
      });

      if (error) throw error;

      toast.success("Constitutional fact added successfully!");
      setConstFact({
        fact_type: "Article",
        reference_number: "",
        title: "",
        description: "",
        enacted_date: "",
        source_citation: "",
      });
    } catch (error: any) {
      toast.error(`Error: ${error.message}`);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleSubmitHistoricalFact = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);

    try {
      const { error } = await supabase.from('historical_facts').insert({
        ...histFact,
        event_year: parseInt(histFact.event_year),
        verification_status: 'verified',
        verified_at: new Date().toISOString(),
      });

      if (error) throw error;

      toast.success("Historical fact added successfully!");
      setHistFact({
        event_name: "",
        event_type: "Political",
        event_date: "",
        event_year: "",
        location: "",
        description: "",
        significance: "",
        source_citation: "",
      });
    } catch (error: any) {
      toast.error(`Error: ${error.message}`);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleSubmitCaseLaw = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);

    try {
      const { error } = await supabase.from('case_law_database').insert({
        ...caseLaw,
        judgment_year: parseInt(caseLaw.judgment_year),
        bench_strength: parseInt(caseLaw.bench_strength.toString()),
        verification_status: 'verified',
        verified_at: new Date().toISOString(),
      });

      if (error) throw error;

      toast.success("Case law added successfully!");
      setCaseLaw({
        case_name: "",
        case_citation: "",
        court: "Supreme Court of India",
        judgment_date: "",
        judgment_year: "",
        bench_strength: 5,
        key_issue: "",
        judgment_summary: "",
        importance_level: "high",
        source_citation: "",
      });
    } catch (error: any) {
      toast.error(`Error: ${error.message}`);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleSubmitEconomicData = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);

    try {
      const { error } = await supabase.from('economic_data').insert({
        ...economicData,
        value: economicData.value ? parseFloat(economicData.value) : null,
        year: economicData.year ? parseInt(economicData.year) : null,
        verification_status: 'verified',
        verified_at: new Date().toISOString(),
      });

      if (error) throw error;

      toast.success("Economic data added successfully!");
      setEconomicData({
        data_type: "GDP",
        title: "",
        description: "",
        value: "",
        unit: "",
        year: "",
        period: "",
        source_organization: "",
        source_citation: "",
      });
    } catch (error: any) {
      toast.error(`Error: ${error.message}`);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleSubmitUPSCQuestion = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);

    try {
      const { error } = await supabase.from('upsc_question_bank').insert({
        subject: upscQuestion.subject,
        topic: upscQuestion.topic,
        question_type: upscQuestion.question_type,
        question_text: upscQuestion.question_text,
        correct_answer: upscQuestion.correct_answer,
        explanation: upscQuestion.explanation,
        difficulty_level: upscQuestion.difficulty,
        year: upscQuestion.year ? parseInt(upscQuestion.year) : null,
        paper_name: upscQuestion.paper_name || null,
        question_number: upscQuestion.question_number || null,
        is_pyq: !!upscQuestion.year,
        is_authentic_pyq: !!upscQuestion.year,
        verification_status: 'verified_pyq',
        verified_at: new Date().toISOString(),
        exam_type: 'UPSC',
      });

      if (error) throw error;

      toast.success("UPSC question added successfully!");
      setUpscQuestion({
        subject: "Polity",
        topic: "",
        question_type: "MCQ",
        question_text: "",
        correct_answer: "",
        explanation: "",
        difficulty: "medium",
        year: "",
        paper_name: "",
        question_number: "",
      });
    } catch (error: any) {
      toast.error(`Error: ${error.message}`);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="container mx-auto p-6 space-y-6">
      <div className="flex items-center gap-4 mb-6">
        <Button variant="ghost" onClick={() => navigate(-1)}>
          <ArrowLeft className="h-4 w-4 mr-2" />
          Back
        </Button>
        <div>
          <h1 className="text-3xl font-bold">Verified Data Seeding Dashboard</h1>
          <p className="text-muted-foreground">Add verified constitutional facts, case laws, historical events, economic data, and UPSC PYQs</p>
        </div>
      </div>

      <Tabs defaultValue="constitutional" className="w-full">
        <TabsList className="grid w-full grid-cols-5">
          <TabsTrigger value="constitutional">Constitutional Facts</TabsTrigger>
          <TabsTrigger value="historical">Historical Facts</TabsTrigger>
          <TabsTrigger value="caselaw">Case Law</TabsTrigger>
          <TabsTrigger value="economic">Economic Data</TabsTrigger>
          <TabsTrigger value="upsc">UPSC PYQs</TabsTrigger>
        </TabsList>

        <TabsContent value="constitutional">
          <Card>
            <CardHeader>
              <CardTitle>Add Constitutional Fact</CardTitle>
              <CardDescription>Add verified constitutional articles, amendments, or schedules</CardDescription>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleSubmitConstitutionalFact} className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label>Fact Type</Label>
                    <Select value={constFact.fact_type} onValueChange={(v) => setConstFact({...constFact, fact_type: v})}>
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="Article">Article</SelectItem>
                        <SelectItem value="Amendment">Amendment</SelectItem>
                        <SelectItem value="Schedule">Schedule</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-2">
                    <Label>Reference Number *</Label>
                    <Input placeholder="e.g., Article 370" value={constFact.reference_number} onChange={(e) => setConstFact({...constFact, reference_number: e.target.value})} required />
                  </div>
                </div>
                <div className="space-y-2">
                  <Label>Title *</Label>
                  <Input placeholder="e.g., Special Provisions for J&K" value={constFact.title} onChange={(e) => setConstFact({...constFact, title: e.target.value})} required />
                </div>
                <div className="space-y-2">
                  <Label>Description *</Label>
                  <Textarea placeholder="Detailed description of the constitutional provision..." value={constFact.description} onChange={(e) => setConstFact({...constFact, description: e.target.value})} required rows={4} />
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label>Enacted Date</Label>
                    <Input type="date" value={constFact.enacted_date} onChange={(e) => setConstFact({...constFact, enacted_date: e.target.value})} />
                  </div>
                  <div className="space-y-2">
                    <Label>Source Citation *</Label>
                    <Input placeholder="Constitution of India (Bare Act)" value={constFact.source_citation} onChange={(e) => setConstFact({...constFact, source_citation: e.target.value})} required />
                  </div>
                </div>
                <Button type="submit" disabled={isSubmitting}>
                  <Plus className="h-4 w-4 mr-2" />
                  {isSubmitting ? "Adding..." : "Add Constitutional Fact"}
                </Button>
              </form>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="historical">
          <Card>
            <CardHeader>
              <CardTitle>Add Historical Fact</CardTitle>
              <CardDescription>Add verified historical events with exact dates</CardDescription>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleSubmitHistoricalFact} className="space-y-4">
                <div className="space-y-2">
                  <Label>Event Name *</Label>
                  <Input placeholder="e.g., Battle of Plassey" value={histFact.event_name} onChange={(e) => setHistFact({...histFact, event_name: e.target.value})} required />
                </div>
                <div className="grid grid-cols-3 gap-4">
                  <div className="space-y-2">
                    <Label>Event Type</Label>
                    <Select value={histFact.event_type} onValueChange={(v) => setHistFact({...histFact, event_type: v})}>
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="Political">Political</SelectItem>
                        <SelectItem value="Military">Military</SelectItem>
                        <SelectItem value="Social">Social</SelectItem>
                        <SelectItem value="Cultural">Cultural</SelectItem>
                        <SelectItem value="Economic">Economic</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-2">
                    <Label>Event Date *</Label>
                    <Input type="date" value={histFact.event_date} onChange={(e) => setHistFact({...histFact, event_date: e.target.value})} required />
                  </div>
                  <div className="space-y-2">
                    <Label>Event Year *</Label>
                    <Input type="number" placeholder="1757" value={histFact.event_year} onChange={(e) => setHistFact({...histFact, event_year: e.target.value})} required />
                  </div>
                </div>
                <div className="space-y-2">
                  <Label>Location</Label>
                  <Input placeholder="e.g., Plassey, Bengal" value={histFact.location} onChange={(e) => setHistFact({...histFact, location: e.target.value})} />
                </div>
                <div className="space-y-2">
                  <Label>Description *</Label>
                  <Textarea placeholder="Detailed description of the event..." value={histFact.description} onChange={(e) => setHistFact({...histFact, description: e.target.value})} required rows={3} />
                </div>
                <div className="space-y-2">
                  <Label>Significance *</Label>
                  <Textarea placeholder="Why this event is important..." value={histFact.significance} onChange={(e) => setHistFact({...histFact, significance: e.target.value})} required rows={2} />
                </div>
                <div className="space-y-2">
                  <Label>Source Citation *</Label>
                  <Input placeholder="Old NCERT Class 12, Chapter 3" value={histFact.source_citation} onChange={(e) => setHistFact({...histFact, source_citation: e.target.value})} required />
                </div>
                <Button type="submit" disabled={isSubmitting}>
                  <Plus className="h-4 w-4 mr-2" />
                  {isSubmitting ? "Adding..." : "Add Historical Fact"}
                </Button>
              </form>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="caselaw">
          <Card>
            <CardHeader>
              <CardTitle>Add Case Law</CardTitle>
              <CardDescription>Add landmark Supreme Court / High Court judgments</CardDescription>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleSubmitCaseLaw} className="space-y-4">
                <div className="space-y-2">
                  <Label>Case Name *</Label>
                  <Input placeholder="e.g., Kesavananda Bharati v. State of Kerala" value={caseLaw.case_name} onChange={(e) => setCaseLaw({...caseLaw, case_name: e.target.value})} required />
                </div>
                <div className="grid grid-cols-3 gap-4">
                  <div className="space-y-2">
                    <Label>Case Citation *</Label>
                    <Input placeholder="AIR 1973 SC 1461" value={caseLaw.case_citation} onChange={(e) => setCaseLaw({...caseLaw, case_citation: e.target.value})} required />
                  </div>
                  <div className="space-y-2">
                    <Label>Court</Label>
                    <Select value={caseLaw.court} onValueChange={(v) => setCaseLaw({...caseLaw, court: v})}>
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="Supreme Court of India">Supreme Court of India</SelectItem>
                        <SelectItem value="Delhi High Court">Delhi High Court</SelectItem>
                        <SelectItem value="Bombay High Court">Bombay High Court</SelectItem>
                        <SelectItem value="Other">Other</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-2">
                    <Label>Judgment Year *</Label>
                    <Input type="number" placeholder="1973" value={caseLaw.judgment_year} onChange={(e) => setCaseLaw({...caseLaw, judgment_year: e.target.value})} required />
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label>Judgment Date *</Label>
                    <Input type="date" value={caseLaw.judgment_date} onChange={(e) => setCaseLaw({...caseLaw, judgment_date: e.target.value})} required />
                  </div>
                  <div className="space-y-2">
                    <Label>Bench Strength</Label>
                    <Input type="number" value={caseLaw.bench_strength} onChange={(e) => setCaseLaw({...caseLaw, bench_strength: parseInt(e.target.value)})} />
                  </div>
                </div>
                <div className="space-y-2">
                  <Label>Key Issue *</Label>
                  <Textarea placeholder="Basic Structure Doctrine" value={caseLaw.key_issue} onChange={(e) => setCaseLaw({...caseLaw, key_issue: e.target.value})} required rows={2} />
                </div>
                <div className="space-y-2">
                  <Label>Judgment Summary *</Label>
                  <Textarea placeholder="The Court held that Parliament cannot amend the Constitution to alter its basic structure..." value={caseLaw.judgment_summary} onChange={(e) => setCaseLaw({...caseLaw, judgment_summary: e.target.value})} required rows={4} />
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label>Importance Level</Label>
                    <Select value={caseLaw.importance_level} onValueChange={(v) => setCaseLaw({...caseLaw, importance_level: v})}>
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="critical">Critical</SelectItem>
                        <SelectItem value="high">High</SelectItem>
                        <SelectItem value="medium">Medium</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-2">
                    <Label>Source Citation *</Label>
                    <Input placeholder="Supreme Court official website" value={caseLaw.source_citation} onChange={(e) => setCaseLaw({...caseLaw, source_citation: e.target.value})} required />
                  </div>
                </div>
                <Button type="submit" disabled={isSubmitting}>
                  <Plus className="h-4 w-4 mr-2" />
                  {isSubmitting ? "Adding..." : "Add Case Law"}
                </Button>
              </form>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="economic">
          <Card>
            <CardHeader>
              <CardTitle>Add Economic Data</CardTitle>
              <CardDescription>Add verified economic statistics and data</CardDescription>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleSubmitEconomicData} className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label>Data Type</Label>
                    <Select value={economicData.data_type} onValueChange={(v) => setEconomicData({...economicData, data_type: v})}>
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="GDP">GDP</SelectItem>
                        <SelectItem value="Inflation">Inflation</SelectItem>
                        <SelectItem value="Budget">Budget</SelectItem>
                        <SelectItem value="Trade">Trade</SelectItem>
                        <SelectItem value="Employment">Employment</SelectItem>
                        <SelectItem value="Scheme">Government Scheme</SelectItem>
                        <SelectItem value="Other">Other</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-2">
                    <Label>Title *</Label>
                    <Input placeholder="Maharashtra State GDP" value={economicData.title} onChange={(e) => setEconomicData({...economicData, title: e.target.value})} required />
                  </div>
                </div>
                <div className="space-y-2">
                  <Label>Description *</Label>
                  <Textarea placeholder="Detailed description of the economic indicator..." value={economicData.description} onChange={(e) => setEconomicData({...economicData, description: e.target.value})} required rows={3} />
                </div>
                <div className="grid grid-cols-3 gap-4">
                  <div className="space-y-2">
                    <Label>Value</Label>
                    <Input type="number" step="0.01" placeholder="32.24" value={economicData.value} onChange={(e) => setEconomicData({...economicData, value: e.target.value})} />
                  </div>
                  <div className="space-y-2">
                    <Label>Unit</Label>
                    <Input placeholder="trillion INR" value={economicData.unit} onChange={(e) => setEconomicData({...economicData, unit: e.target.value})} />
                  </div>
                  <div className="space-y-2">
                    <Label>Year</Label>
                    <Input type="number" placeholder="2024" value={economicData.year} onChange={(e) => setEconomicData({...economicData, year: e.target.value})} />
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label>Period</Label>
                    <Input placeholder="FY 2023-24" value={economicData.period} onChange={(e) => setEconomicData({...economicData, period: e.target.value})} />
                  </div>
                  <div className="space-y-2">
                    <Label>Source Organization *</Label>
                    <Input placeholder="RBI / Ministry of Finance" value={economicData.source_organization} onChange={(e) => setEconomicData({...economicData, source_organization: e.target.value})} required />
                  </div>
                </div>
                <div className="space-y-2">
                  <Label>Source Citation *</Label>
                  <Input placeholder="RBI Annual Report 2024, Page 45" value={economicData.source_citation} onChange={(e) => setEconomicData({...economicData, source_citation: e.target.value})} required />
                </div>
                <Button type="submit" disabled={isSubmitting}>
                  <Plus className="h-4 w-4 mr-2" />
                  {isSubmitting ? "Adding..." : "Add Economic Data"}
                </Button>
              </form>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="upsc">
          <Card>
            <CardHeader>
              <CardTitle>Add UPSC PYQ</CardTitle>
              <CardDescription>Add authentic UPSC Previous Year Questions</CardDescription>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleSubmitUPSCQuestion} className="space-y-4">
                <div className="grid grid-cols-3 gap-4">
                  <div className="space-y-2">
                    <Label>Subject *</Label>
                    <Select value={upscQuestion.subject} onValueChange={(v) => setUpscQuestion({...upscQuestion, subject: v})}>
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="Polity">Polity</SelectItem>
                        <SelectItem value="History">History</SelectItem>
                        <SelectItem value="Geography">Geography</SelectItem>
                        <SelectItem value="Economy">Economy</SelectItem>
                        <SelectItem value="Environment">Environment</SelectItem>
                        <SelectItem value="Science & Tech">Science & Tech</SelectItem>
                        <SelectItem value="Current Affairs">Current Affairs</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-2">
                    <Label>Question Type</Label>
                    <Select value={upscQuestion.question_type} onValueChange={(v) => setUpscQuestion({...upscQuestion, question_type: v})}>
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="MCQ">MCQ (Prelims)</SelectItem>
                        <SelectItem value="Short Answer">Short Answer (Mains)</SelectItem>
                        <SelectItem value="Essay">Essay (Mains)</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-2">
                    <Label>Difficulty</Label>
                    <Select value={upscQuestion.difficulty} onValueChange={(v) => setUpscQuestion({...upscQuestion, difficulty: v})}>
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="easy">Easy</SelectItem>
                        <SelectItem value="medium">Medium</SelectItem>
                        <SelectItem value="hard">Hard</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>
                <div className="space-y-2">
                  <Label>Topic *</Label>
                  <Input placeholder="e.g., Fundamental Rights" value={upscQuestion.topic} onChange={(e) => setUpscQuestion({...upscQuestion, topic: e.target.value})} required />
                </div>
                <div className="space-y-2">
                  <Label>Question Text *</Label>
                  <Textarea placeholder="Enter the complete question..." value={upscQuestion.question_text} onChange={(e) => setUpscQuestion({...upscQuestion, question_text: e.target.value})} required rows={4} />
                </div>
                <div className="space-y-2">
                  <Label>Correct Answer *</Label>
                  <Textarea placeholder="For MCQ: Option letter + brief explanation. For Mains: Model answer." value={upscQuestion.correct_answer} onChange={(e) => setUpscQuestion({...upscQuestion, correct_answer: e.target.value})} required rows={3} />
                </div>
                <div className="space-y-2">
                  <Label>Explanation *</Label>
                  <Textarea placeholder="Detailed explanation of the answer..." value={upscQuestion.explanation} onChange={(e) => setUpscQuestion({...upscQuestion, explanation: e.target.value})} required rows={3} />
                </div>
                <div className="grid grid-cols-3 gap-4">
                  <div className="space-y-2">
                    <Label>Year *</Label>
                    <Input type="number" placeholder="2024" value={upscQuestion.year} onChange={(e) => setUpscQuestion({...upscQuestion, year: e.target.value})} required />
                  </div>
                  <div className="space-y-2">
                    <Label>Paper Name *</Label>
                    <Input placeholder="GS Paper 2" value={upscQuestion.paper_name} onChange={(e) => setUpscQuestion({...upscQuestion, paper_name: e.target.value})} required />
                  </div>
                  <div className="space-y-2">
                    <Label>Question Number</Label>
                    <Input placeholder="Q. 15" value={upscQuestion.question_number} onChange={(e) => setUpscQuestion({...upscQuestion, question_number: e.target.value})} />
                  </div>
                </div>
                <Button type="submit" disabled={isSubmitting}>
                  <Plus className="h-4 w-4 mr-2" />
                  {isSubmitting ? "Adding..." : "Add UPSC PYQ"}
                </Button>
              </form>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
};
