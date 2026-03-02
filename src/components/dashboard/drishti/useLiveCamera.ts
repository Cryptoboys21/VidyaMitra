import { useState, useRef, useCallback, useEffect } from "react";

export function useLiveCamera() {
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const streamRef = useRef<MediaStream | null>(null);

  const [cameraActive, setCameraActive] = useState(false);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [facingMode, setFacingMode] = useState<"environment" | "user">("environment");
  const [lowResWarning, setLowResWarning] = useState(false);

  // Track whether camera was active before a facing mode switch
  const wasActiveRef = useRef(false);

  const startCamera = useCallback(async () => {
    setCameraError(null);
    setLowResWarning(false);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: {
          facingMode,
          width: { ideal: 1920 },
          height: { ideal: 1080 },
        },
      });
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play();

        // Check resolution after video starts
        const videoTrack = stream.getVideoTracks()[0];
        const settings = videoTrack?.getSettings();
        if (settings && settings.width && settings.width < 1280) {
          setLowResWarning(true);
        }
      }
      setCameraActive(true);
    } catch (err: any) {
      console.error("Camera error:", err);
      if (err.name === "NotAllowedError") {
        setCameraError("Camera permission denied. Please allow camera access in your browser settings.");
      } else if (err.name === "NotFoundError") {
        setCameraError("No camera found on this device.");
      } else {
        setCameraError("Could not access camera. Please try again.");
      }
    }
  }, [facingMode]);

  const stopCamera = useCallback(() => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
    setCameraActive(false);
    setLowResWarning(false);
  }, []);

  const captureFrame = useCallback((): File | null => {
    const video = videoRef.current;
    const canvas = canvasRef.current;
    if (!video || !canvas) return null;

    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    const ctx = canvas.getContext("2d");
    if (!ctx) return null;

    ctx.drawImage(video, 0, 0);

    // Higher quality JPEG for better OCR accuracy
    const dataUrl = canvas.toDataURL("image/jpeg", 0.95);
    const arr = dataUrl.split(",");
    const bstr = atob(arr[1]);
    const u8arr = new Uint8Array(bstr.length);
    for (let i = 0; i < bstr.length; i++) u8arr[i] = bstr.charCodeAt(i);
    const blob = new Blob([u8arr], { type: "image/jpeg" });
    const file = new File([blob], `capture_${Date.now()}.jpg`, { type: "image/jpeg" });

    return file;
  }, []);

  const toggleFacing = useCallback(() => {
    const next = facingMode === "environment" ? "user" : "environment";
    if (cameraActive) {
      wasActiveRef.current = true;
      stopCamera();
    }
    setFacingMode(next);
  }, [facingMode, cameraActive, stopCamera]);

  // Restart camera when facing mode changes and camera was previously active
  useEffect(() => {
    if (wasActiveRef.current) {
      wasActiveRef.current = false;
      startCamera();
    }
  }, [facingMode, startCamera]);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((t) => t.stop());
      }
    };
  }, []);

  return {
    videoRef,
    canvasRef,
    cameraActive,
    cameraError,
    facingMode,
    lowResWarning,
    startCamera,
    stopCamera,
    captureFrame,
    toggleFacing,
  };
}
