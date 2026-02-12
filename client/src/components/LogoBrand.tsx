import logoSrc from "@assets/AF85BC18-0D42-415B-BA61-8D485DF70EDE_1770891994269.png";
import { motion } from "framer-motion";

interface LogoBrandProps {
  size?: "sm" | "md" | "lg";
  align?: "left" | "center";
  className?: string;
}

export function LogoBrand({ size = "md", align = "left", className = "" }: LogoBrandProps) {
  const heightMap = {
    sm: 48,
    md: 48,
    lg: 56,
  };

  const h = heightMap[size];

  return (
    <motion.div
      className={`flex ${align === "center" ? "justify-center" : "justify-start"} px-4 pt-6 pb-3 ${className}`}
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.6, ease: "easeOut" }}
      data-testid="logo-brand"
    >
      <div className="relative inline-flex items-center justify-center">
        <div
          className="absolute inset-0 rounded-full gradient-primary opacity-15"
          style={{
            filter: "blur(18px)",
            transform: "scale(1.6)",
          }}
        />
        <motion.img
          src={logoSrc}
          alt="Be Closer AI"
          style={{ height: `${h}px`, width: "auto" }}
          className="object-contain relative z-10 logo-responsive"
          data-testid="img-logo"
          animate={{
            y: [0, -1.5, 0, 1.5, 0],
          }}
          transition={{
            duration: 4,
            ease: "easeInOut",
            repeat: Infinity,
            repeatType: "loop",
          }}
        />
      </div>
    </motion.div>
  );
}
