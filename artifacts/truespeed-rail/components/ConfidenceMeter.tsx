import React, { useEffect } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withTiming,
} from 'react-native-reanimated';
import { useColors } from '@/hooks/useColors';
import type { ConfidenceLabel } from '@/types/gnss';

interface ConfidenceMeterProps {
  score: number;
  label: ConfidenceLabel;
}

const LABEL_COLORS: Record<ConfidenceLabel, string> = {
  'Very High': '#00E676',
  'High': '#69F0AE',
  'Medium': '#FF9500',
  'Low': '#FF6B35',
  'Unreliable': '#FF3B30',
};

export function ConfidenceMeter({ score, label }: ConfidenceMeterProps) {
  const colors = useColors();
  const width = useSharedValue(0);

  useEffect(() => {
    width.value = withTiming(score / 100, { duration: 600 });
  }, [score]);

  const barStyle = useAnimatedStyle(() => ({
    width: `${width.value * 100}%` as unknown as number,
  }));

  const barColor = LABEL_COLORS[label] ?? colors.primary;

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={[styles.label, { color: colors.mutedForeground, fontFamily: 'Inter_500Medium' }]}>
          CONFIDENCE
        </Text>
        <View style={styles.right}>
          <Text style={[styles.labelText, { color: barColor, fontFamily: 'Inter_600SemiBold' }]}>
            {label}
          </Text>
          <Text style={[styles.score, { color: barColor, fontFamily: 'Inter_700Bold' }]}>
            {score}%
          </Text>
        </View>
      </View>
      <View style={[styles.track, { backgroundColor: colors.border }]}>
        <Animated.View
          style={[styles.fill, barStyle, { backgroundColor: barColor }]}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: 8,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  right: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  label: {
    fontSize: 11,
    letterSpacing: 2,
    textTransform: 'uppercase',
  },
  labelText: {
    fontSize: 13,
    letterSpacing: 0.5,
  },
  score: {
    fontSize: 15,
    minWidth: 40,
    textAlign: 'right',
  },
  track: {
    height: 4,
    borderRadius: 2,
    overflow: 'hidden',
  },
  fill: {
    height: '100%',
    borderRadius: 2,
  },
});
