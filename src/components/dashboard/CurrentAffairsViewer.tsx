import { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Search, ExternalLink, Calendar, Tag } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import { format } from 'date-fns';

interface CurrentAffair {
  id: string;
  title: string;
  content: string;
  category: string;
  date: string;
  source_url?: string;
  tags?: string[];
  relevance_score?: number;
  source_organization?: string;
  source_citation?: string;
  verification_status?: string;
  importance_score?: number;
}

export const CurrentAffairsViewer = () => {
  const [affairs, setAffairs] = useState<CurrentAffair[]>([]);
  const [loading, setLoading] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const { toast } = useToast();

  const categories = [
    'all',
    'Polity',
    'Economy',
    'Environment',
    'Science & Technology',
    'International Relations',
    'Social Issues',
    'Geography',
    'History & Culture'
  ];

  useEffect(() => {
    fetchAffairs();
  }, [selectedCategory]);

  const fetchAffairs = async () => {
    setLoading(true);
    try {
      const { data, error } = await supabase.functions.invoke('fetch-current-affairs', {
        body: {
          category: selectedCategory === 'all' ? null : selectedCategory,
          limit: 20,
        },
      });

      if (error) throw error;
      setAffairs(data.affairs || []);
    } catch (error) {
      console.error('Error fetching current affairs:', error);
      toast({
        title: 'Error',
        description: 'Failed to load current affairs',
        variant: 'destructive',
      });
    } finally {
      setLoading(false);
    }
  };

  const filteredAffairs = affairs.filter(affair =>
    affair.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
    affair.content.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>Current Affairs</CardTitle>
          <CardDescription>
            Stay updated with the latest news relevant to UPSC/MPSC preparation
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex gap-2">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Search current affairs..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-10"
              />
            </div>
            <Button onClick={fetchAffairs} disabled={loading}>
              Refresh
            </Button>
          </div>

          <Tabs value={selectedCategory} onValueChange={setSelectedCategory}>
            <TabsList className="w-full flex-wrap h-auto">
              {categories.map((cat) => (
                <TabsTrigger key={cat} value={cat} className="flex-1">
                  {cat}
                </TabsTrigger>
              ))}
            </TabsList>

            <TabsContent value={selectedCategory} className="space-y-4 mt-4">
              {loading ? (
                <div className="text-center py-8 text-muted-foreground">
                  Loading current affairs...
                </div>
              ) : filteredAffairs.length === 0 ? (
                <div className="text-center py-8 text-muted-foreground">
                  No current affairs found
                </div>
              ) : (
                filteredAffairs.map((affair) => (
                  <Card key={affair.id} className="hover:shadow-md transition-shadow">
                    <CardHeader>
                      <div className="flex items-start justify-between gap-4">
                        <div className="space-y-2 flex-1">
                          <CardTitle className="text-lg">{affair.title}</CardTitle>
                          <div className="flex items-center gap-2 text-sm text-muted-foreground">
                            <Calendar className="h-4 w-4" />
                            {format(new Date(affair.date), 'PPP')}
                          </div>
                        </div>
                        <Badge variant="secondary">{affair.category}</Badge>
                      </div>
                    </CardHeader>
                    <CardContent className="space-y-4">
                      <p className="text-sm text-muted-foreground line-clamp-3">
                        {affair.content}
                      </p>
                      
                      {affair.tags && affair.tags.length > 0 && (
                        <div className="flex items-center gap-2 flex-wrap">
                          <Tag className="h-4 w-4 text-muted-foreground" />
                          {affair.tags.map((tag, idx) => (
                            <Badge key={idx} variant="outline" className="text-xs">
                              {tag}
                            </Badge>
                          ))}
                        </div>
                      )}

                      {affair.relevance_score && (
                        <div className="flex items-center gap-2">
                          <span className="text-sm font-medium">Relevance:</span>
                          <div className="flex-1 bg-secondary rounded-full h-2">
                            <div
                              className="bg-primary h-2 rounded-full"
                              style={{ width: `${affair.relevance_score}%` }}
                            />
                          </div>
                          <span className="text-sm text-muted-foreground">
                            {affair.relevance_score}%
                          </span>
                        </div>
                      )}

                      {affair.source_url && (
                        <Button
                          variant="outline"
                          size="sm"
                          className="gap-2"
                          onClick={() => window.open(affair.source_url, '_blank')}
                        >
                          <ExternalLink className="h-4 w-4" />
                          Read Full Article
                        </Button>
                      )}
                    </CardContent>
                  </Card>
                ))
              )}
            </TabsContent>
          </Tabs>
        </CardContent>
      </Card>
    </div>
  );
};