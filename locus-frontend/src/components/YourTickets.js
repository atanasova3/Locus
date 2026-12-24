import React from "react";
import { View, Text, Modal, TouchableOpacity, useWindowDimensions } from "react-native";

import { LinearGradient } from "expo-linear-gradient";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import CloseX from "./CloseX";
import { getYourTicketsLayoutMetrics } from "../layouts/yourTicketsLayout";
import styles from "../styles/yourTicketsStyles";
import { COLORS, GRADIENT, GRADIENT_LOCATIONS } from "../theme/colors";

export default function YourTickets({ visible, onClose, onFindTickets, onUploadTickets }) {
  const { width, height } = useWindowDimensions();
  const {
    popupWidth,
    popupHeight,
    popupRadius,
    horizontalPadding,
    verticalPadding,
    popupBottomPadding,
    titleSize,
    ticketIconSize,
    closeTop,
    closeRight,
    dividerMarginTop,
    cardsGap,
    cardsMarginTop,
    cardHeight,
    cardRadius,
    borderSize,
    cardIconSize,
    descriptionSize,
    descriptionLineHeight,
    descriptionMarginTop,
  } = getYourTicketsLayoutMetrics(width, height);

  const handleClose = onClose;

  return (
    <Modal
      visible={visible ?? true}
      transparent
      animationType="fade"
      statusBarTranslucent
      onRequestClose={handleClose}
    >
      <View style={styles.overlay}>
        <LinearGradient
          colors={GRADIENT}
          locations={GRADIENT_LOCATIONS}
          start={{ x: 0.5, y: 0 }}
          end={{ x: 0.5, y: 1 }}
          style={[
            styles.container,
            {
              width: popupWidth,
              height: popupHeight,
              borderRadius: popupRadius,
              paddingHorizontal: horizontalPadding,
              paddingTop: verticalPadding,
              paddingBottom: popupBottomPadding,
            },
          ]}
        >
          {/* Close button */}
          <CloseX
            onPress={handleClose}
            size={26}
            style={[
              styles.closeButton,
              {
                top: closeTop,
                right: closeRight,
              },
            ]}
          />

          {/* Header */}
          <View style={styles.header}>
            <Text
              numberOfLines={1}
              adjustsFontSizeToFit
              style={[styles.title, { fontSize: titleSize }]}
            >
              Your tickets
            </Text>

            <MaterialCommunityIcons
              name="ticket-confirmation-outline"
              size={ticketIconSize}
              color={COLORS.cream}
            />
          </View>

          {/* Divider */}
          <View style={[styles.divider, { marginTop: dividerMarginTop }]} />

          {/* Cards */}
          <View
            style={[
              styles.cardsContainer,
              {
                gap: cardsGap,
                marginTop: cardsMarginTop,
              },
            ]}
          >
            {/* Find tickets */}
            <TouchableOpacity
              activeOpacity={0.8}
              onPress={onFindTickets}
              style={[
                styles.card,
                {
                  height: cardHeight,
                  borderRadius: cardRadius,
                  borderWidth: borderSize,
                },
              ]}
            >
              <MaterialCommunityIcons name="magnify" size={cardIconSize} color={COLORS.pink} />

              <Text
                style={[
                  styles.description,
                  {
                    fontSize: descriptionSize,
                    lineHeight: descriptionLineHeight,
                    marginTop: descriptionMarginTop,
                  },
                ]}
              >
                Click this button to find
                {"\n"}and purchase your
                {"\n"}tickets.
              </Text>
            </TouchableOpacity>

            {/* Upload tickets */}
            <TouchableOpacity
              activeOpacity={0.8}
              onPress={onUploadTickets}
              style={[
                styles.card,
                {
                  height: cardHeight,
                  borderRadius: cardRadius,
                  borderWidth: borderSize,
                },
              ]}
            >
              <MaterialCommunityIcons
                name="tray-arrow-up"
                size={cardIconSize}
                color={COLORS.pink}
              />

              <Text
                style={[
                  styles.description,
                  {
                    fontSize: descriptionSize,
                    lineHeight: descriptionLineHeight,
                    marginTop: descriptionMarginTop,
                  },
                ]}
              >
                Click this button to
                {"\n"}upload your tickets in PDF
                {"\n"}or PNG format
              </Text>
            </TouchableOpacity>
          </View>
        </LinearGradient>
      </View>
    </Modal>
  );
}
