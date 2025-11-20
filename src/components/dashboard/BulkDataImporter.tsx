import { useState } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Progress } from "@/components/ui/progress";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { Upload, CheckCircle, XCircle, FileSpreadsheet, Download } from "lucide-react";

type DataType = "constitutional_facts" | "historical_facts" | "case_law_database" | "economic_data" | "upsc_question_bank" | "mpsc_question_bank";

interface ImportResult {
  success: number;
  failed: number;
  errors: string[];
}

export const BulkDataImporter = () => {
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [dataType, setDataType] = useState<DataType>("constitutional_facts");
  const [isImporting, setIsImporting] = useState(false);
  const [progress, setProgress] = useState(0);
  const [previewData, setPreviewData] = useState<any[]>([]);
  const [importResult, setImportResult] = useState<ImportResult | null>(null);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setSelectedFile(file);
      setImportResult(null);
      parseFilePreview(file);
    }
  };

  const parseFilePreview = async (file: File) => {
    const text = await file.text();
    
    if (file.name.endsWith('.json')) {
      try {
        const data = JSON.parse(text);
        const dataArray = Array.isArray(data) ? data : [data];
        setPreviewData(dataArray.slice(0, 5)); // Show first 5 rows
      } catch (error) {
        toast.error("Invalid JSON file");
        setPreviewData([]);
      }
    } else if (file.name.endsWith('.csv')) {
      const rows = text.split('\n').filter(row => row.trim());
      const headers = rows[0].split(',').map(h => h.trim());
      const dataRows = rows.slice(1, 6).map(row => {
        const values = row.split(',').map(v => v.trim());
        const obj: any = {};
        headers.forEach((header, index) => {
          obj[header] = values[index];
        });
        return obj;
      });
      setPreviewData(dataRows);
    }
  };

  const handleImport = async () => {
    if (!selectedFile) {
      toast.error("Please select a file");
      return;
    }

    setIsImporting(true);
    setProgress(0);
    setImportResult(null);

    try {
      const text = await selectedFile.text();
      let data: any[] = [];

      if (selectedFile.name.endsWith('.json')) {
        const parsed = JSON.parse(text);
        data = Array.isArray(parsed) ? parsed : [parsed];
      } else if (selectedFile.name.endsWith('.csv')) {
        const rows = text.split('\n').filter(row => row.trim());
        const headers = rows[0].split(',').map(h => h.trim());
        data = rows.slice(1).map(row => {
          const values = row.split(',').map(v => v.trim());
          const obj: any = {};
          headers.forEach((header, index) => {
            obj[header] = values[index];
          });
          return obj;
        });
      }

      const batchSize = 50;
      const batches = Math.ceil(data.length / batchSize);
      let successCount = 0;
      let failedCount = 0;
      const errors: string[] = [];

      for (let i = 0; i < batches; i++) {
        const batch = data.slice(i * batchSize, (i + 1) * batchSize);
        
        const recordsToInsert = batch.map(record => ({
          ...record,
          verification_status: 'verified',
          verified_at: new Date().toISOString(),
        }));

        const { error } = await supabase.from(dataType as any).insert(recordsToInsert);

        if (error) {
          failedCount += batch.length;
          errors.push(`Batch ${i + 1}: ${error.message}`);
        } else {
          successCount += batch.length;
        }

        setProgress(((i + 1) / batches) * 100);
      }

      setImportResult({
        success: successCount,
        failed: failedCount,
        errors: errors.slice(0, 10), // Show first 10 errors
      });

      if (successCount > 0) {
        toast.success(`Successfully imported ${successCount} records`);
      }
      if (failedCount > 0) {
        toast.error(`Failed to import ${failedCount} records`);
      }

    } catch (error) {
      toast.error("Import failed: " + (error as Error).message);
    } finally {
      setIsImporting(false);
    }
  };

  const downloadTemplate = () => {
    const templates: Record<DataType, any> = {
      constitutional_facts: {
        fact_type: "Article",
        reference_number: "Article 14",
        title: "Equality before law",
        description: "The State shall not deny to any person equality before the law or the equal protection of the laws within the territory of India",
        enacted_date: "1950-01-26",
        source_citation: "Constitution of India, Part III"
      },
      historical_facts: {
        event_name: "Battle of Plassey",
        event_type: "Military",
        event_date: "1757-06-23",
        event_year: 1757,
        location: "Palashi, Bengal",
        description: "Decisive battle between British East India Company and Nawab of Bengal",
        significance: "Marked beginning of British colonial rule in India",
        source_citation: "NCERT Class 8 History"
      },
      case_law_database: {
        case_name: "Kesavananda Bharati v. State of Kerala",
        case_citation: "AIR 1973 SC 1461",
        court: "Supreme Court of India",
        judgment_date: "1973-04-24",
        judgment_year: 1973,
        bench_strength: 13,
        key_issue: "Basic Structure Doctrine",
        judgment_summary: "Parliament cannot alter the basic structure of the Constitution",
        importance_level: "landmark",
        source_citation: "AIR 1973 SC 1461"
      },
      economic_data: {
        data_type: "GDP",
        title: "India GDP Growth Rate",
        description: "Annual GDP growth rate for fiscal year",
        value: 7.2,
        unit: "percentage",
        year: 2023,
        period: "FY 2022-23",
        source_organization: "Ministry of Statistics",
        source_citation: "Economic Survey 2023"
      },
      upsc_question_bank: {
        subject: "Polity",
        topic: "Fundamental Rights",
        question_type: "MCQ",
        question_text: "Which article of the Constitution guarantees equality before law?",
        correct_answer: "Article 14",
        explanation: "Article 14 states that the State shall not deny equality before the law",
        difficulty: "easy",
        year: 2023,
        paper_name: "UPSC Prelims GS Paper 1",
        question_number: "Q.15",
        is_authentic_pyq: true
      },
      mpsc_question_bank: {
        subject: "Marathi",
        topic: "Maharashtra History",
        question_type: "MCQ",
        question_text: "Sample MPSC question in Marathi",
        correct_answer: "Sample answer",
        explanation: "Sample explanation",
        difficulty: "medium",
        year: 2023,
        paper_name: "MPSC Prelims",
        question_number: "Q.1",
        is_authentic_pyq: true
      }
    };

    const template = templates[dataType];
    const dataStr = JSON.stringify([template], null, 2);
    const dataUri = 'data:application/json;charset=utf-8,'+ encodeURIComponent(dataStr);
    
    const exportFileDefaultName = `${dataType}_template.json`;
    
    const linkElement = document.createElement('a');
    linkElement.setAttribute('href', dataUri);
    linkElement.setAttribute('download', exportFileDefaultName);
    linkElement.click();
    
    toast.success("Template downloaded");
  };

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Upload className="h-5 w-5" />
            Bulk Data Importer
          </CardTitle>
          <CardDescription>
            Import verified data in bulk using CSV or JSON files. Download template for proper format.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          {/* Data Type Selection */}
          <div className="space-y-2">
            <Label>Data Type</Label>
            <Select value={dataType} onValueChange={(value) => setDataType(value as DataType)}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="constitutional_facts">Constitutional Facts</SelectItem>
                <SelectItem value="historical_facts">Historical Facts</SelectItem>
                <SelectItem value="case_law_database">Case Law</SelectItem>
                <SelectItem value="economic_data">Economic Data</SelectItem>
                <SelectItem value="upsc_question_bank">UPSC Questions</SelectItem>
                <SelectItem value="mpsc_question_bank">MPSC Questions</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {/* Download Template */}
          <Button 
            onClick={downloadTemplate} 
            variant="outline" 
            className="w-full"
          >
            <Download className="h-4 w-4 mr-2" />
            Download Template ({dataType})
          </Button>

          {/* File Upload */}
          <div className="space-y-2">
            <Label>Upload File (CSV or JSON)</Label>
            <Input 
              type="file" 
              accept=".csv,.json"
              onChange={handleFileChange}
              disabled={isImporting}
            />
          </div>

          {/* Preview */}
          {previewData.length > 0 && (
            <div className="space-y-2">
              <Label>Preview (First 5 Rows)</Label>
              <div className="border rounded-md overflow-auto max-h-64">
                <Table>
                  <TableHeader>
                    <TableRow>
                      {Object.keys(previewData[0]).map((key) => (
                        <TableHead key={key}>{key}</TableHead>
                      ))}
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {previewData.map((row, idx) => (
                      <TableRow key={idx}>
                        {Object.values(row).map((value: any, cellIdx) => (
                          <TableCell key={cellIdx}>{String(value)}</TableCell>
                        ))}
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            </div>
          )}

          {/* Import Progress */}
          {isImporting && (
            <div className="space-y-2">
              <Label>Import Progress</Label>
              <Progress value={progress} />
              <p className="text-sm text-muted-foreground text-center">{Math.round(progress)}%</p>
            </div>
          )}

          {/* Import Button */}
          <Button 
            onClick={handleImport} 
            disabled={!selectedFile || isImporting}
            className="w-full"
          >
            <FileSpreadsheet className="h-4 w-4 mr-2" />
            {isImporting ? "Importing..." : "Import Data"}
          </Button>

          {/* Import Results */}
          {importResult && (
            <div className="space-y-4">
              <Alert>
                <AlertDescription className="space-y-2">
                  <div className="flex items-center gap-2 text-green-600">
                    <CheckCircle className="h-4 w-4" />
                    <span className="font-medium">Success: {importResult.success} records</span>
                  </div>
                  {importResult.failed > 0 && (
                    <div className="flex items-center gap-2 text-red-600">
                      <XCircle className="h-4 w-4" />
                      <span className="font-medium">Failed: {importResult.failed} records</span>
                    </div>
                  )}
                </AlertDescription>
              </Alert>

              {importResult.errors.length > 0 && (
                <div className="space-y-2">
                  <Label className="text-destructive">Errors (First 10):</Label>
                  <div className="bg-destructive/10 p-4 rounded-md space-y-1 max-h-40 overflow-auto">
                    {importResult.errors.map((error, idx) => (
                      <p key={idx} className="text-sm text-destructive">{error}</p>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
};