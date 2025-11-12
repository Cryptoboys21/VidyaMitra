import { useState } from 'react';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Checkbox } from '@/components/ui/checkbox';
import { Upload, FileText, Loader2 } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';

interface GradeUploaderProps {
  onSuccess?: () => void;
}

const SUBJECTS = [
  'Mathematics', 'Physics', 'Chemistry', 'Biology',
  'English', 'Hindi', 'History', 'Geography',
  'Economics', 'Computer Science', 'Accountancy'
];

const GRADE_TYPES = [
  { value: 'baseline', label: 'Baseline (Starting Grade)' },
  { value: 'quarterly', label: 'Quarterly Exam' },
  { value: 'midterm', label: 'Mid-term Exam' },
  { value: 'final', label: 'Final Exam' },
  { value: 'annual', label: 'Annual Exam' }
];

export function GradeUploader({ onSuccess }: GradeUploaderProps) {
  const [uploading, setUploading] = useState(false);
  const [uploadMethod, setUploadMethod] = useState<'file' | 'manual'>('manual');
  const [privacyConsent, setPrivacyConsent] = useState(false);
  const [formData, setFormData] = useState({
    subject: '',
    gradeType: 'baseline',
    marksObtained: '',
    maxMarks: '',
    examDate: '',
    notes: ''
  });
  const [selectedFile, setSelectedFile] = useState<File | null>(null);

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      if (file.size > 5 * 1024 * 1024) {
        toast.error('File size must be less than 5MB');
        return;
      }
      setSelectedFile(file);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!privacyConsent) {
      toast.error('Please consent to data privacy policy');
      return;
    }

    if (!formData.subject || !formData.marksObtained || !formData.maxMarks) {
      toast.error('Please fill in all required fields');
      return;
    }

    const marks = parseFloat(formData.marksObtained);
    const maxMarks = parseFloat(formData.maxMarks);

    if (marks > maxMarks) {
      toast.error('Marks obtained cannot be greater than maximum marks');
      return;
    }

    setUploading(true);

    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) {
        toast.error('Please sign in to upload grades');
        return;
      }

      let documentUrl = null;

      // Upload file if selected
      if (selectedFile) {
        const fileExt = selectedFile.name.split('.').pop();
        const fileName = `${session.user.id}/${Date.now()}.${fileExt}`;
        
        const { error: uploadError } = await supabase.storage
          .from('grade-documents')
          .upload(fileName, selectedFile);

        if (uploadError) {
          console.error('Error uploading file:', uploadError);
          toast.error('Failed to upload document');
          return;
        }

        const { data: urlData } = supabase.storage
          .from('grade-documents')
          .getPublicUrl(fileName);

        documentUrl = urlData.publicUrl;
      }

      // Call edge function to process grade
      const { data, error } = await supabase.functions.invoke('upload-grade-document', {
        body: {
          subject: formData.subject,
          gradeType: formData.gradeType,
          marksObtained: formData.marksObtained,
          maxMarks: formData.maxMarks,
          examDate: formData.examDate || null,
          documentUrl,
          notes: formData.notes,
          manualEntry: uploadMethod === 'manual'
        }
      });

      if (error) {
        console.error('Error uploading grade:', error);
        toast.error(`Failed to upload grade: ${error.message || 'Unknown error'}`);
        setUploading(false);
        return;
      }

      // Check if response contains an error (even with 200 status)
      if (data?.error) {
        console.error('Server error:', data.error, data.message);
        toast.error(data.message || 'Failed to upload grade');
        setUploading(false);
        return;
      }

      // Success message based on grade type
      toast.success(
        formData.gradeType === 'baseline' 
          ? 'Baseline grade set successfully! We\'ll track your improvement from here.'
          : 'Grade uploaded successfully! Your progress has been updated.'
      );

      // Reset form
      setFormData({
        subject: '',
        gradeType: 'baseline',
        marksObtained: '',
        maxMarks: '',
        examDate: '',
        notes: ''
      });
      setSelectedFile(null);
      setPrivacyConsent(false);

      if (onSuccess) {
        onSuccess();
      }

    } catch (error) {
      console.error('Error in grade upload:', error);
      toast.error('An error occurred while uploading grade');
    } finally {
      setUploading(false);
    }
  };

  const percentage = formData.marksObtained && formData.maxMarks
    ? ((parseFloat(formData.marksObtained) / parseFloat(formData.maxMarks)) * 100).toFixed(2)
    : null;

  return (
    <Card className="p-6">
      <div className="space-y-6">
        <div>
          <h3 className="text-lg font-semibold mb-2">Upload Your Grades</h3>
          <p className="text-sm text-muted-foreground">
            Track your learning progress by uploading your exam grades. Start with your baseline grade, then update after each exam to see your improvement!
          </p>
        </div>

        <div className="flex gap-4 mb-4">
          <Button
            type="button"
            variant={uploadMethod === 'manual' ? 'default' : 'outline'}
            onClick={() => setUploadMethod('manual')}
            className="flex-1"
          >
            <FileText className="w-4 h-4 mr-2" />
            Manual Entry
          </Button>
          <Button
            type="button"
            variant={uploadMethod === 'file' ? 'default' : 'outline'}
            onClick={() => setUploadMethod('file')}
            className="flex-1"
          >
            <Upload className="w-4 h-4 mr-2" />
            Upload Document
          </Button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <Label htmlFor="subject">Subject *</Label>
              <Select
                value={formData.subject}
                onValueChange={(value) => setFormData({ ...formData, subject: value })}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select subject" />
                </SelectTrigger>
                <SelectContent>
                  {SUBJECTS.map((subject) => (
                    <SelectItem key={subject} value={subject}>
                      {subject}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div>
              <Label htmlFor="gradeType">Grade Type *</Label>
              <Select
                value={formData.gradeType}
                onValueChange={(value) => setFormData({ ...formData, gradeType: value })}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {GRADE_TYPES.map((type) => (
                    <SelectItem key={type.value} value={type.value}>
                      {type.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div>
              <Label htmlFor="marksObtained">Marks Obtained *</Label>
              <Input
                id="marksObtained"
                type="number"
                step="0.01"
                value={formData.marksObtained}
                onChange={(e) => setFormData({ ...formData, marksObtained: e.target.value })}
                placeholder="e.g., 85"
              />
            </div>

            <div>
              <Label htmlFor="maxMarks">Maximum Marks *</Label>
              <Input
                id="maxMarks"
                type="number"
                step="0.01"
                value={formData.maxMarks}
                onChange={(e) => setFormData({ ...formData, maxMarks: e.target.value })}
                placeholder="e.g., 100"
              />
            </div>

            <div>
              <Label htmlFor="examDate">Exam Date</Label>
              <Input
                id="examDate"
                type="date"
                value={formData.examDate}
                onChange={(e) => setFormData({ ...formData, examDate: e.target.value })}
              />
            </div>

            {percentage && (
              <div className="flex items-center">
                <div className="text-2xl font-bold text-primary">{percentage}%</div>
              </div>
            )}
          </div>

          {uploadMethod === 'file' && (
            <div>
              <Label htmlFor="file">Upload Report Card (Optional)</Label>
              <Input
                id="file"
                type="file"
                accept=".pdf,.jpg,.jpeg,.png"
                onChange={handleFileSelect}
              />
              {selectedFile && (
                <p className="text-sm text-muted-foreground mt-2">
                  Selected: {selectedFile.name}
                </p>
              )}
            </div>
          )}

          <div>
            <Label htmlFor="notes">Notes (Optional)</Label>
            <Input
              id="notes"
              value={formData.notes}
              onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
              placeholder="Any additional notes..."
            />
          </div>

          <div className="flex items-start space-x-2">
            <Checkbox
              id="privacy"
              checked={privacyConsent}
              onCheckedChange={(checked) => setPrivacyConsent(checked as boolean)}
            />
            <label
              htmlFor="privacy"
              className="text-sm text-muted-foreground leading-relaxed cursor-pointer"
            >
              I consent to securely storing my grade data to track learning progress. My data will be kept private and used only for improving my learning outcomes.
            </label>
          </div>

          <Button type="submit" disabled={uploading} className="w-full">
            {uploading && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
            {uploading ? 'Uploading...' : 'Upload Grade'}
          </Button>
        </form>
      </div>
    </Card>
  );
}
