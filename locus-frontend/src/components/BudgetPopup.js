import React, { useState } from "react";
import { View, Text, Modal, TouchableOpacity, StyleSheet, useWindowDimensions } from "react-native";

import Slider from "@react-native-community/slider";
import { LinearGradient } from "expo-linear-gradient";
import { BlurView } from "expo-blur";
import styles from "../styles/budgetStyles";
import { getBudgetLayoutMetrics } from "../layouts/budgetLayout";
import { COLORS, GRADIENT, GRADIENT_LOCATIONS } from "../theme/colors";

export default function BudgetPopup({ visible, onClose, onSelect }) {
  const { width, height } = useWindowDimensions();
  const layout = getBudgetLayoutMetrics(width, height);
  const [budget, setBudget] = useState(2500);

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
              paddingHorizontal: layout.horizontalPadding,
              paddingVertical: layout.verticalPadding,
              borderRadius: layout.popupRadius,
            },
          ]}
        >
          {/* Budget range */}

          <View style={styles.priceLabels}>
            <Text style={[styles.priceText, { fontSize: layout.priceFontSize }]}>€200</Text>
            <Text style={[styles.priceText, { fontSize: layout.priceFontSize }]}>€10,000+</Text>
          </View>

          {/* Slider */}

          <View style={styles.sliderContainer}>
            <Text style={[styles.currentBudget, { fontSize: layout.currentFontSize }]}>
              {budget.toLocaleString("en-US")}
            </Text>

            <Slider
              style={[styles.slider, { height: layout.sliderHeight }]}
              minimumValue={200}
              maximumValue={10000}
              step={100}
              value={budget}
              onValueChange={setBudget}
              minimumTrackTintColor={COLORS.pink}
              maximumTrackTintColor={COLORS.pink}
              thumbTintColor={COLORS.pink}
            />
          </View>

          {/* Select button */}

          <TouchableOpacity
            onPress={() => {
              onSelect?.(budget);
              onClose?.();
            }}
            style={[
              styles.selectButton,
              {
                height: layout.buttonHeight,
                borderRadius: layout.buttonRadius,
                borderWidth: layout.buttonBorderWidth,
              },
            ]}
            activeOpacity={0.7}
          >
            <Text style={[styles.selectText, { fontSize: layout.buttonFontSize }]}>Select</Text>
          </TouchableOpacity>
        </LinearGradient>
      </View>
    </Modal>
  );
}
