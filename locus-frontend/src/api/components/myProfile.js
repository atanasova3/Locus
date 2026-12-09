
import React, { useEffect, useRef, useState } from "react";
import {
  View,
  Text,
  SafeAreaView,
  ScrollView,
  TouchableOpacity,
  Switch,
  useWindowDimensions,
  Modal,
  Pressable,
  TextInput,
  ActivityIndicator,
  Alert,
} from "react-native";

import { Ionicons } from "@expo/vector-icons";
import CloseX from "./CloseX";
import { LinearGradient } from "expo-linear-gradient";
import YourGuide from "../components/yourGuide";
import Contacts from "../components/socialMedia";
import myProfileStyles from "../styles/myProfileStyles";
import { getMyProfileLayoutMetrics } from "../utils/myProfileLayout";
import MyTripsPopup from "./MyTripsPopup";
import CountryPicker from "../styles/countryPicker";
import {
  changeEmail,
  changePassword,
  changeRegion,
  changeUsername,
  getCurrentUser,
  sendEmailChangeVerification,
  sendPasswordChangeVerification,
  verifyEmailChangeVerification,
} from "../services/authService";
import ChangeEmailPopup from "./changeEmail";
import ChangeEmailVCPopup from "./changeEmailVC";
import ChangePasswordFormPopup from "./changePassword";
import ChangePasswordVCPopup from "./changePasswordVC";

const styles = myProfileStyles;
const accountFlowBackground = require("./photos/background.png");

