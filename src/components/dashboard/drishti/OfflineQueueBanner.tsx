import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { WifiOff, Wifi, Loader2, Trash2 } from "lucide-react";

interface OfflineQueueBannerProps {
  isOnline: boolean;
  queueCount: number;
  processingQueue: boolean;
  queueProgress: { current: number; total: number };
  onProcessQueue: () => void;
  onClearQueue: () => void;
}

export default function OfflineQueueBanner({
  isOnline,
  queueCount,
  processingQueue,
  queueProgress,
  onProcessQueue,
  onClearQueue,
}: OfflineQueueBannerProps) {
  if (queueCount === 0 && isOnline) return null;

  return (
    <div className="rounded-lg border border-border p-3 space-y-2">
      {/* Online/offline status */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          {isOnline ? (
            <Wifi className="h-4 w-4 text-green-500" />
          ) : (
            <WifiOff className="h-4 w-4 text-destructive" />
          )}
          <span className="text-sm font-medium">
            {isOnline ? "Online" : "Offline"}
          </span>
        </div>

        {queueCount > 0 && (
          <Badge variant="secondary">
            {queueCount} queued
          </Badge>
        )}
      </div>

      {/* Offline message */}
      {!isOnline && (
        <p className="text-xs text-muted-foreground">
          You can still capture photos. They'll be analyzed automatically when you're back online.
        </p>
      )}

      {/* Queue processing */}
      {queueCount > 0 && isOnline && !processingQueue && (
        <div className="flex gap-2">
          <Button size="sm" onClick={onProcessQueue} className="flex-1">
            Analyze {queueCount} queued scan{queueCount > 1 ? "s" : ""}
          </Button>
          <Button size="sm" variant="ghost" onClick={onClearQueue}>
            <Trash2 className="h-3 w-3" />
          </Button>
        </div>
      )}

      {/* Processing progress */}
      {processingQueue && (
        <div className="space-y-1">
          <div className="flex items-center gap-2 text-sm">
            <Loader2 className="h-3 w-3 animate-spin" />
            Processing {queueProgress.current} of {queueProgress.total}...
          </div>
          <Progress
            value={(queueProgress.current / queueProgress.total) * 100}
          />
        </div>
      )}
    </div>
  );
}
