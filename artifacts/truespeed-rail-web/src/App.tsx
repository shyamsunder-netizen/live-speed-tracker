import { Switch, Route, Link, useLocation, Router as WouterRouter } from "wouter";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { Activity, History, Map as MapIcon, BarChart2, Settings as SettingsIcon } from "lucide-react";

import { GnssProvider } from "@/context/GnssContext";
import { SettingsProvider } from "@/context/SettingsContext";
import Dashboard from "@/pages/Dashboard";
import TripHistory from "@/pages/TripHistory";
import LiveMap from "@/pages/LiveMap";
import Analytics from "@/pages/Analytics";
import Settings from "@/pages/Settings";
import NotFound from "@/pages/not-found";

const queryClient = new QueryClient();

function Navigation() {
  const [location] = useLocation();
  
  return (
    <div className="fixed bottom-0 left-0 right-0 h-16 bg-card border-t border-border flex items-center justify-around px-2 z-50">
      <Link 
        href="/" 
        className={`p-3 flex items-center justify-center rounded-full transition-colors ${location === '/' ? 'text-primary bg-primary/10' : 'text-muted-foreground hover:text-foreground'}`}
        data-testid="link-dashboard"
      >
        <Activity size={24} />
      </Link>
      <Link 
        href="/map" 
        className={`p-3 flex items-center justify-center rounded-full transition-colors ${location === '/map' ? 'text-primary bg-primary/10' : 'text-muted-foreground hover:text-foreground'}`}
        data-testid="link-map"
      >
        <MapIcon size={24} />
      </Link>
      <Link 
        href="/analytics" 
        className={`p-3 flex items-center justify-center rounded-full transition-colors ${location === '/analytics' ? 'text-primary bg-primary/10' : 'text-muted-foreground hover:text-foreground'}`}
        data-testid="link-analytics"
      >
        <BarChart2 size={24} />
      </Link>
      <Link 
        href="/history" 
        className={`p-3 flex items-center justify-center rounded-full transition-colors ${location === '/history' ? 'text-primary bg-primary/10' : 'text-muted-foreground hover:text-foreground'}`}
        data-testid="link-history"
      >
        <History size={24} />
      </Link>
      <Link 
        href="/settings" 
        className={`p-3 flex items-center justify-center rounded-full transition-colors ${location === '/settings' ? 'text-primary bg-primary/10' : 'text-muted-foreground hover:text-foreground'}`}
        data-testid="link-settings"
      >
        <SettingsIcon size={24} />
      </Link>
    </div>
  );
}

function Router() {
  return (
    <div className="pb-16 min-h-[100dvh] flex flex-col">
      <Switch>
        <Route path="/" component={Dashboard} />
        <Route path="/map" component={LiveMap} />
        <Route path="/analytics" component={Analytics} />
        <Route path="/history" component={TripHistory} />
        <Route path="/settings" component={Settings} />
        <Route component={NotFound} />
      </Switch>
      <Navigation />
    </div>
  );
}

export default function App() {
  // Set dark mode explicitly on document
  if (typeof document !== 'undefined') {
    document.documentElement.classList.add('dark');
  }

  return (
    <QueryClientProvider client={queryClient}>
      <SettingsProvider>
        <GnssProvider>
          <TooltipProvider>
            <WouterRouter base={import.meta.env.BASE_URL.replace(/\/$/, "")}>
              <Router />
            </WouterRouter>
            <Toaster />
          </TooltipProvider>
        </GnssProvider>
      </SettingsProvider>
    </QueryClientProvider>
  );
}
