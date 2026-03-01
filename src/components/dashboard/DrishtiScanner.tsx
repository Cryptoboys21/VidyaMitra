import { useState, useRef } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Progress } from "@/components/ui/progress";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import {
  Camera, Upload, Loader2, CheckCircle2, XCircle, AlertTriangle,
  History, RotateCcw, Sparkles, Eye, TrendingUp, Layers,
} from "lucide-react";
import LiveCameraView from "./drishti/LiveCameraView";
import MultiPageStrip from "./drishti/MultiPageStrip";
import ScanResultView from "./drishti/ScanResultView";
import OfflineQueueBanner from "./drishti/OfflineQueueBanner";
import { useOfflineQueue } from "./drishti/useOfflineQueue";

interface DrishtiScannerProps {
  profile: any;
}

interface ScanResult {
  scanEventId: string;
  batchId?: string | null;
  isMultiPage?: boolean;
  pageCount?: number;
  isCorrect: boolean;
  status: string;
  errorStepIndex: number;
  errorStepText: string | null;
  errorPage?: number | null;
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

interface PageItem {
  file: File;
  preview: string;
}

export default function DrishtiScanner({ profile }: DrishtiScannerProps) {
  const [scanning, setScanning] = useState(false);
  const [scanResult, setScanResult] = useState<ScanResult | null>(null);
  const [history, setHistory] = useState<ScanHistoryItem[]>([]);
  const [historyLoading, setHistoryLoading] = useState(false);
  const [activeTab, setActiveTab] = useState("scan");

  // Camera mode
  const [showCamera, setShowCamera] = useState(false);

  // Multi-page mode
  const [multiPageMode, setMultiPageMode] = useState(false);
  const [pages, setPages] = useState<PageItem[]>([]);

  // Single page mode
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const cameraInputRef = useRef<HTMLInputElement>(null);
  const multiFileInputRef = useRef<HTMLInputElement>(null);

  // Offline queue
  const {
    isOnline,
    queuedScans,
    processingQueue,
    queueProgress,
    addToQueue,
    removeFromQueue,
    clearQueue,
    setProcessingQueue,
    setQueueProgress,
  } = useOfflineQueue();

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

  const handleTabChange = (tab: string) => {
    setActiveTab(tab);
    if (tab === "history") loadHistory();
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

    if (multiPageMode) {
      const preview = URL.createObjectURL(file);
      setPages((prev) => [...prev, { file, preview }]);
    } else {
      setImageFile(file);
      setScanResult(null);
      const reader = new FileReader();
      reader.onloadend = () => setImagePreview(reader.result as string);
      reader.readAsDataURL(file);
    }

    // Reset the input
    if (e.target) e.target.value = "";
  };

  const handleCameraCapture = (file: File, preview: string) => {
    setShowCamera(false);
    if (multiPageMode) {
      setPages((prev) => [...prev, { file, preview }]);
    } else {
      setImageFile(file);
      setImagePreview(preview);
      setScanResult(null);
    }
  };

  const handleScan = async (filesToScan?: File[]) => {
    const files = filesToScan || (multiPageMode ? pages.map((p) => p.file) : imageFile ? [imageFile] : []);

    if (files.length === 0) {
      toast.error("Please select or capture an image first");
      return;
    }

    // If offline, queue the scan
    if (!isOnline) {
      for (const file of files) {
        const preview = URL.createObjectURL(file);
        await addToQueue(file, preview);
      }
      toast.info(`${files.length} scan${files.length > 1 ? "s" : ""} queued for when you're back online`);
      resetScan();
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
      if (files.length === 1) {
        formData.append("file", files[0]);
      } else {
        files.forEach((f, i) => formData.append(`file_${i}`, f));
      }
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

  const processOfflineQueue = async () => {
    if (queuedScans.length === 0 || !isOnline) return;

    setProcessingQueue(true);
    setQueueProgress({ current: 0, total: queuedScans.length });

    for (let i = 0; i < queuedScans.length; i++) {
      setQueueProgress({ current: i + 1, total: queuedScans.length });
      try {
        await handleScan([queuedScans[i].file]);
        await removeFromQueue(queuedScans[i].id);
      } catch (err) {
        console.error("Queue processing error:", err);
      }
    }

    setProcessingQueue(false);
    toast.success("All queued scans processed!");
  };

  const resetScan = () => {
    setImageFile(null);
    setImagePreview(null);
    setScanResult(null);
    setPages([]);
    setShowCamera(false);
    if (fileInputRef.current) fileInputRef.current.value = "";
    if (cameraInputRef.current) cameraInputRef.current.value = "";
    if (multiFileInputRef.current) multiFileInputRef.current.value = "";
  };

  const handleMultiPageAddMore = (method: "camera" | "upload") => {
    if (method === "camera") {
      setShowCamera(true);
    } else {
      multiFileInputRef.current?.click();
    }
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

      {/* Offline Queue Banner */}
      <OfflineQueueBanner
        isOnline={isOnline}
        queueCount={queuedScans.length}
        processingQueue={processingQueue}
        queueProgress={queueProgress}
        onProcessQueue={processOfflineQueue}
        onClearQueue={clearQueue}
      />

      <Tabs value={activeTab} onValueChange={handleTabChange}>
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
          {/* Mode toggle */}
          {!scanResult && !showCamera && (
            <div className="flex items-center gap-3">
              <Switch
                id="multi-page"
                checked={multiPageMode}
                onCheckedChange={(checked) => {
                  setMultiPageMode(checked);
                  resetScan();
                }}
              />
              <Label htmlFor="multi-page" className="flex items-center gap-1.5 cursor-pointer">
                <Layers className="h-4 w-4" />
                Multi-page mode
              </Label>
            </div>
          )}

          {/* Live Camera View */}
          {showCamera && (
            <LiveCameraView
              onCapture={handleCameraCapture}
              onClose={() => setShowCamera(false)}
            />
          )}

          {/* Upload Section (single page) */}
          {!scanResult && !showCamera && !multiPageMode && (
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
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <Button
                      variant="outline"
                      className="h-32 flex-col gap-2 border-dashed"
                      onClick={() => setShowCamera(true)}
                    >
                      <Camera className="h-8 w-8 text-muted-foreground" />
                      <span>Live Camera</span>
                    </Button>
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
                    onClick={() => handleScan()}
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

          {/* Multi-page mode */}
          {!scanResult && !showCamera && multiPageMode && (
            <Card>
              <CardHeader>
                <CardTitle className="text-lg flex items-center gap-2">
                  <Layers className="h-5 w-5" />
                  Multi-Page Scan
                </CardTitle>
                <CardDescription>
                  Capture multiple pages of your work, then analyze them all together
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <MultiPageStrip
                  pages={pages}
                  onRemovePage={(i) => setPages((prev) => prev.filter((_, idx) => idx !== i))}
                  onAddMore={handleMultiPageAddMore}
                />

                {pages.length === 0 && (
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <Button
                      variant="outline"
                      className="h-32 flex-col gap-2 border-dashed"
                      onClick={() => setShowCamera(true)}
                    >
                      <Camera className="h-8 w-8 text-muted-foreground" />
                      <span>Live Camera</span>
                    </Button>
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
                      onClick={() => multiFileInputRef.current?.click()}
                    >
                      <Upload className="h-8 w-8 text-muted-foreground" />
                      <span>Upload Image</span>
                    </Button>
                  </div>
                )}

                <input
                  ref={multiFileInputRef}
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={handleFileSelect}
                />

                {pages.length > 0 && (
                  <Button
                    onClick={() => handleScan()}
                    disabled={scanning}
                    className="w-full"
                    size="lg"
                  >
                    {scanning ? (
                      <>
                        <Loader2 className="h-5 w-5 mr-2 animate-spin" />
                        Analyzing {pages.length} pages...
                      </>
                    ) : (
                      <>
                        <Sparkles className="h-5 w-5 mr-2" />
                        Analyze {pages.length} Page{pages.length > 1 ? "s" : ""}
                      </>
                    )}
                  </Button>
                )}

                {scanning && (
                  <div className="space-y-2">
                    <Progress value={undefined} className="animate-pulse" />
                    <p className="text-sm text-muted-foreground text-center">
                      Reading {pages.length} pages → Solving internally → Comparing steps → Generating hint...
                    </p>
                  </div>
                )}
              </CardContent>
            </Card>
          )}

          {/* Results */}
          {scanResult && (
            <ScanResultView result={scanResult} onReset={resetScan} />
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
                          {item.subject && (
                            <Badge variant="secondary" className="text-xs">
                              {item.subject}
                            </Badge>
                          )}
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
