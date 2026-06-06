import React, { useEffect, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Platform,
  TouchableOpacity,
  ScrollView,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withRepeat,
  withTiming,
  withSequence,
} from 'react-native-reanimated';

import { useColors } from '@/hooks/useColors';
import { useGnss } from '@/hooks/useGnss';
import { useGnssStore } from '@/stores/gnssStore';
import { SpeedDisplay } from '@/components/SpeedDisplay';
import { ConfidenceMeter } from '@/components/ConfidenceMeter';
import { GnssDiagnostics } from '@/components/GnssDiagnostics';
import { StatusBadge } from '@/components/StatusBadge';

function GnssStatusDot({ status }: { status: string }) {
  const colors = useColors();
  const opacity = useSharedValue(1);

  useEffect(() => {
    if (status === 'searching' || status === 'lost') {
      opacity.value = withRepeat(
        withSequence(withTiming(0.2, { duration: 700 }), withTiming(1, { duration: 700 })),
        -1
      );
    } else {
      opacity.value = 1;
    }
  }, [status]);

  const dotColor =
    status === 'acquired' ? colors.success :
    status === 'searching' ? colors.warning :
    colors.destructive;

  const dotStyle = useAnimatedStyle(() => ({ opacity: opacity.value }));

  return (
    <Animated.View style={[dotStyle, { width: 8, height: 8, borderRadius: 4, backgroundColor: dotColor }]} />
  );
}

function PermissionScreen({
  canAskAgain,
  onRequest,
}: {
  canAskAgain: boolean;
  onRequest: () => void;
}) {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  return (
    <View style={[styles.permContainer, { paddingTop: insets.top + (Platform.OS === 'web' ? 67 : 0) }]}>
      <MaterialCommunityIcons name="satellite-uplink" size={56} color={colors.primary} />
      <Text style={[styles.permTitle, { color: colors.foreground, fontFamily: 'Inter_700Bold' }]}>
        Location Access Required
      </Text>
      <Text style={[styles.permBody, { color: colors.mutedForeground, fontFamily: 'Inter_400Regular' }]}>
        TrueSpeed Rail uses your device's GNSS hardware to measure train speed with maximum accuracy. No data is sent to any server.
      </Text>
      {canAskAgain ? (
        <TouchableOpacity
          style={[styles.permBtn, { backgroundColor: colors.primary }]}
          onPress={onRequest}
          activeOpacity={0.8}
        >
          <Text style={[styles.permBtnText, { color: colors.primaryForeground, fontFamily: 'Inter_600SemiBold' }]}>
            Enable Location
          </Text>
        </TouchableOpacity>
      ) : (
        <Text style={[styles.permDenied, { color: colors.destructive, fontFamily: 'Inter_500Medium' }]}>
          Location access was denied. Please enable it in device Settings to use TrueSpeed Rail.
        </Text>
      )}
    </View>
  );
}

