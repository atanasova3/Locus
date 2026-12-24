import React, { useState } from "react";
import { Modal, View, Text, Pressable, useWindowDimensions } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { Ionicons } from "@expo/vector-icons";
import s, { GRADIENT, GRADIENT_LOCATIONS, CREAM, PINK } from "../styles/pickerStyles";

const MAX_DAYS = 7;
const MONTHS = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
];
const DAY_LABELS = ["M", "T", "W", "T", "F", "S", "S"];

const pad = (n) => String(n).padStart(2, "0");
const toISO = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const addDays = (iso, n) => {
  const d = new Date(iso + "T00:00:00");
  d.setDate(d.getDate() + n);
  return toISO(d);
};

export default function DatePicker({ visible, onClose, onConfirm }) {
  const { width } = useWindowDimensions();
  const today = new Date();
  const todayISO = toISO(today);

  const [month, setMonth] = useState(new Date(today.getFullYear(), today.getMonth(), 1));
  const [start, setStart] = useState(null);
  const [end, setEnd] = useState(null);

  const year = month.getFullYear();
  const m = month.getMonth();
  const offset = (new Date(year, m, 1).getDay() + 6) % 7;
  const count = new Date(year, m + 1, 0).getDate();
  const cells = [...Array(offset).fill(null), ...Array.from({ length: count }, (_, i) => i + 1)];

  const isCurrentMonth = year === today.getFullYear() && m === today.getMonth();

  const isDisabled = (iso) =>
    iso < todayISO || (start && !end && iso > addDays(start, MAX_DAYS - 1));

  const onDayPress = (iso) => {
    if (isDisabled(iso)) return;
    if (!start || end || iso <= start) {
      setStart(iso);
      setEnd(null);
    } else {
      setEnd(iso);
    }
  };

  const nights = start && end ? Math.round((new Date(end) - new Date(start)) / 86400000) : 0;

  const summary = !start
    ? "Select your check-in date"
    : !end
      ? "Now select your check-out date"
      : `${nights} night${nights === 1 ? "" : "s"} · ${nights + 1} days`;

  const done = () => {
    if (!start || !end) return;
    onConfirm?.(start, end);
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

          <Text style={s.title}>Choose your dates</Text>

          {/* Month header */}
          <View
            style={{
              flexDirection: "row",
              alignItems: "center",
              justifyContent: "space-between",
              marginBottom: 8,
            }}
          >
            <Pressable
              disabled={isCurrentMonth}
              onPress={() => setMonth(new Date(year, m - 1, 1))}
              style={{ opacity: isCurrentMonth ? 0.3 : 1, padding: 6 }}
            >
              <Ionicons name="chevron-back" size={22} color={CREAM} />
            </Pressable>
            <Text style={{ color: CREAM, fontSize: 17, fontWeight: "600" }}>
              {MONTHS[m]} {year}
            </Text>
            <Pressable onPress={() => setMonth(new Date(year, m + 1, 1))} style={{ padding: 6 }}>
              <Ionicons name="chevron-forward" size={22} color={CREAM} />
            </Pressable>
          </View>

          {/* Weekdays */}
          <View style={{ flexDirection: "row" }}>
            {DAY_LABELS.map((d, i) => (
              <Text
                key={i}
                style={{
                  width: "14.285%",
                  textAlign: "center",
                  color: CREAM,
                  opacity: 0.7,
                  marginBottom: 4,
                }}
              >
                {d}
              </Text>
            ))}
          </View>

          {/* Days */}
          <View style={{ flexDirection: "row", flexWrap: "wrap" }}>
            {cells.map((day, i) => {
              if (day === null)
                return <View key={`e${i}`} style={{ width: "14.285%", height: 38 }} />;

              const iso = `${year}-${pad(m + 1)}-${pad(day)}`;
              const disabled = isDisabled(iso);
              const isEdge = iso === start || iso === end;
              const inRange = start && end && iso > start && iso < end;

              return (
                <Pressable
                  key={iso}
                  onPress={() => onDayPress(iso)}
                  style={{
                    width: "14.285%",
                    height: 38,
                    alignItems: "center",
                    justifyContent: "center",
                    backgroundColor: isEdge
                      ? PINK
                      : inRange
                        ? "rgba(217,154,148,0.35)"
                        : "transparent",
                    borderRadius: isEdge ? 19 : 0,
                    opacity: disabled ? 0.25 : 1,
                  }}
                >
                  <Text style={{ color: CREAM, fontSize: 15, fontWeight: isEdge ? "700" : "400" }}>
                    {day}
                  </Text>
                </Pressable>
              );
            })}
          </View>

          <Text style={{ color: CREAM, marginTop: 12, textAlign: "center" }}>{summary}</Text>
          <Text
            style={{ color: CREAM, opacity: 0.6, marginTop: 2, textAlign: "center", fontSize: 12 }}
          >
            Trips can be up to {MAX_DAYS} days
          </Text>

          <Pressable
            style={[s.button, !(start && end) && s.disabled]}
            onPress={done}
            disabled={!(start && end)}
          >
            <Text style={s.buttonText}>Select</Text>
          </Pressable>
        </LinearGradient>
      </View>
    </Modal>
  );
}
