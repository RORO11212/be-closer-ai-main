import { useEffect, useState } from "react";
import { useParams, useLocation } from "wouter";
import { useQuestions, useLogStep } from "@/hooks/use-sessions";
import { motion, AnimatePresence } from "framer-motion";
import { ChevronRight, Check } from "lucide-react";
import clsx from "clsx";

export default function Wizard() {
  const { id } = useParams(); // sessionId
  const [, setLocation] = useLocation();
  const sessionId = Number(id);

  const { data: questions, isLoading } = useQuestions();
  const { mutate: logStep, isPending } = useLogStep();

  const [currentStepIndex, setCurrentStepIndex] = useState(0);
  const [answer, setAnswer] = useState("");
  
  const currentQuestion = questions ? questions[currentStepIndex] : null;
  const isLastQuestion = questions ? currentStepIndex === questions.length - 1 : false;

  // Reset answer when step changes
  useEffect(() => {
    setAnswer("");
  }, [currentStepIndex]);

  const handleNext = () => {
    if (!currentQuestion) return;

    logStep(
      {
        sessionId,
        stepId: currentQuestion.id,
        question: currentQuestion.text,
        answer,
      },
      {
        onSuccess: () => {
          if (isLastQuestion) {
            setLocation(`/session/${sessionId}/report`);
          } else {
            setCurrentStepIndex((prev) => prev + 1);
          }
        },
      }
    );
  };

  if (isLoading || !questions) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="flex flex-col items-center gap-4">
          <div className="w-12 h-12 border-4 border-primary/30 border-t-primary rounded-full animate-spin" />
          <p className="text-muted-foreground animate-pulse">Loading reflection...</p>
        </div>
      </div>
    );
  }

  // Progress percentage
  const progress = ((currentStepIndex + 1) / questions.length) * 100;

  return (
    <div className="min-h-screen bg-background flex flex-col">
      {/* Header with progress */}
      <div className="pt-12 px-6 pb-4">
        <div className="flex justify-between text-xs font-medium text-muted-foreground mb-2 uppercase tracking-widest">
          <span>Reflection</span>
          <span>Step {currentStepIndex + 1} of {questions.length}</span>
        </div>
        <div className="h-2 bg-secondary rounded-full overflow-hidden">
          <motion.div 
            className="h-full bg-primary"
            initial={{ width: 0 }}
            animate={{ width: `${progress}%` }}
            transition={{ duration: 0.5 }}
          />
        </div>
      </div>

      {/* Main Question Area */}
      <div className="flex-1 flex flex-col px-6 py-4 max-w-lg mx-auto w-full">
        <AnimatePresence mode="wait">
          <motion.div
            key={currentStepIndex}
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -20 }}
            transition={{ duration: 0.3 }}
            className="flex-1 flex flex-col"
          >
            <h2 className="text-2xl md:text-3xl leading-tight mb-8 font-display mt-4">
              {currentQuestion?.text}
            </h2>

            <div className="flex-1">
              {currentQuestion?.type === "text" && (
                <textarea
                  value={answer}
                  onChange={(e) => setAnswer(e.target.value)}
                  placeholder="Type your thoughts here..."
                  className="w-full h-48 p-4 rounded-2xl bg-white border border-border focus:border-primary focus:ring-2 focus:ring-primary/10 transition-all resize-none text-lg outline-none placeholder:text-muted-foreground/40 shadow-sm"
                  autoFocus
                />
              )}

              {currentQuestion?.type === "scale" && (
                <div className="space-y-12 mt-8">
                  <div className="text-center text-6xl font-display font-bold text-primary">
                    {answer || "5"}
                  </div>
                  <input
                    type="range"
                    min="1"
                    max="10"
                    value={answer || "5"}
                    onChange={(e) => setAnswer(e.target.value)}
                    className="w-full h-2 bg-secondary rounded-lg appearance-none cursor-pointer accent-primary"
                  />
                  <div className="flex justify-between text-sm text-muted-foreground font-medium uppercase tracking-wider">
                    <span>Not at all</span>
                    <span>Very much</span>
                  </div>
                </div>
              )}

              {currentQuestion?.type === "yesno" && (
                <div className="grid grid-cols-2 gap-4 mt-8">
                  {['Yes', 'No'].map((option) => (
                    <button
                      key={option}
                      onClick={() => setAnswer(option)}
                      className={clsx(
                        "py-8 rounded-2xl font-bold text-xl border-2 transition-all duration-200",
                        answer === option
                          ? "border-primary bg-primary/5 text-primary shadow-lg shadow-primary/10"
                          : "border-border bg-white text-muted-foreground hover:border-primary/50"
                      )}
                    >
                      {option}
                    </button>
                  ))}
                </div>
              )}
            </div>
          </motion.div>
        </AnimatePresence>

        {/* Footer Actions */}
        <div className="py-6 mt-auto">
          <button
            onClick={handleNext}
            disabled={!answer || isPending}
            className="w-full btn-primary flex items-center justify-center disabled:opacity-50"
          >
            {isPending ? (
              "Saving..."
            ) : isLastQuestion ? (
              <>
                Generate Report <Check className="w-5 h-5 ml-2" />
              </>
            ) : (
              <>
                Next Question <ChevronRight className="w-5 h-5 ml-2" />
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
