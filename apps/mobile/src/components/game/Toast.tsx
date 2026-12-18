import React, { useEffect, useRef } from 'react';
import { Animated, StyleSheet, Text } from 'react-native';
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
  duration = 2400,
}: ToastProps) {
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
        kind === 'error' && styles.error,
        kind === 'success' && styles.success,
        { opacity, transform: [{ translateY }] },
      ]}
    >
      <Text style={styles.message}>{message}</Text>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  toast: {
    position: 'absolute',
    top: 12,
    left: 16,
    right: 16,
    zIndex: 20,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.bgElevated,
    paddingHorizontal: 16,
    paddingVertical: 12,
    elevation: 8,
  },
  error: { borderColor: colors.cardRed },
  success: { borderColor: colors.success },
  message: {
    color: colors.textPrimary,
    fontFamily: typography.fontFamilyBn,
    fontSize: typography.sizes.sm,
    textAlign: 'center',
  },
});
