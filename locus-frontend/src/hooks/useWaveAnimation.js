import { useEffect, useRef } from "react";
import { Animated, Easing } from "react-native";

// Two pulsing waves while voice mode is on
export function useWaveAnimation(voiceMode) {
  const wave1 = useRef(new Animated.Value(0)).current;
  const wave2 = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (!voiceMode) {
      wave1.stopAnimation();
      wave2.stopAnimation();
      wave1.setValue(0);
      wave2.setValue(0);
      return;
    }

    const createPulse = (value, delay) =>
      Animated.loop(
        Animated.sequence([
          Animated.delay(delay),
          Animated.timing(value, {
            toValue: 1,
            duration: 850,
            easing: Easing.inOut(Easing.ease),
            useNativeDriver: true,
          }),
          Animated.timing(value, {
            toValue: 0,
            duration: 850,
            easing: Easing.inOut(Easing.ease),
            useNativeDriver: true,
          }),
        ])
      );

    const animation1 = createPulse(wave1, 0);
    const animation2 = createPulse(wave2, 400);

    animation1.start();
    animation2.start();

    return () => {
      animation1.stop();
      animation2.stop();
    };
  }, [voiceMode]);

  return [wave1, wave2];
}
