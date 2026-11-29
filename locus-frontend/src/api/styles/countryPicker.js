import React, { useState, useMemo } from "react";
import {
  Modal, View, Text, TextInput, Pressable, FlatList, useWindowDimensions,
} from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import s, { GRADIENT, GRADIENT_LOCATIONS, CREAM, PINK } from "./pickerStyles";

// Add or remove countries here. Names must not contain commas.
const COUNTRIES = (
  "Albania,Andorra,Argentina,Armenia,Australia,Austria,Azerbaijan,Belarus,Belgium," +
  "Bosnia and Herzegovina,Brazil,Bulgaria,Canada,Chile,China,Colombia,Croatia,Cuba," +
  "Cyprus,Czechia,Denmark,Dominican Republic,Egypt,Estonia,Finland,France,Georgia," +
  "Germany,Greece,Hungary,Iceland,India,Indonesia,Ireland,Israel,Italy,Japan,Jordan," +
  "Kazakhstan,Kenya,Latvia,Lithuania,Luxembourg,Malaysia,Maldives,Malta,Mexico,Moldova," +
  "Monaco,Montenegro,Morocco,Netherlands,New Zealand,North Macedonia,Norway,Peru," +
  "Philippines,Poland,Portugal,Romania,Serbia,Singapore,Slovakia,Slovenia,South Africa," +
  "South Korea,Spain,Sweden,Switzerland,Thailand,Tunisia,Turkey,Ukraine," +
  "United Arab Emirates,United Kingdom,United States,Vietnam"
).split(",");

export default function CountryPicker({ visible, onClose, onSelect, selected }) {
  const { width } = useWindowDimensions();
  const [query, setQuery] = useState("");

  const data = useMemo(
    () => COUNTRIES.filter((c) => c.toLowerCase().includes(query.trim().toLowerCase())),
    [query]
  );

  const pick = (country) => {
    onSelect?.(country);
    setQuery("");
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
          style={[s.card, { width: Math.min(width * 0.88, 380), height: "70%" }]}
        >
          <Pressable style={s.close} onPress={onClose}>
            <Text style={s.closeText}>×</Text>
          </Pressable>

          <Text style={s.title}>Choose your destination</Text>

          <TextInput
            value={query}
            onChangeText={setQuery}
            placeholder="Search country"
            placeholderTextColor="rgba(245,241,209,0.6)"
            style={{
              borderWidth: 2,
              borderColor: CREAM,
              borderRadius: 16,
              paddingHorizontal: 14,
              paddingVertical: 10,
              color: CREAM,
              fontSize: 16,
              marginBottom: 8,
            }}
          />

          <FlatList
            data={data}
            keyExtractor={(item) => item}
            keyboardShouldPersistTaps="handled"
            renderItem={({ item }) => (
              <Pressable onPress={() => pick(item)} style={{ paddingVertical: 12 }}>
                <Text
                  style={{
                    color: item === selected ? PINK : CREAM,
                    fontSize: 17,
                    fontWeight: item === selected ? "700" : "400",
                  }}
                >
                  {item}
                </Text>
              </Pressable>
            )}
            ListEmptyComponent={
              <Text style={{ color: CREAM, opacity: 0.7, marginTop: 12 }}>No country found</Text>
            }
          />
        </LinearGradient>
      </View>
    </Modal>
  );
}