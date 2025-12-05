import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Coins } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { supabase } from '@/integrations/supabase/client';

interface EduCoinsHeaderProps {
  onClick?: () => void;
}

export const EduCoinsHeader: React.FC<EduCoinsHeaderProps> = ({ onClick }) => {
  const [balance, setBalance] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchBalance = async () => {
      try {
        const { data: { session } } = await supabase.auth.getSession();
        if (!session) {
          setLoading(false);
          return;
        }

        const response = await supabase.functions.invoke('get-educoin-wallet', {
          headers: {
            Authorization: `Bearer ${session.access_token}`,
          },
        });

        if (response.data?.wallet) {
          setBalance(response.data.wallet.balance);
        }
      } catch (error) {
        console.error('Error fetching balance:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchBalance();

    // Set up realtime subscription for balance updates
    const channel = supabase
      .channel('educoin-balance')
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'educoin_wallets',
        },
        () => {
          fetchBalance();
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, []);

  if (loading) {
    return (
      <Button variant="ghost" size="sm" className="gap-2" disabled>
        <div className="w-5 h-5 rounded-full bg-amber-400/30 animate-pulse" />
        <span className="text-muted-foreground">---</span>
      </Button>
    );
  }

  if (balance === null) {
    return null;
  }

  return (
    <motion.div whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }}>
      <Button
        variant="outline"
        size="sm"
        onClick={onClick}
        className="gap-2 bg-gradient-to-r from-amber-50 to-orange-50 dark:from-amber-950/30 dark:to-orange-950/30 border-amber-300 dark:border-amber-700 hover:border-amber-400 dark:hover:border-amber-600"
      >
        <motion.div
          animate={{ rotate: [0, 10, -10, 0] }}
          transition={{ duration: 0.5, repeat: Infinity, repeatDelay: 3 }}
        >
          <Coins className="w-4 h-4 text-amber-500" />
        </motion.div>
        <span className="font-semibold text-amber-700 dark:text-amber-400">
          {balance.toLocaleString()}
        </span>
      </Button>
    </motion.div>
  );
};