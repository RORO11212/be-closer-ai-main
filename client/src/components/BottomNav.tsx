import { Link, useLocation } from "wouter";
import { Home, History, User, Handshake } from "lucide-react";
import clsx from "clsx";

export function BottomNav() {
  const [location] = useLocation();

  return (
    <nav className="fixed bottom-0 left-0 right-0 bg-card/90 dark:bg-card/80 backdrop-blur-lg border-t border-border/50 pb-safe pt-2 px-6 z-50" data-testid="nav-bottom">
      <div className="flex justify-around items-center max-w-md mx-auto h-16">
        <Link href="/" className={clsx("nav-item w-full", location === "/" && "active")} data-testid="nav-home">
          <Home className="w-6 h-6 mb-1" strokeWidth={location === "/" ? 2.5 : 2} />
          <span className="text-[10px] tracking-wide uppercase">Home</span>
        </Link>
        
        <Link href="/history" className={clsx("nav-item w-full", location === "/history" && "active")} data-testid="nav-history">
          <History className="w-6 h-6 mb-1" strokeWidth={location === "/history" ? 2.5 : 2} />
          <span className="text-[10px] tracking-wide uppercase">History</span>
        </Link>

        <Link href="/therapist-sharing" className={clsx("nav-item w-full", location === "/therapist-sharing" && "active")} data-testid="nav-therapists">
          <Handshake className="w-6 h-6 mb-1" strokeWidth={location === "/therapist-sharing" ? 2.5 : 2} />
          <span className="text-[10px] tracking-wide uppercase">Therapists</span>
        </Link>
        
        <Link href="/profile" className={clsx("nav-item w-full", location === "/profile" && "active")} data-testid="nav-profile">
          <User className="w-6 h-6 mb-1" strokeWidth={location === "/profile" ? 2.5 : 2} />
          <span className="text-[10px] tracking-wide uppercase">Profile</span>
        </Link>
      </div>
    </nav>
  );
}
