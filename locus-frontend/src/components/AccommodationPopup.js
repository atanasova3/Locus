import React, { useState } from "react";
import {
  View,
  Text,
  Modal,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  useWindowDimensions,
} from "react-native";

import { LinearGradient } from "expo-linear-gradient";
import { BlurView } from "expo-blur";
import styles from "../styles/accommodationPopupStyles";
import { getAccommodationPopupLayoutMetrics } from "../layouts/accommodationPopupLayout";
import { GRADIENT, GRADIENT_LOCATIONS } from "../theme/colors";

export default function AccommodationPopup({ visible, onClose, onSelect }) {
  const { width, height } = useWindowDimensions();
  const layout = getAccommodationPopupLayoutMetrics(width, height);
  const [selectedType, setSelectedType] = useState("Hotel");
  const [rating, setRating] = useState(5);
  const isHotel = selectedType === "Hotel";
  // Hotels: stars. Others: guest rating
  const ratings = isHotel ? [3, 4, 5] : [7, 8, 9];
  const [step, setStep] = useState(1);

  const [selectedFilters, setSelectedFilters] = useState(["Pool", "Balcony"]);

  const types = ["Hotel", "Hostel", "Villa", "Camping", "Apartment", "Guest House"];

  const filters = ["Free Parking", "Balcony", "Pool", "Kitchen", "Smoking", "Spa"];

  const toggleFilter = (filter) => {
    setSelectedFilters((prev) =>
      prev.includes(filter) ? prev.filter((item) => item !== filter) : [...prev, filter]
    );
  };

  const handleSelect = () => {
    const filtersText = selectedFilters.length ? `, must have: ${selectedFilters.join(", ")}` : "";
    onSelect?.(
      isHotel
        ? `Hotel, ${rating}-star${filtersText}`
        : `${selectedType}, guest rating ${rating}+${filtersText}`
    );
    onClose?.();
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
          <ScrollView
            style={{ maxHeight: layout.contentMaxHeight }}
            showsVerticalScrollIndicator={false}
          >
            {/* Accommodation types */}

            <View style={[styles.grid, { rowGap: layout.gridRowGap }]}>
              {types.map((type) => (
                <TouchableOpacity
                  key={type}
                  style={[
                    styles.typeButton,
                    {
                      width: layout.typeButtonWidth,
                      height: layout.typeButtonHeight,
                      borderRadius: layout.typeButtonRadius,
                      borderWidth: layout.typeButtonBorderWidth,
                    },
                    selectedType === type && styles.selectedType,
                  ]}
                  onPress={() => {
                    setSelectedType(type);
                    setRating(type === "Hotel" ? 5 : 9);
                  }}
                >
                  <Text
                    style={[
                      styles.typeText,
                      { fontSize: layout.typeFontSize },
                      selectedType === type && styles.selectedText,
                    ]}
                  >
                    {type}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>

            {/* Divider */}

            <View
              style={[
                styles.divider,
                {
                  height: layout.dividerHeight,
                  marginTop: layout.dividerMarginTop,
                  marginBottom: layout.dividerMarginBottom,
                },
              ]}
            />

            {/* Rating */}

            {step === 1 ? (
              <>
                <Text
                  style={[
                    styles.heading,
                    {
                      fontSize: layout.headingFontSize,
                      marginBottom: layout.headingMarginBottom,
                    },
                  ]}
                >
                  {isHotel ? "What star rating do you prefer?" : "What guest rating do you prefer?"}
                </Text>

                {ratings.map((stars) => (
                  <TouchableOpacity
                    key={stars}
                    style={[styles.ratingRow, { marginBottom: layout.ratingRowMarginBottom }]}
                    onPress={() => setRating(stars)}
                  >
                    <View
                      style={[
                        styles.radio,
                        {
                          width: layout.radioSize,
                          height: layout.radioSize,
                          borderRadius: layout.radioSize,
                          borderWidth: layout.radioBorderWidth,
                          marginRight: layout.radioMarginRight,
                        },
                      ]}
                    >
                      {rating === stars && (
                        <View
                          style={[
                            styles.radioInner,
                            {
                              width: layout.radioInnerSize,
                              height: layout.radioInnerSize,
                              borderRadius: layout.radioInnerSize,
                            },
                          ]}
                        />
                      )}
                    </View>

                    <Text style={[styles.stars, { fontSize: layout.starsFontSize }]}>
                      {isHotel ? "★".repeat(stars) : "★"}
                    </Text>

                    <Text style={[styles.ratingLabel, { fontSize: layout.ratingFontSize }]}>
                      {isHotel ? `${stars}-Star` : `${stars}+`}
                    </Text>
                  </TouchableOpacity>
                ))}
              </>
            ) : (
              // Filters

              <>
                <Text
                  style={[
                    styles.heading,
                    {
                      fontSize: layout.headingFontSize,
                      marginBottom: layout.headingMarginBottom,
                    },
                  ]}
                >
                  Which filters do you prefer?
                </Text>

                <View style={[styles.filtersGrid, { rowGap: layout.filterRowGap }]}>
                  {filters.map((filter) => (
                    <TouchableOpacity
                      key={filter}
                      style={[styles.filterItem, { width: layout.filterItemWidth }]}
                      onPress={() => toggleFilter(filter)}
                      activeOpacity={0.7}
                    >
                      <View
                        style={[
                          styles.checkbox,
                          {
                            width: layout.checkboxSize,
                            height: layout.checkboxSize,
                            borderRadius: layout.checkboxRadius,
                            borderWidth: layout.checkboxBorderWidth,
                            marginRight: layout.checkboxMarginRight,
                          },
                          selectedFilters.includes(filter) && styles.checkboxSelected,
                        ]}
                      >
                        {selectedFilters.includes(filter) && (
                          <Text
                            style={[
                              styles.checkmark,
                              {
                                fontSize: layout.checkmarkFontSize,
                                lineHeight: layout.checkmarkLineHeight,
                              },
                            ]}
                          >
                            ✓
                          </Text>
                        )}
                      </View>

                      <Text style={[styles.filterText, { fontSize: layout.filterFontSize }]}>
                        {filter}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </View>
              </>
            )}

            {/* Step indicator */}

            <TouchableOpacity
              style={[
                styles.stepContainer,
                {
                  marginTop: layout.stepMarginTop,
                  marginBottom: layout.stepMarginBottom,
                },
              ]}
              onPress={() => setStep(step === 1 ? 2 : 1)}
              activeOpacity={0.7}
            >
              <Text style={[styles.step, { fontSize: layout.stepFontSize }]}>
                {step === 2 ? "‹ " : ""}
                {step}/2
                {step === 1 ? " ›" : ""}
              </Text>
            </TouchableOpacity>

            {/* Next button */}

            <TouchableOpacity
              onPress={handleSelect}
              style={[
                styles.nextButton,
                {
                  height: layout.nextButtonHeight,
                  borderRadius: layout.nextButtonRadius,
                  borderWidth: layout.nextButtonBorderWidth,
                },
              ]}
            >
              <Text style={[styles.nextText, { fontSize: layout.nextTextFontSize }]}>Select</Text>
            </TouchableOpacity>
          </ScrollView>
        </LinearGradient>
      </View>
    </Modal>
  );
}
