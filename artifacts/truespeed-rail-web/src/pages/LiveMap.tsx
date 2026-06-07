import { useEffect } from "react";
import "leaflet/dist/leaflet.css";
import L from "leaflet";
import { MapContainer, TileLayer, Polyline, Marker, useMap } from "react-leaflet";
import { useGnss } from "@/context/GnssContext";
import { useSettings } from "@/context/SettingsContext";
import { Card, CardContent } from "@/components/ui/card";
import { Route } from "lucide-react";
import Footer from "@/components/Footer";
import Speedometer from "@/components/Speedometer";

import markerIcon2x from "leaflet/dist/images/marker-icon-2x.png";
import markerIcon from "leaflet/dist/images/marker-icon.png";
import markerShadow from "leaflet/dist/images/marker-shadow.png";

delete (L.Icon.Default.prototype as any)._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: markerIcon2x,
  iconUrl: markerIcon,
  shadowUrl: markerShadow,
});

function MapUpdater({ position }: { position: [number, number] | null }) {
  const map = useMap();
  useEffect(() => {
    if (position) {
      map.setView(position, map.getZoom(), { animate: true });
    }
  }, [position, map]);
  return null;
}

export default function LiveMap() {
  const { gnss } = useGnss();
  const { speedUnit } = useSettings();

  const positions: [number, number][] = gnss.positionLogs.map((p) => [p.lat, p.lon]);
  const currentPos = positions.length > 0 ? positions[positions.length - 1] : null;

  const displaySpeed = speedUnit === 'mph' ? gnss.speedKmh * 0.621371 : gnss.speedKmh;
  const unitLabel = speedUnit === 'mph' ? 'mph' : 'km/h';

  const gpsBadge = (() => {
    if (gnss.error || gnss.gpsQuality === 'POOR') return { dot: "bg-destructive", text: gnss.error ? "NO GPS SIGNAL" : "GPS POOR", color: "text-destructive border-destructive/30" };
    if (gnss.gpsQuality === 'EXCELLENT') return { dot: "bg-success", text: "GPS EXCELLENT", color: "text-success border-success/30" };
    if (gnss.gpsQuality === 'GOOD') return { dot: "bg-chart-3", text: "GPS GOOD", color: "text-chart-3 border-chart-3/30" };
    if (gnss.gpsQuality === 'MODERATE') return { dot: "bg-warning", text: "GPS MODERATE", color: "text-warning border-warning/30" };
    return { dot: "bg-muted", text: "GPS UNKNOWN", color: "text-muted-foreground border-border" };
  })();

  return (
    <div className="flex-1 flex flex-col xl:flex-row w-full overflow-hidden">
      <div className="absolute top-0 left-0 right-0 z-10 p-4 pointer-events-none xl:hidden">
        <h1 className="text-xl font-bold tracking-tight text-primary drop-shadow-md">LIVE MAP</h1>
      </div>

      <div className="flex flex-col bg-background/90 xl:bg-background border-b xl:border-b-0 xl:border-r border-border/50 p-4 gap-4 z-10 xl:w-1/2 flex-none xl:overflow-y-auto">
        <div className="hidden xl:flex items-center justify-between mb-2">
          <h1 className="text-xl font-bold tracking-tight text-primary drop-shadow-md">LIVE MAP</h1>
        </div>

        <Card className="border-border/50 shadow-md bg-card/80 backdrop-blur-sm hidden xl:block">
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

        <div className="flex flex-wrap gap-2 justify-center xl:justify-start">
          <div className={`font-mono px-2 py-0.5 text-xs border rounded-full flex items-center ${gpsBadge.color} bg-card`}>
            <span className={`w-1.5 h-1.5 rounded-full mr-1.5 ${gpsBadge.dot}`} />
            {gpsBadge.text}
          </div>
          <div className="font-mono px-2 py-0.5 text-xs border rounded-full flex items-center text-muted-foreground border-border bg-card">
            Acc: ±{gnss.accuracyM.toFixed(0)}m
          </div>
          <div className="font-mono px-2 py-0.5 text-xs border rounded-full flex items-center text-muted-foreground border-border bg-card">
            Conf: {gnss.confidenceScore}%
          </div>
        </div>
      </div>

      <div className="flex-1 relative h-[60vh] xl:h-auto xl:w-1/2">
        {!currentPos ? (
          <div className="absolute inset-0 flex items-center justify-center p-4 bg-background z-20">
            <Card className="border-dashed bg-card/50 max-w-sm w-full">
              <CardContent className="p-8 flex flex-col items-center justify-center text-center text-muted-foreground">
                <Route size={48} className="mb-4 opacity-20" />
                <p className="font-medium text-lg">Waiting for GPS Signal</p>
                <p className="text-sm mt-1">Start tracking on the dashboard to see your route.</p>
              </CardContent>
            </Card>
          </div>
        ) : (
          <MapContainer
            center={currentPos}
            zoom={15}
            className="w-full h-full z-0"
            zoomControl={false}
          >
            <TileLayer
              attribution="&copy; OpenStreetMap &copy; CARTO"
              url="https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png"
            />
            {positions.length > 1 && (
              <Polyline positions={positions} color="hsl(var(--primary))" weight={4} opacity={0.8} />
            )}
            <Marker position={currentPos} />
            <MapUpdater position={currentPos} />
          </MapContainer>
        )}
      </div>
      
      <div className="z-10 bg-background/80 backdrop-blur-sm pointer-events-auto xl:absolute xl:bottom-0 xl:left-0 xl:w-1/2">
        <Footer />
      </div>
    </div>
  );
}
