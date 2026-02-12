import { useState } from "react";
import { useAuth, getFirebaseErrorMessage } from "@/hooks/use-auth";
import {
  ArrowRight,
  HeartHandshake,
  Mail,
  Lock,
  User,
  Eye,
  EyeOff,
  CheckCircle2,
  AlertCircle,
  ArrowLeft,
} from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { Button } from "@/components/ui/button";
import { LogoBrand } from "@/components/LogoBrand";
import { AnimatedAuroraBackground } from "@/components/AnimatedAuroraBackground";

type Mode = "login" | "signup" | "forgot";

export default function Login() {
  const { login, signUp, resetPassword } = useAuth();

  const [mode, setMode] = useState<Mode>("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [name, setName] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [resetSent, setResetSent] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const switchMode = (newMode: Mode) => {
    setMode(newMode);
    setError("");
    setResetSent(false);
  };

  const validate = (): boolean => {
    if (!email.trim()) {
      setError("Please enter your email");
      return false;
    }
    if (!/\S+@\S+\.\S+/.test(email.trim())) {
      setError("Please enter a valid email");
      return false;
    }
    if (mode !== "forgot") {
      if (!password) {
        setError("Please enter your password");
        return false;
      }
      if (password.length < 6) {
        setError("Password must be at least 6 characters");
        return false;
      }
    }
    if (mode === "signup" && !name.trim()) {
      setError("Please enter your name");
      return false;
    }
    return true;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    if (!validate()) return;

    setIsSubmitting(true);
    try {
      if (mode === "login") {
        await login(email.trim(), password);
      } else if (mode === "signup") {
        await signUp(email.trim(), password, name.trim());
      } else {
        await resetPassword(email.trim());
        setResetSent(true);
      }
    } catch (err: any) {
      const code = err?.code || "";
      setError(getFirebaseErrorMessage(code));
    } finally {
      setIsSubmitting(false);
    }
  };

  const titles: Record<Mode, string> = {
    login: "Welcome Back",
    signup: "Create Account",
    forgot: "Reset Password",
  };

  const subtitles: Record<Mode, string> = {
    login: "Sign in to continue",
    signup: "Start your journey",
    forgot: "We'll send you a reset link",
  };

  return (
    <AnimatedAuroraBackground>
    <div className="min-h-screen flex flex-col items-center justify-center p-6">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6 }}
        className="w-full max-w-sm"
      >
        <div className="text-center mb-10">
          <LogoBrand size="lg" align="center" />
          <h1
            className="text-4xl mb-2 text-foreground"
            data-testid="text-auth-title"
          >
            {titles[mode]}
          </h1>
          <p className="text-muted-foreground text-base" data-testid="text-auth-subtitle">
            {subtitles[mode]}
          </p>
        </div>

        <AnimatePresence mode="wait">
          {resetSent ? (
            <motion.div
              key="reset-sent"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              className="bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-800 rounded-2xl p-6 mb-6 flex items-start gap-3"
            >
              <CheckCircle2 className="w-5 h-5 text-green-600 mt-0.5 flex-shrink-0" />
              <div>
                <p
                  className="text-green-800 dark:text-green-300 font-medium"
                  data-testid="text-reset-success"
                >
                  Password reset link sent!
                </p>
                <p className="text-green-700 dark:text-green-400 text-sm mt-1">
                  Check your email inbox and follow the link.
                </p>
              </div>
            </motion.div>
          ) : null}
        </AnimatePresence>

        <div className="glass-card p-8 rounded-3xl">
          <form onSubmit={handleSubmit} className="space-y-4">
            {mode === "signup" && (
              <div className="space-y-2">
                <label
                  htmlFor="name"
                  className="text-sm font-medium text-foreground ml-1"
                >
                  Full Name
                </label>
                <div className="relative">
                  <User className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-muted-foreground" />
                  <input
                    id="name"
                    type="text"
                    placeholder="Your name"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="w-full pl-12 pr-5 py-4 rounded-xl bg-secondary/30 border border-transparent focus:bg-white dark:focus:bg-background focus:border-primary/50 focus:ring-4 focus:ring-primary/10 transition-all outline-none text-lg placeholder:text-muted-foreground/50"
                    data-testid="input-name"
                    autoComplete="name"
                  />
                </div>
              </div>
            )}

            <div className="space-y-2">
              <label
                htmlFor="email"
                className="text-sm font-medium text-foreground ml-1"
              >
                Email
              </label>
              <div className="relative">
                <Mail className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-muted-foreground" />
                <input
                  id="email"
                  type="email"
                  placeholder="you@example.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full pl-12 pr-5 py-4 rounded-xl bg-secondary/30 border border-transparent focus:bg-white dark:focus:bg-background focus:border-primary/50 focus:ring-4 focus:ring-primary/10 transition-all outline-none text-lg placeholder:text-muted-foreground/50"
                  data-testid="input-email"
                  autoComplete="email"
                  autoFocus
                />
              </div>
            </div>

            {mode !== "forgot" && (
              <div className="space-y-2">
                <label
                  htmlFor="password"
                  className="text-sm font-medium text-foreground ml-1"
                >
                  Password
                </label>
                <div className="relative">
                  <Lock className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-muted-foreground" />
                  <input
                    id="password"
                    type={showPassword ? "text" : "password"}
                    placeholder={
                      mode === "signup"
                        ? "Min. 6 characters"
                        : "Enter password"
                    }
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="w-full pl-12 pr-14 py-4 rounded-xl bg-secondary/30 border border-transparent focus:bg-white dark:focus:bg-background focus:border-primary/50 focus:ring-4 focus:ring-primary/10 transition-all outline-none text-lg placeholder:text-muted-foreground/50"
                    data-testid="input-password"
                    autoComplete={
                      mode === "signup" ? "new-password" : "current-password"
                    }
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-4 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors"
                    data-testid="button-toggle-password"
                  >
                    {showPassword ? (
                      <EyeOff className="w-5 h-5" />
                    ) : (
                      <Eye className="w-5 h-5" />
                    )}
                  </button>
                </div>
              </div>
            )}

            {error && (
              <div className="flex items-start gap-2 bg-destructive/10 text-destructive rounded-xl p-3">
                <AlertCircle className="w-5 h-5 mt-0.5 flex-shrink-0" />
                <p className="text-sm" data-testid="text-auth-error">
                  {error}
                </p>
              </div>
            )}

            {mode === "login" && (
              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={() => switchMode("forgot")}
                  className="text-sm text-primary hover:underline"
                  data-testid="link-forgot-password"
                >
                  Forgot Password?
                </button>
              </div>
            )}

            <Button
              type="submit"
              disabled={isSubmitting}
              size="lg"
              className="w-full"
              data-testid="button-submit-auth"
            >
              {isSubmitting ? (
                <span className="animate-pulse">
                  {mode === "login"
                    ? "Signing in..."
                    : mode === "signup"
                      ? "Creating account..."
                      : "Sending..."}
                </span>
              ) : (
                <>
                  {mode === "login"
                    ? "Sign In"
                    : mode === "signup"
                      ? "Create Account"
                      : "Send Reset Link"}
                  <ArrowRight className="w-5 h-5 ml-2" />
                </>
              )}
            </Button>
          </form>
        </div>

        <div className="mt-8 text-center">
          {mode === "login" ? (
            <p className="text-muted-foreground">
              Don't have an account?{" "}
              <button
                onClick={() => switchMode("signup")}
                className="text-primary font-semibold hover:underline"
                data-testid="link-switch-signup"
              >
                Sign Up
              </button>
            </p>
          ) : (
            <button
              onClick={() => switchMode("login")}
              className="inline-flex items-center gap-1 text-primary font-semibold hover:underline"
              data-testid="link-switch-login"
            >
              <ArrowLeft className="w-4 h-4" />
              Back to Sign In
            </button>
          )}
        </div>
      </motion.div>
    </div>
    </AnimatedAuroraBackground>
  );
}
