import { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { 
  UserCheck, UserX, Clock, Award, TrendingUp, 
  CheckCircle, XCircle, AlertCircle, Search 
} from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';

interface Expert {
  id: string;
  user_id: string;
  expert_name: string;
  qualification: string;
  specialization: string[];
  years_of_experience: number;
  verification_status: string;
  total_reviews_completed: number;
  accuracy_rating: number;
  created_at: string;
}

export const ExpertManagementDashboard = () => {
  const [experts, setExperts] = useState<Expert[]>([]);
  const [filteredExperts, setFilteredExperts] = useState<Expert[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterStatus, setFilterStatus] = useState<string>('all');
  const [loading, setLoading] = useState(false);
  const [stats, setStats] = useState({
    total: 0,
    verified: 0,
    pending: 0,
    rejected: 0,
    avgReviews: 0,
    avgAccuracy: 0
  });
  const { toast } = useToast();

  useEffect(() => {
    fetchExperts();
  }, []);

  useEffect(() => {
    filterExperts();
  }, [experts, searchTerm, filterStatus]);

  const fetchExperts = async () => {
    setLoading(true);
    try {
      const { data, error } = await supabase
        .from('expert_profiles')
        .select('*')
        .order('created_at', { ascending: false });

      if (error) throw error;
      
      const expertsData = data || [];
      setExperts(expertsData);
      
      // Calculate stats
      const verified = expertsData.filter(e => e.verification_status === 'verified').length;
      const pending = expertsData.filter(e => e.verification_status === 'pending').length;
      const rejected = expertsData.filter(e => e.verification_status === 'rejected').length;
      const avgReviews = expertsData.reduce((sum, e) => sum + e.total_reviews_completed, 0) / expertsData.length || 0;
      const avgAccuracy = expertsData.reduce((sum, e) => sum + (e.accuracy_rating || 0), 0) / expertsData.length || 0;
      
      setStats({
        total: expertsData.length,
        verified,
        pending,
        rejected,
        avgReviews: Math.round(avgReviews),
        avgAccuracy: Math.round(avgAccuracy * 100) / 100
      });
    } catch (error) {
      console.error('Error fetching experts:', error);
      toast({
        title: 'Error',
        description: 'Failed to load expert profiles',
        variant: 'destructive',
      });
    } finally {
      setLoading(false);
    }
  };

  const filterExperts = () => {
    let filtered = experts;
    
    if (filterStatus !== 'all') {
      filtered = filtered.filter(e => e.verification_status === filterStatus);
    }
    
    if (searchTerm) {
      filtered = filtered.filter(e =>
        e.expert_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        e.qualification.toLowerCase().includes(searchTerm.toLowerCase()) ||
        e.specialization.some(s => s.toLowerCase().includes(searchTerm.toLowerCase()))
      );
    }
    
    setFilteredExperts(filtered);
  };

  const updateExpertStatus = async (expertId: string, status: string) => {
    setLoading(true);
    try {
      const { error } = await supabase
        .from('expert_profiles')
        .update({ verification_status: status })
        .eq('id', expertId);

      if (error) throw error;

      toast({
        title: 'Status Updated',
        description: `Expert status updated to ${status}`,
      });
      
      fetchExperts();
    } catch (error) {
      console.error('Error updating expert status:', error);
      toast({
        title: 'Error',
        description: 'Failed to update expert status',
        variant: 'destructive',
      });
    } finally {
      setLoading(false);
    }
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'verified':
        return <Badge className="bg-green-500"><CheckCircle className="h-3 w-3 mr-1" />Verified</Badge>;
      case 'pending':
        return <Badge variant="secondary"><Clock className="h-3 w-3 mr-1" />Pending</Badge>;
      case 'rejected':
        return <Badge variant="destructive"><XCircle className="h-3 w-3 mr-1" />Rejected</Badge>;
      default:
        return <Badge variant="outline">{status}</Badge>;
    }
  };

  return (
    <div className="space-y-6">
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Experts</CardTitle>
            <UserCheck className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.total}</div>
            <p className="text-xs text-muted-foreground">
              {stats.verified} verified, {stats.pending} pending
            </p>
          </CardContent>
        </Card>
        
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Verified Experts</CardTitle>
            <CheckCircle className="h-4 w-4 text-green-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.verified}</div>
            <p className="text-xs text-muted-foreground">
              {Math.round((stats.verified / stats.total) * 100)}% of total
            </p>
          </CardContent>
        </Card>
        
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Avg Reviews</CardTitle>
            <Award className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.avgReviews}</div>
            <p className="text-xs text-muted-foreground">
              Per expert
            </p>
          </CardContent>
        </Card>
        
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Avg Accuracy</CardTitle>
            <TrendingUp className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.avgAccuracy}%</div>
            <p className="text-xs text-muted-foreground">
              Expert accuracy rating
            </p>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Expert Profiles</CardTitle>
          <CardDescription>Manage and verify expert reviewers</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            <div className="flex gap-4">
              <div className="relative flex-1">
                <Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                <Input
                  placeholder="Search by name, qualification, or specialization..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pl-10"
                />
              </div>
              <Tabs value={filterStatus} onValueChange={setFilterStatus}>
                <TabsList>
                  <TabsTrigger value="all">All</TabsTrigger>
                  <TabsTrigger value="verified">Verified</TabsTrigger>
                  <TabsTrigger value="pending">Pending</TabsTrigger>
                  <TabsTrigger value="rejected">Rejected</TabsTrigger>
                </TabsList>
              </Tabs>
            </div>

            <div className="space-y-4">
              {filteredExperts.map((expert) => (
                <Card key={expert.id}>
                  <CardContent className="p-6">
                    <div className="flex items-start justify-between">
                      <div className="flex-1">
                        <div className="flex items-center gap-3 mb-2">
                          <h3 className="text-lg font-semibold">{expert.expert_name}</h3>
                          {getStatusBadge(expert.verification_status)}
                        </div>
                        <p className="text-sm text-muted-foreground mb-3">{expert.qualification}</p>
                        <div className="flex flex-wrap gap-2 mb-3">
                          {expert.specialization.map((spec) => (
                            <Badge key={spec} variant="outline">{spec}</Badge>
                          ))}
                        </div>
                        <div className="grid grid-cols-3 gap-4 text-sm">
                          <div>
                            <span className="text-muted-foreground">Experience:</span>
                            <span className="ml-2 font-medium">{expert.years_of_experience} years</span>
                          </div>
                          <div>
                            <span className="text-muted-foreground">Reviews:</span>
                            <span className="ml-2 font-medium">{expert.total_reviews_completed}</span>
                          </div>
                          <div>
                            <span className="text-muted-foreground">Accuracy:</span>
                            <span className="ml-2 font-medium">{expert.accuracy_rating || 0}%</span>
                          </div>
                        </div>
                      </div>
                      {expert.verification_status === 'pending' && (
                        <div className="flex gap-2">
                          <Button
                            size="sm"
                            onClick={() => updateExpertStatus(expert.id, 'verified')}
                            disabled={loading}
                          >
                            <CheckCircle className="h-4 w-4 mr-1" />
                            Approve
                          </Button>
                          <Button
                            size="sm"
                            variant="destructive"
                            onClick={() => updateExpertStatus(expert.id, 'rejected')}
                            disabled={loading}
                          >
                            <XCircle className="h-4 w-4 mr-1" />
                            Reject
                          </Button>
                        </div>
                      )}
                      {expert.verification_status === 'verified' && (
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => updateExpertStatus(expert.id, 'suspended')}
                          disabled={loading}
                        >
                          <AlertCircle className="h-4 w-4 mr-1" />
                          Suspend
                        </Button>
                      )}
                    </div>
                  </CardContent>
                </Card>
              ))}
              
              {filteredExperts.length === 0 && (
                <div className="text-center py-12 text-muted-foreground">
                  No experts found matching your criteria
                </div>
              )}
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};
