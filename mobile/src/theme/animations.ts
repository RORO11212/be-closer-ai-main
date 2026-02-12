import { Animated, Easing, AccessibilityInfo } from 'react-native';

let reduceMotionEnabled = false;

AccessibilityInfo.isReduceMotionEnabled().then((enabled) => {
  reduceMotionEnabled = enabled;
});

AccessibilityInfo.addEventListener('reduceMotionChanged', (enabled) => {
  reduceMotionEnabled = enabled;
});

export function isReduceMotionEnabled(): boolean {
  return reduceMotionEnabled;
}

export const animationConfig = {
  press: {
    scale: 0.97,
    duration: 100,
  },
  fadeIn: {
    duration: 300,
    easing: Easing.out(Easing.cubic),
  },
  slideUp: {
    duration: 350,
    easing: Easing.out(Easing.cubic),
  },
  pulse: {
    duration: 1500,
    easing: Easing.inOut(Easing.sin),
  },
  spring: {
    tension: 50,
    friction: 7,
  },
};

export function createPressAnimation(animValue: Animated.Value) {
  const pressIn = () => {
    if (reduceMotionEnabled) return;
    Animated.timing(animValue, {
      toValue: animationConfig.press.scale,
      duration: animationConfig.press.duration,
      useNativeDriver: true,
      easing: Easing.out(Easing.cubic),
    }).start();
  };

  const pressOut = () => {
    if (reduceMotionEnabled) {
      animValue.setValue(1);
      return;
    }
    Animated.spring(animValue, {
      toValue: 1,
      ...animationConfig.spring,
      useNativeDriver: true,
    }).start();
  };

  return { pressIn, pressOut };
}

export function createFadeInAnimation(animValue: Animated.Value) {
  if (reduceMotionEnabled) {
    animValue.setValue(1);
    return Animated.timing(animValue, { toValue: 1, duration: 0, useNativeDriver: true });
  }
  return Animated.timing(animValue, {
    toValue: 1,
    duration: animationConfig.fadeIn.duration,
    easing: animationConfig.fadeIn.easing,
    useNativeDriver: true,
  });
}

export function createSlideUpAnimation(animValue: Animated.Value) {
  if (reduceMotionEnabled) {
    animValue.setValue(0);
    return Animated.timing(animValue, { toValue: 0, duration: 0, useNativeDriver: true });
  }
  return Animated.timing(animValue, {
    toValue: 0,
    duration: animationConfig.slideUp.duration,
    easing: animationConfig.slideUp.easing,
    useNativeDriver: true,
  });
}

export function createPulseAnimation(animValue: Animated.Value) {
  if (reduceMotionEnabled) {
    animValue.setValue(1);
    return Animated.loop(
      Animated.timing(animValue, { toValue: 1, duration: 1000, useNativeDriver: true })
    );
  }
  return Animated.loop(
    Animated.sequence([
      Animated.timing(animValue, {
        toValue: 1.15,
        duration: animationConfig.pulse.duration,
        easing: animationConfig.pulse.easing,
        useNativeDriver: true,
      }),
      Animated.timing(animValue, {
        toValue: 1,
        duration: animationConfig.pulse.duration,
        easing: animationConfig.pulse.easing,
        useNativeDriver: true,
      }),
    ]),
  );
}

export type AnimationConfig = typeof animationConfig;
