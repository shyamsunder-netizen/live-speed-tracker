import React, { useEffect } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withRepeat,
  withTiming,
  withSequence,
} from 'react-native-reanimated';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useColors } from '@/hooks/useColors';

interface StatusBadgeProps {
  visible: boolean;
  variant: 'train' | 'tunnel' | 'station';
}

const CONFIG = {
  train: {
    label: 'TRAIN MODE ACTIVE',
    icon: 'train' as const,
    bgColor: 'rgba(168, 85, 247, 0.15)',
    borderColor: '#A855F7',
    textColor: '#D8A8FF',
    iconColor: '#A855F7',
    pulse: true,
  },
  tunnel: {
    label: 'GNSS SIGNAL LOST',
    icon: 'signal-off' as const,
    bgColor: 'rgba(255, 59, 48, 0.15)',
    borderColor: '#FF3B30',
    textColor: '#FF7066',
    iconColor: '#FF3B30',
    pulse: true,
  },
  station: {
    label: 'AT STATION',
    icon: 'map-marker-check' as const,
    bgColor: 'rgba(0, 180, 216, 0.15)',
    borderColor: '#00B4D8',
    textColor: '#67D6F0',
    iconColor: '#00B4D8',
    pulse: false,
  },
};

export function StatusBadge({ visible, variant }: StatusBadgeProps) {
  const config = CONFIG[variant];
  const opacity = useSharedValue(0);
  const dotOpacity = useSharedValue(1);

  useEffect(() => {
    opacity.value = withTiming(visible ? 1 : 0, { duration: 300 });
  }, [visible]);

  useEffect(() => {
    if (config.pulse) {
      dotOpacity.value = withRepeat(
        withSequence(
          withTiming(0.2, { duration: 600 }),
          withTiming(1, { duration: 600 })
        ),
        -1,
        false
      );
    } else {
      dotOpacity.value = 1;
    }
  }, [config.pulse]);

  const containerStyle = useAnimatedStyle(() => ({ opacity: opacity.value }));
  const dotStyle = useAnimatedStyle(() => ({ opacity: dotOpacity.value }));

  if (!visible) return null;

  return (
    <Animated.View
      style={[
        styles.badge,
        containerStyle,
        {
          backgroundColor: config.bgColor,
          borderColor: config.borderColor,
        },
      ]}
    >
      <Animated.View style={[styles.dot, dotStyle, { backgroundColor: config.iconColor }]} />
      <MaterialCommunityIcons name={config.icon} size={13} color={config.iconColor} />
      <Text style={[styles.label, { color: config.textColor, fontFamily: 'Inter_600SemiBold' }]}>
        {config.label}
      </Text>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
    borderWidth: 1,
  },
  dot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  label: {
    fontSize: 11,
    letterSpacing: 1.5,
  },
});
