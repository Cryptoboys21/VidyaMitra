import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  CheckCircle2, XCircle, AlertTriangle, Lightbulb, Brain, Camera, RotateCcw,
} from "lucide-react";
import { useStreamingText } from "@/hooks/useStreamingText";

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

interface ScanResultViewProps {
  result: ScanResult;
  onReset: () => void;
}

export default function ScanResultView({ result, onReset }: ScanResultViewProps) {
  const { displayedText: hintText, isStreaming: isHintStreaming, skipToEnd: skipHint } = useStreamingText(
    result.socraticHint || '', true, 6, 18
  );

  return (
    <div className="space-y-4">
      {/* Status Card */}
      <Card
        className={
          result.isCorrect
            ? "border-primary/50 bg-primary/5"
            : result.status === "unreadable"
              ? "border-accent/50 bg-accent/5"
              : "border-destructive/50 bg-destructive/5"
        }
      >
        <CardContent className="pt-6">
          <div className="flex items-start gap-4">
            {result.isCorrect ? (
              <CheckCircle2 className="h-10 w-10 text-green-500 shrink-0" />
            ) : result.status === "unreadable" ? (
              <AlertTriangle className="h-10 w-10 text-yellow-500 shrink-0" />
            ) : (
              <XCircle className="h-10 w-10 text-destructive shrink-0" />
            )}
            <div className="space-y-1">
              <h3 className="text-lg font-semibold">
                {result.isCorrect
                  ? "Excellent! Your work is correct! 🎉"
                  : result.status === "unreadable"
                    ? "Some parts are hard to read"
                    : `Error found${result.errorPage ? ` on Page ${result.errorPage}` : ""} at Step ${result.errorStepIndex}`}
              </h3>
              <div className="flex gap-2 flex-wrap">
                {result.isMultiPage && (
                  <Badge variant="outline">{result.pageCount} pages</Badge>
                )}
                {result.subject && (
                  <Badge variant="secondary">{result.subject}</Badge>
                )}
                {result.chapter && (
                  <Badge variant="outline">{result.chapter}</Badge>
                )}
                {result.topic && (
                  <Badge variant="outline">{result.topic}</Badge>
                )}
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Socratic Hint with streaming animation */}
      {result.socraticHint && !result.isCorrect && (
        <Card className="border-primary/30">
          <CardHeader>
            <CardTitle className="text-lg flex items-center gap-2">
              <Lightbulb className="h-5 w-5 text-primary" />
              Your Hint
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-base leading-relaxed">
              {hintText}
              {isHintStreaming && (
                <span className="inline-block w-1.5 h-5 bg-primary/70 ml-0.5 animate-pulse align-text-bottom" />
              )}
            </p>
            {isHintStreaming && (
              <Button variant="ghost" size="sm" onClick={skipHint} className="mt-2 text-xs text-muted-foreground">
                Skip animation
              </Button>
            )}
            {result.errorStepText && (
              <div className="mt-4 p-3 bg-destructive/10 rounded-lg border border-destructive/20">
                <p className="text-sm font-medium text-destructive">
                  Your Step {result.errorStepIndex}
                  {result.errorPage ? ` (Page ${result.errorPage})` : ""}:
                </p>
                <p className="text-sm mt-1 font-mono">{result.errorStepText}</p>
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {/* DNA & Meta Info */}
      {result.mappedDNAPoint && (
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center gap-3">
              <Brain className="h-5 w-5 text-primary" />
              <div>
                <p className="text-sm font-medium">Learning DNA Updated</p>
                <p className="text-xs text-muted-foreground">
                  Pattern: {result.mappedDNAPointName?.replace(/_/g, " ")} (#{result.mappedDNAPoint})
                  {result.conceptTag && ` • Error type: ${result.conceptTag.replace(/_/g, " ")}`}
                </p>
              </div>
              <Badge variant="outline" className="ml-auto">
                {Math.round((result.confidence || 0) * 100)}% confidence
              </Badge>
            </div>
            <p className="text-xs text-muted-foreground mt-2">
              Analyzed in {(result.processingLatencyMs / 1000).toFixed(1)}s • {result.totalSteps} steps detected
            </p>
          </CardContent>
        </Card>
      )}

      {/* Transcription */}
      {result.transcription && (
        <Card>
          <CardHeader>
            <CardTitle className="text-sm">Transcription</CardTitle>
          </CardHeader>
          <CardContent>
            <pre className="text-sm whitespace-pre-wrap font-mono bg-muted p-3 rounded-lg">
              {result.transcription}
            </pre>
          </CardContent>
        </Card>
      )}

      {/* Action Buttons */}
      <div className="flex gap-3">
        <Button onClick={onReset} className="flex-1">
          <Camera className="h-4 w-4 mr-2" />
          Scan Another Page
        </Button>
        {!result.isCorrect && (
          <Button variant="outline" onClick={onReset} className="flex-1">
            <RotateCcw className="h-4 w-4 mr-2" />
            Fix & Re-scan
          </Button>
        )}
      </div>
    </div>
  );
}
