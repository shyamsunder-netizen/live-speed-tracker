import { useSettings } from "@/context/SettingsContext";
import { useGnss } from "@/context/GnssContext";
import { Link } from "wouter";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Button } from "@/components/ui/button";
import { Download, Trash2, RotateCcw, Info, FileJson } from "lucide-react";
import Footer from "@/components/Footer";

export default function Settings() {
  const { speedUnit, autoStartTracking, setSpeedUnit, setAutoStart, resetSettings } = useSettings();
  const { exportCSV, exportJSON, clearTrips } = useGnss();

  const handleClearTrips = () => {
    if (window.confirm("Are you sure you want to delete all saved trips? This cannot be undone.")) {
      clearTrips();
    }
  };

  const handleResetSettings = () => {
    if (window.confirm("Reset all settings to defaults?")) {
      resetSettings();
    }
  };

  return (
    <div className="flex-1 flex flex-col p-4 gap-6 w-full max-w-2xl mx-auto px-4 md:px-6 overflow-y-auto pb-20">
      <div className="flex justify-between items-center mb-2">
        <h1 className="text-xl font-bold tracking-tight text-primary uppercase">Settings</h1>
      </div>

      <Card className="bg-card/50 border-border/50">
        <CardHeader className="pb-3 border-b border-border/50">
          <CardTitle className="text-sm text-muted-foreground uppercase tracking-wider">Preferences</CardTitle>
        </CardHeader>
        <CardContent className="pt-4 flex flex-col gap-6">
          <div className="flex items-center justify-between">
            <div className="space-y-0.5">
              <Label className="text-base">Speed Unit</Label>
              <div className="text-sm text-muted-foreground">Select your preferred unit</div>
            </div>
            <div className="flex items-center gap-2">
              <span className={`text-sm ${speedUnit === 'kmh' ? 'text-primary font-bold' : 'text-muted-foreground'}`}>km/h</span>
              <Switch 
                checked={speedUnit === 'mph'} 
                onCheckedChange={(checked) => setSpeedUnit(checked ? 'mph' : 'kmh')}
                data-testid="switch-speed-unit"
              />
              <span className={`text-sm ${speedUnit === 'mph' ? 'text-primary font-bold' : 'text-muted-foreground'}`}>mph</span>
            </div>
          </div>

          <div className="flex items-center justify-between">
            <div className="space-y-0.5">
              <Label className="text-base">Auto-Start Tracking</Label>
              <div className="text-sm text-muted-foreground">Begin tracking on app launch</div>
            </div>
            <Switch 
              checked={autoStartTracking} 
              onCheckedChange={setAutoStart}
              data-testid="switch-auto-start"
            />
          </div>
        </CardContent>
      </Card>

      <Card className="bg-card/50 border-border/50">
        <CardHeader className="pb-3 border-b border-border/50">
          <CardTitle className="text-sm text-muted-foreground uppercase tracking-wider">Data Management</CardTitle>
        </CardHeader>
        <CardContent className="pt-4 flex flex-col gap-4">
          <Button variant="outline" className="w-full justify-start" onClick={exportCSV} data-testid="button-export-all-csv">
            <Download size={18} className="mr-3 text-primary" />
            Export All Data (CSV)
          </Button>
          <Button variant="outline" className="w-full justify-start" onClick={exportJSON} data-testid="button-export-all-json">
            <FileJson size={18} className="mr-3 text-primary" />
            Export All Data (JSON)
          </Button>
          <Button variant="outline" className="w-full justify-start text-destructive hover:bg-destructive/10 hover:text-destructive" onClick={handleClearTrips} data-testid="button-clear-all-trips">
            <Trash2 size={18} className="mr-3" />
            Clear All Trips
          </Button>
          <Button variant="outline" className="w-full justify-start text-warning hover:bg-warning/10 hover:text-warning" onClick={handleResetSettings} data-testid="button-reset-settings">
            <RotateCcw size={18} className="mr-3" />
            Reset Settings
          </Button>
        </CardContent>
      </Card>
      
      <Card className="bg-card/50 border-border/50">
        <CardHeader className="pb-3 border-b border-border/50">
          <CardTitle className="text-sm text-muted-foreground uppercase tracking-wider">About & Info</CardTitle>
        </CardHeader>
        <CardContent className="pt-4 flex flex-col gap-4">
          <Link href="/about" className="flex items-center gap-3 p-3 rounded-md hover:bg-muted/50 transition-colors border border-transparent hover:border-border cursor-pointer">
            <Info size={18} className="text-primary" />
            <span className="font-medium">About Live Speed Tracker</span>
          </Link>
        </CardContent>
      </Card>

      <Footer />
    </div>
  );
}
