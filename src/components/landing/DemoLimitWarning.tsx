import { AlertCircle, Sparkles, Zap } from "lucide-react";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { useNavigate } from "react-router-dom";
import { Progress } from "@/components/ui/progress";
import { useTranslation } from "@/hooks/useTranslation";
import { useCurrency } from "@/contexts/CurrencyContext";

interface DemoLimitWarningProps {
  questionsUsed: number;
  questionsLimit: number;
}

export default function DemoLimitWarning({ questionsUsed, questionsLimit }: DemoLimitWarningProps) {
  const navigate = useNavigate();
  const { t } = useTranslation();
  const { convertPrice } = useCurrency();
  const percentage = (questionsUsed / questionsLimit) * 100;
  const remaining = questionsLimit - questionsUsed;

  if (questionsUsed === 0) return null;

  return (
    <Alert className={`mb-6 ${percentage >= 100 ? 'border-destructive bg-destructive/10' : percentage >= 66 ? 'border-amber-500 bg-amber-500/10' : 'border-primary bg-primary/10'}`}>
      <AlertCircle className={`h-4 w-4 ${percentage >= 100 ? 'text-destructive' : percentage >= 66 ? 'text-amber-500' : 'text-primary'}`} />
      <AlertTitle className="flex items-center justify-between">
        <span>
          {percentage >= 100 
            ? (t('demo.limit.reached.title') || 'Demo Limit Reached')
            : remaining === 1
            ? (t('demo.limit.lastQuestion') || 'Last Free Question!')
            : (t('demo.limit.progress') || `${remaining} Free Questions Remaining`)
          }
        </span>
        {percentage < 100 && (
          <span className="text-sm font-normal">
            {questionsUsed}/{questionsLimit}
          </span>
        )}
      </AlertTitle>
      <AlertDescription className="space-y-3">
        {percentage < 100 ? (
          <>
            <Progress value={percentage} className="h-2 mt-2" />
            {remaining === 1 && (
              <div className="mt-3 space-y-2">
                <p className="font-medium text-foreground">
                  {t('demo.limit.lastQuestion.desc') || 'This is your last free question! See what you\'ll get with a full account:'}
                </p>
                <ul className="text-sm space-y-1 ml-4">
                  <li className="flex items-center gap-2">
                    <Sparkles className="h-3 w-3" />
                    <span>{t('demo.features.unlimited') || '20-100 questions per day (not just 3!)'}</span>
                  </li>
                  <li className="flex items-center gap-2">
                    <Zap className="h-3 w-3" />
                    <span>{t('demo.features.subjects') || 'All subjects unlocked'}</span>
                  </li>
                  <li className="flex items-center gap-2">
                    <Zap className="h-3 w-3" />
                    <span>{t('demo.features.progress') || 'Track your progress & learning history'}</span>
                  </li>
                  <li className="flex items-center gap-2">
                    <Zap className="h-3 w-3" />
                    <span>{t('demo.features.reports') || 'Daily parent reports'}</span>
                  </li>
                </ul>
              </div>
            )}
          </>
        ) : (
          <div className="space-y-3 mt-2">
            <p className="font-medium">
              {t('demo.limit.reached.message') || 'You\'ve experienced the power of our AI tutors! Ready to unlock unlimited learning?'}
            </p>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-2 text-sm">
              <div className="flex items-center gap-2 text-foreground/80">
                <Sparkles className="h-3 w-3 text-primary" />
                <span>{t('demo.premium.questions') || 'Up to 100 questions/day'}</span>
              </div>
              <div className="flex items-center gap-2 text-foreground/80">
                <Sparkles className="h-3 w-3 text-primary" />
                <span>{t('demo.premium.subjects') || 'All subjects & topics'}</span>
              </div>
              <div className="flex items-center gap-2 text-foreground/80">
                <Sparkles className="h-3 w-3 text-primary" />
                <span>{t('demo.premium.progress') || 'Progress tracking'}</span>
              </div>
              <div className="flex items-center gap-2 text-foreground/80">
                <Sparkles className="h-3 w-3 text-primary" />
                <span>{t('demo.premium.reports') || 'Daily parent updates'}</span>
              </div>
            </div>
            <div className="flex gap-2 pt-2">
              <Button 
                onClick={() => navigate('/pricing')}
                className="flex-1 bg-gradient-primary hover:opacity-90"
              >
                {t('demo.cta.viewPlans') || `View Plans - Starting ${convertPrice(49)}/month`}
              </Button>
              <Button 
                onClick={() => navigate('/auth')}
                variant="outline"
                className="flex-1"
              >
                {t('demo.cta.signUp') || 'Sign Up Free'}
              </Button>
            </div>
          </div>
        )}
      </AlertDescription>
    </Alert>
  );
}
