import React, { useEffect, useRef } from 'react';
import { Animated, StyleSheet, Text } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { triggerFeedback } from '../../services/feedback';
import { colors } from '../../theme/colors';
import { typography } from '../../theme/typography';

export type ToastKind = 'error' | 'success' | 'info';

interface ToastProps {
  message: string | null;
  kind?: ToastKind;
  onDismiss: () => void;
  duration?: number;
}

export function Toast({
  message,
  kind = 'info',
  onDismiss,
  duration = 1800,
}: ToastProps) {
  const insets = useSafeAreaInsets();
  const translateY = useRef(new Animated.Value(-24)).current;
  const opacity = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (!message) return undefined;
    translateY.setValue(-24);
    opacity.setValue(0);
    const enter = Animated.parallel([
      Animated.spring(translateY, {
        toValue: 0,
        useNativeDriver: true,
        damping: 16,
        stiffness: 180,
      }),
      Animated.timing(opacity, {
        toValue: 1,
        duration: 160,
        useNativeDriver: true,
      }),
    ]);
    enter.start();
    let exit: Animated.CompositeAnimation | null = null;
    const timer = setTimeout(() => {
      exit = Animated.parallel([
        Animated.timing(translateY, {
          toValue: -18,
          duration: 140,
          useNativeDriver: true,
        }),
        Animated.timing(opacity, {
          toValue: 0,
          duration: 140,
          useNativeDriver: true,
        }),
      ]);
      exit.start(onDismiss);
    }, duration);
    if (kind === 'error') triggerFeedback('error', 'warning');
    return () => {
      clearTimeout(timer);
      enter.stop();
      exit?.stop();
      translateY.stopAnimation();
      opacity.stopAnimation();
    };
  }, [duration, kind, message, onDismiss, opacity, translateY]);

  if (!message) return null;

  return (
    <Animated.View
      accessibilityLiveRegion="assertive"
      accessibilityRole="alert"
      style={[
        styles.toast,
        { top: insets.top + 10 },
        kind === 'error' && styles.errorBorder,
        kind === 'success' && styles.successBorder,
        { opacity, transform: [{ translateY }] },
      ]}
    >
      <LinearGradient
        colors={kind === 'error' ? ['rgba(229,57,53,0.2)', 'rgba(25,27,58,0.96)'] : ['rgba(255,211,106,0.2)', 'rgba(25,27,58,0.96)']}
        style={styles.glass}
      >
        <Text style={styles.message}>{message}</Text>
      </LinearGradient>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  toast: {
    position: 'absolute',
    left: 16,
    right: 16,
    zIndex: 20,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: colors.borderStrong,
    backgroundColor: colors.bgElevated,
    overflow: 'hidden',
    elevation: 8,
  },
  glass: { paddingHorizontal: 16, paddingVertical: 12 },
  errorBorder: { borderColor: colors.cardRed },
  successBorder: { borderColor: colors.gold },
  message: {
    color: colors.textPrimary,
    fontFamily: typography.fontFamilyBn,
    fontSize: typography.sizes.sm,
    textAlign: 'center',
  },
});
