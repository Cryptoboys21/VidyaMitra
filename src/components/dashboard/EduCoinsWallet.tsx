import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  Coins, 
  TrendingUp, 
  Gift, 
  Clock, 
  ArrowUpRight, 
  ArrowDownRight,
  AlertTriangle,
  Sparkles,
  Target,
  Award,
  Calendar,
  RefreshCw,
  ChevronRight,
  Flame
} from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { ScrollArea } from '@/components/ui/scroll-area';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';
import { useCurrency } from '@/contexts/CurrencyContext';

interface WalletData {
  balance: number;
  lifetime_earned: number;
  lifetime_redeemed: number;
  monthly_earned: number;
  monthly_remaining: number;
  redemptions_this_month: number;
  redemptions_remaining: number;
  expiring_soon: number;
}

interface Transaction {
  id: string;
  transaction_type: 'earn' | 'redeem' | 'expire' | 'bonus';
  amount: number;
  source_type: string;
  description: string;
  created_at: string;
  expires_at?: string;
}

interface EduCoinsWalletProps {
  userId: string;
  onRedeemClick?: () => void;
}

const AnimatedCoin = ({ delay = 0 }: { delay?: number }) => (
  <motion.div
    initial={{ y: -20, opacity: 0, rotate: 0 }}
    animate={{ y: 0, opacity: 1, rotate: 360 }}
    transition={{ delay, duration: 0.6, type: 'spring' }}
    className="absolute"
    style={{
      left: `${Math.random() * 80 + 10}%`,
      top: `${Math.random() * 60 + 20}%`,
    }}
  >
    <div className="w-6 h-6 bg-gradient-to-br from-amber-400 to-amber-600 rounded-full shadow-lg flex items-center justify-center text-xs font-bold text-amber-900">
      E
    </div>
  </motion.div>
);

const CountUpAnimation = ({ value, duration = 1000 }: { value: number; duration?: number }) => {
  const [count, setCount] = useState(0);

  useEffect(() => {
    let start = 0;
    const end = value;
    const incrementTime = duration / end;
    
    if (end === 0) {
      setCount(0);
      return;
    }

    const timer = setInterval(() => {
      start += Math.ceil(end / 50);
      if (start >= end) {
        setCount(end);
        clearInterval(timer);
      } else {
        setCount(start);
      }
    }, 20);

    return () => clearInterval(timer);
  }, [value, duration]);

  return <span>{count.toLocaleString()}</span>;
};

