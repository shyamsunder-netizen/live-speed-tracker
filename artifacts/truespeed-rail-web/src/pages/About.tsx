import Footer from "@/components/Footer";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Github, Linkedin, ShieldCheck, Info, Navigation, Activity } from "lucide-react";

export default function About() {
  return (
    <div className="flex-1 flex flex-col p-4 gap-6 w-full max-w-2xl mx-auto px-4 md:px-6 overflow-y-auto pb-20">
      <div className="flex flex-col items-center justify-center py-6 text-center">
        <div className="w-16 h-16 rounded-full bg-primary/10 flex items-center justify-center mb-4 text-primary">
          <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="m12 14 4-4" />
            <path d="M3.34 16a10 10 0 1 1 17.32 0" />
          </svg>
        </div>
        <h1 className="text-2xl font-bold tracking-tight text-primary uppercase">LIVE SPEED TRACKER</h1>
        <p className="text-sm text-muted-foreground mt-1 font-mono">Version 1.0</p>
        <p className="text-sm mt-3 max-w-xs mx-auto">
          Professional real-time GPS speed monitoring and trip analytics platform
        </p>
      </div>

      <Card className="bg-card/50 border-border/50">
        <CardHeader className="pb-3 border-b border-border/50">
          <CardTitle className="text-sm text-muted-foreground uppercase tracking-wider flex items-center gap-2">
            <Activity size={16} /> Features
          </CardTitle>
        </CardHeader>
        <CardContent className="pt-4">
          <ul className="space-y-2 text-sm">
            <li className="flex items-start gap-2">
              <span className="w-1.5 h-1.5 rounded-full bg-primary mt-1.5 shrink-0" />
              Real-time GPS speed tracking with Kalman filtering
            </li>
            <li className="flex items-start gap-2">
              <span className="w-1.5 h-1.5 rounded-full bg-primary mt-1.5 shrink-0" />
              High-precision confidence scoring (HIGH/MEDIUM/LOW)
            </li>
            <li className="flex items-start gap-2">
              <span className="w-1.5 h-1.5 rounded-full bg-primary mt-1.5 shrink-0" />
              GPS quality badge (EXCELLENT/GOOD/MODERATE/POOR)
            </li>
            <li className="flex items-start gap-2">
              <span className="w-1.5 h-1.5 rounded-full bg-primary mt-1.5 shrink-0" />
              Automatic train mode, station, and tunnel detection
            </li>
            <li className="flex items-start gap-2">
              <span className="w-1.5 h-1.5 rounded-full bg-primary mt-1.5 shrink-0" />
              Live route map with route history
            </li>
            <li className="flex items-start gap-2">
              <span className="w-1.5 h-1.5 rounded-full bg-primary mt-1.5 shrink-0" />
              Recharts analytics (speed, distance, accuracy)
            </li>
            <li className="flex items-start gap-2">
              <span className="w-1.5 h-1.5 rounded-full bg-primary mt-1.5 shrink-0" />
              Trip logging with CSV/JSON export
            </li>
            <li className="flex items-start gap-2">
              <span className="w-1.5 h-1.5 rounded-full bg-primary mt-1.5 shrink-0" />
              Full-screen immersive speedometer mode
            </li>
            <li className="flex items-start gap-2">
              <span className="w-1.5 h-1.5 rounded-full bg-primary mt-1.5 shrink-0" />
              Progressive Web App — installable, works offline
            </li>
          </ul>
        </CardContent>
      </Card>

      <Card className="bg-card/50 border-border/50">
        <CardHeader className="pb-3 border-b border-border/50">
          <CardTitle className="text-sm text-muted-foreground uppercase tracking-wider flex items-center gap-2">
            <Navigation size={16} /> GPS Accuracy
          </CardTitle>
        </CardHeader>
        <CardContent className="pt-4 space-y-3 text-sm">
          <div className="flex flex-col gap-0.5">
            <div className="font-semibold text-success">EXCELLENT</div>
            <div className="text-muted-foreground">Accuracy &lt; 5m — ideal for precision tracking</div>
          </div>
          <div className="flex flex-col gap-0.5">
            <div className="font-semibold text-chart-3">GOOD</div>
            <div className="text-muted-foreground">5–10m — reliable speed measurement</div>
          </div>
          <div className="flex flex-col gap-0.5">
            <div className="font-semibold text-warning">MODERATE</div>
            <div className="text-muted-foreground">10–15m — usable with minor variance</div>
          </div>
          <div className="flex flex-col gap-0.5">
            <div className="font-semibold text-destructive">POOR</div>
            <div className="text-muted-foreground">&gt; 15m — speed display shows "---" until signal improves</div>
          </div>
        </CardContent>
      </Card>

      <Card className="bg-card/50 border-border/50">
        <CardHeader className="pb-3 border-b border-border/50">
          <CardTitle className="text-sm text-muted-foreground uppercase tracking-wider flex items-center gap-2">
            <ShieldCheck size={16} /> Privacy
          </CardTitle>
        </CardHeader>
        <CardContent className="pt-4">
          <ul className="space-y-2 text-sm text-muted-foreground">
            <li className="flex items-start gap-2">
              <span className="w-1 h-1 rounded-full bg-muted-foreground mt-2 shrink-0" />
              All GPS data is processed entirely on your device
            </li>
            <li className="flex items-start gap-2">
              <span className="w-1 h-1 rounded-full bg-muted-foreground mt-2 shrink-0" />
              No data is sent to any server
            </li>
            <li className="flex items-start gap-2">
              <span className="w-1 h-1 rounded-full bg-muted-foreground mt-2 shrink-0" />
              Trip history is stored locally in your browser
            </li>
            <li className="flex items-start gap-2">
              <span className="w-1 h-1 rounded-full bg-muted-foreground mt-2 shrink-0" />
              No account required — no tracking, no ads
            </li>
          </ul>
        </CardContent>
      </Card>

      <Card className="bg-card/50 border-border/50">
        <CardHeader className="pb-3 border-b border-border/50">
          <CardTitle className="text-sm text-muted-foreground uppercase tracking-wider flex items-center gap-2">
            <Info size={16} /> Developer
          </CardTitle>
        </CardHeader>
        <CardContent className="pt-4 text-center flex flex-col items-center">
          <p className="text-sm font-medium">Developed by Shyam Sunder</p>
          <div className="flex gap-4 mt-4">
            <a href="https://github.com/" target="_blank" rel="noopener noreferrer" className="p-2 rounded-full bg-card hover:bg-primary/10 hover:text-primary transition-colors border border-border">
              <Github size={20} />
            </a>
            <a href="https://linkedin.com/" target="_blank" rel="noopener noreferrer" className="p-2 rounded-full bg-card hover:bg-primary/10 hover:text-primary transition-colors border border-border">
              <Linkedin size={20} />
            </a>
          </div>
        </CardContent>
      </Card>

      <Footer />
    </div>
  );
}
