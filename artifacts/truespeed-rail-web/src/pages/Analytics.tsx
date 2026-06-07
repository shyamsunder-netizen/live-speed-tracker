import { useGnss } from "@/context/GnssContext";
import { useSettings } from "@/context/SettingsContext";
import { Card, CardContent } from "@/components/ui/card";
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from "recharts";
import { BarChart2, Route, Clock, Gauge, Activity } from "lucide-react";
import Footer from "@/components/Footer";

function fmtTime(epochMs: number): string {
  const d = new Date(epochMs);
  return `${d.getHours().toString().padStart(2, "0")}:${d.getMinutes().toString().padStart(2, "0")}:${d.getSeconds().toString().padStart(2, "0")}`;
}

export default function Analytics() {
  const { gnss, currentTrip } = useGnss();
  const { speedUnit } = useSettings();

  const data = gnss.speedLogs.map((log) => ({
    time: fmtTime(log.ts),
    speed: speedUnit === "mph" ? log.speedKmh * 0.621371 : log.speedKmh,
    accuracy: log.accuracyM,
    distanceKm: log.distanceM / 1000,
  }));

  const speedUnitLabel = speedUnit === "mph" ? "mph" : "km/h";

  const totalDist = currentTrip ? currentTrip.totalDistanceM / 1000 : 0;
  const maxSpeed = currentTrip ? (speedUnit === "mph" ? currentTrip.maxSpeedKmh * 0.621371 : currentTrip.maxSpeedKmh) : 0;
  const avgSpeed = currentTrip && currentTrip.speedSamples.length > 0
    ? currentTrip.speedSamples.reduce((a, b) => a + b, 0) / currentTrip.speedSamples.length
    : 0;
  const displayAvgSpeed = speedUnit === "mph" ? avgSpeed * 0.621371 : avgSpeed;

  const durationMs = currentTrip ? Date.now() - currentTrip.startTime : 0;
  const durationStr = (() => {
    const totalSeconds = Math.floor(durationMs / 1000);
    const hours = Math.floor(totalSeconds / 3600);
    const minutes = Math.floor((totalSeconds % 3600) / 60);
    const seconds = totalSeconds % 60;
    return `${hours.toString().padStart(2, '0')}:${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;
  })();

  return (
    <div className="flex-1 flex flex-col p-4 gap-4 w-full max-w-screen-xl mx-auto px-4 md:px-6 xl:px-8 overflow-y-auto pb-20">
      <div className="flex justify-between items-center mb-2">
        <h1 className="text-xl font-bold tracking-tight text-primary uppercase">Analytics</h1>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <Card className="bg-card/50">
          <CardContent className="p-3 flex flex-col gap-1">
            <div className="text-xs text-muted-foreground font-medium flex items-center gap-1.5 uppercase">
              <Route size={12} /> Total Distance
            </div>
            <div className="text-lg font-mono text-foreground font-semibold">
              {totalDist.toFixed(2)} <span className="text-xs text-muted-foreground">km</span>
            </div>
          </CardContent>
        </Card>
        <Card className="bg-card/50">
          <CardContent className="p-3 flex flex-col gap-1">
            <div className="text-xs text-muted-foreground font-medium flex items-center gap-1.5 uppercase">
              <Gauge size={12} /> Max Speed
            </div>
            <div className="text-lg font-mono text-foreground font-semibold">
              {maxSpeed.toFixed(1)} <span className="text-xs text-muted-foreground">{speedUnitLabel}</span>
            </div>
          </CardContent>
        </Card>
        <Card className="bg-card/50">
          <CardContent className="p-3 flex flex-col gap-1">
            <div className="text-xs text-muted-foreground font-medium flex items-center gap-1.5 uppercase">
              <Activity size={12} /> Avg Speed
            </div>
            <div className="text-lg font-mono text-foreground font-semibold">
              {displayAvgSpeed.toFixed(1)} <span className="text-xs text-muted-foreground">{speedUnitLabel}</span>
            </div>
          </CardContent>
        </Card>
        <Card className="bg-card/50">
          <CardContent className="p-3 flex flex-col gap-1">
            <div className="text-xs text-muted-foreground font-medium flex items-center gap-1.5 uppercase">
              <Clock size={12} /> Duration
            </div>
            <div className="text-lg font-mono text-foreground font-semibold">
              {durationStr}
            </div>
          </CardContent>
        </Card>
      </div>

      {data.length === 0 ? (
        <Card className="border-dashed bg-transparent mt-4 flex-1 flex flex-col justify-center">
          <CardContent className="p-8 flex flex-col items-center justify-center text-center text-muted-foreground h-full">
            <BarChart2 size={48} className="mb-4 opacity-20" />
            <p className="font-medium text-lg">No Telemetry Data</p>
            <p className="text-sm mt-1">Start tracking to see real-time analytics.</p>
          </CardContent>
        </Card>
      ) : (
        <div className="flex flex-col gap-6 mt-2">
          {/* Speed Chart - Full Width */}
          <Card className="p-4 bg-card/80 border-border/50">
            <h3 className="text-sm font-semibold mb-4 text-muted-foreground flex items-center gap-2">
              <Gauge size={16} /> SPEED VS TIME ({speedUnitLabel})
            </h3>
            <div className="h-48 xl:h-72 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={data}>
                  <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" vertical={false} />
                  <XAxis dataKey="time" stroke="hsl(var(--muted-foreground))" fontSize={10} minTickGap={30} />
                  <YAxis stroke="hsl(var(--muted-foreground))" fontSize={10} width={30} />
                  <Tooltip
                    contentStyle={{ backgroundColor: "hsl(var(--card))", borderColor: "hsl(var(--border))", color: "hsl(var(--foreground))" }}
                    itemStyle={{ color: "hsl(var(--primary))" }}
                    labelStyle={{ color: "hsl(var(--muted-foreground))" }}
                  />
                  <Line type="monotone" dataKey="speed" stroke="hsl(var(--primary))" strokeWidth={2} dot={false} isAnimationActive={false} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </Card>

          <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
            {/* Accuracy Chart */}
            <Card className="p-4 bg-card/80 border-border/50">
              <h3 className="text-sm font-semibold mb-4 text-muted-foreground flex items-center gap-2">
                <Activity size={16} /> GPS ACCURACY (m, lower is better)
              </h3>
              <div className="h-48 xl:h-72 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={data}>
                    <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" vertical={false} />
                    <XAxis dataKey="time" stroke="hsl(var(--muted-foreground))" fontSize={10} minTickGap={30} />
                    <YAxis stroke="hsl(var(--muted-foreground))" fontSize={10} width={30} />
                    <Tooltip
                      contentStyle={{ backgroundColor: "hsl(var(--card))", borderColor: "hsl(var(--border))", color: "hsl(var(--foreground))" }}
                      itemStyle={{ color: "hsl(var(--warning))" }}
                      labelStyle={{ color: "hsl(var(--muted-foreground))" }}
                    />
                    <Line type="step" dataKey="accuracy" stroke="hsl(var(--warning))" strokeWidth={2} dot={false} isAnimationActive={false} />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </Card>

            {/* Distance Chart */}
            <Card className="p-4 bg-card/80 border-border/50">
              <h3 className="text-sm font-semibold mb-4 text-muted-foreground flex items-center gap-2">
                <Route size={16} /> CUMULATIVE DISTANCE (km)
              </h3>
              <div className="h-48 xl:h-72 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={data}>
                    <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" vertical={false} />
                    <XAxis dataKey="time" stroke="hsl(var(--muted-foreground))" fontSize={10} minTickGap={30} />
                    <YAxis stroke="hsl(var(--muted-foreground))" fontSize={10} width={30} />
                    <Tooltip
                      contentStyle={{ backgroundColor: "hsl(var(--card))", borderColor: "hsl(var(--border))", color: "hsl(var(--foreground))" }}
                      itemStyle={{ color: "hsl(var(--success))" }}
                      labelStyle={{ color: "hsl(var(--muted-foreground))" }}
                    />
                    <Line type="monotone" dataKey="distanceKm" stroke="hsl(var(--success))" strokeWidth={2} dot={false} isAnimationActive={false} />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </Card>
          </div>
        </div>
      )}
      <Footer />
    </div>
  );
}
