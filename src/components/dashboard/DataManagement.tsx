import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { useToast } from "@/hooks/use-toast";
import { Download, Trash2, AlertTriangle, Shield } from "lucide-react";
import { useTranslation } from "@/hooks/useTranslation";
import { supabase } from "@/integrations/supabase/client";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";

export default function DataManagement() {
  const { toast } = useToast();
  const { t } = useTranslation();
  const [isExporting, setIsExporting] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);

  const handleExportData = async () => {
    setIsExporting(true);
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error("Not authenticated");

      // Fetch all user data
      const { data: profile } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', user.id)
        .single();

      const { data: questions } = await supabase
        .from('questions')
        .select('*')
        .eq('student_id', user.id);

      const exportData = {
        profile,
        questions,
        exportDate: new Date().toISOString(),
        version: '1.0',
        note: 'This export contains your profile and questions data.'
      };

      // Create and download JSON file
      const blob = new Blob([JSON.stringify(exportData, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `learnai-data-${new Date().toISOString().split('T')[0]}.json`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);

      toast({
        title: t('dataManagement.export.success') || "Data exported successfully",
        description: t('dataManagement.export.successDesc') || "Your data has been downloaded to your device.",
      });
    } catch (error) {
      console.error('Export error:', error);
      toast({
        title: t('dataManagement.export.error') || "Export failed",
        description: t('dataManagement.export.errorDesc') || "Could not export your data. Please try again.",
        variant: "destructive",
      });
    } finally {
      setIsExporting(false);
    }
  };

  const handleDeleteAccount = async () => {
    setIsDeleting(true);
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error("Not authenticated");

      // Delete user data (cascade deletes will handle related tables)
      const { error: profileError } = await supabase
        .from('profiles')
        .delete()
        .eq('id', user.id);

      if (profileError) throw profileError;

      // Sign out and delete auth user
      await supabase.auth.signOut();

      toast({
        title: t('dataManagement.delete.success') || "Account deleted",
        description: t('dataManagement.delete.successDesc') || "Your account and all data have been permanently deleted.",
      });

      // Redirect to home page
      window.location.href = '/';
    } catch (error) {
      console.error('Delete error:', error);
      toast({
        title: t('dataManagement.delete.error') || "Deletion failed",
        description: t('dataManagement.delete.errorDesc') || "Could not delete your account. Please contact support.",
        variant: "destructive",
      });
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <Card className="p-6">
      <div className="flex items-center gap-2 mb-4">
        <Shield className="h-5 w-5 text-primary" />
        <h2 className="text-xl font-semibold">
          {t('dataManagement.title') || 'Data Management'}
        </h2>
      </div>

      <p className="text-muted-foreground mb-6">
        {t('dataManagement.description') || 'Manage your personal data and privacy settings. You have full control over your information.'}
      </p>

      <div className="space-y-4">
        <div className="flex items-start justify-between p-4 border rounded-lg">
          <div className="flex-1">
            <h3 className="font-semibold mb-1 flex items-center gap-2">
              <Download className="h-4 w-4" />
              {t('dataManagement.export.title') || 'Export Your Data'}
            </h3>
            <p className="text-sm text-muted-foreground">
              {t('dataManagement.export.description') || 'Download all your learning data, questions, and conversation history in JSON format.'}
            </p>
          </div>
          <Button
            onClick={handleExportData}
            disabled={isExporting}
            variant="outline"
            className="ml-4"
          >
            {isExporting ? (t('dataManagement.export.loading') || 'Exporting...') : (t('dataManagement.export.button') || 'Export Data')}
          </Button>
        </div>

        <div className="flex items-start justify-between p-4 border border-destructive/50 rounded-lg bg-destructive/5">
          <div className="flex-1">
            <h3 className="font-semibold mb-1 flex items-center gap-2 text-destructive">
              <Trash2 className="h-4 w-4" />
              {t('dataManagement.delete.title') || 'Delete Account'}
            </h3>
            <p className="text-sm text-muted-foreground">
              {t('dataManagement.delete.description') || 'Permanently delete your account and all associated data. This action cannot be undone.'}
            </p>
          </div>
          <AlertDialog>
            <AlertDialogTrigger asChild>
              <Button
                variant="destructive"
                className="ml-4"
                disabled={isDeleting}
              >
                {t('dataManagement.delete.button') || 'Delete Account'}
              </Button>
            </AlertDialogTrigger>
            <AlertDialogContent>
              <AlertDialogHeader>
                <AlertDialogTitle className="flex items-center gap-2">
                  <AlertTriangle className="h-5 w-5 text-destructive" />
                  {t('dataManagement.delete.confirm.title') || 'Are you absolutely sure?'}
                </AlertDialogTitle>
                <AlertDialogDescription>
                  {t('dataManagement.delete.confirm.description') || 'This will permanently delete your account and remove all your data from our servers. This action cannot be undone. All your learning progress, questions, and conversation history will be lost forever.'}
                </AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel>
                  {t('dataManagement.delete.confirm.cancel') || 'Cancel'}
                </AlertDialogCancel>
                <AlertDialogAction
                  onClick={handleDeleteAccount}
                  className="bg-destructive hover:bg-destructive/90"
                >
                  {isDeleting ? (t('dataManagement.delete.confirm.loading') || 'Deleting...') : (t('dataManagement.delete.confirm.button') || 'Yes, delete my account')}
                </AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
        </div>
      </div>
    </Card>
  );
}
