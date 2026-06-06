import { useEffect, useState } from "react";
import { useGnss } from "@/context/GnssContext";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Play, Square, Crosshair, Signal, Gauge, AlertTriangle, AlertCircle, Clock } from "lucide-react";

function formatDuration(ms: number) {
  const totalSeconds = Math.floor(ms / 1000);
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;
  return `${hours.toString().padStart(2, '0')}:${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;
}

function formatDistance(m: number) {
  if (m >= 1000) {
    return `${(m / 1000).toFixed(2)} km`;
  }
  return `${Math.round(m)} m`;
}

export default function Dashboard() {
  const { gnss, currentTrip, startTracking, stopTracking, startTrip, endTrip } = useGnss();
  const [now, setNow] = useState(Date.now());

  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, []);

  const stalenessSec = Math.floor(Math.max(0, now - gnss.lastUpdateMs) / 1000);
  
  const getConfidenceColor = (conf: string) => {
    switch (conf) {
      case 'HIGH': return 'bg-success/20 text-success border-success/30';
      case 'MEDIUM': return 'bg-warning/20 text-warning border-warning/30';
      case 'LOW': return 'bg-destructive/20 text-destructive border-destructive/30';
      default: return 'bg-muted text-muted-foreground';
    }
  };

  const currentTripAvgSpeed = currentTrip && currentTrip.speedSamples.length > 0 
    ? currentTrip.speedSamples.reduce((a, b) => a + b, 0) / currentTrip.speedSamples.length 
    : 0;

  return (
    <div className="flex-1 flex flex-col p-4 gap-4 w-full max-w-md mx-auto">
      {/* Header Actions */}
      <div className="flex justify-between items-center mb-2">
        <h1 className="text-xl font-bold tracking-tight text-primary">TRUESPEED</h1>
        <Button 
          variant={gnss.isTracking ? "destructive" : "default"}
          onClick={gnss.isTracking ? stopTracking : startTracking}
          data-testid="button-toggle-tracking"
        >
          {gnss.isTracking ? 'Stop Tracking' : 'Start Tracking'}
        </Button>
      </div>

      {gnss.error && (
        <div className="p-3 bg-destructive/10 border border-destructive/50 text-destructive rounded-md flex items-start gap-2 text-sm font-medium">
          <AlertTriangle className="shrink-0 mt-0.5" size={16} />
          <span>{gnss.error}</span>
        </div>
      )}

      {/* Main Speed Display */}
      <Card className="border-border/50 shadow-md relative overflow-hidden bg-card/80 backdrop-blur-sm">
        <CardContent className="p-6 flex flex-col items-center justify-center min-h-[220px]">
          {gnss.isTracking ? (
            gnss.isReliable ? (
              <div className="flex flex-col items-center">
                <div className="text-[5rem] font-bold leading-none tracking-tighter tabular-nums text-foreground">
                  {gnss.speedKmh.toFixed(1)}
                </div>
                <div className="text-muted-foreground font-medium tracking-widest mt-2 uppercase text-sm">
                  km/h
                </div>
              </div>
            ) : (
              <div className="flex flex-col items-center text-center px-4">
                <AlertCircle className="text-destructive mb-4" size={48} />
                <div className="text-xl font-bold text-destructive mb-1 uppercase tracking-wider">Low GPS Confidence</div>
                <div className="text-muted-foreground text-sm">Speed reading suppressed until accuracy improves.</div>
              </div>
            )
          ) : (
            <div className="flex flex-col items-center text-muted-foreground">
              <Signal size={48} className="mb-4 opacity-50" />
              <div className="text-lg font-medium">Tracking Offline</div>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Diagnostics */}
      <div className="grid grid-cols-2 gap-3">
        <Card className="bg-card/50">
          <CardContent className="p-3 flex flex-col gap-1">
            <div className="text-xs text-muted-foreground font-medium flex items-center gap-1.5 uppercase">
              <Crosshair size={12} /> Accuracy
            </div>
            <div className="text-lg font-mono text-foreground font-semibold">
              {gnss.isTracking ? `±${gnss.accuracyM.toFixed(0)}m` : '--'}
            </div>
          </CardContent>
        </Card>
        
        <Card className="bg-card/50">
          <CardContent className="p-3 flex flex-col gap-1">
            <div className="text-xs text-muted-foreground font-medium flex items-center gap-1.5 uppercase">
              <Signal size={12} /> Confidence
            </div>
            <div className="mt-1 flex items-center gap-2">
              <Badge variant="outline" className={`font-mono ${getConfidenceColor(gnss.confidence)}`}>
                {gnss.isTracking ? gnss.confidence : 'NONE'}
              </Badge>
              {gnss.isTracking && <span className="text-xs text-muted-foreground font-mono">{gnss.confidenceScore}%</span>}
            </div>
          </CardContent>
        </Card>

        <Card className="bg-card/50">
          <CardContent className="p-3 flex flex-col gap-1">
            <div className="text-xs text-muted-foreground font-medium flex items-center gap-1.5 uppercase">
              <Gauge size={12} /> Raw GPS
            </div>
            <div className="text-lg font-mono text-foreground font-semibold">
              {gnss.isTracking ? `${gnss.rawSpeedKmh.toFixed(1)}` : '--'} <span className="text-xs text-muted-foreground">km/h</span>
            </div>
          </CardContent>
        </Card>

        <Card className="bg-card/50">
          <CardContent className="p-3 flex flex-col gap-1">
            <div className="text-xs text-muted-foreground font-medium flex items-center gap-1.5 uppercase">
              <Clock size={12} /> Staleness
            </div>
            <div className={`text-lg font-mono font-semibold ${stalenessSec > 5 && gnss.isTracking ? 'text-warning' : 'text-foreground'}`}>
              {gnss.isTracking ? `${stalenessSec}s ago` : '--'}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Trip Section */}
      {gnss.isTracking && (
        <Card className="mt-4 border-border/50">
          <CardContent className="p-4 flex flex-col gap-4">
            <div className="flex justify-between items-center border-b border-border/50 pb-3">
              <h2 className="font-bold uppercase tracking-wider text-sm text-muted-foreground">Trip Session</h2>
              {currentTrip ? (
                <Button size="sm" variant="destructive" onClick={endTrip} data-testid="button-end-trip" className="h-8">
                  <Square size={14} className="mr-1.5" /> End Trip
                </Button>
              ) : (
                <Button size="sm" onClick={startTrip} data-testid="button-start-trip" className="h-8">
                  <Play size={14} className="mr-1.5" /> Start Trip
                </Button>
              )}
            </div>

            {currentTrip ? (
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <div className="text-xs text-muted-foreground uppercase mb-1">Duration</div>
                  <div className="font-mono text-lg">{formatDuration(now - currentTrip.startTime)}</div>
                </div>
                <div>
                  <div className="text-xs text-muted-foreground uppercase mb-1">Distance</div>
                  <div className="font-mono text-lg">{formatDistance(currentTrip.totalDistanceM)}</div>
                </div>
                <div>
                  <div className="text-xs text-muted-foreground uppercase mb-1">Max Speed</div>
                  <div className="font-mono text-lg">{currentTrip.maxSpeedKmh.toFixed(1)} <span className="text-xs text-muted-foreground">km/h</span></div>
                </div>
                <div>
                  <div className="text-xs text-muted-foreground uppercase mb-1">Avg Speed</div>
                  <div className="font-mono text-lg">{currentTripAvgSpeed.toFixed(1)} <span className="text-xs text-muted-foreground">km/h</span></div>
                </div>
              </div>
            ) : (
              <div className="text-center py-4 text-muted-foreground text-sm">
                No active trip. Start a trip to record duration, distance, and max speed.
              </div>
            )}
          </CardContent>
        </Card>
      )}
    </div>
  );
}
