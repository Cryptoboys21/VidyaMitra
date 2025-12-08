import React, { useState, useEffect } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { Copy, Share2, Gift, Users, Trophy } from "lucide-react";
import { Badge } from "@/components/ui/badge";

interface ReferralSystemProps {
  userId: string;
}

export default function ReferralSystem({ userId }: ReferralSystemProps) {
  const [referralCode, setReferralCode] = useState<string>("");
  const [totalReferrals, setTotalReferrals] = useState(0);
  const [bonusQuestions, setBonusQuestions] = useState(0);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadReferralData();
  }, [userId]);

  const loadReferralData = async () => {
    try {
      // Check if user has a referral code
      const { data: existingCode } = await supabase
        .from("referral_codes")
        .select("*")
        .eq("user_id", userId)
        .single();

      if (existingCode) {
        setReferralCode(existingCode.code);
        setTotalReferrals(existingCode.total_referrals);
        setBonusQuestions(existingCode.bonus_questions_earned);
      } else {
        // Generate new code
        const { data: newCodeData } = await supabase.rpc("generate_referral_code");
        
        if (newCodeData) {
          const { error } = await supabase.from("referral_codes").insert({
            user_id: userId,
            code: newCodeData,
          });

          if (!error) {
            setReferralCode(newCodeData);
          }
        }
      }
    } catch (error: any) {
      console.error("Error loading referral data:", error);
      
      // Non-critical error - just log and use defaults
      if (error.message?.includes('network')) {
        toast.error('Network error loading referral data. Please refresh the page.');
      }
    } finally {
      setLoading(false);
    }
  };

  const copyToClipboard = () => {
    const referralUrl = `${window.location.origin}/auth?ref=${referralCode}`;
    navigator.clipboard.writeText(referralUrl);
    toast.success("Referral link copied to clipboard!");
  };

  const shareOnWhatsApp = () => {
    const message = `🎓 Join me on VidyaMitra - Get 20 FREE questions! Use my code: ${referralCode}\n\n${window.location.origin}/auth?ref=${referralCode}`;
    window.open(`https://wa.me/?text=${encodeURIComponent(message)}`, "_blank");
  };

  const shareOnTwitter = () => {
    const message = `🎓 Just unlocked 20 FREE AI tutoring questions on VidyaMitra! Join me using code: ${referralCode}`;
    const url = `${window.location.origin}/auth?ref=${referralCode}`;
    window.open(
      `https://twitter.com/intent/tweet?text=${encodeURIComponent(message)}&url=${encodeURIComponent(url)}`,
      "_blank"
    );
  };

  if (loading) {
    return <div className="animate-pulse h-64 bg-muted rounded-lg" />;
  }

  return (
    <Card className="border-primary/20">
      <CardHeader>
        <div className="flex items-center justify-between">
          <div>
            <CardTitle className="flex items-center gap-2">
              <Gift className="h-5 w-5 text-primary" />
              Refer & Earn
            </CardTitle>
            <CardDescription>
              Give 20 questions, Get 20 questions - Both win! 🎉
            </CardDescription>
          </div>
          {totalReferrals > 0 && (
            <Badge variant="secondary" className="text-lg px-4 py-2">
              <Trophy className="h-4 w-4 mr-2" />
              {bonusQuestions} Bonus Q's
            </Badge>
          )}
        </div>
      </CardHeader>

      <CardContent className="space-y-6">
        {/* Referral Code Display */}
        <div className="space-y-2">
          <label className="text-sm font-medium">Your Referral Code</label>
          <div className="flex gap-2">
            <Input
              value={referralCode}
              readOnly
              className="font-mono text-lg font-bold text-center"
            />
            <Button onClick={copyToClipboard} variant="outline" size="icon">
              <Copy className="h-4 w-4" />
            </Button>
          </div>
        </div>

        {/* Share Buttons */}
        <div className="grid grid-cols-2 gap-3">
          <Button
            onClick={shareOnWhatsApp}
            className="bg-green-600 hover:bg-green-700"
          >
            <Share2 className="h-4 w-4 mr-2" />
            WhatsApp
          </Button>
          <Button
            onClick={shareOnTwitter}
            className="bg-blue-500 hover:bg-blue-600"
          >
            <Share2 className="h-4 w-4 mr-2" />
            Twitter
          </Button>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-2 gap-4 pt-4 border-t">
          <div className="text-center">
            <div className="flex items-center justify-center text-3xl font-bold text-primary">
              <Users className="h-6 w-6 mr-2" />
              {totalReferrals}
            </div>
            <p className="text-sm text-muted-foreground mt-1">Friends Referred</p>
          </div>
          <div className="text-center">
            <div className="text-3xl font-bold text-green-600">
              +{bonusQuestions}
            </div>
            <p className="text-sm text-muted-foreground mt-1">Bonus Questions</p>
          </div>
        </div>

        {/* How it works */}
        <div className="bg-muted/50 rounded-lg p-4 space-y-2">
          <h4 className="font-semibold text-sm">How it works:</h4>
          <ul className="text-sm space-y-1 text-muted-foreground">
            <li>✅ Share your code with friends</li>
            <li>✅ They sign up and get 20 FREE questions</li>
            <li>✅ You get 20 FREE questions instantly!</li>
            <li>✅ Unlimited referrals = Unlimited questions!</li>
          </ul>
        </div>
      </CardContent>
    </Card>
  );
}
