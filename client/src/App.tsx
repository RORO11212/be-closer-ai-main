import { Switch, Route, Redirect } from "wouter";
import { queryClient } from "./lib/queryClient";
import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import NotFound from "@/pages/not-found";
import Login from "@/pages/Login";
import Home from "@/pages/Home";
import Wizard from "@/pages/Wizard";
import Report from "@/pages/Report";
import History from "@/pages/History";
import Profile from "@/pages/Profile";
import CoupleSetup from "@/pages/CoupleSetup";
import TherapistDashboard from "@/pages/TherapistDashboard";
import TherapistSharing from "@/pages/TherapistSharing";
import { useAuth } from "@/hooks/use-auth";

function PrivateRoute({ component: Component, ...rest }: any) {
  const { user, isLoading } = useAuth();

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="animate-pulse text-muted-foreground" data-testid="text-loading">
          Loading...
        </div>
      </div>
    );
  }

  if (!user) {
    return <Redirect to="/login" />;
  }

  return <Component {...rest} />;
}

function AuthRoute({ component: Component, ...rest }: any) {
  const { user, isLoading } = useAuth();

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="animate-pulse text-muted-foreground">Loading...</div>
      </div>
    );
  }

  if (user) {
    return <Redirect to="/" />;
  }

  return <Component {...rest} />;
}

function Router() {
  return (
    <Switch>
      <Route path="/login">
        <AuthRoute component={Login} />
      </Route>

      <Route path="/">
        <PrivateRoute component={Home} />
      </Route>
      <Route path="/history">
        <PrivateRoute component={History} />
      </Route>
      <Route path="/profile">
        <PrivateRoute component={Profile} />
      </Route>
      <Route path="/couple-setup">
        <PrivateRoute component={CoupleSetup} />
      </Route>
      <Route path="/session/:id/wizard">
        <PrivateRoute component={Wizard} />
      </Route>
      <Route path="/session/:id/report">
        <PrivateRoute component={Report} />
      </Route>

      <Route path="/therapist-sharing">
        <PrivateRoute component={TherapistSharing} />
      </Route>
      <Route path="/therapist-dashboard">
        <PrivateRoute component={TherapistDashboard} />
      </Route>

      <Route component={NotFound} />
    </Switch>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <Toaster />
        <Router />
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;
