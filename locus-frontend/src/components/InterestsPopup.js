import React, { useState } from "react";
import {
  View,
  Text,
  Modal,
  TouchableOpacity,
  ScrollView,
  StyleSheet,
  useWindowDimensions,
} from "react-native";

import { LinearGradient } from "expo-linear-gradient";
import { BlurView } from "expo-blur";
import styles from "../styles/interestsStyles";
import { getInterestsLayoutMetrics } from "../layouts/interestsLayout";
import { GRADIENT, GRADIENT_LOCATIONS } from "../theme/colors";

export default function InterestsPopup({ visible, onClose, onSelect }) {
  const { width, height } = useWindowDimensions();
  const layout = getInterestsLayoutMetrics(width, height);
  const [selectedType, setSelectedType] = useState([
    "Zoos",
    "Cafes & Bars",
    "Viewpoints",
    "Shopping",
    "Museums",
    "Parks",
    "Beaches",
    "Local food",
  ]);

  const types = [
    "Local food",
    "Cafes & Bars",
    "Beaches",
    "Art galleries",
    "Water fun",
    "Cycling",
    "Hiking",
    "Nature",
    "Museums",
    "Shopping",
    "Photography",
    "Parks",
    "Zoos",
    "Theaters",
    "Viewpoints",
    "Aquariums",
    "Sports",
    "Concerts",
  ];

  const toggleType = (type) => {
    setSelectedType((prev) =>
      prev.includes(type) ? prev.filter((item) => item !== type) : [...prev, type]
    );
  };

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <View style={styles.overlay}>
        <BlurView intensity={50} tint="dark" style={StyleSheet.absoluteFill} />

        <LinearGradient
          colors={GRADIENT}
          locations={GRADIENT_LOCATIONS}
          start={{ x: 0.5, y: 0 }}
          end={{ x: 0.5, y: 1 }}
          style={[
            styles.popup,
            {
              width: layout.popupWidth,
              maxHeight: layout.popupMaxHeight,
              paddingHorizontal: layout.horizontalPadding,
              paddingVertical: layout.verticalPadding,
              borderRadius: layout.popupRadius,
            },
          ]}
        >
          {/* Accommodation types */}

          <ScrollView
            showsVerticalScrollIndicator={false}
            style={{ maxHeight: layout.gridMaxHeight }}
            contentContainerStyle={styles.grid}
          >
            {types.map((type) => {
              const isSelected = selectedType.includes(type);

              return (
                <TouchableOpacity
                  key={type}
                  style={[
                    styles.typeButton,
                    {
                      width: layout.buttonWidth,
                      height: layout.buttonHeight,
                      borderRadius: layout.buttonRadius,
                      borderWidth: layout.buttonBorderWidth,
                    },
                    isSelected && styles.selectedType,
                  ]}
                  onPress={() => toggleType(type)}
                  activeOpacity={0.7}
                >
                  <Text
                    style={[
                      styles.typeText,
                      { fontSize: layout.buttonFontSize },
                      isSelected && styles.selectedText,
                    ]}
                  >
                    {type}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </ScrollView>

          {/* Next button */}

          <TouchableOpacity
            onPress={() => {
              onSelect?.(selectedType);
              onClose?.();
            }}
            style={[
              styles.nextButton,
              {
                height: layout.nextHeight,
                borderRadius: layout.nextRadius,
                borderWidth: layout.nextBorderWidth,
                marginTop: layout.nextMarginTop,
              },
            ]}
          >
            <Text style={[styles.nextText, { fontSize: layout.nextFontSize }]}>Select</Text>
          </TouchableOpacity>
        </LinearGradient>
      </View>
    </Modal>
  );
}
