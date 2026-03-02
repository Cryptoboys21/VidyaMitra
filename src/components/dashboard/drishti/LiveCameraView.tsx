import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Camera, X, SwitchCamera, Aperture, AlertTriangle } from "lucide-react";
import { useLiveCamera } from "./useLiveCamera";

interface LiveCameraViewProps {
  onCapture: (file: File, preview: string) => void;
  onClose: () => void;
}

export default function LiveCameraView({ onCapture, onClose }: LiveCameraViewProps) {
  const {
    videoRef,
    canvasRef,
    cameraActive,
    cameraError,
    lowResWarning,
    startCamera,
    stopCamera,
    captureFrame,
    toggleFacing,
  } = useLiveCamera();

  const handleStart = async () => {
    await startCamera();
  };

  const handleCapture = () => {
    const file = captureFrame();
    if (file) {
      const preview = URL.createObjectURL(file);
      stopCamera();
      onCapture(file, preview);
    }
  };

  const handleClose = () => {
    stopCamera();
    onClose();
  };

  return (
    <Card className="overflow-hidden">
      <CardContent className="p-0 relative">
        {/* Hidden canvas for frame capture */}
        <canvas ref={canvasRef} className="hidden" />

        {!cameraActive && !cameraError && (
          <div className="flex flex-col items-center justify-center py-16 gap-4">
            <Camera className="h-12 w-12 text-muted-foreground" />
            <p className="text-sm text-muted-foreground">
              Open your camera to scan notebook pages
            </p>
            <Button onClick={handleStart}>
              <Camera className="h-4 w-4 mr-2" />
              Open Camera
            </Button>
          </div>
        )}

        {cameraError && (
          <div className="flex flex-col items-center justify-center py-16 gap-4 px-4">
            <p className="text-sm text-destructive text-center">{cameraError}</p>
            <div className="flex gap-2">
              <Button variant="outline" onClick={handleClose}>
                Close
              </Button>
              <Button onClick={handleStart}>Retry</Button>
            </div>
          </div>
        )}

        {cameraActive && (
          <>
            {/* Video feed */}
            <div className="relative bg-black">
              <video
                ref={videoRef}
                autoPlay
                playsInline
                muted
                className="w-full max-h-[70vh] object-contain"
              />

              {/* Low resolution warning */}
              {lowResWarning && (
                <div className="absolute top-2 left-2 right-2 bg-yellow-500/90 text-yellow-50 text-xs px-3 py-1.5 rounded-md flex items-center gap-1.5">
                  <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
                  Low resolution detected — results may be less accurate
                </div>
              )}

              {/* Viewfinder overlay */}
              <div className="absolute inset-0 pointer-events-none">
                <div className="absolute inset-8 border-2 border-white/40 rounded-lg" />
                <div className="absolute top-8 left-8 w-6 h-6 border-t-2 border-l-2 border-white rounded-tl-md" />
                <div className="absolute top-8 right-8 w-6 h-6 border-t-2 border-r-2 border-white rounded-tr-md" />
                <div className="absolute bottom-8 left-8 w-6 h-6 border-b-2 border-l-2 border-white rounded-bl-md" />
                <div className="absolute bottom-8 right-8 w-6 h-6 border-b-2 border-r-2 border-white rounded-br-md" />
                <p className="absolute bottom-12 left-1/2 -translate-x-1/2 text-white/70 text-xs">
                  Align your notebook page within the frame
                </p>
              </div>
            </div>

            {/* Camera controls */}
            <div className="flex items-center justify-center gap-6 py-4 bg-background">
              <Button
                variant="ghost"
                size="icon"
                onClick={handleClose}
                className="h-10 w-10"
              >
                <X className="h-5 w-5" />
              </Button>

              <Button
                onClick={handleCapture}
                size="icon"
                className="h-16 w-16 rounded-full bg-primary hover:bg-primary/90"
              >
                <Aperture className="h-8 w-8" />
              </Button>

              <Button
                variant="ghost"
                size="icon"
                onClick={toggleFacing}
                className="h-10 w-10"
              >
                <SwitchCamera className="h-5 w-5" />
              </Button>
            </div>
          </>
        )}
      </CardContent>
    </Card>
  );
}
