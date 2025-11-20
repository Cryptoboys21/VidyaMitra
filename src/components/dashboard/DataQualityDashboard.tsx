import { useEffect, useState } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Badge } from "@/components/ui/badge";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { supabase } from "@/integrations/supabase/client";
import { CheckCircle2, AlertTriangle, Database, FileText } from "lucide-react";

interface QualityMetrics {
  category: string;
  totalRecords: number;
  verifiedRecords: number;
  missingCitations: number;
  completenessScore: number;
}

export const DataQualityDashboard = () => {
  const [metrics, setMetrics] = useState<QualityMetrics[]>([]);
  const [missingCitationsData, setMissingCitationsData] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    fetchQualityMetrics();
  }, []);

  const fetchQualityMetrics = async () => {
    setIsLoading(true);
    try {
      const categories = [
        { name: 'Constitutional Facts', table: 'constitutional_facts', citationField: 'source_citation' },
        { name: 'Historical Facts', table: 'historical_facts', citationField: 'source_citation' },
        { name: 'Case Law', table: 'case_law_database', citationField: 'source_citation' },
        { name: 'Economic Data', table: 'economic_data', citationField: 'source_citation' },
        { name: 'UPSC Questions', table: 'upsc_question_bank', citationField: 'explanation' },
      ];

      const metricsData: QualityMetrics[] = [];

      for (const category of categories) {
        const { data: allData } = await supabase
          .from(category.table as any)
          .select('*');

        const { data: verifiedData } = await supabase
          .from(category.table as any)
          .select('*')
          .eq('verification_status', 'verified');

        const { data: missingCitations } = await supabase
          .from(category.table as any)
          .select('*')
          .or(`${category.citationField}.is.null,${category.citationField}.eq.`);

        const totalRecords = allData?.length || 0;
        const verifiedRecords = verifiedData?.length || 0;
        const missingCount = missingCitations?.length || 0;

        metricsData.push({
          category: category.name,
          totalRecords,
          verifiedRecords,
          missingCitations: missingCount,
          completenessScore: totalRecords > 0 
            ? Math.round((verifiedRecords / totalRecords) * 100) 
            : 0
        });

        if (missingCount > 0 && missingCitations) {
          const mappedData = missingCitations.slice(0, 5).map((item: any) => ({
            category: category.name,
            title: item?.title,
            event_name: item?.event_name,
            case_name: item?.case_name,
            question_text: item?.question_text,
            ...item
          }));
          setMissingCitationsData(prev => [...prev, ...mappedData]);
        }
      }

      setMetrics(metricsData);
    } catch (error) {
      console.error("Error fetching quality metrics:", error);
    } finally {
      setIsLoading(false);
    }
  };

  const totalRecords = metrics.reduce((sum, m) => sum + m.totalRecords, 0);
  const totalVerified = metrics.reduce((sum, m) => sum + m.verifiedRecords, 0);
  const totalMissingCitations = metrics.reduce((sum, m) => sum + m.missingCitations, 0);
  const overallCompleteness = totalRecords > 0 ? Math.round((totalVerified / totalRecords) * 100) : 0;

  if (isLoading) {
    return <div className="text-center py-8 text-muted-foreground">Loading quality metrics...</div>;
  }

  return (
    <div className="space-y-6">
      {/* Overall Summary */}
      <div className="grid gap-4 md:grid-cols-4">
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium flex items-center gap-2">
              <Database className="h-4 w-4" />
              Total Records
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{totalRecords}</div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4 text-green-600" />
              Verified Records
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-green-600">{totalVerified}</div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium flex items-center gap-2">
              <AlertTriangle className="h-4 w-4 text-orange-600" />
              Missing Citations
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-orange-600">{totalMissingCitations}</div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium flex items-center gap-2">
              <FileText className="h-4 w-4" />
              Completeness
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{overallCompleteness}%</div>
            <Progress value={overallCompleteness} className="mt-2" />
          </CardContent>
        </Card>
      </div>

      {/* Category-wise Metrics */}
      <Card>
        <CardHeader>
          <CardTitle>Data Completeness by Category</CardTitle>
          <CardDescription>
            Track verification status and citation completeness for each data category
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Category</TableHead>
                <TableHead className="text-right">Total</TableHead>
                <TableHead className="text-right">Verified</TableHead>
                <TableHead className="text-right">Missing Citations</TableHead>
                <TableHead className="text-right">Completeness</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {metrics.map((metric) => (
                <TableRow key={metric.category}>
                  <TableCell className="font-medium">{metric.category}</TableCell>
                  <TableCell className="text-right">{metric.totalRecords}</TableCell>
                  <TableCell className="text-right text-green-600">{metric.verifiedRecords}</TableCell>
                  <TableCell className="text-right">
                    {metric.missingCitations > 0 ? (
                      <Badge variant="destructive">{metric.missingCitations}</Badge>
                    ) : (
                      <Badge variant="outline">0</Badge>
                    )}
                  </TableCell>
                  <TableCell className="text-right">
                    <div className="flex items-center justify-end gap-2">
                      <span className="text-sm font-medium">{metric.completenessScore}%</span>
                      <Progress value={metric.completenessScore} className="w-20" />
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      {/* Missing Citations Alert */}
      {totalMissingCitations > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-orange-600">
              <AlertTriangle className="h-5 w-5" />
              Records Missing Citations (Sample)
            </CardTitle>
            <CardDescription>
              These records need proper source citations to be fully verified
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Alert variant="destructive">
              <AlertDescription>
                <strong>Action Required:</strong> {totalMissingCitations} records are missing source citations.
                All verified data must have proper citations for credibility.
              </AlertDescription>
            </Alert>

            <div className="mt-4 space-y-2 max-h-64 overflow-auto">
              {missingCitationsData.slice(0, 10).map((item, idx) => (
                <div key={idx} className="border-l-4 border-orange-500 pl-4 py-2 bg-orange-50 dark:bg-orange-950">
                  <p className="text-sm font-medium">{item.category}</p>
                  <p className="text-sm text-muted-foreground">
                    {item.title || item.event_name || item.case_name || item.question_text || 'No title'}
                  </p>
                  <p className="text-xs text-orange-600">Missing citation</p>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Production Readiness Score */}
      <Card>
        <CardHeader>
          <CardTitle>Production Readiness Score</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-sm font-medium">Data Completeness</span>
              <span className="text-sm text-muted-foreground">{overallCompleteness}%</span>
            </div>
            <Progress value={overallCompleteness} />
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-sm font-medium">Citation Quality</span>
              <span className="text-sm text-muted-foreground">
                {totalRecords > 0 ? Math.round(((totalRecords - totalMissingCitations) / totalRecords) * 100) : 0}%
              </span>
            </div>
            <Progress 
              value={totalRecords > 0 ? ((totalRecords - totalMissingCitations) / totalRecords) * 100 : 0} 
            />
          </div>

          {overallCompleteness >= 50 && totalMissingCitations === 0 ? (
            <Alert>
              <CheckCircle2 className="h-4 w-4 text-green-600" />
              <AlertDescription className="text-green-600">
                <strong>Ready for Beta Launch!</strong> Data quality meets minimum requirements.
              </AlertDescription>
            </Alert>
          ) : (
            <Alert variant="destructive">
              <AlertTriangle className="h-4 w-4" />
              <AlertDescription>
                <strong>Not Ready:</strong> Need at least 50% verified data with complete citations.
              </AlertDescription>
            </Alert>
          )}
        </CardContent>
      </Card>
    </div>
  );
};