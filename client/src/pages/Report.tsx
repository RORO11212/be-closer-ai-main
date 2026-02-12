import { useParams, Link } from "wouter";
import { useSessionReport } from "@/hooks/use-sessions";
import { motion } from "framer-motion";
import { CheckCircle2, Sparkles, ArrowLeft, Share2 } from "lucide-react";
import { BottomNav } from "@/components/BottomNav";

export default function Report() {
  const { id } = useParams();
  const { data: report, isLoading } = useSessionReport(Number(id));

  if (isLoading || !report) {
    return (
      <div className="min-h-screen bg-background flex flex-col items-center justify-center p-8 text-center">
        <div className="relative w-24 h-24 mb-8">
          <div className="absolute inset-0 border-4 border-primary/20 rounded-full"></div>
          <div className="absolute inset-0 border-4 border-primary rounded-full border-t-transparent animate-spin"></div>
          <Sparkles className="absolute inset-0 m-auto text-primary w-8 h-8 animate-pulse" />
        </div>
        <h2 className="text-2xl font-display mb-2">Analyzing Conflict...</h2>
        <p className="text-muted-foreground">Our AI is reviewing your responses to provide helpful insights.</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background pb-24">
      <div className="bg-primary/5 pt-12 pb-16 px-6 rounded-b-[3rem] relative overflow-hidden">
        {/* Decorative background */}
        <div className="absolute top-0 right-0 w-64 h-64 bg-primary/10 rounded-full blur-3xl -translate-y-1/2 translate-x-1/2" />
        
        <Link href="/" className="inline-flex items-center text-sm font-medium text-muted-foreground hover:text-primary mb-6 transition-colors">
          <ArrowLeft className="w-4 h-4 mr-1" /> Back to Home
        </Link>
        
        <div className="flex items-center gap-3 mb-4">
          <div className="w-10 h-10 rounded-full bg-primary flex items-center justify-center text-white shadow-lg shadow-primary/30">
            <CheckCircle2 className="w-6 h-6" />
          </div>
          <span className="text-sm font-bold uppercase tracking-wider text-primary">Report Ready</span>
        </div>
        
        <h1 className="text-3xl md:text-4xl leading-tight text-foreground mb-4">
          Here's how you can move forward.
        </h1>
      </div>

      <div className="px-6 -mt-10 relative z-10 space-y-6">
        {/* AI Analysis Card */}
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="glass-panel p-6 rounded-2xl"
        >
          <div className="flex items-center gap-2 mb-4 text-primary">
            <Sparkles className="w-5 h-5" />
            <h3 className="font-bold text-lg">AI Analysis</h3>
          </div>
          <p className="text-foreground/80 leading-relaxed whitespace-pre-wrap">
            {report.aiAnalysis}
          </p>
        </motion.div>

        {/* Actionable Tips */}
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="space-y-4"
        >
          <h3 className="text-lg font-bold px-1">Actionable Tips</h3>
          {report.actionableTips?.map((tip: string, idx: number) => (
            <div key={idx} className="bg-white border border-border/60 p-5 rounded-2xl shadow-sm flex gap-4 items-start">
              <div className="w-6 h-6 rounded-full bg-secondary text-secondary-foreground flex items-center justify-center text-xs font-bold flex-shrink-0 mt-0.5">
                {idx + 1}
              </div>
              <p className="text-foreground/90 text-sm leading-relaxed">{tip}</p>
            </div>
          ))}
        </motion.div>

        <button className="w-full btn-secondary flex items-center justify-center gap-2 mt-8">
          <Share2 className="w-4 h-4" /> Share with Partner
        </button>
      </div>

      <BottomNav />
    </div>
  );
}
