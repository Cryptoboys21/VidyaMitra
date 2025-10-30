import { useState, useEffect } from 'react';
import { pipeline } from '@huggingface/transformers';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';
import { Loader2 } from 'lucide-react';

interface WhisperTranscriptionProps {
  audioBlob: Blob;
  language: string;
  onTranscript: (text: string) => void;
  onError: (error: string) => void;
  onProgress?: (percent: number, loaded: number, total: number) => void;
}

// Language code mapping
const getLanguageCode = (language: string): string => {
  const langMap: Record<string, string> = {
    'English': 'en',
    'Hindi': 'hi',
    'Marathi': 'mr',
    'Tamil': 'ta',
    'Telugu': 'te',
    'Bengali': 'bn',
    'Gujarati': 'gu',
    'Kannada': 'kn',
    'Malayalam': 'ml',
    'Punjabi': 'pa',
    'Spanish': 'es',
    'French': 'fr',
    'German': 'de',
    'Chinese': 'zh',
    'Arabic': 'ar'
  };
  return langMap[language] || 'en';
};

export const WhisperTranscription = ({ 
  audioBlob, 
  language, 
  onTranscript, 
  onError,
  onProgress 
}: WhisperTranscriptionProps) => {
  const [isModelLoading, setIsModelLoading] = useState(true);
  const [downloadProgress, setDownloadProgress] = useState(0);
  const [isTranscribing, setIsTranscribing] = useState(false);

  useEffect(() => {
    const transcribeAudio = async () => {
      try {
        setIsModelLoading(true);
        setIsTranscribing(true);

        // Load Whisper model with progress tracking
        const transcriber = await pipeline(
          'automatic-speech-recognition',
          'onnx-community/whisper-small.en',
          {
            device: 'webgpu',
            progress_callback: (progress: any) => {
              if (progress.status === 'progress') {
                const percent = Math.round((progress.loaded / progress.total) * 100);
                setDownloadProgress(percent);
                onProgress?.(percent, progress.loaded, progress.total);
              }
            }
          }
        );

        setIsModelLoading(false);
        console.log('[Whisper] Model loaded, starting transcription...');

        // Convert blob to URL for transcription
        const audioUrl = URL.createObjectURL(audioBlob);
        
        // Transcribe audio
        const result = await transcriber(audioUrl, {
          language: getLanguageCode(language),
          return_timestamps: false
        });

        // Clean up URL
        URL.revokeObjectURL(audioUrl);

        console.log('[Whisper] Transcription result:', result);

        // Handle both array and single result formats
        const resultText = Array.isArray(result) ? result[0]?.text : result.text;

        if (resultText && resultText.trim()) {
          onTranscript(resultText.trim());
        } else {
          onError('No speech detected. Please speak clearly and try again.');
        }

      } catch (error: any) {
        console.error('[Whisper] Transcription error:', error);
        
        if (error.message?.includes('network') || error.message?.includes('fetch')) {
          onError('Failed to download voice model. Check your internet connection.');
        } else if (error.message?.includes('quota') || error.message?.includes('storage')) {
          onError('Not enough storage space. Free up 50MB and try again.');
        } else if (error.message?.includes('WebGPU') || error.message?.includes('WebGL')) {
          onError('Your browser does not support voice mode. Try Chrome 113+ or Edge 113+.');
        } else {
          onError('Voice transcription failed. Please try again or use text input.');
        }
      } finally {
        setIsTranscribing(false);
        setIsModelLoading(false);
      }
    };

    transcribeAudio();
  }, [audioBlob, language, onTranscript, onError, onProgress]);

  // Show loading UI only when model is downloading
  if (isModelLoading && downloadProgress < 100) {
    return (
      <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
        <Card className="p-6 max-w-md w-full mx-4">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Loader2 className="h-5 w-5 animate-spin" />
              Setting up voice mode...
            </CardTitle>
            <CardDescription>
              Downloading AI model (one-time, ~40MB)
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Progress value={downloadProgress} className="mb-2" />
            <p className="text-sm text-muted-foreground">
              {downloadProgress}% complete
            </p>
            <p className="text-xs text-muted-foreground mt-2">
              This model will be cached locally for future use.
            </p>
          </CardContent>
        </Card>
      </div>
    );
  }

  // Show transcribing status
  if (isTranscribing) {
    return (
      <div className="flex items-center gap-2 text-sm text-muted-foreground py-2">
        <Loader2 className="h-4 w-4 animate-spin" />
        Transcribing your message...
      </div>
    );
  }

  return null;
};
