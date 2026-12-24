import React, { useState } from "react";
import { Modal, View, Text, Pressable, useWindowDimensions } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import s, { GRADIENT, GRADIENT_LOCATIONS, CREAM } from "../styles/pickerStyles";

function Row({ label, sub, value, min, max, onChange }) {
  const round = {
    width: 36,
    height: 36,
    borderRadius: 18,
    borderWidth: 2,
    borderColor: CREAM,
    alignItems: "center",
    justifyContent: "center",
  };
  return (
    <View
      style={{
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "space-between",
        paddingVertical: 12,
      }}
    >
      <View>
        <Text style={{ color: CREAM, fontSize: 18, fontWeight: "600" }}>{label}</Text>
        {sub ? <Text style={{ color: CREAM, opacity: 0.7, fontSize: 12 }}>{sub}</Text> : null}
      </View>
      <View style={{ flexDirection: "row", alignItems: "center" }}>
        <Pressable
          style={[round, value <= min && { opacity: 0.3 }]}
          disabled={value <= min}
          onPress={() => onChange(value - 1)}
        >
          <Text style={{ color: CREAM, fontSize: 22, lineHeight: 24 }}>−</Text>
        </Pressable>
        <Text style={{ color: CREAM, fontSize: 18, width: 36, textAlign: "center" }}>{value}</Text>
        <Pressable
          style={[round, value >= max && { opacity: 0.3 }]}
          disabled={value >= max}
          onPress={() => onChange(value + 1)}
        >
          <Text style={{ color: CREAM, fontSize: 22, lineHeight: 24 }}>+</Text>
        </Pressable>
      </View>
    </View>
  );
}

export default function TravelersPicker({ visible, onClose, onConfirm }) {
  const { width } = useWindowDimensions();
  const [adults, setAdults] = useState(2);
  const [children, setChildren] = useState(0);
  const [rooms, setRooms] = useState(1);

  const done = () => {
    onConfirm?.({ adults, children, rooms });
    onClose?.();
  };

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <View style={s.overlay}>
        <LinearGradient
          colors={GRADIENT}
          locations={GRADIENT_LOCATIONS}
          start={{ x: 0.5, y: 0 }}
          end={{ x: 0.5, y: 1 }}
          style={[s.card, { width: Math.min(width * 0.88, 380) }]}
        >
          <Pressable style={s.close} onPress={onClose}>
            <Text style={s.closeText}>×</Text>
          </Pressable>

          <Text style={s.title}>Who is travelling?</Text>

          <Row label="Adults" sub="Age 18+" value={adults} min={1} max={10} onChange={setAdults} />
          <Row
            label="Children"
            sub="Age 0-17"
            value={children}
            min={0}
            max={6}
            onChange={setChildren}
          />
          <Row label="Rooms" value={rooms} min={1} max={5} onChange={setRooms} />

          <Pressable style={s.button} onPress={done}>
            <Text style={s.buttonText}>Select</Text>
          </Pressable>
        </LinearGradient>
      </View>
    </Modal>
  );
}
