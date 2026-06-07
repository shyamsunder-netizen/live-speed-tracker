import { useEffect } from "react";
import "leaflet/dist/leaflet.css";
import L from "leaflet";
import { MapContainer, TileLayer, Polyline, Marker, useMap } from "react-leaflet";
import { useGnss } from "@/context/GnssContext";
import { Card, CardContent } from "@/components/ui/card";
import { Route } from "lucide-react";
import Footer from "@/components/Footer";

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

  const positions: [number, number][] = gnss.positionLogs.map((p) => [p.lat, p.lon]);
  const currentPos = positions.length > 0 ? positions[positions.length - 1] : null;

  return (
    <div className="flex-1 flex flex-col w-full h-full relative">
      <div className="absolute top-0 left-0 right-0 z-10 p-4 pointer-events-none">
        <h1 className="text-xl font-bold tracking-tight text-primary drop-shadow-md">LIVE MAP</h1>
      </div>

      {!currentPos ? (
        <div className="flex-1 flex items-center justify-center p-4">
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
          className="flex-1 w-full z-0"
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
      <div className="z-10 bg-background/80 backdrop-blur-sm pointer-events-auto">
        <Footer />
      </div>
    </div>
  );
}
