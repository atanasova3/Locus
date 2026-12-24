import React, { useEffect, useRef, useState } from "react";
import {
  View,
  Text,
  SafeAreaView,
  ScrollView,
  TouchableOpacity,
  useWindowDimensions,
  Modal,
  Pressable,
  TextInput,
  ActivityIndicator,
} from "react-native";

import { Ionicons } from "@expo/vector-icons";
import CloseX from "./CloseX";
import { LinearGradient } from "expo-linear-gradient";
import YourGuide from "./YourGuide";
import Contacts from "./Contacts";
import myProfileStyles from "../styles/myProfileStyles";
import { getMyProfileLayoutMetrics } from "../layouts/myProfileLayout";
import MyTripsPopup from "./MyTripsPopup";
import CountryPicker from "./CountryPicker";
import SettingsRow, { SectionTitle } from "./profile/SettingsRow";
import AccountChangeFlow from "./profile/AccountChangeFlow";
import useStoredSetting from "../hooks/useStoredSetting";
import { changeRegion, changeUsername, getCurrentUser } from "../services/authService";
import { notify } from "../utils/notify";
import { COLORS, GRADIENT, GRADIENT_LOCATIONS } from "../theme/colors";

const styles = myProfileStyles;

const comingSoon = (label) => notify(label, "This section is coming soon.");

