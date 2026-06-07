import { useGnss } from "@/context/GnssContext";
import { useSettings } from "@/context/SettingsContext";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Download, Trash2, Route, Clock, Calendar, Gauge, FileJson } from "lucide-react";
import Footer from "@/components/Footer";

function formatDuration(ms: number) {
  const totalSeconds = Math.floor(ms / 1000);
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;
  return `${hours.toString().padStart(2, '0')}:${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;
}

export default function TripHistory() {
  const { trips, deleteTrip, clearTrips, exportCSV, exportJSON } = useGnss();
  const { speedUnit } = useSettings();

  const handleClearAll = () => {
    if (window.confirm("Are you sure you want to delete all trips? This cannot be undone.")) {
      clearTrips();
    }
  };

  const speedUnitLabel = speedUnit === "mph" ? "mph" : "km/h";
  const convertSpeed = (kmh: number) => speedUnit === "mph" ? kmh * 0.621371 : kmh;

  return (
    <div className="flex-1 flex flex-col p-4 gap-4 w-full max-w-screen-xl mx-auto px-4 md:px-6 xl:px-8 pb-20">
      <div className="flex justify-between items-center mb-2">
        <h1 className="text-xl font-bold tracking-tight text-primary uppercase">JOURNEY LOG</h1>
        
        {trips.length > 0 && (
          <div className="flex gap-2">
            <Button size="sm" variant="outline" onClick={exportCSV} data-testid="button-export-csv" title="Export CSV" className="h-8 w-8 p-0">
              <Download size={14} />
            </Button>
            <Button size="sm" variant="outline" onClick={exportJSON} data-testid="button-export-json" title="Export JSON" className="h-8 w-8 p-0">
              <FileJson size={14} />
            </Button>
            <Button size="sm" variant="destructive" onClick={handleClearAll} data-testid="button-clear-trips" title="Clear All" className="h-8 w-8 p-0">
              <Trash2 size={14} />
            </Button>
          </div>
        )}
      </div>

      {trips.length === 0 ? (
        <Card className="border-dashed bg-transparent mt-8">
          <CardContent className="p-8 flex flex-col items-center justify-center text-center text-muted-foreground">
            <Route size={48} className="mb-4 opacity-20" />
            <p className="font-medium text-lg">No trips recorded</p>
            <p className="text-sm mt-1">Start a trip from the dashboard to log telemetry.</p>
          </CardContent>
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {trips.map((trip) => (
            <Card key={trip.id} className="bg-card/50 border-border/50">
              <CardContent className="p-4 flex flex-col gap-3">
                <div className="flex justify-between items-start border-b border-border/50 pb-3">
                  <div className="flex items-center gap-2 text-sm text-muted-foreground font-medium">
                    <Calendar size={14} className="text-primary" />
                    {new Date(trip.startTime).toLocaleDateString()} at {new Date(trip.startTime).toLocaleTimeString()}
                  </div>
                  <Button 
                    size="icon" 
                    variant="ghost" 
                    className="h-6 w-6 hover:bg-destructive/20 hover:text-destructive text-muted-foreground"
                    onClick={() => deleteTrip(trip.id)}
                    data-testid={`button-delete-trip-${trip.id}`}
                  >
                    <Trash2 size={14} />
                  </Button>
                </div>

                <div className="grid grid-cols-2 gap-y-3 gap-x-4">
                  <div className="flex flex-col gap-1">
                    <div className="text-[10px] text-muted-foreground uppercase font-bold tracking-wider flex items-center gap-1.5">
                      <Clock size={10} /> Duration
                    </div>
                    <div className="font-mono font-medium">{formatDuration(trip.durationMs)}</div>
                  </div>
                  <div className="flex flex-col gap-1">
                    <div className="text-[10px] text-muted-foreground uppercase font-bold tracking-wider flex items-center gap-1.5">
                      <Route size={10} /> Distance
                    </div>
                    <div className="font-mono font-medium">{trip.distanceKm.toFixed(2)} km</div>
                  </div>
                  <div className="flex flex-col gap-1">
                    <div className="text-[10px] text-muted-foreground uppercase font-bold tracking-wider flex items-center gap-1.5">
                      <Gauge size={10} /> Max Speed
                    </div>
                    <div className="font-mono font-medium">{convertSpeed(trip.maxSpeedKmh).toFixed(1)} {speedUnitLabel}</div>
                  </div>
                  <div className="flex flex-col gap-1">
                    <div className="text-[10px] text-muted-foreground uppercase font-bold tracking-wider flex items-center gap-1.5">
                      <Gauge size={10} /> Avg Speed
                    </div>
                    <div className="font-mono font-medium">{convertSpeed(trip.avgSpeedKmh).toFixed(1)} {speedUnitLabel}</div>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
      <Footer />
    </div>
  );
}
