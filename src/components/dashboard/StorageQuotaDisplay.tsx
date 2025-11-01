import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { HardDrive, Image } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

export function StorageQuotaDisplay() {
  const [quota, setQuota] = useState<{
    bytesUsed: number;
    bytesLimit: number;
    fileCount: number;
    fileCountLimit: number;
  } | null>(null);
  const [loading, setLoading] = useState(true);
  const { toast } = useToast();

  useEffect(() => {
    fetchQuota();
  }, []);

  const fetchQuota = async () => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      const { data, error } = await supabase
        .from('user_storage_quotas')
        .select('*')
        .eq('user_id', user.id)
        .maybeSingle();

      if (error && error.code !== 'PGRST116') {
        console.error('Error fetching storage quota:', error);
        return;
      }

      if (data) {
        setQuota({
          bytesUsed: data.bytes_used,
          bytesLimit: data.bytes_limit,
          fileCount: data.file_count,
          fileCountLimit: data.file_count_limit,
        });
      }
    } catch (error) {
      console.error('Error in fetchQuota:', error);
    } finally {
      setLoading(false);
    }
  };

  if (loading || !quota) {
    return null;
  }

  const usagePercentage = (quota.bytesUsed / quota.bytesLimit) * 100;
  const usedMB = Math.round(quota.bytesUsed / 1024 / 1024);
  const limitMB = Math.round(quota.bytesLimit / 1024 / 1024);
  const fileUsagePercentage = (quota.fileCount / quota.fileCountLimit) * 100;

  const getProgressColor = (percentage: number) => {
    if (percentage >= 90) return 'bg-red-500';
    if (percentage >= 70) return 'bg-yellow-500';
    return 'bg-green-500';
  };

  return (
    <Card className="w-full">
      <CardHeader>
        <CardTitle className="text-lg flex items-center gap-2">
          <HardDrive className="h-5 w-5" />
          Storage Usage
        </CardTitle>
        <CardDescription>
          Monitor your image storage quota
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* Storage Space Usage */}
        <div className="space-y-2">
          <div className="flex items-center justify-between text-sm">
            <span className="font-medium">Storage Space</span>
            <span className="text-muted-foreground">
              {usedMB}MB / {limitMB}MB
            </span>
          </div>
          <Progress 
            value={usagePercentage} 
            className="h-2"
          />
          {usagePercentage >= 90 && (
            <p className="text-xs text-red-500">
              Warning: Storage almost full. Delete old images to free up space.
            </p>
          )}
        </div>

        {/* File Count Usage */}
        <div className="space-y-2">
          <div className="flex items-center justify-between text-sm">
            <span className="font-medium flex items-center gap-2">
              <Image className="h-4 w-4" />
              Images
            </span>
            <span className="text-muted-foreground">
              {quota.fileCount} / {quota.fileCountLimit}
            </span>
          </div>
          <Progress 
            value={fileUsagePercentage} 
            className="h-2"
          />
          {fileUsagePercentage >= 90 && (
            <p className="text-xs text-orange-500">
              Warning: Approaching file limit.
            </p>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
