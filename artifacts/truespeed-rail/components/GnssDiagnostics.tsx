import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useColors } from '@/hooks/useColors';

interface GnssDiagnosticsProps {
  accuracy: number;
  satellitesUsed: number;
  satellitesVisible: number;
  signalStrength: number;
  lastUpdate: number;
}

function SignalBar({ strength, color }: { strength: number; color: string }) {
  const bars = 5;
  const filled = Math.round((strength / 100) * bars);
  return (
    <View style={sigStyles.container}>
      {Array.from({ length: bars }, (_, i) => (
        <View
          key={i}
          style={[
            sigStyles.bar,
            {
              height: 4 + i * 3,
              backgroundColor: i < filled ? color : 'rgba(255,255,255,0.1)',
            },
          ]}
        />
      ))}
    </View>
  );
}

const sigStyles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: 2,
  },
  bar: {
    width: 5,
    borderRadius: 1,
  },
});

interface RowProps {
  icon: React.ComponentProps<typeof MaterialCommunityIcons>['name'];
  label: string;
  value: string | React.ReactNode;
  valueColor: string;
  labelColor: string;
}

function DiagRow({ icon, label, value, valueColor, labelColor }: RowProps) {
  return (
    <View style={rowStyles.row}>
      <MaterialCommunityIcons name={icon} size={14} color={labelColor} style={rowStyles.icon} />
      <Text style={[rowStyles.label, { color: labelColor, fontFamily: 'Inter_400Regular' }]}>
        {label}
      </Text>
      {typeof value === 'string' ? (
        <Text style={[rowStyles.value, { color: valueColor, fontFamily: 'Inter_600SemiBold' }]}>
          {value}
        </Text>
      ) : (
        <View style={rowStyles.nodeValue}>{value}</View>
      )}
    </View>
  );
}

const rowStyles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 8,
  },
  icon: {
    width: 20,
    marginRight: 8,
  },
  label: {
    flex: 1,
    fontSize: 13,
    letterSpacing: 0.3,
  },
  value: {
    fontSize: 13,
  },
  nodeValue: {
    justifyContent: 'flex-end',
  },
});

function formatLastUpdate(ts: number): string {
  if (ts === 0) return '—';
  const seconds = Math.round((Date.now() - ts) / 1000);
  if (seconds < 2) return 'Just now';
  if (seconds < 60) return `${seconds}s ago`;
  return `${Math.round(seconds / 60)}m ago`;
}

function accuracyColor(acc: number, primary: string, warning: string, danger: string): string {
  if (acc < 10) return primary;
  if (acc < 30) return warning;
  return danger;
}

export function GnssDiagnostics({
  accuracy,
  satellitesUsed,
  satellitesVisible,
  signalStrength,
  lastUpdate,
}: GnssDiagnosticsProps) {
  const colors = useColors();

  const accColor = accuracyColor(accuracy, colors.success, colors.warning, colors.destructive);
  const satColor = satellitesUsed >= 6 ? colors.success : satellitesUsed >= 4 ? colors.warning : colors.destructive;

  return (
    <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
      <Text style={[styles.title, { color: colors.mutedForeground, fontFamily: 'Inter_500Medium' }]}>
        GNSS DIAGNOSTICS
      </Text>

      <View style={[styles.divider, { backgroundColor: colors.border }]} />

      <DiagRow
        icon="crosshairs-gps"
        label="GPS Accuracy"
        value={accuracy < 9999 ? `${accuracy.toFixed(1)} m` : '—'}
        valueColor={accColor}
        labelColor={colors.mutedForeground}
      />

      <View style={[styles.divider, { backgroundColor: colors.border }]} />

      <DiagRow
        icon="satellite-uplink"
        label="Satellites"
        value={satellitesUsed > 0 ? `${satellitesUsed} / ${satellitesVisible}` : '—'}
        valueColor={satColor}
        labelColor={colors.mutedForeground}
      />

      <View style={[styles.divider, { backgroundColor: colors.border }]} />

      <DiagRow
        icon="signal"
        label="Signal Strength"
        value={
          <SignalBar
            strength={signalStrength}
            color={signalStrength > 60 ? colors.success : signalStrength > 30 ? colors.warning : colors.destructive}
          />
        }
        valueColor={colors.foreground}
        labelColor={colors.mutedForeground}
      />

      <View style={[styles.divider, { backgroundColor: colors.border }]} />

      <DiagRow
        icon="clock-outline"
        label="Last Update"
        value={formatLastUpdate(lastUpdate)}
        valueColor={lastUpdate === 0 ? colors.mutedForeground : colors.foreground}
        labelColor={colors.mutedForeground}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: 16,
    borderWidth: 1,
    paddingHorizontal: 16,
    paddingTop: 14,
    paddingBottom: 6,
  },
  title: {
    fontSize: 10,
    letterSpacing: 2.5,
    marginBottom: 8,
  },
  divider: {
    height: 1,
    opacity: 0.5,
  },
});
