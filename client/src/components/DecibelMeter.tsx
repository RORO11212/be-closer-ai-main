import { useEffect, useRef, useState } from "react";
import { motion } from "framer-motion";

interface DecibelMeterProps {
  active: boolean;
  onUpdate: (val: number) => void;
}

export function DecibelMeter({ active, onUpdate }: DecibelMeterProps) {
  const [volume, setVolume] = useState(0);
  const audioContextRef = useRef<AudioContext | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const dataArrayRef = useRef<Uint8Array | null>(null);
  const sourceRef = useRef<MediaStreamAudioSourceNode | null>(null);
  const rafIdRef = useRef<number | null>(null);

  useEffect(() => {
    if (!active) {
      if (audioContextRef.current) {
        audioContextRef.current.close();
        audioContextRef.current = null;
      }
      if (rafIdRef.current) {
        cancelAnimationFrame(rafIdRef.current);
      }
      setVolume(0);
      return;
    }

    const startAudio = async () => {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        audioContextRef.current = new (window.AudioContext || (window as any).webkitAudioContext)();
        analyserRef.current = audioContextRef.current.createAnalyser();
        analyserRef.current.fftSize = 256;
        sourceRef.current = audioContextRef.current.createMediaStreamSource(stream);
        sourceRef.current.connect(analyserRef.current);
        
        const bufferLength = analyserRef.current.frequencyBinCount;
        dataArrayRef.current = new Uint8Array(bufferLength);

        const updateMeter = () => {
          if (!analyserRef.current || !dataArrayRef.current) return;
          
          analyserRef.current.getByteFrequencyData(dataArrayRef.current);
          
          let sum = 0;
          for (let i = 0; i < bufferLength; i++) {
            sum += dataArrayRef.current[i];
          }
          const average = sum / bufferLength;
          
          // Normalize somewhat arbitrarily for UI visualization (0-100)
          const normalized = Math.min(100, Math.max(0, average * 1.5));
          
          setVolume(normalized);
          onUpdate(normalized);
          
          rafIdRef.current = requestAnimationFrame(updateMeter);
        };

        updateMeter();
      } catch (err) {
        console.error("Error accessing microphone:", err);
      }
    };

    startAudio();

    return () => {
      if (audioContextRef.current) {
        audioContextRef.current.close();
      }
      if (rafIdRef.current) {
        cancelAnimationFrame(rafIdRef.current);
      }
    };
  }, [active, onUpdate]);

  // Determine color based on volume intensity
  const getColor = () => {
    if (volume > 70) return "bg-destructive shadow-destructive/50"; // Red/Warning
    if (volume > 40) return "bg-amber-400 shadow-amber-400/50"; // Caution
    return "bg-primary shadow-primary/50"; // Calm
  };

  return (
    <div className="flex flex-col items-center justify-center py-8">
      <div className="relative w-48 h-48 flex items-center justify-center">
        {/* Outer glowing ring */}
        <motion.div 
          className={`absolute inset-0 rounded-full opacity-30 blur-xl transition-colors duration-300 ${getColor()}`}
          animate={{ scale: 1 + (volume / 100) * 0.5 }}
        />
        
        {/* Middle ring */}
        <motion.div 
          className={`absolute inset-4 rounded-full border-4 border-current opacity-20 transition-colors duration-300 ${volume > 70 ? 'text-destructive' : 'text-primary'}`}
          animate={{ scale: 1 + (volume / 100) * 0.2 }}
        />

        {/* Core circle */}
        <div className="relative z-10 text-center">
          <div className="text-4xl font-display font-bold text-foreground tabular-nums">
            {Math.round(volume)}
          </div>
          <div className="text-xs uppercase tracking-widest text-muted-foreground mt-1 font-medium">
            dB Level
          </div>
        </div>
      </div>
      
      <p className="mt-6 text-sm text-muted-foreground text-center max-w-[200px]">
        {volume > 70 
          ? "Voice levels are high. Try taking a deep breath." 
          : "Voice levels are calm. Good job."}
      </p>
    </div>
  );
}
