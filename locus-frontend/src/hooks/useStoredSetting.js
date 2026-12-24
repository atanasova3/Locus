import { useEffect, useState } from "react";
import AsyncStorage from "@react-native-async-storage/async-storage";

const PREFIX = "locus:setting:";

// A boolean setting saved on the device
export default function useStoredSetting(name, fallback) {
  const [value, setValue] = useState(fallback);

  useEffect(() => {
    let active = true;
    AsyncStorage.getItem(PREFIX + name)
      .then((raw) => {
        if (active && raw != null) setValue(raw === "true");
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [name]);

  const update = (next) => {
    setValue(next);
    AsyncStorage.setItem(PREFIX + name, String(next)).catch(() => {});
  };

  return [value, update];
}