export default function DashboardScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { permissionGranted, permissionRequested, canAskAgain, requestPermission } = useGnss();
  const gnss = useGnssStore((s) => s.gnss);

  const topPad = insets.top + (Platform.OS === 'web' ? 67 : 0);
  const bottomPad = insets.bottom + (Platform.OS === 'web' ? 34 : 0);

  const handleRequestPermission = useCallback(async () => {
    await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    await requestPermission();
  }, [requestPermission]);

  // Show permission screen if not granted
  if (permissionRequested && !permissionGranted) {
    return (
      <View style={[styles.root, { backgroundColor: colors.background }]}>
        <PermissionScreen canAskAgain={canAskAgain} onRequest={handleRequestPermission} />
      </View>
    );
  }

  const statusLabel =
    gnss.gnssStatus === 'acquired' ? 'ACQUIRED' :
    gnss.gnssStatus === 'lost' ? 'SIGNAL LOST' :
    gnss.gnssStatus === 'unreliable' ? 'WEAK SIGNAL' :
    'SEARCHING...';

  const hasAnyBadge = gnss.travelMode === 'train' || gnss.isTunnelDetected || gnss.isAtStation;

  return (
    <View style={[styles.root, { backgroundColor: colors.background }]}>
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={[
          styles.content,
          { paddingTop: topPad + 12, paddingBottom: bottomPad + 16 },
        ]}
        showsVerticalScrollIndicator={false}
        scrollEnabled={false}
      >
        {/* ── Header ─────────────────────────────────────────────────────── */}
        <View style={styles.header}>
          <View>
            <Text style={[styles.appName, { color: colors.primary, fontFamily: 'Inter_700Bold' }]}>
              TRUESPEED RAIL
            </Text>
            <Text style={[styles.appSub, { color: colors.mutedForeground, fontFamily: 'Inter_400Regular' }]}>
              GNSS Velocity Monitor
            </Text>
          </View>
          <View style={styles.statusPill}>
            <GnssStatusDot status={gnss.gnssStatus} />
            <Text style={[styles.statusText, { color: colors.mutedForeground, fontFamily: 'Inter_500Medium' }]}>
              {statusLabel}
            </Text>
          </View>
        </View>

        {/* ── Mode badges ────────────────────────────────────────────────── */}
        {hasAnyBadge && (
          <View style={styles.badges}>
            <StatusBadge visible={gnss.travelMode === 'train'} variant="train" />
            <StatusBadge visible={gnss.isTunnelDetected} variant="tunnel" />
            <StatusBadge visible={gnss.isAtStation} variant="station" />
          </View>
        )}

        {/* ── Speed hero ─────────────────────────────────────────────────── */}
        <View style={[styles.speedCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <SpeedDisplay
            speedKmh={gnss.filteredSpeedKmh}
            isReliable={gnss.isReliable}
            isTunnel={gnss.isTunnelDetected}
          />
        </View>

        {/* ── Confidence meter ───────────────────────────────────────────── */}
        <View style={[styles.section, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <ConfidenceMeter score={gnss.confidence} label={gnss.confidenceLabel} />
        </View>

        {/* ── GNSS Diagnostics ───────────────────────────────────────────── */}
        <GnssDiagnostics
          accuracy={gnss.accuracy}
          satellitesUsed={gnss.satellitesUsed}
          satellitesVisible={gnss.satellitesVisible}
          signalStrength={gnss.signalStrength}
          lastUpdate={gnss.lastUpdate}
        />

        {/* ── Raw speed footnote ─────────────────────────────────────────── */}
        {gnss.isReliable && gnss.rawSpeedKmh > 0 && (
          <View style={styles.rawRow}>
            <Text style={[styles.rawLabel, { color: colors.mutedForeground, fontFamily: 'Inter_400Regular' }]}>
              Raw GNSS
            </Text>
            <Text style={[styles.rawValue, { color: colors.mutedForeground, fontFamily: 'Inter_500Medium' }]}>
              {gnss.rawSpeedKmh.toFixed(1)} km/h
            </Text>
          </View>
        )}

        {/* ── Web platform notice ─────────────────────────────────────────── */}
        {Platform.OS === 'web' && (
          <View style={[styles.webNotice, { borderColor: colors.border }]}>
            <MaterialCommunityIcons name="information-outline" size={14} color={colors.mutedForeground} />
            <Text style={[styles.webNoticeText, { color: colors.mutedForeground, fontFamily: 'Inter_400Regular' }]}>
              Full GNSS accuracy requires the Android app via Expo Go
            </Text>
          </View>
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  scroll: {
    flex: 1,
  },
  content: {
    paddingHorizontal: 20,
    gap: 12,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 4,
  },
  appName: {
    fontSize: 16,
    letterSpacing: 3,
  },
  appSub: {
    fontSize: 11,
    letterSpacing: 1.5,
    marginTop: 2,
  },
  statusPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 5,
  },
  statusText: {
    fontSize: 10,
    letterSpacing: 1.5,
  },
  badges: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  speedCard: {
    borderRadius: 20,
    borderWidth: 1,
    paddingVertical: 8,
    alignItems: 'center',
  },
  section: {
    borderRadius: 16,
    borderWidth: 1,
    padding: 16,
  },
  rawRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingHorizontal: 4,
  },
  rawLabel: {
    fontSize: 12,
    letterSpacing: 0.5,
  },
  rawValue: {
    fontSize: 12,
  },
  webNotice: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    borderTopWidth: 1,
    paddingTop: 12,
  },
  webNoticeText: {
    fontSize: 12,
    flex: 1,
  },
  // Permission screen
  permContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 40,
    gap: 20,
  },
  permTitle: {
    fontSize: 22,
    textAlign: 'center',
  },
  permBody: {
    fontSize: 15,
    textAlign: 'center',
    lineHeight: 22,
  },
  permBtn: {
    paddingHorizontal: 32,
    paddingVertical: 14,
    borderRadius: 14,
    marginTop: 8,
  },
  permBtnText: {
    fontSize: 16,
  },
  permDenied: {
    fontSize: 14,
    textAlign: 'center',
    lineHeight: 20,
  },
});
