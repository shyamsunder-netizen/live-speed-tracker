import { useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useGnss } from "@/context/GnssContext";
import { useSettings } from "@/context/SettingsContext";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Play, Square, Maximize, Minimize, AlertTriangle, Download, Share, Crosshair, Clock } from "lucide-react";
import Speedometer from "@/components/Speedometer";
import Footer from "@/components/Footer";

function formatDuration(ms: number) {
  const totalSeconds = Math.floor(ms / 1000);
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;
  return `${hours.toString().padStart(2, '0')}:${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;
}

function formatDistance(m: number) {
  if (m >= 1000) return `${(m / 1000).toFixed(2)} km`;
  return `${Math.round(m)} m`;
}

export default function Dashboard() {
  const { 
    gnss, currentTrip, lastCompletedTrip, startTracking, stopTracking, startTrip, endTrip, exportCSV, clearLastCompletedTrip 
  } = useGnss();
  const { speedUnit, autoStartTracking } = useSettings();
  
  const [now, setNow] = useState(Date.now());
  const [isFullscreen, setIsFullscreen] = useState(false);

  useEffect(() => {
    if (autoStartTracking && !gnss.isTracking && !gnss.error) {
      startTracking();
    }
  }, [autoStartTracking, gnss.isTracking, gnss.error, startTracking]);

  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, []);

  const displaySpeed = speedUnit === 'mph' ? gnss.speedKmh * 0.621371 : gnss.speedKmh;
  const unitLabel = speedUnit === 'mph' ? 'mph' : 'km/h';

  const gpsBadge = (() => {
    if (gnss.error || gnss.gpsQuality === 'POOR') return { dot: "bg-destructive", text: gnss.error ? "NO GPS SIGNAL" : "GPS POOR", color: "text-destructive border-destructive/30" };
    if (gnss.gpsQuality === 'EXCELLENT') return { dot: "bg-success", text: "GPS EXCELLENT", color: "text-success border-success/30" };
    if (gnss.gpsQuality === 'GOOD') return { dot: "bg-chart-3", text: "GPS GOOD", color: "text-chart-3 border-chart-3/30" };
    if (gnss.gpsQuality === 'MODERATE') return { dot: "bg-warning", text: "GPS MODERATE", color: "text-warning border-warning/30" };
    return { dot: "bg-muted", text: "GPS UNKNOWN", color: "text-muted-foreground border-border" };
  })();

  const currentTripAvgSpeed = currentTrip && currentTrip.speedSamples.length > 0 
    ? currentTrip.speedSamples.reduce((a, b) => a + b, 0) / currentTrip.speedSamples.length 
    : 0;
  const displayAvgSpeed = speedUnit === 'mph' ? currentTripAvgSpeed * 0.621371 : currentTripAvgSpeed;
  const displayMaxSpeed = currentTrip ? (speedUnit === 'mph' ? currentTrip.maxSpeedKmh * 0.621371 : currentTrip.maxSpeedKmh) : 0;

  const handleShare = () => {
    if (navigator.share && lastCompletedTrip) {
      navigator.share({
        title: 'LIVE SPEED TRACKER Journey',
        text: `I just completed a journey! Max speed: ${speedUnit === 'mph' ? (lastCompletedTrip.maxSpeedKmh * 0.621371).toFixed(1) + ' mph' : lastCompletedTrip.maxSpeedKmh.toFixed(1) + ' km/h'}, Distance: ${lastCompletedTrip.distanceKm.toFixed(2)} km, Duration: ${formatDuration(lastCompletedTrip.durationMs)}`,
      }).catch(console.error);
    }
  };

  const FullscreenView = () => (
    <motion.div 
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-[100] bg-background flex flex-col items-center justify-center p-6 landscape:flex-row landscape:justify-around"
    >
      <Button 
        variant="ghost" 
        size="icon" 
        className="absolute top-4 right-4 h-12 w-12 text-muted-foreground hover:text-foreground hover:bg-card/50"
        onClick={() => setIsFullscreen(false)}
        data-testid="button-exit-fullscreen"
      >
        <Minimize size={28} />
      </Button>
      
      <div className="flex flex-col items-center gap-6">
        <Badge variant="outline" className={`font-mono px-3 py-1 text-sm ${gpsBadge.color} bg-background`}>
          <span className={`w-2 h-2 rounded-full mr-2 ${gpsBadge.dot}`} />
          {gpsBadge.text}
        </Badge>
        
        <div className="w-[85vw] max-w-[500px] landscape:w-[60vh]">
          <Speedometer
            speedDisplay={displaySpeed}
            maxSpeedDisplay={speedUnit === 'mph' ? 180 : 300}
            isTracking={gnss.isTracking}
            isReliable={gnss.isReliable}
            unitLabel={unitLabel}
          />
        </div>

        <div className="flex items-center gap-2 mt-4 text-lg">
          <span className="text-muted-foreground uppercase font-bold tracking-wider text-sm">Confidence</span>
          <span className="font-mono text-foreground font-semibold">{gnss.confidenceScore}%</span>
        </div>
      </div>
    </motion.div>
  );

  return (
    <div className="flex-1 flex flex-col w-full max-w-screen-xl mx-auto px-4 md:px-6 xl:px-8 py-4 gap-4 relative pb-20">
      <AnimatePresence>
        {isFullscreen && <FullscreenView />}
      </AnimatePresence>

      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 mb-2">
        <h1 className="text-lg md:text-xl font-bold tracking-tight text-primary uppercase">LIVE SPEED TRACKER</h1>
        <div className="flex items-center gap-3">
          <Badge variant="outline" className={`font-mono px-2 py-0.5 text-xs ${gpsBadge.color} bg-card`}>
            <span className={`w-1.5 h-1.5 rounded-full mr-1.5 ${gpsBadge.dot}`} />
            {gpsBadge.text}
          </Badge>
          <Button 
            variant={gnss.isTracking ? "destructive" : "default"}
            onClick={gnss.isTracking ? stopTracking : startTracking}
            data-testid="button-toggle-tracking"
            size="sm"
          >
            {gnss.isTracking ? 'Stop Tracking' : 'Start Tracking'}
          </Button>
        </div>
      </div>

      <div className="flex flex-col xl:flex-row gap-6 w-full">
        {/* Left Column */}
        <div className="flex flex-col gap-4 xl:w-1/2">
          {/* Detection Badges */}
          {gnss.isTracking && (gnss.isTrainMode || gnss.isAtStation || gnss.isInTunnel) && (
            <div className="flex flex-wrap gap-2">
              {gnss.isInTunnel && (
                <Badge className="bg-destructive/20 text-destructive border-destructive/30 uppercase text-[10px]">
                  <AlertTriangle size={12} className="mr-1" /> GNSS SIGNAL LOST
                </Badge>
              )}
              {gnss.isTrainMode && (
                <Badge className="bg-primary/20 text-primary border-primary/30 uppercase text-[10px]">
                  <span className="w-1.5 h-1.5 rounded-full bg-primary mr-1" /> TRAIN MODE ACTIVE
                </Badge>
              )}
              {gnss.isAtStation && (
                <Badge className="bg-warning/20 text-warning border-warning/30 uppercase text-[10px]">
                  <span className="w-1.5 h-1.5 rounded-full bg-warning mr-1" /> AT STATION
                </Badge>
              )}
            </div>
          )}

          {/* Main Instrument Cluster */}
          <Card className="border-border/50 shadow-md relative overflow-hidden bg-card/80 backdrop-blur-sm">
            <Button 
              variant="ghost" 
              size="icon" 
              className="absolute top-2 right-2 h-8 w-8 text-muted-foreground z-10"
              onClick={() => setIsFullscreen(true)}
              data-testid="button-enter-fullscreen"
            >
              <Maximize size={16} />
            </Button>
            <CardContent className="p-4 pt-6 flex flex-col items-center">
              <Speedometer
                speedDisplay={displaySpeed}
                maxSpeedDisplay={speedUnit === 'mph' ? 180 : 300}
                isTracking={gnss.isTracking}
                isReliable={gnss.isReliable}
                unitLabel={unitLabel}
              />
            </CardContent>
          </Card>
        </div>

        {/* Right Column */}
        <div className="flex flex-col gap-4 xl:w-1/2">
          {/* Analytics Grid - Always Visible */}
          <div className="grid grid-cols-2 md:grid-cols-4 xl:grid-cols-4 gap-3">
            <Card className="bg-card/50">
              <CardContent className="p-2 flex flex-col gap-0.5 text-center items-center">
                <div className="text-[10px] text-muted-foreground font-bold tracking-wider uppercase">Accuracy</div>
                <div className="font-mono text-sm font-semibold">±{gnss.accuracyM.toFixed(0)}m</div>
              </CardContent>
            </Card>
            <Card className="bg-card/50">
              <CardContent className="p-2 flex flex-col gap-0.5 text-center items-center">
                <div className="text-[10px] text-muted-foreground font-bold tracking-wider uppercase">Confidence</div>
                <div className="font-mono text-sm font-semibold">{gnss.confidenceScore}%</div>
              </CardContent>
            </Card>
            <Card className="bg-card/50">
              <CardContent className="p-2 flex flex-col gap-0.5 text-center items-center">
                <div className="text-[10px] text-muted-foreground font-bold tracking-wider uppercase">Raw GPS</div>
                <div className="font-mono text-sm font-semibold">{(speedUnit === 'mph' ? gnss.rawSpeedKmh * 0.621371 : gnss.rawSpeedKmh).toFixed(1)} {unitLabel}</div>
              </CardContent>
            </Card>
            <Card className="bg-card/50">
              <CardContent className="p-2 flex flex-col gap-0.5 text-center items-center">
                <div className="text-[10px] text-muted-foreground font-bold tracking-wider uppercase">GPS Status</div>
                <div className="font-mono text-sm font-semibold">{gnss.gpsQuality}</div>
              </CardContent>
            </Card>
            <Card className="bg-card/50">
              <CardContent className="p-2 flex flex-col gap-0.5 text-center items-center">
                <div className="text-[10px] text-muted-foreground font-bold tracking-wider uppercase">Max Speed</div>
                <div className="font-mono text-sm font-semibold">{currentTrip ? displayMaxSpeed.toFixed(1) + " " + unitLabel : "0.0 " + unitLabel}</div>
              </CardContent>
            </Card>
            <Card className="bg-card/50">
              <CardContent className="p-2 flex flex-col gap-0.5 text-center items-center">
                <div className="text-[10px] text-muted-foreground font-bold tracking-wider uppercase">Avg Speed</div>
                <div className="font-mono text-sm font-semibold">{currentTrip ? displayAvgSpeed.toFixed(1) + " " + unitLabel : "0.0 " + unitLabel}</div>
              </CardContent>
            </Card>
            <Card className="bg-card/50">
              <CardContent className="p-2 flex flex-col gap-0.5 text-center items-center">
                <div className="text-[10px] text-muted-foreground font-bold tracking-wider uppercase">Distance</div>
                <div className="font-mono text-sm font-semibold">{formatDistance(gnss.distanceM)}</div>
              </CardContent>
            </Card>
            <Card className="bg-card/50">
              <CardContent className="p-2 flex flex-col gap-0.5 text-center items-center">
                <div className="text-[10px] text-muted-foreground font-bold tracking-wider uppercase">Duration</div>
                <div className="font-mono text-sm font-semibold">{currentTrip ? formatDuration(now - currentTrip.startTime) : "00:00:00"}</div>
              </CardContent>
            </Card>
          </div>

          {/* Trip Section */}
          <Card className="border-border/50 bg-card/60">
            <CardContent className="p-4 flex flex-col gap-3">
              <div className="flex justify-between items-center border-b border-border/50 pb-2">
                <h2 className="font-bold uppercase tracking-wider text-xs text-muted-foreground">Trip Session</h2>
                {currentTrip ? (
                  <Button size="sm" variant="destructive" onClick={endTrip} data-testid="button-end-trip" className="h-7 text-xs">
                    <Square size={12} className="mr-1.5" /> End Trip
                  </Button>
                ) : (
                  <Button size="sm" onClick={startTrip} data-testid="button-start-trip" className="h-7 text-xs">
                    <Play size={12} className="mr-1.5" /> Start Trip
                  </Button>
                )}
              </div>

              {currentTrip ? (
                <div className="grid grid-cols-2 gap-y-3 gap-x-4">
                  <div className="flex flex-col gap-0.5">
                    <div className="text-[10px] text-muted-foreground uppercase font-bold tracking-wider flex items-center gap-1">
                      <Clock size={10} /> Duration
                    </div>
                    <div className="font-mono text-base">{formatDuration(now - currentTrip.startTime)}</div>
                  </div>
                  <div className="flex flex-col gap-0.5">
                    <div className="text-[10px] text-muted-foreground uppercase font-bold tracking-wider flex items-center gap-1">
                      <Crosshair size={10} /> Distance
                    </div>
                    <div className="font-mono text-base">{formatDistance(currentTrip.totalDistanceM)}</div>
                  </div>
                  <div className="flex flex-col gap-0.5">
                    <div className="text-[10px] text-muted-foreground uppercase font-bold tracking-wider">Max Speed</div>
                    <div className="font-mono text-base">{displayMaxSpeed.toFixed(1)} <span className="text-[10px] text-muted-foreground">{unitLabel}</span></div>
                  </div>
                  <div className="flex flex-col gap-0.5">
                    <div className="text-[10px] text-muted-foreground uppercase font-bold tracking-wider">Avg Speed</div>
                    <div className="font-mono text-base">{displayAvgSpeed.toFixed(1)} <span className="text-[10px] text-muted-foreground">{unitLabel}</span></div>
                  </div>
                </div>
              ) : (
                <div className="text-center py-2 text-muted-foreground text-xs">
                  No active trip.
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>

      {/* Journey Complete Overlay */}
      <AnimatePresence>
        {lastCompletedTrip && (
          <motion.div 
            initial={{ opacity: 0, y: 50 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 50 }}
            className="fixed inset-x-4 bottom-20 z-40 bg-card border border-border shadow-2xl rounded-xl p-5 md:max-w-md md:mx-auto md:left-0 md:right-0"
          >
            <div className="flex justify-between items-center mb-4">
              <h3 className="font-bold text-lg text-primary uppercase">Journey Complete</h3>
            </div>
            
            <div className="grid grid-cols-2 gap-4 mb-5">
              <div>
                <div className="text-xs text-muted-foreground uppercase tracking-wider mb-1">Duration</div>
                <div className="font-mono">{formatDuration(lastCompletedTrip.durationMs)}</div>
              </div>
              <div>
                <div className="text-xs text-muted-foreground uppercase tracking-wider mb-1">Distance</div>
                <div className="font-mono">{lastCompletedTrip.distanceKm.toFixed(2)} km</div>
              </div>
              <div>
                <div className="text-xs text-muted-foreground uppercase tracking-wider mb-1">Max Speed</div>
                <div className="font-mono">{(speedUnit === 'mph' ? lastCompletedTrip.maxSpeedKmh * 0.621371 : lastCompletedTrip.maxSpeedKmh).toFixed(1)} {unitLabel}</div>
              </div>
              <div>
                <div className="text-xs text-muted-foreground uppercase tracking-wider mb-1">Avg Speed</div>
                <div className="font-mono">{(speedUnit === 'mph' ? lastCompletedTrip.avgSpeedKmh * 0.621371 : lastCompletedTrip.avgSpeedKmh).toFixed(1)} {unitLabel}</div>
              </div>
            </div>

            <div className="flex gap-2">
              <Button className="flex-1" variant="outline" onClick={exportCSV}>
                <Download size={16} className="mr-2" /> Export
              </Button>
              {typeof navigator.share !== 'undefined' && (
                <Button className="flex-1" variant="outline" onClick={handleShare}>
                  <Share size={16} className="mr-2" /> Share
                </Button>
              )}
              <Button className="flex-1" variant="default" onClick={clearLastCompletedTrip}>
                Close
              </Button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
      <Footer />
    </div>
  );
}
