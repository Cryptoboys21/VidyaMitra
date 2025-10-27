import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Brain, Clock, MessageCircle, Lightbulb, TrendingUp } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";

interface LiveProgressIndicatorProps {
  conceptsLearned: string[];
  questionsAsked: number;
  hintsUsed: number;
  timeSpentMinutes: number;
  sessionActive: boolean;
  formattedTime?: string;
}

export default function LiveProgressIndicator({
  conceptsLearned,
  questionsAsked,
  hintsUsed,
  timeSpentMinutes,
  sessionActive,
  formattedTime,
}: LiveProgressIndicatorProps) {
  const efficiency = questionsAsked > 0 ? ((questionsAsked - hintsUsed) / questionsAsked) * 100 : 100;

  return (
    <Card className={`transition-all ${sessionActive ? 'border-green-500 bg-green-50/10' : ''}`}>
      <CardContent className="pt-6">
        <div className="space-y-4">
          {/* Session Status */}
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <div className={`w-2 h-2 rounded-full ${sessionActive ? 'bg-green-500 animate-pulse' : 'bg-gray-400'}`} />
              <span className="text-sm font-medium">
                {sessionActive ? 'Learning in Progress' : 'Session Paused'}
              </span>
            </div>
            {formattedTime && (
              <Badge variant="secondary" className="font-mono">
                <Clock className="w-3 h-3 mr-1" />
                {formattedTime}
              </Badge>
            )}
          </div>

          {/* Stats Grid */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
            <motion.div
              key={questionsAsked}
              initial={{ scale: 1 }}
              animate={{ scale: [1, 1.1, 1] }}
              transition={{ duration: 0.3 }}
              className="flex flex-col items-center p-3 bg-blue-50 rounded-lg"
            >
              <MessageCircle className="w-4 h-4 text-blue-500 mb-1" />
              <span className="text-2xl font-bold text-blue-600">{questionsAsked}</span>
              <span className="text-xs text-muted-foreground">Questions</span>
            </motion.div>

            <motion.div
              key={conceptsLearned.length}
              initial={{ scale: 1 }}
              animate={{ scale: [1, 1.1, 1] }}
              transition={{ duration: 0.3 }}
              className="flex flex-col items-center p-3 bg-purple-50 rounded-lg"
            >
              <Brain className="w-4 h-4 text-purple-500 mb-1" />
              <span className="text-2xl font-bold text-purple-600">{conceptsLearned.length}</span>
              <span className="text-xs text-muted-foreground">Concepts</span>
            </motion.div>

            <motion.div
              key={hintsUsed}
              initial={{ scale: 1 }}
              animate={{ scale: [1, 1.1, 1] }}
              transition={{ duration: 0.3 }}
              className="flex flex-col items-center p-3 bg-orange-50 rounded-lg"
            >
              <Lightbulb className="w-4 h-4 text-orange-500 mb-1" />
              <span className="text-2xl font-bold text-orange-600">{hintsUsed}</span>
              <span className="text-xs text-muted-foreground">Hints</span>
            </motion.div>

            <div className="flex flex-col items-center p-3 bg-green-50 rounded-lg">
              <TrendingUp className="w-4 h-4 text-green-500 mb-1" />
              <span className="text-2xl font-bold text-green-600">{Math.round(efficiency)}%</span>
              <span className="text-xs text-muted-foreground">Efficiency</span>
            </div>
          </div>

          {/* Efficiency Progress Bar */}
          <div className="space-y-1">
            <div className="flex items-center justify-between text-xs text-muted-foreground">
              <span>Learning Efficiency</span>
              <span>{Math.round(efficiency)}%</span>
            </div>
            <Progress value={efficiency} className="h-2" />
          </div>

          {/* Recently Learned Concepts */}
          <AnimatePresence>
            {conceptsLearned.length > 0 && (
              <motion.div
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 'auto' }}
                exit={{ opacity: 0, height: 0 }}
                className="space-y-2"
              >
                <p className="text-xs font-medium text-muted-foreground">Recent Concepts:</p>
                <div className="flex flex-wrap gap-1">
                  {conceptsLearned.slice(-5).map((concept, idx) => (
                    <motion.div
                      key={concept}
                      initial={{ opacity: 0, scale: 0.8 }}
                      animate={{ opacity: 1, scale: 1 }}
                      transition={{ delay: idx * 0.1 }}
                    >
                      <Badge variant="secondary" className="text-xs capitalize">
                        ✨ {concept}
                      </Badge>
                    </motion.div>
                  ))}
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </CardContent>
    </Card>
  );
}
