import { useState } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { Globe, Sparkles, Check, X, Loader2 } from "lucide-react";

interface ExtractedData {
  id: string;
  data: any;
  confidence: number;
  status: 'pending' | 'approved' | 'rejected';
}

export const DataExtractionTool = () => {
  const [url, setUrl] = useState("");
  const [dataType, setDataType] = useState("constitutional_facts");
  const [isExtracting, setIsExtracting] = useState(false);
  const [extractedData, setExtractedData] = useState<ExtractedData[]>([]);
  const [editingData, setEditingData] = useState<any>(null);

  const handleExtract = async () => {
    if (!url) {
      toast.error("Please enter a URL");
      return;
    }

    setIsExtracting(true);

    try {
      const { data, error } = await supabase.functions.invoke('extract-verified-data', {
        body: { url, dataType }
      });

      if (error) throw error;

      const extracted = data.extractedData.map((item: any, idx: number) => ({
        id: `extract-${Date.now()}-${idx}`,
        data: item,
        confidence: data.confidence || 0.8,
        status: 'pending' as const
      }));

      setExtractedData(extracted);
      toast.success(`Extracted ${extracted.length} records`);
    } catch (error) {
      toast.error("Extraction failed: " + (error as Error).message);
    } finally {
      setIsExtracting(false);
    }
  };

  const handleEdit = (item: ExtractedData) => {
    setEditingData({ ...item.data, _id: item.id });
  };

  const handleSaveEdit = (id: string) => {
    setExtractedData(prev => prev.map(item => 
      item.id === id ? { ...item, data: editingData } : item
    ));
    setEditingData(null);
    toast.success("Changes saved");
  };

  const handleApprove = async (item: ExtractedData) => {
    try {
      const { error } = await supabase.from(dataType as any).insert({
        ...item.data,
        verification_status: 'verified',
        verified_at: new Date().toISOString(),
      });

      if (error) throw error;

      setExtractedData(prev => prev.map(d => 
        d.id === item.id ? { ...d, status: 'approved' as const } : d
      ));

      toast.success("Data approved and added to database");
    } catch (error) {
      toast.error("Failed to approve: " + (error as Error).message);
    }
  };

  const handleReject = (id: string) => {
    setExtractedData(prev => prev.map(item => 
      item.id === id ? { ...item, status: 'rejected' as const } : item
    ));
    toast.info("Data rejected");
  };

  const handleApproveAll = async () => {
    const pendingItems = extractedData.filter(item => item.status === 'pending');
    
    for (const item of pendingItems) {
      await handleApprove(item);
    }

    toast.success(`Approved ${pendingItems.length} records`);
  };

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Sparkles className="h-5 w-5" />
            AI-Powered Data Extraction
          </CardTitle>
          <CardDescription>
            Extract structured data from trusted websites using AI
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          <Alert>
            <AlertDescription>
              <strong>Recommended Sources:</strong> NCERT, Government portals (india.gov.in), 
              Constitution of India (official), PIB (Press Information Bureau), Economic Survey PDFs
            </AlertDescription>
          </Alert>

          <div className="space-y-4">
            <div className="space-y-2">
              <Label>Data Type</Label>
              <Select value={dataType} onValueChange={setDataType}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="constitutional_facts">Constitutional Facts</SelectItem>
                  <SelectItem value="historical_facts">Historical Facts</SelectItem>
                  <SelectItem value="case_law_database">Case Law</SelectItem>
                  <SelectItem value="economic_data">Economic Data</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label>Website URL</Label>
              <div className="flex gap-2">
                <Input 
                  placeholder="https://example.com/article"
                  value={url}
                  onChange={(e) => setUrl(e.target.value)}
                  disabled={isExtracting}
                />
                <Button onClick={handleExtract} disabled={isExtracting}>
                  {isExtracting ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Globe className="h-4 w-4" />
                  )}
                </Button>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Extracted Data Review */}
      {extractedData.length > 0 && (
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle>Extracted Data ({extractedData.length} records)</CardTitle>
              <Button 
                onClick={handleApproveAll}
                disabled={!extractedData.some(item => item.status === 'pending')}
              >
                Approve All Pending
              </Button>
            </div>
          </CardHeader>
          <CardContent className="space-y-4">
            {extractedData.map((item) => (
              <div key={item.id} className="border rounded-lg p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <Badge variant={
                    item.status === 'approved' ? 'default' :
                    item.status === 'rejected' ? 'destructive' :
                    'secondary'
                  }>
                    {item.status}
                  </Badge>
                  <Badge variant="outline">
                    Confidence: {Math.round(item.confidence * 100)}%
                  </Badge>
                </div>

                {editingData?._id === item.id ? (
                  <div className="space-y-3">
                    <Textarea 
                      value={JSON.stringify(editingData, null, 2)}
                      onChange={(e) => {
                        try {
                          setEditingData(JSON.parse(e.target.value));
                        } catch (err) {
                          // Invalid JSON, don't update
                        }
                      }}
                      rows={10}
                      className="font-mono text-sm"
                    />
                    <div className="flex gap-2">
                      <Button onClick={() => handleSaveEdit(item.id)} size="sm">
                        Save Changes
                      </Button>
                      <Button onClick={() => setEditingData(null)} variant="outline" size="sm">
                        Cancel
                      </Button>
                    </div>
                  </div>
                ) : (
                  <>
                    <div className="bg-muted p-3 rounded text-sm font-mono overflow-auto max-h-40">
                      <pre>{JSON.stringify(item.data, null, 2)}</pre>
                    </div>

                    {item.status === 'pending' && (
                      <div className="flex gap-2">
                        <Button onClick={() => handleApprove(item)} size="sm" variant="default">
                          <Check className="h-4 w-4 mr-1" />
                          Approve
                        </Button>
                        <Button onClick={() => handleEdit(item)} size="sm" variant="outline">
                          Edit
                        </Button>
                        <Button onClick={() => handleReject(item.id)} size="sm" variant="destructive">
                          <X className="h-4 w-4 mr-1" />
                          Reject
                        </Button>
                      </div>
                    )}
                  </>
                )}
              </div>
            ))}
          </CardContent>
        </Card>
      )}
    </div>
  );
};