export default function MyProfile({ visible, onClose }) {
  const { width, height } = useWindowDimensions();

  const [locationEnabled, setLocationEnabled] = useState(false);
  const [notificationsEnabled, setNotificationsEnabled] = useState(true);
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
  const [accountFlow, setAccountFlow] = useState(null);
  const [accountFlowStatus, setAccountFlowStatus] = useState("");
  const [passwordNonce, setPasswordNonce] = useState("");
  const nameInput = useRef(null);

  useEffect(() => {
    if (!visible) return undefined;

    let active = true;

    getCurrentUser()
      .then((user) => {
        if (!active) return;

        const name =
          user?.user_metadata?.username?.trim() ||
          (user?.email ? user.email.split("@")[0] : "");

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

  useEffect(() => {
    if (
      accountFlow !== "passwordVerification" &&
      accountFlow !== "emailVerification"
    ) {
      return undefined;
    }

    let active = true;
    const sendCode =
      accountFlow === "passwordVerification"
        ? sendPasswordChangeVerification
        : () => sendEmailChangeVerification(profile.email);

    setAccountFlowStatus("");

    sendCode().catch((error) => {
      if (active) {
        setAccountFlowStatus(
          error?.message || "Could not send a verification code."
        );
      }
    });

    return () => {
      active = false;
    };
  }, [accountFlow, profile.email]);

  const closeProfile = () => {
    setAccountFlow(null);
    setAccountFlowStatus("");
    onClose?.();
  };

  const resendAccountFlowCode = async () => {
    setAccountFlowStatus("");

    try {
      if (accountFlow === "passwordVerification") {
        await sendPasswordChangeVerification();
      } else {
        await sendEmailChangeVerification(profile.email);
      }
    } catch (error) {
      setAccountFlowStatus(
        error?.message || "Could not resend the verification code."
      );
    }
  };

  const verifyEmailCode = async (code) => {
    setAccountFlowStatus("");

    try {
      await verifyEmailChangeVerification(profile.email, code);
      setAccountFlowStatus("");
      setAccountFlow("emailForm");
    } catch (error) {
      setAccountFlowStatus(
        error?.message || "Could not verify your email code."
      );
    }
  };

  const saveAccountChange = async (value) => {
    try {
      if (accountFlow === "passwordForm") {
        await changePassword(value, passwordNonce);
        Alert.alert("Password changed", "Your password was updated.");
      } else {
        await changeEmail(value);
        Alert.alert(
          "Check your new email",
          "We sent a confirmation link to complete the email change."
        );
      }

      setAccountFlow(null);
      setAccountFlowStatus("");
    } catch (error) {
      setAccountFlowStatus(error?.message || "Could not save your changes.");
    }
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
      Alert.alert("Could not change your name", error.message);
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
      Alert.alert(
        "Could not change your region",
        error?.message || "Please try again."
      );
    }
  };

  const startAccountFlow = (type) => {
    setPasswordNonce("");
    setAccountFlowStatus("");
    setAccountFlow(
      type === "password" ? "passwordVerification" : "emailVerification"
    );
  };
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
    rowHeight,
    sectionGap,
    panelRadius,
  } = getMyProfileLayoutMetrics(width, height, panelContentHeight);

  const openItem = (label) => {
    console.log(`${label} pressed`);
  };

  // Section title
  const SectionTitle = ({ children }) => (
    <View
      style={[
        styles.sectionTitleRow,
        {
          marginBottom: 5 * scale,
          minHeight: 17 * scale,
          gap: 7 * scale,
        },
      ]}
    >
      <View style={styles.sectionLine} />

      <Text
        style={[
          styles.sectionTitle,
          { fontSize: sectionTextSize },
        ]}
      >
        {children}
      </Text>

      <View style={styles.sectionLine} />
    </View>
  );

  // Settings row
  const SettingsRow = ({
    label,
    value,
    onPress,
    showChevron = false,
    showSwitch = false,
    switchValue = false,
    onSwitchChange,
    isLast = false,
  }) => (
    <TouchableOpacity
      activeOpacity={showSwitch ? 1 : 0.72}
      onPress={showSwitch ? undefined : onPress}
      style={[
        styles.settingsRow,
        {
          minHeight: rowHeight,
          paddingHorizontal: 3 * scale,
          paddingVertical: 2 * scale,
        },
        isLast && styles.lastRow,
      ]}
    >
      <Text
        numberOfLines={1}
        style={[
          styles.rowLabel,
          { fontSize: rowTextSize },
          label === "Change password" && styles.strongLabel,
        ]}
      >
        {label}
      </Text>

      <View style={styles.rowRight}>
        {value ? (
          <Text
            numberOfLines={1}
            style={[
              styles.rowValue,
              { fontSize: sectionTextSize + 2 * scale },
            ]}
          >
            {value}
          </Text>
        ) : null}

        

{showSwitch ? (
  <Pressable
    onPress={() => onSwitchChange(!switchValue)}
    accessibilityRole="switch"
    accessibilityState={{ checked: switchValue }}
    style={[
      styles.switchTrack,
      {
        width: 42 * scale,
        height: 22 * scale,
        borderRadius: 20 * scale,
        backgroundColor: switchValue ? "#CF928A" : "#827B70",
        padding: 3 * scale,
      },
    ]}
  >
    <View
      style={[
        styles.switchThumb,
        {
          width: 18 * scale,
          height: 16 * scale,
          borderRadius: 12 * scale,
          alignSelf: switchValue ? "flex-end" : "flex-start",
        },
      ]}
    />
  </Pressable>
) : null}



        {showChevron ? (
          <Ionicons
            name="chevron-forward"
            size={20 * scale}
            color="rgba(245,241,209,0.75)"
          />
        ) : null}
      </View>
    </TouchableOpacity>
  );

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
            colors={[
              "#405D38",
              "#806959",
              "#9C6E68",
              "#996C66",
            ]}
            locations={[0, 0.54, 0.67, 0.92]}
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
                  Math.abs(current - contentHeight) > 1
                    ? contentHeight
                    : current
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

                <Text
                  style={[
                    styles.headerTitle,
                    { fontSize: titleSize },
                  ]}
                >
                  My profile
                </Text>

                <View style={styles.headerLine} />

                <CloseX
                  onPress={closeProfile}
                  size={26}
                  style={styles.closeButton}
                />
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
                  <Ionicons
                    name="person-outline"
                    size={25 * scale}
                    color="#F5F1D1"
                  />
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
                        style={[
                          styles.nameInput,
                          { fontSize: rowTextSize + 3 * scale },
                        ]}
                      />

                      {isSavingName ? (
                        <ActivityIndicator size="small" color="#CF928A" />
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
                          <Ionicons
                            name="checkmark"
                            size={19 * scale}
                            color="#CF928A"
                          />
                        </TouchableOpacity>
                      )}
                    </View>
                  ) : (
                    <Text
                      numberOfLines={1}
                      style={[
                        styles.profileName,
                        { fontSize: rowTextSize + 3 * scale },
                      ]}
                    >
                      {profile.name || "Your name"}
                    </Text>
                  )}

                  <Text
                    numberOfLines={1}
                    style={[
                      styles.email,
                      { fontSize: sectionTextSize },
                    ]}
                  >
                    {profile.email || "Not signed in"}
                  </Text>
                </View>

                {isEditingName ? null : (
                  <Ionicons
                    name="create-outline"
                    size={19 * scale}
                    color="#CF928A"
                  />
                )}
              </TouchableOpacity>

              {/* Account */}
              <View style={{ marginTop: sectionGap }}>
                <SectionTitle>Account</SectionTitle>

                <SettingsRow
                  label="Change password"
                  showChevron
                  onPress={() => startAccountFlow("password")}
                />

                <SettingsRow
                  label="Change email"
                  showChevron
                  onPress={() => startAccountFlow("email")}
                />

                <SettingsRow
                  label="Region"
                  value={profile.region}
                  onPress={() => setRegionPickerVisible(true)}
                />

                <SettingsRow
                  label="Language"
                  value="ENG"
                  onPress={() => openItem("Language")}
                />

                <SettingsRow
                  label="Enable location"
                  showSwitch
                  switchValue={locationEnabled}
                  onSwitchChange={setLocationEnabled}
                />

                <SettingsRow
                  label="Enable notifications"
                  showSwitch
                  switchValue={notificationsEnabled}
                  onSwitchChange={setNotificationsEnabled}
                />

                <SettingsRow
                  label="Currencies"
                  value="EUR"
                  isLast
                  onPress={() => openItem("Currencies")}
                />
              </View>

              {/* Preferences */}
              <View
                style={[
                  styles.section,
                  { marginTop: sectionGap },
                ]}
              >
                <SectionTitle>Preferences</SectionTitle>

                <SettingsRow
                  label="About you"
                  showChevron
                  onPress={() => openItem("About you")}
                />

                <SettingsRow
                  label="Your community"
                  showChevron
                  onPress={() => openItem("Your community")}
                />

                <SettingsRow
                  label="My Trips"
                  showChevron
                  onPress={() => setMyTripsVisible(true)}
                />

                <SettingsRow
                  label="Gallery"
                  showChevron
                  isLast
                  onPress={() => openItem("Gallery")}
                />
              </View>

              {/* Support */}
              <View
                style={[
                  styles.section,
                  { marginTop: sectionGap },
                ]}
              >
                <SectionTitle>Support</SectionTitle>

                
                <SettingsRow
                  label="Your guide"
                  showChevron
                  onPress={() => setYourGuideVisible(true)}
                />


                <SettingsRow
                  label="Contact us"
                  showChevron
                  isLast
                  onPress={() => setContactsVisible(true)}
                />
              </View>

              <YourGuide
                      visible={yourGuideVisible}
                      onClose={() => setYourGuideVisible(false)}
                    />
            </ScrollView>
          </LinearGradient>
        </SafeAreaView>
        <Contacts
          visible={contactsVisible}
          onBack={() => setContactsVisible(false)}
        />

        {accountFlow ? (
          <View style={styles.accountFlowOverlay}>
            {accountFlow === "passwordVerification" ? (
              <ChangePasswordVCPopup
                backgroundImage={accountFlowBackground}
                transparentBackground
                onBack={() => setAccountFlow(null)}
                onVerify={(nonce) => {
                  setPasswordNonce(nonce);
                  setAccountFlowStatus("");
                  setAccountFlow("passwordForm");
                }}
                onResend={resendAccountFlowCode}
                statusMessage={accountFlowStatus}
              />
            ) : accountFlow === "passwordForm" ? (
              <ChangePasswordFormPopup
                backgroundImage={accountFlowBackground}
                transparentBackground
                onBack={() => setAccountFlow(null)}
                onSave={saveAccountChange}
                statusMessage={accountFlowStatus}
              />
            ) : accountFlow === "emailVerification" ? (
              <ChangeEmailVCPopup
                backgroundImage={accountFlowBackground}
                transparentBackground
                onBack={() => setAccountFlow(null)}
                onVerify={verifyEmailCode}
                onResend={resendAccountFlowCode}
                statusMessage={accountFlowStatus}
              />
            ) : (
              <ChangeEmailPopup
                backgroundImage={accountFlowBackground}
                transparentBackground
                onBack={() => setAccountFlow(null)}
                onSave={saveAccountChange}
                statusMessage={accountFlowStatus}
              />
            )}
          </View>
        ) : null}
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
        // TODO: new trip
      }}
    />
  </>
  );
}
