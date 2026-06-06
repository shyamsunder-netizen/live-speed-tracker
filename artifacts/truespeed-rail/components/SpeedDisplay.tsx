import React, { useEffect, useRef } from 'react';
import { StyleSheet, Text, View, Platform } from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { useColors } from '@/hooks/useColors';

interface SpeedDisplayProps {
  speedKmh: number;
  isReliable: boolean;
  isTunnel: boolean;
}

export function SpeedDisplay({ speedKmh, isReliable, isTunnel }: SpeedDisplayProps) {
  const colors = useColors();
  const scale = useSharedValue(1);
  const opacity = useSharedValue(1);
  const prevSpeed = useRef(speedKmh);

  useEffect(() => {
    if (Math.abs(speedKmh - prevSpeed.current) > 2) {
      // Subtle pulse on significant speed change
      scale.value = withSpring(1.04, { damping: 8 }, () => {
        scale.value = withSpring(1, { damping: 12 });
      });
    }
    prevSpeed.current = speedKmh;
  }, [Math.round(speedKmh)]);

  useEffect(() => {
    opacity.value = withTiming(isReliable ? 1 : 0.35, { duration: 400 });
  }, [isReliable]);

  const animStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
    opacity: opacity.value,
  }));

  const displaySpeed = Math.round(speedKmh);

  // Choose color based on speed range
  const digitColor =
    !isReliable ? colors.mutedForeground :
    isTunnel ? colors.warning :
    speedKmh >= 250 ? '#FF6060' :
    speedKmh >= 100 ? colors.primary :
    colors.primary;

  return (
    <View style={styles.container}>
      {isReliable ? (
        <Animated.View style={[styles.numberBlock, animStyle]}>
          <Text
            style={[styles.digits, { color: digitColor, fontFamily: 'Inter_700Bold' }]}
            numberOfLines={1}
            adjustsFontSizeToFit
          >
            {String(displaySpeed).padStart(3, '\u2007')}
          </Text>
          <Text style={[styles.unit, { color: colors.mutedForeground, fontFamily: 'Inter_500Medium' }]}>
            km/h
          </Text>
        </Animated.View>
      ) : (
        <View style={styles.waitingBlock}>
          <Text style={[styles.waitingText, { color: colors.mutedForeground, fontFamily: 'Inter_500Medium' }]}>
            {isTunnel ? 'GNSS SIGNAL LOST' : 'Waiting for Reliable GNSS Signal'}
          </Text>
          <View style={[styles.waitingDots, { backgroundColor: colors.border }]} />
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 16,
    minHeight: 140,
  },
  numberBlock: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  digits: {
    fontSize: Platform.OS === 'web' ? 96 : 88,
    lineHeight: Platform.OS === 'web' ? 100 : 92,
    letterSpacing: -2,
    includeFontPadding: false,
    textAlignVertical: 'center',
    textAlign: 'center',
  },
  unit: {
    fontSize: 18,
    letterSpacing: 4,
    textTransform: 'uppercase',
    marginTop: 4,
  },
  waitingBlock: {
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 32,
  },
  waitingText: {
    fontSize: 15,
    letterSpacing: 1.5,
    textTransform: 'uppercase',
    textAlign: 'center',
  },
  waitingDots: {
    width: 40,
    height: 2,
    borderRadius: 1,
    opacity: 0.4,
  },
});