export const EduCoinsWallet: React.FC<EduCoinsWalletProps> = ({ userId, onRedeemClick }) => {
  const { convertPrice } = useCurrency();
  const [wallet, setWallet] = useState<WalletData | null>(null);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [showCoinAnimation, setShowCoinAnimation] = useState(false);

  const fetchWalletData = async () => {
    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) return;

      const response = await supabase.functions.invoke('get-educoin-wallet', {
        headers: {
          Authorization: `Bearer ${session.access_token}`,
        },
      });

      if (response.error) throw response.error;

      const data = response.data;
      setWallet(data.wallet);
      setTransactions(data.transactions || []);
      
      // Trigger coin animation on load
      setShowCoinAnimation(true);
      setTimeout(() => setShowCoinAnimation(false), 2000);
    } catch (error) {
      console.error('Error fetching wallet:', error);
      toast.error('Failed to load wallet data');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    fetchWalletData();
  }, [userId]);

  const handleRefresh = () => {
    setRefreshing(true);
    fetchWalletData();
  };

  const getTransactionIcon = (type: string) => {
    switch (type) {
      case 'earn':
        return <ArrowUpRight className="w-4 h-4 text-green-500" />;
      case 'redeem':
        return <ArrowDownRight className="w-4 h-4 text-red-500" />;
      case 'expire':
        return <Clock className="w-4 h-4 text-orange-500" />;
      case 'bonus':
        return <Sparkles className="w-4 h-4 text-purple-500" />;
      default:
        return <Coins className="w-4 h-4 text-amber-500" />;
    }
  };

  const getSourceLabel = (source: string) => {
    const labels: Record<string, string> = {
      mastery_test: '📝 Mastery Test',
      streak: '🔥 Streak Bonus',
      module_mastery: '🎓 Module Mastery',
      daily_challenge: '⚡ Daily Challenge',
      redemption: '🎁 Voucher Redemption',
    };
    return labels[source] || source;
  };

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffMins = Math.floor(diffMs / 60000);
    const diffHours = Math.floor(diffMs / 3600000);
    const diffDays = Math.floor(diffMs / 86400000);

    if (diffMins < 60) return `${diffMins}m ago`;
    if (diffHours < 24) return `${diffHours}h ago`;
    if (diffDays < 7) return `${diffDays}d ago`;
    return date.toLocaleDateString();
  };

  if (loading) {
    return (
      <Card className="bg-gradient-to-br from-amber-50 to-orange-50 dark:from-amber-950/20 dark:to-orange-950/20 border-amber-200 dark:border-amber-800">
        <CardContent className="p-6">
          <div className="flex items-center justify-center h-48">
            <motion.div
              animate={{ rotate: 360 }}
              transition={{ duration: 1, repeat: Infinity, ease: 'linear' }}
            >
              <Coins className="w-12 h-12 text-amber-500" />
            </motion.div>
          </div>
        </CardContent>
      </Card>
    );
  }

  const monthlyProgress = wallet ? (wallet.monthly_earned / 2000) * 100 : 0;

  return (
    <div className="space-y-4">
      {/* Main Balance Card */}
      <Card className="relative overflow-hidden bg-gradient-to-br from-amber-400 via-orange-500 to-red-500 border-0 text-white">
        {/* Animated Background */}
        <div className="absolute inset-0 opacity-20">
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_30%_20%,rgba(255,255,255,0.3),transparent_50%)]" />
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_70%_80%,rgba(255,255,255,0.2),transparent_50%)]" />
        </div>

        {/* Floating Coins Animation */}
        <AnimatePresence>
          {showCoinAnimation && (
            <>
              {[...Array(6)].map((_, i) => (
                <AnimatedCoin key={i} delay={i * 0.1} />
              ))}
            </>
          )}
        </AnimatePresence>

        <CardContent className="relative p-6">
          <div className="flex items-start justify-between mb-6">
            <div>
              <p className="text-white/80 text-sm font-medium mb-1">Total Balance</p>
              <motion.div
                initial={{ scale: 0.5, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                className="flex items-baseline gap-2"
              >
                <span className="text-5xl font-bold">
                  <CountUpAnimation value={wallet?.balance || 0} />
                </span>
                <span className="text-xl font-semibold text-white/80">EduCoins</span>
              </motion.div>
              <p className="text-white/70 text-sm mt-1">
                ≈ {convertPrice((wallet?.balance || 0) / 10)} value
              </p>
            </div>
            <motion.div
              whileHover={{ rotate: 15, scale: 1.1 }}
              className="bg-white/20 backdrop-blur-sm rounded-2xl p-3"
            >
              <Coins className="w-10 h-10" />
            </motion.div>
          </div>

          {/* Quick Stats */}
          <div className="grid grid-cols-3 gap-4">
            <div className="bg-white/10 backdrop-blur-sm rounded-xl p-3 text-center">
              <TrendingUp className="w-5 h-5 mx-auto mb-1 text-white/80" />
              <p className="text-lg font-bold">{wallet?.lifetime_earned?.toLocaleString() || 0}</p>
              <p className="text-xs text-white/70">Lifetime Earned</p>
            </div>
            <div className="bg-white/10 backdrop-blur-sm rounded-xl p-3 text-center">
              <Gift className="w-5 h-5 mx-auto mb-1 text-white/80" />
              <p className="text-lg font-bold">{wallet?.lifetime_redeemed?.toLocaleString() || 0}</p>
              <p className="text-xs text-white/70">Total Redeemed</p>
            </div>
            <div className="bg-white/10 backdrop-blur-sm rounded-xl p-3 text-center">
              <Award className="w-5 h-5 mx-auto mb-1 text-white/80" />
              <p className="text-lg font-bold">{wallet?.redemptions_remaining || 3}</p>
              <p className="text-xs text-white/70">Redemptions Left</p>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Monthly Progress & Alerts */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* Monthly Earning Progress */}
        <Card className="bg-card border-border">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium flex items-center gap-2">
              <Target className="w-4 h-4 text-primary" />
              Monthly Earning Progress
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              <div className="flex justify-between text-sm">
                <span className="text-muted-foreground">This Month</span>
                <span className="font-semibold">{wallet?.monthly_earned || 0} / 2,000</span>
              </div>
              <Progress value={monthlyProgress} className="h-3" />
              <div className="flex justify-between text-xs text-muted-foreground">
                <span>Remaining: {wallet?.monthly_remaining || 2000} coins</span>
                <span>{Math.round(monthlyProgress)}% complete</span>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Expiring Soon Alert */}
        <Card className={`bg-card border-border ${(wallet?.expiring_soon || 0) > 0 ? 'border-orange-500/50' : ''}`}>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium flex items-center gap-2">
              <Clock className="w-4 h-4 text-orange-500" />
              Expiring Soon
            </CardTitle>
          </CardHeader>
          <CardContent>
            {(wallet?.expiring_soon || 0) > 0 ? (
              <div className="space-y-3">
                <div className="flex items-center gap-3">
                  <div className="bg-orange-100 dark:bg-orange-950/50 rounded-full p-2">
                    <AlertTriangle className="w-5 h-5 text-orange-500" />
                  </div>
                  <div>
                    <p className="font-semibold text-lg">{wallet?.expiring_soon} coins</p>
                    <p className="text-xs text-muted-foreground">expiring in 30 days</p>
                  </div>
                </div>
                <Button 
                  variant="outline" 
                  size="sm" 
                  className="w-full border-orange-500 text-orange-600 hover:bg-orange-50 dark:hover:bg-orange-950/50"
                  onClick={onRedeemClick}
                >
                  Redeem Now
                </Button>
              </div>
            ) : (
              <div className="flex items-center gap-3 text-muted-foreground">
                <div className="bg-green-100 dark:bg-green-950/50 rounded-full p-2">
                  <Sparkles className="w-5 h-5 text-green-500" />
                </div>
                <div>
                  <p className="font-medium text-foreground">All coins safe!</p>
                  <p className="text-xs">No coins expiring soon</p>
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Transaction History */}
      <Card className="bg-card border-border">
        <CardHeader className="flex flex-row items-center justify-between pb-2">
          <CardTitle className="text-base font-semibold flex items-center gap-2">
            <Calendar className="w-4 h-4" />
            Transaction History
          </CardTitle>
          <Button
            variant="ghost"
            size="sm"
            onClick={handleRefresh}
            disabled={refreshing}
          >
            <RefreshCw className={`w-4 h-4 ${refreshing ? 'animate-spin' : ''}`} />
          </Button>
        </CardHeader>
        <CardContent>
          <Tabs defaultValue="all" className="w-full">
            <TabsList className="grid w-full grid-cols-4 mb-4">
              <TabsTrigger value="all" className="text-xs">All</TabsTrigger>
              <TabsTrigger value="earn" className="text-xs">Earned</TabsTrigger>
              <TabsTrigger value="redeem" className="text-xs">Redeemed</TabsTrigger>
              <TabsTrigger value="bonus" className="text-xs">Bonus</TabsTrigger>
            </TabsList>

            {['all', 'earn', 'redeem', 'bonus'].map((tab) => (
              <TabsContent key={tab} value={tab}>
                <ScrollArea className="h-[300px]">
                  {transactions.length === 0 ? (
                    <div className="flex flex-col items-center justify-center h-48 text-muted-foreground">
                      <Coins className="w-12 h-12 mb-2 opacity-30" />
                      <p>No transactions yet</p>
                      <p className="text-xs">Start learning to earn EduCoins!</p>
                    </div>
                  ) : (
                    <div className="space-y-2">
                      {transactions
                        .filter((t) => tab === 'all' || t.transaction_type === tab)
                        .map((transaction, index) => (
                          <motion.div
                            key={transaction.id}
                            initial={{ opacity: 0, x: -20 }}
                            animate={{ opacity: 1, x: 0 }}
                            transition={{ delay: index * 0.05 }}
                            className="flex items-center justify-between p-3 rounded-lg bg-muted/50 hover:bg-muted transition-colors"
                          >
                            <div className="flex items-center gap-3">
                              <div className={`p-2 rounded-full ${
                                transaction.transaction_type === 'earn' ? 'bg-green-100 dark:bg-green-950/50' :
                                transaction.transaction_type === 'redeem' ? 'bg-red-100 dark:bg-red-950/50' :
                                transaction.transaction_type === 'bonus' ? 'bg-purple-100 dark:bg-purple-950/50' :
                                'bg-orange-100 dark:bg-orange-950/50'
                              }`}>
                                {getTransactionIcon(transaction.transaction_type)}
                              </div>
                              <div>
                                <p className="font-medium text-sm">{transaction.description}</p>
                                <p className="text-xs text-muted-foreground">
                                  {getSourceLabel(transaction.source_type)} • {formatDate(transaction.created_at)}
                                </p>
                              </div>
                            </div>
                            <div className={`font-bold ${
                              transaction.amount > 0 ? 'text-green-600 dark:text-green-400' : 'text-red-600 dark:text-red-400'
                            }`}>
                              {transaction.amount > 0 ? '+' : ''}{transaction.amount}
                            </div>
                          </motion.div>
                        ))}
                    </div>
                  )}
                </ScrollArea>
              </TabsContent>
            ))}
          </Tabs>
        </CardContent>
      </Card>

      {/* Redeem CTA */}
      {(wallet?.balance || 0) >= 500 && (
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
        >
          <Card className="bg-gradient-to-r from-primary/10 to-purple-500/10 border-primary/20">
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="bg-primary/20 rounded-full p-2">
                    <Gift className="w-6 h-6 text-primary" />
                  </div>
                  <div>
                    <p className="font-semibold">Ready to Redeem!</p>
                    <p className="text-sm text-muted-foreground">
                      You have enough coins for a {convertPrice(Math.floor((wallet?.balance || 0) / 100) * 10)} voucher
                    </p>
                  </div>
                </div>
                <Button onClick={onRedeemClick} className="gap-2">
                  Redeem Now
                  <ChevronRight className="w-4 h-4" />
                </Button>
              </div>
            </CardContent>
          </Card>
        </motion.div>
      )}
    </div>
  );
};