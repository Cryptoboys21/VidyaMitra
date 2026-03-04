import React, { useState } from "react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { Copy, Check, ChevronDown, ChevronRight, BookOpen, Key, Zap, Code, AlertTriangle, Shield } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import SEOHead from "@/components/shared/SEOHead";
import { Navigation } from "@/components/landing/Navigation";
import { Footer } from "@/components/shared/Footer";

const BASE_URL = `https://${import.meta.env.VITE_SUPABASE_PROJECT_ID}.supabase.co/functions/v1`;

const CodeBlock = ({ code, language = "bash" }: { code: string; language?: string }) => {
  const [copied, setCopied] = useState(false);
  const { toast } = useToast();

  const handleCopy = () => {
    navigator.clipboard.writeText(code);
    setCopied(true);
    toast({ title: "Copied to clipboard" });
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="relative group">
      <pre className="bg-muted/50 border border-border rounded-lg p-4 overflow-x-auto text-sm font-mono">
        <code>{code}</code>
      </pre>
      <Button
        size="icon"
        variant="ghost"
        className="absolute top-2 right-2 h-8 w-8 opacity-0 group-hover:opacity-100 transition-opacity"
        onClick={handleCopy}
      >
        {copied ? <Check className="h-4 w-4 text-green-500" /> : <Copy className="h-4 w-4" />}
      </Button>
    </div>
  );
};

const SchemaBlock = ({ title, schema }: { title: string; schema: string }) => {
  const [open, setOpen] = useState(false);
  return (
    <Collapsible open={open} onOpenChange={setOpen}>
      <CollapsibleTrigger className="flex items-center gap-2 text-sm font-medium text-muted-foreground hover:text-foreground transition-colors cursor-pointer">
        {open ? <ChevronDown className="h-4 w-4" /> : <ChevronRight className="h-4 w-4" />}
        {title}
      </CollapsibleTrigger>
      <CollapsibleContent className="mt-2">
        <CodeBlock code={schema} language="json" />
      </CollapsibleContent>
    </Collapsible>
  );
};

const EndpointCard = ({
  method,
  path,
  description,
  requestSchema,
  responseSchema,
  curlExample,
  jsExample,
  pythonExample,
}: {
  method: string;
  path: string;
  description: string;
  requestSchema: string;
  responseSchema: string;
  curlExample: string;
  jsExample: string;
  pythonExample: string;
}) => {
  const methodColor = method === "POST" ? "bg-primary/10 text-primary border-primary/20" : "bg-accent/10 text-accent-foreground border-accent/20";
  return (
    <Card className="border-border">
      <CardHeader>
        <div className="flex items-center gap-3">
          <Badge variant="outline" className={methodColor}>{method}</Badge>
          <code className="text-sm font-mono text-foreground">{path}</code>
        </div>
        <CardDescription className="mt-2">{description}</CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <SchemaBlock title="Request Schema" schema={requestSchema} />
        <SchemaBlock title="Response Schema" schema={responseSchema} />
        <div className="space-y-3">
          <p className="text-sm font-medium text-muted-foreground">Code Examples</p>
          <Tabs defaultValue="curl" className="w-full">
            <TabsList className="grid w-full grid-cols-3">
              <TabsTrigger value="curl">cURL</TabsTrigger>
              <TabsTrigger value="js">JavaScript</TabsTrigger>
              <TabsTrigger value="python">Python</TabsTrigger>
            </TabsList>
            <TabsContent value="curl"><CodeBlock code={curlExample} /></TabsContent>
            <TabsContent value="js"><CodeBlock code={jsExample} language="javascript" /></TabsContent>
            <TabsContent value="python"><CodeBlock code={pythonExample} language="python" /></TabsContent>
          </Tabs>
        </div>
      </CardContent>
    </Card>
  );
};

