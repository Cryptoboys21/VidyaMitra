import { useEffect, useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { ScrollArea } from "@/components/ui/scroll-area";
import { supabase } from "@/integrations/supabase/client";
import { BookOpen, CheckCircle2, AlertCircle, Eye } from "lucide-react";

interface TextbookMapping {
  textbook: any;
  reference: any;
  mappings: any[];
  confidence: number;
}

export default function TextbookMappingCard() {
  const [mapping, setMapping] = useState<TextbookMapping | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadMapping();
  }, []);

  const loadMapping = async () => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      // Get student's most recent mapped textbook
      const { data: textbooks, error: textbookError } = await supabase
        .from('textbook_indices')
        .select('*')
        .eq('student_id', user.id)
        .eq('mapping_status', 'mapped')
        .not('reference_textbook_id', 'is', null)
        .order('created_at', { ascending: false })
        .limit(1);

      if (textbookError) throw textbookError;
      if (!textbooks || textbooks.length === 0) {
        setLoading(false);
        return;
      }

      const textbook = textbooks[0];

      // Get reference textbook
      const { data: reference, error: refError } = await supabase
        .from('curriculum_textbook_references')
        .select('*')
        .eq('id', textbook.reference_textbook_id)
        .single();

      if (refError) throw refError;

      // Get mappings
      const { data: mappings, error: mappingsError } = await supabase
        .from('textbook_chapter_mapping')
        .select('*')
        .eq('student_textbook_id', textbook.id)
        .order('student_chapter_number', { ascending: true });

      if (mappingsError) throw mappingsError;

      setMapping({
        textbook,
        reference,
        mappings: mappings || [],
        confidence: textbook.mapping_confidence || 0
      });
    } catch (error) {
      console.error('Error loading mapping:', error);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <Card>
        <CardContent className="pt-6">
          <div className="text-center text-sm text-muted-foreground">Loading textbook info...</div>
        </CardContent>
      </Card>
    );
  }

  if (!mapping) {
    return null; // Don't show card if no mapping exists
  }

  const confidenceColor = mapping.confidence >= 80 ? "text-success" : mapping.confidence >= 60 ? "text-warning" : "text-muted-foreground";
  const statusBadge = mapping.textbook.user_confirmed ? (
    <Badge variant="outline" className="gap-1">
      <CheckCircle2 className="w-3 h-3" />
      Confirmed
    </Badge>
  ) : (
    <Badge variant="outline" className="gap-1">
      <AlertCircle className="w-3 h-3" />
      Auto-Mapped
    </Badge>
  );

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center justify-between">
          <span className="flex items-center gap-2">
            <BookOpen className="w-5 h-5" />
            Your Textbook
          </span>
          {statusBadge}
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className="space-y-4">
          <div>
            <div className="font-semibold mb-1">{mapping.textbook.book_title || "Your Textbook"}</div>
            <div className="text-sm text-muted-foreground">
              {mapping.textbook.subject} • Grade {mapping.textbook.grade_level}
            </div>
          </div>

          <div className="flex items-center justify-between p-3 bg-secondary/20 rounded-lg">
            <div>
              <div className="text-sm text-muted-foreground mb-1">Mapped to Curriculum</div>
              <div className="font-medium">{mapping.reference.book_title}</div>
              <div className="text-xs text-muted-foreground">
                {mapping.reference.curriculum_type} • {mapping.reference.total_chapters} chapters
              </div>
            </div>
          </div>

          <div className="flex items-center justify-between">
            <div>
              <div className="text-sm text-muted-foreground">Mapping Confidence</div>
              <div className={`text-2xl font-bold ${confidenceColor}`}>
                {Math.round(mapping.confidence)}%
              </div>
            </div>

            <Dialog>
              <DialogTrigger asChild>
                <Button variant="outline" size="sm">
                  <Eye className="w-4 h-4 mr-2" />
                  View Details
                </Button>
              </DialogTrigger>
              <DialogContent className="max-w-3xl max-h-[80vh] overflow-y-auto">
                <DialogHeader>
                  <DialogTitle>Textbook Mapping Details</DialogTitle>
                  <DialogDescription>
                    How your textbook chapters map to the {mapping.reference.curriculum_type} curriculum
                  </DialogDescription>
                </DialogHeader>

                <div className="space-y-4">
                  <div className="grid grid-cols-2 gap-4 p-4 bg-secondary/20 rounded-lg">
                    <div>
                      <div className="text-sm text-muted-foreground mb-1">Your Textbook</div>
                      <div className="font-semibold">{mapping.textbook.book_title || "Your Book"}</div>
                      <div className="text-sm">{mapping.mappings.length} chapters</div>
                    </div>
                    <div>
                      <div className="text-sm text-muted-foreground mb-1">Reference</div>
                      <div className="font-semibold">{mapping.reference.book_title}</div>
                      <div className="text-sm">{mapping.reference.total_chapters} chapters</div>
                    </div>
                  </div>

                  <div>
                    <h4 className="font-semibold mb-2">Chapter-by-Chapter Mapping</h4>
                    <ScrollArea className="h-[400px]">
                      <Table>
                        <TableHeader>
                          <TableRow>
                            <TableHead>Your Chapter</TableHead>
                            <TableHead>Reference Chapter</TableHead>
                            <TableHead>Coverage</TableHead>
                          </TableRow>
                        </TableHeader>
                        <TableBody>
                          {mapping.mappings.map((m: any) => (
                            <TableRow key={m.id}>
                              <TableCell>
                                <div className="font-medium">Ch {m.student_chapter_number}</div>
                                <div className="text-sm text-muted-foreground">{m.student_chapter_title}</div>
                                {m.student_topics && m.student_topics.length > 0 && (
                                  <div className="text-xs text-muted-foreground mt-1">
                                    {m.student_topics.length} topics
                                  </div>
                                )}
                              </TableCell>
                              <TableCell>
                                {m.reference_chapter_number ? (
                                  <>
                                    <div className="font-medium">Ch {m.reference_chapter_number}</div>
                                    <div className="text-sm text-muted-foreground">{m.reference_chapter_title}</div>
                                    {m.reference_topics && m.reference_topics.length > 0 && (
                                      <div className="text-xs text-muted-foreground mt-1">
                                        {m.reference_topics.length} topics
                                      </div>
                                    )}
                                  </>
                                ) : (
                                  <span className="text-sm text-muted-foreground">No direct match</span>
                                )}
                              </TableCell>
                              <TableCell>
                                <div className="flex items-center gap-2">
                                  {m.is_exact_match ? (
                                    <Badge variant="outline" className="gap-1">
                                      <CheckCircle2 className="w-3 h-3 text-success" />
                                      Exact
                                    </Badge>
                                  ) : (
                                    <span className="text-sm">{Math.round(m.match_confidence)}%</span>
                                  )}
                                </div>
                                {m.missing_topics && m.missing_topics.length > 0 && (
                                  <div className="text-xs text-muted-foreground mt-1">
                                    {m.missing_topics.length} topics in curriculum
                                  </div>
                                )}
                              </TableCell>
                            </TableRow>
                          ))}
                        </TableBody>
                      </Table>
                    </ScrollArea>
                  </div>
                </div>
              </DialogContent>
            </Dialog>
          </div>

          <div className="text-xs text-muted-foreground">
            AI learns from complete {mapping.reference.curriculum_type} syllabus, adapted to your textbook
          </div>
        </div>
      </CardContent>
    </Card>
  );
}