import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { CreditCard, Check, Loader2, Sparkles, Info } from "lucide-react";
import { useCurrency } from "@/contexts/CurrencyContext";

interface PaymentIntegrationProps {
  profile: any;
  currentSubscription?: any;
  onSuccess: () => void;
}

const plans = [
  {
    id: "basic",
    name: "Starter",
    price: 49,
    currency: "INR",
    features: [
      "10 AI-assisted questions/day",
      "Basic hint system",
      "Access to all subjects",
      "Community support",
    ],
    popular: false,
  },
  {
    id: "pro",
    name: "Standard",
    price: 99,
    currency: "INR",
    features: [
      "30 AI-assisted questions/day",
      "Advanced hint system with explanations",
      "Exam mode (JEE/NEET)",
      "Textbook-based learning paths",
      "Progress analytics",
      "Email support",
    ],
    popular: true,
  },
  {
    id: "premium",
    name: "Premium",
    price: 199,
    currency: "INR",
    features: [
      "Unlimited AI-assisted questions",
      "Priority AI responses",
      "All exam modes",
      "Personalized learning roadmaps",
      "Advanced analytics & insights",
      "Weekly progress reports for parents",
      "Priority support",
    ],
    popular: false,
  },
];

export default function PaymentIntegration({
  profile,
  currentSubscription,
  onSuccess,
}: PaymentIntegrationProps) {
  const [loading, setLoading] = useState<string | null>(null);
  const { convertPrice, currencyCode } = useCurrency();

  const handleSubscribe = async (planId: string, amount: number) => {
    setLoading(planId);

    try {
      // Create Razorpay order
      const { data: orderData, error: orderError } = await supabase.functions.invoke(
        "create-payment-order",
        {
          body: {
            amount: amount * 100, // Convert to paise
            planId,
          },
        }
      );

      if (orderError) throw orderError;

      // Initialize Razorpay
      const options = {
        key: orderData.razorpayKeyId,
        amount: orderData.amount,
        currency: "INR",
        name: "LearnAI",
        description: `${plans.find((p) => p.id === planId)?.name} Plan Subscription`,
        order_id: orderData.orderId,
        handler: async function (response: any) {
          try {
            // Verify payment
            const { error: verifyError } = await supabase.functions.invoke("verify-payment", {
              body: {
                razorpay_order_id: response.razorpay_order_id,
                razorpay_payment_id: response.razorpay_payment_id,
                razorpay_signature: response.razorpay_signature,
                planId,
              },
            });

            if (verifyError) throw verifyError;

            toast.success("🎉 Payment successful! Your subscription is now active.");
            onSuccess();
          } catch (error: any) {
            console.error("Payment verification error:", error);
            
            if (error.message?.includes('signature')) {
              toast.error("Payment verification failed: Invalid signature. Please contact support with your payment ID.");
            } else if (error.message?.includes('network') || error.message?.includes('fetch')) {
              toast.error("Network error verifying payment. Your payment may have succeeded - please check your email or contact support.");
            } else if (error.message?.includes('timeout')) {
              toast.error("Payment verification timed out. Please check your email to confirm or contact support.");
            } else {
              toast.error("Payment verification failed. If amount was deducted, contact support with payment ID.");
            }
          }
        },
        prefill: {
          name: profile.full_name,
          email: profile.email,
        },
        theme: {
          color: "#6366f1",
        },
        modal: {
          ondismiss: function () {
            setLoading(null);
            toast.info("Payment cancelled");
          },
        },
      };

      // @ts-ignore
      const razorpay = new window.Razorpay(options);
      razorpay.open();
    } catch (error: any) {
      console.error("Payment error:", error);
      
      if (error.message?.includes('429')) {
        toast.error('Too many payment attempts. Please wait a moment and try again.');
      } else if (error.message?.includes('network') || error.message?.includes('fetch')) {
        toast.error('Network error initiating payment. Please check your connection and try again.');
      } else if (error.message?.includes('order')) {
        toast.error('Failed to create payment order. Please try again or contact support.');
      } else if (error.message?.includes('razorpay') || error.message?.includes('gateway')) {
        toast.error('Payment gateway error. Please try again in a few minutes.');
      } else {
        toast.error(error.message || "Failed to initiate payment. Please try again or contact support.");
      }
    } finally {
      setLoading(null);
    }
  };

  const isCurrentPlan = (planId: string) => {
    return currentSubscription?.plan_type === planId;
  };

  return (
    <div className="space-y-6">
      <div className="text-center space-y-2">
        <h2 className="text-3xl font-bold">Choose Your Plan</h2>
        <p className="text-muted-foreground">
          Unlock the full potential of AI-powered learning
        </p>
      </div>

      <div className="grid gap-6 md:grid-cols-3">
        {plans.map((plan) => (
          <Card
            key={plan.id}
            className={`relative ${
              plan.popular
                ? "border-primary shadow-lg ring-2 ring-primary/20"
                : "border-border"
            }`}
          >
            {plan.popular && (
              <div className="absolute -top-3 left-1/2 -translate-x-1/2">
                <Badge className="bg-gradient-to-r from-primary to-secondary">
                  <Sparkles className="w-3 h-3 mr-1" />
                  Most Popular
                </Badge>
              </div>
            )}

            <CardHeader>
              <CardTitle className="text-2xl">{plan.name}</CardTitle>
              <CardDescription>
                <div className="mt-4">
                  <span className="text-4xl font-bold text-foreground">
                    {convertPrice(plan.price)}
                  </span>
                  <span className="text-muted-foreground">/month</span>
                </div>
                {currencyCode !== 'INR' && (
                  <p className="text-xs text-muted-foreground mt-1">
                    ₹{plan.price} INR
                  </p>
                )}
              </CardDescription>
            </CardHeader>

            <CardContent className="space-y-4">
              <ul className="space-y-3">
                {plan.features.map((feature, idx) => (
                  <li key={idx} className="flex items-start gap-2">
                    <Check className="h-5 w-5 text-green-600 flex-shrink-0 mt-0.5" />
                    <span className="text-sm">{feature}</span>
                  </li>
                ))}
              </ul>

              <Button
                onClick={() => handleSubscribe(plan.id, plan.price)}
                disabled={loading !== null || isCurrentPlan(plan.id)}
                className={`w-full ${
                  plan.popular
                    ? "bg-gradient-to-r from-primary to-secondary"
                    : ""
                }`}
                variant={plan.popular ? "default" : "outline"}
              >
                {loading === plan.id ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Processing...
                  </>
                ) : isCurrentPlan(plan.id) ? (
                  "Current Plan"
                ) : (
                  <>
                    <CreditCard className="mr-2 h-4 w-4" />
                    Subscribe Now
                  </>
                )}
              </Button>

              {isCurrentPlan(plan.id) && (
                <Badge variant="secondary" className="w-full justify-center">
                  Active
                </Badge>
              )}
            </CardContent>
          </Card>
        ))}
      </div>

      <Card className="bg-muted/30">
        <CardContent className="pt-6">
          {currencyCode !== 'INR' && (
            <div className="flex items-center justify-center gap-2 text-xs text-muted-foreground mb-4 pb-4 border-b">
              <Info className="h-3 w-3" />
              <span>Payment will be processed in INR (Indian Rupees)</span>
            </div>
          )}
          <div className="flex items-center justify-center gap-4 text-sm text-muted-foreground">
            <div className="flex items-center gap-2">
              <Check className="h-4 w-4" />
              <span>Secure Payment</span>
            </div>
            <div className="flex items-center gap-2">
              <Check className="h-4 w-4" />
              <span>Cancel Anytime</span>
            </div>
            <div className="flex items-center gap-2">
              <Check className="h-4 w-4" />
              <span>7-Day Money Back</span>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