const ApiDocs = () => {
  return (
    <>
      <SEOHead
        title="API Documentation | VidyaMitra Drishti & LearningDNA"
        description="Integrate Drishti handwriting analysis and LearningDNA adaptive learning into your platform. Full API reference with code examples."
        canonical="/docs/api"
      />
      <Navigation />
      <div className="min-h-screen bg-background pt-20">
        <div className="max-w-5xl mx-auto px-4 py-12">
          {/* Header */}
          <div className="mb-12">
            <h1 className="text-4xl font-bold text-foreground mb-4">API Documentation</h1>
            <p className="text-lg text-muted-foreground max-w-3xl">
              Integrate VidyaMitra's Drishti (handwriting analysis) and LearningDNA (adaptive learning engine) 
              into your institute's platform. Analyze student notebooks, track learning patterns, and personalize teaching.
            </p>
          </div>

          <Tabs defaultValue="overview" className="w-full">
            <TabsList className="grid w-full grid-cols-6 mb-8">
              <TabsTrigger value="overview" className="flex items-center gap-1"><BookOpen className="h-3 w-3" /> Overview</TabsTrigger>
              <TabsTrigger value="auth" className="flex items-center gap-1"><Key className="h-3 w-3" /> Auth</TabsTrigger>
              <TabsTrigger value="drishti" className="flex items-center gap-1"><Zap className="h-3 w-3" /> Drishti</TabsTrigger>
              <TabsTrigger value="dna" className="flex items-center gap-1"><Code className="h-3 w-3" /> DNA</TabsTrigger>
              <TabsTrigger value="errors" className="flex items-center gap-1"><AlertTriangle className="h-3 w-3" /> Errors</TabsTrigger>
              <TabsTrigger value="limits" className="flex items-center gap-1"><Shield className="h-3 w-3" /> Limits</TabsTrigger>
            </TabsList>

            {/* Overview Tab */}
            <TabsContent value="overview" className="space-y-6">
              <Card>
                <CardHeader>
                  <CardTitle>What is Drishti?</CardTitle>
                </CardHeader>
                <CardContent className="text-muted-foreground space-y-3">
                  <p>
                    Drishti is a Socratic AI tutoring API that analyzes photographs of student handwritten work. 
                    It uses Gemini 2.5 Pro (Vision) to transcribe steps, identify the <strong>first logical or conceptual error</strong>, 
                    and return a Socratic hint — not the answer — to guide the student toward self-correction.
                  </p>
                  <ul className="list-disc list-inside space-y-1">
                    <li>Multi-page scanning (batch multiple notebook pages)</li>
                    <li>Cursive and multi-script support (English, Hindi, Marathi)</li>
                    <li>Handwriting profile adaptation (learns each student's writing quirks)</li>
                    <li>Concept tagging mapped to 127-point Learning DNA</li>
                  </ul>
                </CardContent>
              </Card>
              <Card>
                <CardHeader>
                  <CardTitle>What is LearningDNA?</CardTitle>
                </CardHeader>
                <CardContent className="text-muted-foreground space-y-3">
                  <p>
                    LearningDNA is a 127-pattern adaptive learning engine that builds a comprehensive profile of each student's 
                    cognitive, behavioral, and meta-cognitive learning patterns. It tracks error patterns, learning velocity, 
                    and mastery across subjects.
                  </p>
                  <ul className="list-disc list-inside space-y-1">
                    <li>6 pattern categories: Cognitive, Error Mastery, Behavioral, Affective, Meta-Cognitive, Performance</li>
                    <li>Top-5 dominant pattern extraction</li>
                    <li>Teaching strategy recommendations</li>
                    <li>Pattern decay for inactive skills (2% daily)</li>
                  </ul>
                </CardContent>
              </Card>
              <Card>
                <CardHeader>
                  <CardTitle>How They Work Together</CardTitle>
                </CardHeader>
                <CardContent className="text-muted-foreground">
                  <p>
                    Every Drishti scan automatically updates the student's LearningDNA. When an error is found, 
                    the error pattern, concept tag, and severity are fed into the DNA engine, which adjusts the 
                    student's cognitive and error mastery patterns. Over time, this builds a detailed learning 
                    profile that drives personalized teaching strategies.
                  </p>
                </CardContent>
              </Card>
              <Card className="border-primary/30 bg-primary/5">
                <CardHeader>
                  <CardTitle>Base URL</CardTitle>
                </CardHeader>
                <CardContent>
                  <CodeBlock code={BASE_URL} />
                </CardContent>
              </Card>
            </TabsContent>

            {/* Auth Tab */}
            <TabsContent value="auth" className="space-y-6">
              <Card>
                <CardHeader>
                  <CardTitle>API Key Authentication</CardTitle>
                  <CardDescription>All API requests require an API key sent via the X-API-Key header.</CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="space-y-2">
                    <p className="text-sm font-medium">Getting Your API Key</p>
                    <ol className="list-decimal list-inside text-muted-foreground space-y-1 text-sm">
                      <li>Contact VidyaMitra to register your institute</li>
                      <li>Access your Institute Dashboard → API Keys section</li>
                      <li>Generate a new API key (shown once — save it securely)</li>
                      <li>The key prefix is displayed for identification; the full key is hashed and cannot be recovered</li>
                    </ol>
                  </div>
                  <div className="space-y-2">
                    <p className="text-sm font-medium">Using Your API Key</p>
                    <CodeBlock code={`curl -X POST ${BASE_URL}/api-drishti-scan \\
  -H "X-API-Key: your_api_key_here" \\
  -H "Content-Type: multipart/form-data" \\
  -F "image=@notebook.jpg" \\
  -F "student_external_id=STU001"`} />
                  </div>
                  <div className="space-y-2">
                    <p className="text-sm font-medium">Student ID Mapping</p>
                    <p className="text-muted-foreground text-sm">
                      You use your own student IDs (<code className="text-xs bg-muted px-1 rounded">student_external_id</code>). 
                      On the first scan for a new student, our system automatically creates an internal mapping. 
                      All subsequent requests for that student use your ID seamlessly.
                    </p>
                  </div>
                </CardContent>
              </Card>
            </TabsContent>

            {/* Drishti Endpoints Tab */}
            <TabsContent value="drishti" className="space-y-6">
              <EndpointCard
                method="POST"
                path="/api-drishti-scan"
                description="Upload one or more images of student handwritten work for AI analysis. Returns transcription, error detection, and Socratic hints."
                requestSchema={`// Multipart form data
{
  "image": File,           // Required. Notebook photo (JPEG/PNG)
  "image1": File,          // Optional. Additional pages
  "image2": File,          // Optional. Up to 20 pages
  "student_external_id": "string",  // Required. Your student ID
  "subject": "string",     // Optional. e.g., "Mathematics"
  "topic": "string",       // Optional. e.g., "Quadratic Equations"
  "chapter": "string"      // Optional. e.g., "Chapter 4"
}`}
                responseSchema={`{
  "success": true,
  "analysis": {
    "transcription": "Step 1: x² + 5x + 6 = 0\\nStep 2: (x+2)(x+4) = 0",
    "is_correct": false,
    "error_step_index": 2,
    "error_step_text": "(x+2)(x+4) = 0",
    "correct_step_hint": "Check the factors of 6 that add up to 5",
    "socratic_hint": "What two numbers multiply to 6 AND add to 5?",
    "concept_tag": "factoring_quadratics",
    "confidence": 0.92,
    "error_severity": "medium",
    "total_steps_detected": 2,
    "subject": "Mathematics",
    "topic": "Quadratic Equations"
  },
  "scan_event_ids": ["uuid-1"],
  "student_external_id": "STU001",
  "latency_ms": 3200
}`}
                curlExample={`curl -X POST ${BASE_URL}/api-drishti-scan \\
  -H "X-API-Key: your_api_key" \\
  -F "image=@notebook_page1.jpg" \\
  -F "student_external_id=STU001" \\
  -F "subject=Mathematics" \\
  -F "topic=Quadratic Equations"`}
                jsExample={`const formData = new FormData();
formData.append('image', fileInput.files[0]);
formData.append('student_external_id', 'STU001');
formData.append('subject', 'Mathematics');

const response = await fetch(
  '${BASE_URL}/api-drishti-scan',
  {
    method: 'POST',
    headers: { 'X-API-Key': 'your_api_key' },
    body: formData,
  }
);

const result = await response.json();
console.log(result.analysis.socratic_hint);`}
                pythonExample={`import requests

url = "${BASE_URL}/api-drishti-scan"
headers = {"X-API-Key": "your_api_key"}

with open("notebook.jpg", "rb") as f:
    files = {"image": f}
    data = {
        "student_external_id": "STU001",
        "subject": "Mathematics"
    }
    response = requests.post(url, headers=headers, files=files, data=data)

result = response.json()
print(result["analysis"]["socratic_hint"])`}
              />

              <EndpointCard
                method="GET"
                path="/api-drishti-history"
                description="Retrieve scan history for a specific student. Returns paginated results with error analysis."
                requestSchema={`// Query parameters
{
  "student_external_id": "string",  // Required
  "limit": 20,                      // Optional (max 100)
  "offset": 0                       // Optional
}`}
                responseSchema={`{
  "student_external_id": "STU001",
  "total": 47,
  "limit": 20,
  "offset": 0,
  "scans": [
    {
      "id": "uuid",
      "subject": "Mathematics",
      "topic": "Quadratic Equations",
      "is_correct": false,
      "concept_tag": "factoring_quadratics",
      "confidence": 0.92,
      "socratic_hint": "What two numbers multiply to 6 AND add to 5?",
      "error_severity": "medium",
      "processing_latency_ms": 3200,
      "status": "error_found",
      "created_at": "2026-03-04T10:30:00Z"
    }
  ]
}`}
                curlExample={`curl "${BASE_URL}/api-drishti-history?student_external_id=STU001&limit=10" \\
  -H "X-API-Key: your_api_key"`}
                jsExample={`const params = new URLSearchParams({
  student_external_id: 'STU001',
  limit: '10',
});

const response = await fetch(
  \`${BASE_URL}/api-drishti-history?\${params}\`,
  { headers: { 'X-API-Key': 'your_api_key' } }
);

const history = await response.json();
console.log(\`Total scans: \${history.total}\`);`}
                pythonExample={`import requests

url = "${BASE_URL}/api-drishti-history"
headers = {"X-API-Key": "your_api_key"}
params = {"student_external_id": "STU001", "limit": 10}

response = requests.get(url, headers=headers, params=params)
history = response.json()
print(f"Total scans: {history['total']}")`}
              />
            </TabsContent>

            {/* DNA Endpoints Tab */}
            <TabsContent value="dna" className="space-y-6">
              <EndpointCard
                method="POST"
                path="/api-learning-dna"
                description="Access the 127-pattern Learning DNA engine. Supports multiple actions: get_dna, get_top_5, get_context, update, get_stats."
                requestSchema={`{
  "action": "get_dna" | "get_top_5" | "get_context" | "update" | "get_stats",
  "student_external_id": "string",  // Required

  // Only for "update" action:
  "event": {
    "event_type": "error_pattern" | "mastery_achieved" | "study_session" | ...,
    "event_source": "drishti_scan" | "practice_test" | "custom",
    "subject": "string",
    "topic": "string",
    "event_data": { ... }  // Action-specific data
  }
}`}
                responseSchema={`// get_dna response
{
  "dna": {
    "cognitive_patterns": { "pattern_name": 0.75, ... },
    "error_mastery_patterns": { ... },
    "behavioral_patterns": { ... },
    "affective_patterns": { ... },
    "meta_cognitive_patterns": { ... },
    "performance_patterns": { ... }
  },
  "top_5_patterns": [
    { "pattern_name": "visual_learner", "confidence": 0.89, "category": "cognitive" },
    ...
  ],
  "total_events": 156,
  "last_updated": "2026-03-04T10:30:00Z"
}

// get_top_5 response
{
  "top_5": [
    { "pattern_name": "visual_learner", "confidence": 0.89, "category": "cognitive" },
    { "pattern_name": "sign_error_prone", "confidence": 0.82, "category": "error_mastery" },
    ...
  ]
}

// get_context response
{
  "context": "Student is a visual learner (89%) with recurring sign errors...",
  "teaching_strategies": ["Use diagrams", "Highlight sign changes in color"]
}`}
                curlExample={`# Get student's full DNA profile
curl -X POST ${BASE_URL}/api-learning-dna \\
  -H "X-API-Key: your_api_key" \\
  -H "Content-Type: application/json" \\
  -d '{"action": "get_dna", "student_external_id": "STU001"}'

# Get top 5 dominant patterns
curl -X POST ${BASE_URL}/api-learning-dna \\
  -H "X-API-Key: your_api_key" \\
  -H "Content-Type: application/json" \\
  -d '{"action": "get_top_5", "student_external_id": "STU001"}'

# Update DNA with a custom event
curl -X POST ${BASE_URL}/api-learning-dna \\
  -H "X-API-Key: your_api_key" \\
  -H "Content-Type: application/json" \\
  -d '{
    "action": "update",
    "student_external_id": "STU001",
    "event": {
      "event_type": "mastery_achieved",
      "event_source": "custom",
      "subject": "Mathematics",
      "topic": "Quadratic Equations",
      "event_data": { "score": 95 }
    }
  }'`}
                jsExample={`// Get student DNA
const response = await fetch(
  '${BASE_URL}/api-learning-dna',
  {
    method: 'POST',
    headers: {
      'X-API-Key': 'your_api_key',
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      action: 'get_top_5',
      student_external_id: 'STU001',
    }),
  }
);

const { top_5 } = await response.json();
console.log('Dominant pattern:', top_5[0].pattern_name);`}
                pythonExample={`import requests

url = "${BASE_URL}/api-learning-dna"
headers = {
    "X-API-Key": "your_api_key",
    "Content-Type": "application/json"
}

# Get top 5 patterns
response = requests.post(url, headers=headers, json={
    "action": "get_top_5",
    "student_external_id": "STU001"
})

top_5 = response.json()["top_5"]
print(f"Dominant: {top_5[0]['pattern_name']} ({top_5[0]['confidence']:.0%})")`}
              />
            </TabsContent>

            {/* Errors Tab */}
            <TabsContent value="errors" className="space-y-6">
              <Card>
                <CardHeader>
                  <CardTitle>Error Codes Reference</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="overflow-x-auto">
                    <table className="w-full text-sm">
                      <thead>
                        <tr className="border-b border-border">
                          <th className="text-left py-3 px-2 font-medium text-muted-foreground">Status</th>
                          <th className="text-left py-3 px-2 font-medium text-muted-foreground">Error</th>
                          <th className="text-left py-3 px-2 font-medium text-muted-foreground">Description</th>
                        </tr>
                      </thead>
                      <tbody className="text-muted-foreground">
                        {[
                          ["400", "Bad Request", "Missing required fields or invalid input format"],
                          ["401", "Missing X-API-Key header", "No API key provided in request"],
                          ["401", "Invalid API key", "Key not found or hash doesn't match"],
                          ["403", "API key is deactivated", "Key was revoked by institute admin"],
                          ["403", "API key has expired", "Key past its expiration date"],
                          ["403", "Permission denied", "Key doesn't have access to this endpoint"],
                          ["404", "Student not found", "No mapping exists for this external student ID"],
                          ["429", "Rate limit exceeded", "Too many requests per minute for this key"],
                          ["500", "Internal server error", "Unexpected error — retry or contact support"],
                        ].map(([status, error, desc]) => (
                          <tr key={`${status}-${error}`} className="border-b border-border/50">
                            <td className="py-3 px-2">
                              <Badge variant={status === "200" ? "default" : "destructive"} className="font-mono">
                                {status}
                              </Badge>
                            </td>
                            <td className="py-3 px-2 font-mono text-xs">{error}</td>
                            <td className="py-3 px-2">{desc}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </CardContent>
              </Card>
              <Card>
                <CardHeader>
                  <CardTitle>Error Response Format</CardTitle>
                </CardHeader>
                <CardContent>
                  <CodeBlock code={`{
  "error": "Human-readable error message",
  "message": "Technical details (only on 500 errors)"
}`} />
                </CardContent>
              </Card>
            </TabsContent>

            {/* Rate Limits Tab */}
            <TabsContent value="limits" className="space-y-6">
              <Card>
                <CardHeader>
                  <CardTitle>Rate Limiting</CardTitle>
                  <CardDescription>Sliding window rate limiting per API key</CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="overflow-x-auto">
                    <table className="w-full text-sm">
                      <thead>
                        <tr className="border-b border-border">
                          <th className="text-left py-3 px-2 font-medium text-muted-foreground">Plan</th>
                          <th className="text-left py-3 px-2 font-medium text-muted-foreground">Requests/min</th>
                          <th className="text-left py-3 px-2 font-medium text-muted-foreground">Daily Scans</th>
                          <th className="text-left py-3 px-2 font-medium text-muted-foreground">Students</th>
                        </tr>
                      </thead>
                      <tbody className="text-muted-foreground">
                        <tr className="border-b border-border/50">
                          <td className="py-3 px-2"><Badge variant="secondary">Starter</Badge></td>
                          <td className="py-3 px-2">30</td>
                          <td className="py-3 px-2">500</td>
                          <td className="py-3 px-2">200</td>
                        </tr>
                        <tr className="border-b border-border/50">
                          <td className="py-3 px-2"><Badge>Professional</Badge></td>
                          <td className="py-3 px-2">60</td>
                          <td className="py-3 px-2">5,000</td>
                          <td className="py-3 px-2">2,000</td>
                        </tr>
                        <tr className="border-b border-border/50">
                          <td className="py-3 px-2"><Badge variant="outline" className="border-primary text-primary">Enterprise</Badge></td>
                          <td className="py-3 px-2">Custom</td>
                          <td className="py-3 px-2">Unlimited</td>
                          <td className="py-3 px-2">Unlimited</td>
                        </tr>
                      </tbody>
                    </table>
                  </div>
                  <div className="space-y-2">
                    <p className="text-sm font-medium">Rate Limit Headers</p>
                    <p className="text-muted-foreground text-sm">Every response includes rate limit information:</p>
                    <CodeBlock code={`X-RateLimit-Limit: 60          # Max requests per minute
X-RateLimit-Remaining: 45     # Remaining requests in window
X-RateLimit-Reset: 2026-03-04T10:31:00Z  # Window reset time`} />
                  </div>
                  <div className="space-y-2">
                    <p className="text-sm font-medium">Handling 429 Responses</p>
                    <p className="text-muted-foreground text-sm">
                      When rate limited, wait until the <code className="text-xs bg-muted px-1 rounded">X-RateLimit-Reset</code> time 
                      before retrying. Implement exponential backoff for best results.
                    </p>
                  </div>
                </CardContent>
              </Card>
              <Card>
                <CardHeader>
                  <CardTitle>Usage Metering</CardTitle>
                </CardHeader>
                <CardContent className="text-muted-foreground space-y-2">
                  <p className="text-sm">
                    All API calls are logged with endpoint, latency, and status for billing purposes. 
                    You can view your usage analytics in the Institute Dashboard → API Usage section.
                  </p>
                  <p className="text-sm">
                    <strong>Latency note:</strong> Drishti scan endpoints have a ~3-5 second latency floor 
                    due to the Gemini 2.5 Pro VLM inference. All surrounding operations are parallelized.
                  </p>
                </CardContent>
              </Card>
            </TabsContent>
          </Tabs>
        </div>
      </div>
      <Footer />
    </>
  );
};

export default ApiDocs;
