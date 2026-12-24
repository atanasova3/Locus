import { useEffect, useRef, useState } from "react";

import { distanceMeters } from "../utils/tripNavigation";

const DEMO_SPEED_MPS = 6;
const DEMO_TICK_MS = 400;
const DEMO_START_BEFORE_M = 350;
const DEMO_JUMP_M = 1500;

// A point `meters` before `target`, on the line from `from`
export function pointBefore(target, from, meters) {
  const d = from ? distanceMeters(from, target) : 0;
  if (!from || !Number.isFinite(d) || d < 1) {
    const offset = meters / 111000 / Math.SQRT2;
    return { lat: target.lat - offset, lng: target.lng - offset, accuracy: 5 };
  }
  const f = Math.min(1, meters / d);
  return {
    lat: target.lat + (from.lat - target.lat) * f,
    lng: target.lng + (from.lng - target.lng) * f,
    accuracy: 5,
  };
}

// Fake GPS that walks toward the current stop (for demos)
// isPaused(): true while the guide is talking
export default function useDemoWalk({ started, target, isPaused }) {
  const [demoWalk, setDemoWalk] = useState(false);
  const [demoCoords, setDemoCoords] = useState(null);

  const targetRef = useRef(target);
  targetRef.current = target;
  const pausedRef = useRef(isPaused);
  pausedRef.current = isPaused;

  useEffect(() => {
    if (!demoWalk || !started) return undefined;

    const timer = setInterval(() => {
      if (pausedRef.current()) return;
      const goal = targetRef.current;
      if (!goal) return;

      setDemoCoords((from) => {
        if (!from) return pointBefore(goal, null, DEMO_START_BEFORE_M);
        const d = distanceMeters(from, goal);
        if (!Number.isFinite(d) || d < 8) return from;
        if (d > DEMO_JUMP_M) return pointBefore(goal, from, DEMO_START_BEFORE_M);
        const step = Math.min(d - 5, (DEMO_SPEED_MPS * DEMO_TICK_MS) / 1000);
        const f = step / d;
        return {
          lat: from.lat + (goal.lat - from.lat) * f,
          lng: from.lng + (goal.lng - from.lng) * f,
          accuracy: 5,
        };
      });
    }, DEMO_TICK_MS);

    return () => clearInterval(timer);
  }, [demoWalk, started]);

  const startDemo = (previousStop) => {
    if (!target) return false;
    setDemoCoords(pointBefore(target, previousStop ?? null, DEMO_START_BEFORE_M));
    setDemoWalk(true);
    return true;
  };

  const stopDemo = () => {
    setDemoWalk(false);
    setDemoCoords(null);
  };

  return { demoWalk, demoCoords, startDemo, stopDemo };
}
