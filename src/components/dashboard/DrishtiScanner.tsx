import { useState, useRef, useEffect } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Progress } from "@/components/ui/progress";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import {
  Camera, Upload, Loader2, CheckCircle2, XCircle, AlertTriangle,
  Brain, History, RotateCcw, Sparkles, Eye, Lightbulb, TrendingUp,
} from "lucide-react";

interface DrishtiScannerProps {
  profile: any;
}

interface ScanResult {
  scanEventId: string;
  isCorrect: boolean;
  status: string;
  errorStepIndex: number;
  errorStepText: string | null;
  socraticHint: string;
  conceptTag: string | null;
  mappedDNAPoint: number | null;
  mappedDNAPointName: string | null;
  subject: string | null;
  chapter: string | null;
  topic: string | null;
  totalSteps: number;
  transcription: string | null;
  confidence: number;
  processingLatencyMs: number;
}

interface ScanHistoryItem {
  id: string;
  status: string;
  subject: string | null;
  topic: string | null;
  is_correct: boolean | null;
  socratic_hint: string | null;
  concept_tag: string | null;
  confidence: number | null;
  created_at: string;
  processing_latency_ms: number | null;
}

export default function DrishtiScanner({ profile }: DrishtiScannerProps) {
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [scanning, setScanning] = useState(false);
  const [scanResult, setScanResult] = useState<ScanResult | null>(null);
  const [history, setHistory] = useState<ScanHistoryItem[]>([]);
  const [historyLoading, setHistoryLoading] = useState(false);
  const [activeTab, setActiveTab] = useState("scan");
  const fileInputRef = useRef<HTMLInputElement>(null);
  const cameraInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (activeTab === "history") loadHistory();
  }, [activeTab]);

  const loadHistory = async () => {
    setHistoryLoading(true);
    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) return;

      const response = await fetch(
        `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/drishti-history?limit=20`,
        {
          headers: {
            Authorization: `Bearer ${session.access_token}`,
            apikey: import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY,
          },
        }
      );

      if (!response.ok) throw new Error("Failed to load history");
      const data = await response.json();
      setHistory(data.scans || []);
    } catch (err) {
      console.error("History load error:", err);
    } finally {
      setHistoryLoading(false);
    }
  };

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size > 5 * 1024 * 1024) {
      toast.error("Image must be under 5MB");
      return;
    }
    if (!file.type.startsWith("image/")) {
      toast.error("Please select an image file");
      return;
    }

    setImageFile(file);
    setScanResult(null);
    const reader = new FileReader();
    reader.onloadend = () => setImagePreview(reader.result as string);
    reader.readAsDataURL(file);
  };

  const handleScan = async () => {
    if (!imageFile) {
      toast.error("Please select or capture an image first");
      return;
    }

    setScanning(true);
    setScanResult(null);

    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) {
        toast.error("Please log in to use Drishti");
        return;
      }

      const formData = new FormData();
      formData.append("file", imageFile);
      formData.append("metadata", JSON.stringify({}));

      const response = await fetch(
        `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/drishti-scan`,
        {
          method: "POST",
          headers: {
            Authorization: `Bearer ${session.access_token}`,
            apikey: import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY,
          },
          body: formData,
        }
      );

      if (response.status === 429) {
        toast.error("Rate limit exceeded. Please wait a moment and try again.");
        return;
      }
      if (response.status === 402) {
        toast.error("AI credits exhausted. Please add credits to continue.");
        return;
      }
      if (!response.ok) {
        const errData = await response.json().catch(() => ({}));
        throw new Error(errData.error || "Scan failed");
      }

      const result: ScanResult = await response.json();
      setScanResult(result);

      if (result.isCorrect) {
        toast.success("Your work is correct! Great job! 🎉");
      } else if (result.status === "unreadable") {
        toast.warning("Some parts were hard to read. Try retaking the photo.");
      } else {
        toast.info("Found something to improve. Check the hint below!");
      }
    } catch (err: any) {
      console.error("Scan error:", err);
      toast.error(err.message || "Failed to analyze your work");
    } finally {
      setScanning(false);
    }
  };

  const resetScan = () => {
    setImageFile(null);
    setImagePreview(null);
    setScanResult(null);
    if (fileInputRef.current) fileInputRef.current.value = "";
    if (cameraInputRef.current) cameraInputRef.current.value = "";
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold flex items-center gap-2">
          <Eye className="h-6 w-6 text-primary" />
          Drishti — Notebook Scanner
        </h2>
        <p className="text-muted-foreground mt-1">
          Photograph your handwritten work. Our AI will find exactly where you went wrong and guide you to fix it — without giving the answer.
        </p>
      </div>

      <Tabs value={activeTab} onValueChange={setActiveTab}>
        <TabsList>
          <TabsTrigger value="scan" className="flex items-center gap-1.5">
            <Camera className="h-4 w-4" />
            Scan
          </TabsTrigger>
          <TabsTrigger value="history" className="flex items-center gap-1.5">
            <History className="h-4 w-4" />
            History
          </TabsTrigger>
        </TabsList>

        {/* ====== SCAN TAB ====== */}
        <TabsContent value="scan" className="space-y-4 mt-4">
          {/* Upload Section */}
          {!scanResult && (
            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Upload Your Work</CardTitle>
                <CardDescription>
                  Take a clear photo of your notebook page or upload an image
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                {imagePreview ? (
                  <div className="relative">
                    <img
                      src={imagePreview}
                      alt="Preview"
                      className="w-full max-h-96 object-contain rounded-lg border border-border"
                    />
                    <Button
                      variant="outline"
                      size="sm"
                      className="absolute top-2 right-2"
                      onClick={resetScan}
                    >
                      <RotateCcw className="h-4 w-4 mr-1" /> Change
                    </Button>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <Button
                      variant="outline"
                      className="h-32 flex-col gap-2 border-dashed"
                      onClick={() => cameraInputRef.current?.click()}
                    >
                      <Camera className="h-8 w-8 text-muted-foreground" />
                      <span>Take Photo</span>
                    </Button>
                    <Button
                      variant="outline"
                      className="h-32 flex-col gap-2 border-dashed"
                      onClick={() => fileInputRef.current?.click()}
                    >
                      <Upload className="h-8 w-8 text-muted-foreground" />
                      <span>Upload Image</span>
                    </Button>
                  </div>
                )}

                <input
                  ref={cameraInputRef}
                  type="file"
                  accept="image/*"
                  capture="environment"
                  className="hidden"
                  onChange={handleFileSelect}
                />
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={handleFileSelect}
                />

                {imagePreview && (
                  <Button
                    onClick={handleScan}
                    disabled={scanning}
                    className="w-full"
                    size="lg"
                  >
                    {scanning ? (
                      <>
                        <Loader2 className="h-5 w-5 mr-2 animate-spin" />
                        Analyzing your work...
                      </>
                    ) : (
                      <>
                        <Sparkles className="h-5 w-5 mr-2" />
                        Analyze with Drishti
                      </>
                    )}
                  </Button>
                )}

                {scanning && (
                  <div className="space-y-2">
                    <Progress value={undefined} className="animate-pulse" />
                    <p className="text-sm text-muted-foreground text-center">
                      Reading handwriting → Solving internally → Comparing steps → Generating hint...
                    </p>
                  </div>
                )}
              </CardContent>
            </Card>
          )}

          {/* ====== RESULTS ====== */}
          {scanResult && (
            <div className="space-y-4">
              {/* Status Card */}
              <Card className={
                scanResult.isCorrect
                  ? "border-primary/50 bg-primary/5"
                  : scanResult.status === "unreadable"
                    ? "border-accent/50 bg-accent/5"
                    : "border-destructive/50 bg-destructive/5"
              }>
                <CardContent className="pt-6">
                  <div className="flex items-start gap-4">
                    {scanResult.isCorrect ? (
                      <CheckCircle2 className="h-10 w-10 text-green-500 shrink-0" />
                    ) : scanResult.status === "unreadable" ? (
                      <AlertTriangle className="h-10 w-10 text-yellow-500 shrink-0" />
                    ) : (
                      <XCircle className="h-10 w-10 text-destructive shrink-0" />
                    )}
                    <div className="space-y-1">
                      <h3 className="text-lg font-semibold">
                        {scanResult.isCorrect
                          ? "Excellent! Your work is correct! 🎉"
                          : scanResult.status === "unreadable"
                            ? "Some parts are hard to read"
                            : `Error found at Step ${scanResult.errorStepIndex}`}
                      </h3>
                      {scanResult.subject && (
                        <div className="flex gap-2 flex-wrap">
                          <Badge variant="secondary">{scanResult.subject}</Badge>
                          {scanResult.chapter && <Badge variant="outline">{scanResult.chapter}</Badge>}
                          {scanResult.topic && <Badge variant="outline">{scanResult.topic}</Badge>}
                        </div>
                      )}
                    </div>
                  </div>
                </CardContent>
              </Card>

              {/* Socratic Hint */}
              {scanResult.socraticHint && !scanResult.isCorrect && (
                <Card className="border-primary/30">
                  <CardHeader>
                    <CardTitle className="text-lg flex items-center gap-2">
                      <Lightbulb className="h-5 w-5 text-primary" />
                      Your Hint
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <p className="text-base leading-relaxed">{scanResult.socraticHint}</p>
                    {scanResult.errorStepText && (
                      <div className="mt-4 p-3 bg-destructive/10 rounded-lg border border-destructive/20">
                        <p className="text-sm font-medium text-destructive">Your Step {scanResult.errorStepIndex}:</p>
                        <p className="text-sm mt-1 font-mono">{scanResult.errorStepText}</p>
                      </div>
                    )}
                  </CardContent>
                </Card>
              )}

              {/* DNA & Meta Info */}
              {scanResult.mappedDNAPoint && (
                <Card>
                  <CardContent className="pt-6">
                    <div className="flex items-center gap-3">
                      <Brain className="h-5 w-5 text-primary" />
                      <div>
                        <p className="text-sm font-medium">Learning DNA Updated</p>
                        <p className="text-xs text-muted-foreground">
                          Pattern: {scanResult.mappedDNAPointName?.replace(/_/g, " ")} (#{scanResult.mappedDNAPoint})
                          {scanResult.conceptTag && ` • Error type: ${scanResult.conceptTag.replace(/_/g, " ")}`}
                        </p>
                      </div>
                      <Badge variant="outline" className="ml-auto">
                        {Math.round((scanResult.confidence || 0) * 100)}% confidence
                      </Badge>
                    </div>
                    <p className="text-xs text-muted-foreground mt-2">
                      Analyzed in {(scanResult.processingLatencyMs / 1000).toFixed(1)}s • {scanResult.totalSteps} steps detected
                    </p>
                  </CardContent>
                </Card>
              )}

              {/* Transcription */}
              {scanResult.transcription && (
                <Card>
                  <CardHeader>
                    <CardTitle className="text-sm">Transcription</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <pre className="text-sm whitespace-pre-wrap font-mono bg-muted p-3 rounded-lg">
                      {scanResult.transcription}
                    </pre>
                  </CardContent>
                </Card>
              )}

              {/* Action Buttons */}
              <div className="flex gap-3">
                <Button onClick={resetScan} className="flex-1">
                  <Camera className="h-4 w-4 mr-2" />
                  Scan Another Page
                </Button>
                {!scanResult.isCorrect && (
                  <Button variant="outline" onClick={resetScan} className="flex-1">
                    <RotateCcw className="h-4 w-4 mr-2" />
                    Fix & Re-scan
                  </Button>
                )}
              </div>
            </div>
          )}
        </TabsContent>

        {/* ====== HISTORY TAB ====== */}
        <TabsContent value="history" className="mt-4">
          <Card>
            <CardHeader>
              <CardTitle className="text-lg flex items-center gap-2">
                <TrendingUp className="h-5 w-5" />
                Scan History
              </CardTitle>
            </CardHeader>
            <CardContent>
              {historyLoading ? (
                <div className="flex justify-center py-8">
                  <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
                </div>
              ) : history.length === 0 ? (
                <p className="text-center text-muted-foreground py-8">
                  No scans yet. Upload your first notebook photo to get started!
                </p>
              ) : (
                <div className="space-y-3">
                  {history.map((item) => (
                    <div
                      key={item.id}
                      className="flex items-center gap-3 p-3 rounded-lg border border-border hover:bg-muted/50 transition-colors"
                    >
                      {item.is_correct ? (
                        <CheckCircle2 className="h-5 w-5 text-green-500 shrink-0" />
                      ) : item.status === "unreadable" ? (
                        <AlertTriangle className="h-5 w-5 text-yellow-500 shrink-0" />
                      ) : (
                        <XCircle className="h-5 w-5 text-destructive shrink-0" />
                      )}
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2">
                          {item.subject && <Badge variant="secondary" className="text-xs">{item.subject}</Badge>}
                          {item.concept_tag && (
                            <span className="text-xs text-muted-foreground">
                              {item.concept_tag.replace(/_/g, " ")}
                            </span>
                          )}
                        </div>
                        {item.socratic_hint && (
                          <p className="text-sm text-muted-foreground truncate mt-0.5">
                            {item.socratic_hint}
                          </p>
                        )}
                      </div>
                      <div className="text-xs text-muted-foreground text-right shrink-0">
                        <p>{new Date(item.created_at).toLocaleDateString()}</p>
                        {item.processing_latency_ms && (
                          <p>{(item.processing_latency_ms / 1000).toFixed(1)}s</p>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
