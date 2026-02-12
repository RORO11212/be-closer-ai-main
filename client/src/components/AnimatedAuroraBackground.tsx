import { useEffect, useRef, useState } from "react";

interface AnimatedAuroraBackgroundProps {
  children: React.ReactNode;
  className?: string;
  enableParticles?: boolean;
}

function useReducedMotion() {
  const [reduced, setReduced] = useState(false);
  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    setReduced(mq.matches);
    const handler = (e: MediaQueryListEvent) => setReduced(e.matches);
    mq.addEventListener("change", handler);
    return () => mq.removeEventListener("change", handler);
  }, []);
  return reduced;
}

function FloatingParticles() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let animationId: number;
    let particles: Array<{
      x: number;
      y: number;
      vx: number;
      vy: number;
      size: number;
      opacity: number;
      opacityDir: number;
    }> = [];

    const resize = () => {
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
    };
    resize();
    window.addEventListener("resize", resize);

    const count = Math.min(20, Math.floor(window.innerWidth / 80));
    for (let i = 0; i < count; i++) {
      particles.push({
        x: Math.random() * canvas.width,
        y: Math.random() * canvas.height,
        vx: (Math.random() - 0.5) * 0.15,
        vy: (Math.random() - 0.5) * 0.1,
        size: Math.random() * 2 + 0.5,
        opacity: Math.random() * 0.06 + 0.02,
        opacityDir: (Math.random() - 0.5) * 0.0004,
      });
    }

    const animate = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);

      for (const p of particles) {
        p.x += p.vx;
        p.y += p.vy;
        p.opacity += p.opacityDir;

        if (p.opacity <= 0.01 || p.opacity >= 0.1) p.opacityDir *= -1;
        if (p.x < -10) p.x = canvas.width + 10;
        if (p.x > canvas.width + 10) p.x = -10;
        if (p.y < -10) p.y = canvas.height + 10;
        if (p.y > canvas.height + 10) p.y = -10;

        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(255, 255, 255, ${p.opacity})`;
        ctx.fill();
      }

      animationId = requestAnimationFrame(animate);
    };

    animate();

    return () => {
      cancelAnimationFrame(animationId);
      window.removeEventListener("resize", resize);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      className="absolute inset-0 pointer-events-none z-[1]"
      aria-hidden="true"
    />
  );
}

export function AnimatedAuroraBackground({
  children,
  className = "",
  enableParticles = true,
}: AnimatedAuroraBackgroundProps) {
  const reducedMotion = useReducedMotion();

  return (
    <div className={`relative min-h-screen ${className}`}>
      <div className="fixed inset-0 z-0 pointer-events-none overflow-hidden" aria-hidden="true">
        <div className="absolute inset-0 bg-background" />

        {reducedMotion ? (
          <div
            className="absolute inset-0"
            style={{
              background: "radial-gradient(ellipse at 30% 20%, hsla(237, 100%, 67%, 0.06) 0%, transparent 60%), radial-gradient(ellipse at 70% 60%, hsla(263, 84%, 52%, 0.05) 0%, transparent 50%), radial-gradient(ellipse at 50% 90%, hsla(250, 80%, 70%, 0.04) 0%, transparent 40%)",
            }}
          />
        ) : (
          <>
            <div
              className="aurora-blob aurora-blob-1"
              style={{
                background: "radial-gradient(ellipse, hsla(237, 100%, 67%, 0.08) 0%, transparent 70%)",
              }}
            />
            <div
              className="aurora-blob aurora-blob-2"
              style={{
                background: "radial-gradient(ellipse, hsla(263, 84%, 52%, 0.07) 0%, transparent 70%)",
              }}
            />
            <div
              className="aurora-blob aurora-blob-3"
              style={{
                background: "radial-gradient(ellipse, hsla(250, 80%, 70%, 0.05) 0%, transparent 70%)",
              }}
            />
            <div
              className="aurora-blob aurora-blob-4"
              style={{
                background: "radial-gradient(ellipse, hsla(220, 90%, 95%, 0.04) 0%, transparent 70%)",
              }}
            />
          </>
        )}

        {enableParticles && !reducedMotion && <FloatingParticles />}
      </div>

      <div className="relative z-10">{children}</div>
    </div>
  );
}
