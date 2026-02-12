import bgImage from "@assets/0A44CEB1-7812-469F-BAEC-8439C47B70E4_1770866006477.png";

interface DynamicBackgroundProps {
  children: React.ReactNode;
  className?: string;
}

export function DynamicBackground({ children, className = "" }: DynamicBackgroundProps) {
  return (
    <div className={`relative min-h-screen ${className}`}>
      <div
        className="fixed inset-0 z-0 pointer-events-none"
        aria-hidden="true"
      >
        <div
          className="absolute inset-0 bg-cover bg-center opacity-[0.04] dark:opacity-[0.08]"
          style={{ backgroundImage: `url(${bgImage})` }}
        />
        <div className="absolute inset-0 bg-gradient-to-b from-background/60 via-background/85 to-background" />
        <div className="absolute top-0 left-0 w-[500px] h-[500px] rounded-full opacity-[0.04] dark:opacity-[0.06] blur-[100px]"
          style={{ background: "linear-gradient(135deg, hsl(237 100% 67%), hsl(263 84% 52%))" }}
        />
        <div className="absolute bottom-0 right-0 w-[400px] h-[400px] rounded-full opacity-[0.03] dark:opacity-[0.05] blur-[80px]"
          style={{ background: "linear-gradient(135deg, hsl(263 84% 52%), hsl(170 59% 45%))" }}
        />
      </div>
      <div className="relative z-10">{children}</div>
    </div>
  );
}