export default function MyProfile({ visible, onClose, onAddTrip }) {
  const { width, height } = useWindowDimensions();

  const [locationEnabled, setLocationEnabled] = useStoredSetting("location", false);
  const [notificationsEnabled, setNotificationsEnabled] = useStoredSetting("notifications", true);
  const [yourGuideVisible, setYourGuideVisible] = useState(false);
  const [contactsVisible, setContactsVisible] = useState(false);
  const [myTripsVisible, setMyTripsVisible] = useState(false);
  const [regionPickerVisible, setRegionPickerVisible] = useState(false);
  const [panelContentHeight, setPanelContentHeight] = useState(0);

  const [profile, setProfile] = useState({
    name: "",
    email: "",
    region: "Bulgaria",
  });
  const [isEditingName, setIsEditingName] = useState(false);
  const [nameDraft, setNameDraft] = useState("");
  const [isSavingName, setIsSavingName] = useState(false);
  // "password" | "email" | null
  const [accountChange, setAccountChange] = useState(null);
  const nameInput = useRef(null);

  useEffect(() => {
    if (!visible) return undefined;

    let active = true;

    getCurrentUser()
      .then((user) => {
        if (!active) return;

        const name =
          user?.user_metadata?.username?.trim() || (user?.email ? user.email.split("@")[0] : "");

        setProfile({
          name,
          email: user?.email || "",
          region: user?.user_metadata?.region || "Bulgaria",
        });
        setNameDraft(name);
      })
      .catch(() => {});

    return () => {
      active = false;
    };
  }, [visible]);

  const closeProfile = () => {
    setAccountChange(null);
    onClose?.();
  };

  const startEditingName = () => {
    setNameDraft(profile.name);
    setIsEditingName(true);
  };

  const saveName = async () => {
    const nextName = nameDraft.trim();

    if (!nextName) {
      setIsEditingName(false);
      return;
    }

    setIsSavingName(true);

    try {
      const user = await changeUsername(nextName);
      setProfile((current) => ({
        ...current,
        name: user?.user_metadata?.username?.trim() || nextName,
      }));
      setIsEditingName(false);
    } catch (error) {
      notify("Could not change your name", error.message);
    } finally {
      setIsSavingName(false);
    }
  };

  const saveRegion = async (region) => {
    try {
      const user = await changeRegion(region);
      setProfile((current) => ({
        ...current,
        region: user?.user_metadata?.region || region,
      }));
    } catch (error) {
      notify("Could not change your region", error?.message || "Please try again.");
    }
  };

  const metrics = getMyProfileLayoutMetrics(width, height, panelContentHeight);
  const {
    horizontalPadding,
    contentWidth,
    topMargin,
    bottomMargin,
    panelHeight,
    scale,
    panelPadding,
    titleSize,
    rowTextSize,
    sectionTextSize,
    sectionGap,
    panelRadius,
  } = metrics;

  return (
    <>
      <Modal
        visible={visible}
        transparent
        animationType="fade"
        onRequestClose={closeProfile}
        statusBarTranslucent
      >
        <View style={styles.modalRoot}>
          <View style={styles.overlay} />

          {/* Backdrop */}
          <Pressable
            style={styles.outsideTap}
            onPress={closeProfile}
            accessibilityLabel="Close profile"
          />

          <SafeAreaView
            pointerEvents="box-none"
            style={[
              styles.safeArea,
              {
                paddingHorizontal: horizontalPadding,
                paddingTop: topMargin,
                paddingBottom: bottomMargin,
              },
            ]}
          >
            <LinearGradient
              colors={GRADIENT}
              locations={GRADIENT_LOCATIONS}
              start={{ x: 0.5, y: 0 }}
              end={{ x: 0.5, y: 1 }}
              style={[
                styles.profilePanel,
                {
                  width: contentWidth,
                  height: panelHeight,
                  paddingHorizontal: panelPadding,
                  paddingTop: panelPadding * 0.7,
                  paddingBottom: panelPadding,
                  borderRadius: panelRadius,
                },
              ]}
            >
              {/* Scroll */}
              <ScrollView
                style={styles.panelScroll}
                contentContainerStyle={styles.panelScrollContent}
                showsVerticalScrollIndicator={false}
                bounces={false}
                nestedScrollEnabled
                keyboardShouldPersistTaps="handled"
                onContentSizeChange={(_, contentHeight) => {
                  setPanelContentHeight((current) =>
                    Math.abs(current - contentHeight) > 1 ? contentHeight : current
                  );
                }}
              >
                {/* Header */}
                <View
                  style={[
                    styles.header,
                    {
                      minHeight: 38 * scale,
                      marginBottom: 10 * scale,
                      gap: 7 * scale,
                    },
                  ]}
                >
                  <View style={styles.headerLine} />

                  <Text style={[styles.headerTitle, { fontSize: titleSize }]}>My profile</Text>

                  <View style={styles.headerLine} />

                  <CloseX onPress={closeProfile} size={26} style={styles.closeButton} />
                </View>

                {/* Profile card */}
                <TouchableOpacity
                  activeOpacity={0.8}
                  onPress={startEditingName}
                  style={[
                    styles.identityCard,
                    {
                      minHeight: 58 * scale,
                      paddingHorizontal: 9 * scale,
                      paddingVertical: 5 * scale,
                      borderRadius: 13 * scale,
                    },
                  ]}
                >
                  <View
                    style={[
                      styles.avatar,
                      {
                        width: 38 * scale,
                        height: 38 * scale,
                        borderRadius: 20 * scale,
                        marginRight: 9 * scale,
                      },
                    ]}
                  >
                    <Ionicons name="person-outline" size={25 * scale} color={COLORS.cream} />
                  </View>

                  <View style={styles.identityText}>
                    {isEditingName ? (
                      <View style={styles.nameEditRow}>
                        <TextInput
                          ref={nameInput}
                          value={nameDraft}
                          onChangeText={setNameDraft}
                          onSubmitEditing={saveName}
                          returnKeyType="done"
                          autoFocus
                          editable={!isSavingName}
                          placeholder="Your name"
                          placeholderTextColor="rgba(207,146,138,0.6)"
                          style={[styles.nameInput, { fontSize: rowTextSize + 3 * scale }]}
                        />

                        {isSavingName ? (
                          <ActivityIndicator size="small" color={COLORS.pink} />
                        ) : (
                          <TouchableOpacity
                            onPress={saveName}
                            hitSlop={{
                              top: 8,
                              bottom: 8,
                              left: 8,
                              right: 8,
                            }}
                          >
                            <Ionicons name="checkmark" size={19 * scale} color={COLORS.pink} />
                          </TouchableOpacity>
                        )}
                      </View>
                    ) : (
                      <Text
                        numberOfLines={1}
                        style={[styles.profileName, { fontSize: rowTextSize + 3 * scale }]}
                      >
                        {profile.name || "Your name"}
                      </Text>
                    )}

                    <Text numberOfLines={1} style={[styles.email, { fontSize: sectionTextSize }]}>
                      {profile.email || "Not signed in"}
                    </Text>
                  </View>

                  {isEditingName ? null : (
                    <Ionicons name="create-outline" size={19 * scale} color={COLORS.pink} />
                  )}
                </TouchableOpacity>

                {/* Account */}
                <View style={{ marginTop: sectionGap }}>
                  <SectionTitle metrics={metrics}>Account</SectionTitle>

                  <SettingsRow
                    metrics={metrics}
                    label="Change password"
                    strong
                    showChevron
                    onPress={() => setAccountChange("password")}
                  />

                  <SettingsRow
                    metrics={metrics}
                    label="Change email"
                    showChevron
                    onPress={() => setAccountChange("email")}
                  />

                  <SettingsRow
                    metrics={metrics}
                    label="Region"
                    value={profile.region}
                    onPress={() => setRegionPickerVisible(true)}
                  />

                  <SettingsRow metrics={metrics} label="Language" value="ENG" />

                  <SettingsRow
                    metrics={metrics}
                    label="Enable location"
                    showSwitch
                    switchValue={locationEnabled}
                    onSwitchChange={setLocationEnabled}
                  />

                  <SettingsRow
                    metrics={metrics}
                    label="Enable notifications"
                    showSwitch
                    switchValue={notificationsEnabled}
                    onSwitchChange={setNotificationsEnabled}
                  />

                  <SettingsRow metrics={metrics} label="Currencies" value="EUR" isLast />
                </View>

                {/* Preferences */}
                <View style={[styles.section, { marginTop: sectionGap }]}>
                  <SectionTitle metrics={metrics}>Preferences</SectionTitle>

                  <SettingsRow
                    metrics={metrics}
                    label="About you"
                    showChevron
                    onPress={() => comingSoon("About you")}
                  />

                  <SettingsRow
                    metrics={metrics}
                    label="Your community"
                    showChevron
                    onPress={() => comingSoon("Your community")}
                  />

                  <SettingsRow
                    metrics={metrics}
                    label="My Trips"
                    showChevron
                    onPress={() => setMyTripsVisible(true)}
                  />

                  <SettingsRow
                    metrics={metrics}
                    label="Gallery"
                    showChevron
                    isLast
                    onPress={() => comingSoon("Gallery")}
                  />
                </View>

                {/* Support */}
                <View style={[styles.section, { marginTop: sectionGap }]}>
                  <SectionTitle metrics={metrics}>Support</SectionTitle>

                  <SettingsRow
                    metrics={metrics}
                    label="Your guide"
                    showChevron
                    onPress={() => setYourGuideVisible(true)}
                  />

                  <SettingsRow
                    metrics={metrics}
                    label="Contact us"
                    showChevron
                    isLast
                    onPress={() => setContactsVisible(true)}
                  />
                </View>

                <YourGuide visible={yourGuideVisible} onClose={() => setYourGuideVisible(false)} />
              </ScrollView>
            </LinearGradient>
          </SafeAreaView>
          <Contacts visible={contactsVisible} onBack={() => setContactsVisible(false)} />

          <AccountChangeFlow
            type={accountChange}
            email={profile.email}
            onDone={() => setAccountChange(null)}
          />
        </View>
      </Modal>

      <CountryPicker
        visible={regionPickerVisible}
        onClose={() => setRegionPickerVisible(false)}
        onSelect={saveRegion}
        selected={profile.region}
        title="Choose your region"
      />

      <MyTripsPopup
        visible={myTripsVisible}
        onClose={() => setMyTripsVisible(false)}
        onBack={() => setMyTripsVisible(false)}
        onAddTrip={() => {
          setMyTripsVisible(false);
          closeProfile();
          onAddTrip?.();
        }}
      />
    </>
  );
}
