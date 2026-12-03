import React, { useState } from "react";
import {
  View,
  Text,
  Pressable,
  SafeAreaView,
  TextInput,
  ScrollView,
  KeyboardAvoidingView,
  useWindowDimensions,
} from "react-native";

import styles from "../styles/step6Styles";
import { getStep6LayoutMetrics } from "../utils/step6Layout";

function JourneyBlock({ title, label, journey, onChange, byCar, layout }) {
  return (
    <View style={styles.section}>
      <Text style={[styles.sectionTitle, { fontSize: layout.sectionTitleFontSize }]}>
        {title}
      </Text>

      {byCar ? (
        <Text
          style={[
            styles.note,
            { fontSize: layout.noteFontSize, lineHeight: layout.noteLineHeight },
          ]}
        >
          By car, so no ticket is needed. We will plan the drive into the first
          and last day.
        </Text>
      ) : (
        <>
          <View style={styles.toggleRow}>
            {[
              { key: true, text: "Already booked" },
              { key: false, text: "Not booked yet" },
            ].map((option) => {
              const active = journey.booked === option.key;

              return (
                <Pressable
                  key={String(option.key)}
                  style={[
                    styles.chip,
                    { borderRadius: layout.inputRadius },
                    active && styles.chipActive,
                  ]}
                  onPress={() => onChange({ booked: option.key })}
                >
                  <Text
                    style={[
                      styles.chipText,
                      { fontSize: layout.chipFontSize },
                      active && styles.chipTextActive,
                    ]}
                  >
                    {option.text}
                  </Text>
                </Pressable>
              );
            })}
          </View>

          {journey.booked ? (
            <View style={styles.timesRow}>
              <View style={styles.timeField}>
                <Text style={[styles.timeLabel, { fontSize: layout.noteFontSize }]}>
                  {label}
                </Text>
                <TextInput
                  style={[
                    styles.timeInput,
                    {
                      borderRadius: layout.inputRadius,
                      borderWidth: layout.inputBorderWidth,
                      paddingHorizontal: layout.inputPaddingHorizontal,
                      fontSize: layout.inputFontSize,
                    },
                  ]}
                  value={journey.departTime}
                  onChangeText={(text) => onChange({ departTime: text })}
                  placeholder="08:15"
                  placeholderTextColor="rgba(207, 146, 138, 0.75)"
                  maxLength={20}
                />
              </View>

              <View style={styles.timeField}>
                <Text style={[styles.timeLabel, { fontSize: layout.noteFontSize }]}>
                  Arrives
                </Text>
                <TextInput
                  style={[
                    styles.timeInput,
                    {
                      borderRadius: layout.inputRadius,
                      borderWidth: layout.inputBorderWidth,
                      paddingHorizontal: layout.inputPaddingHorizontal,
                      fontSize: layout.inputFontSize,
                    },
                  ]}
                  value={journey.arriveTime}
                  onChangeText={(text) => onChange({ arriveTime: text })}
                  placeholder="10:40"
                  placeholderTextColor="rgba(207, 146, 138, 0.75)"
                  maxLength={20}
                />
              </View>
            </View>
          ) : (
            <Text
              style={[
                styles.note,
                { fontSize: layout.noteFontSize, lineHeight: layout.noteLineHeight },
              ]}
            >
              We will suggest the best ticket and the times you should book.
            </Text>
          )}
        </>
      )}
    </View>
  );
}

export default function Step6({ onNext, transport }) {
  const { width, height } = useWindowDimensions();
  const layout = getStep6LayoutMetrics(width, height);

  const mode = Array.isArray(transport) ? transport[0] : transport;
  const byCar = /car|drive/i.test(String(mode || ""));

  const [origin, setOrigin] = useState("");
  const [outbound, setOutbound] = useState({
    booked: true,
    departTime: "",
    arriveTime: "",
  });
  const [inbound, setInbound] = useState({
    booked: true,
    departTime: "",
    arriveTime: "",
  });
  const [specifications, setSpecifications] = useState("");

  const ready = origin.trim().length > 0;

  const handleSave = () => {
    if (!ready) return;

    onNext?.({
      origin: origin.trim(),
      mode: mode || "",
      outbound: byCar ? { booked: true } : outbound,
      inbound: byCar ? { booked: true } : inbound,
      specifications: specifications.trim(),
    });
  };

  return (
    <SafeAreaView style={styles.content}>
      {/* HEADER */}
      <Text style={[styles.step, { fontSize: layout.stepFontSize }]}>
        Step 6:
      </Text>

      <View
        style={[
          styles.underline,
          {
            width: layout.underlineWidth,
            height: layout.underlineHeight,
            marginTop: layout.underlineMarginTop,
            marginBottom: layout.underlineMarginBottom,
          },
        ]}
      />

      <Text
        style={[
          styles.question,
          {
            fontSize: layout.questionFontSize,
            marginBottom: layout.questionMarginBottom,
          },
        ]}
      >
        How are you getting there and back?
      </Text>

      {/* PADDING ON BOTH PLATFORMS: "height" SETS AN EXPLICIT HEIGHT, WHICH
          COLLAPSES THE FORM TO NOTHING INSIDE A MODAL ON ANDROID. */}
      <KeyboardAvoidingView style={styles.flex} behavior="padding">
        <ScrollView
          style={styles.scroll}
          contentContainerStyle={[styles.scrollContent, { paddingBottom: 24 }]}
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="on-drag"
          showsVerticalScrollIndicator={false}
        >
          {/* ORIGIN */}
          <Text style={[styles.sectionTitle, { fontSize: layout.sectionTitleFontSize }]}>
            Where are you travelling from?
          </Text>

          <TextInput
            style={[
              styles.input,
              {
                borderRadius: layout.inputRadius,
                borderWidth: layout.inputBorderWidth,
                paddingHorizontal: layout.inputPaddingHorizontal,
                paddingVertical: layout.inputPaddingVertical,
                fontSize: layout.inputFontSize,
                marginBottom: layout.sectionGap,
              },
            ]}
            value={origin}
            onChangeText={setOrigin}
            placeholder="Home town, e.g. Sofia, Bulgaria"
            placeholderTextColor="rgba(207, 146, 138, 0.75)"
            maxLength={120}
          />

          {/* OUTBOUND */}
          <JourneyBlock
            title="Getting there"
            label={`Departs ${mode || "home"}`}
            journey={outbound}
            onChange={(patch) => setOutbound((prev) => ({ ...prev, ...patch }))}
            byCar={byCar}
            layout={layout}
          />

          {/* RETURN */}
          <JourneyBlock
            title="Getting back"
            label="Departs"
            journey={inbound}
            onChange={(patch) => setInbound((prev) => ({ ...prev, ...patch }))}
            byCar={byCar}
            layout={layout}
          />

          {/* EXTRA */}
          <Text style={[styles.sectionTitle, { fontSize: layout.sectionTitleFontSize }]}>
            Anything else we should know?
          </Text>

          <Text
            style={[
              styles.hint,
              { fontSize: layout.hintFontSize, lineHeight: layout.hintLineHeight },
            ]}
          >
            e.g. a hotel you already booked, the terminal or station, luggage
          </Text>

          <TextInput
            style={[
              styles.specifications,
              {
                borderRadius: layout.inputRadius,
                borderWidth: layout.inputBorderWidth,
                paddingHorizontal: layout.inputPaddingHorizontal,
                paddingVertical: layout.inputPaddingVertical,
                fontSize: layout.inputFontSize,
                lineHeight: layout.inputLineHeight,
              },
            ]}
            value={specifications}
            onChangeText={setSpecifications}
            placeholder="Write any specifications here..."
            placeholderTextColor="rgba(207, 146, 138, 0.75)"
            multiline
            textAlignVertical="top"
            maxLength={1000}
          />
        </ScrollView>

        {/* SAVE */}
        <Pressable
          style={[
            styles.saveButton,
            {
              height: layout.buttonHeight,
              marginTop: 8,
              marginBottom: layout.buttonBottom,
              borderRadius: layout.buttonRadius,
              borderWidth: layout.buttonBorderWidth,
            },
            !ready && { opacity: 0.6 },
          ]}
          onPress={handleSave}
          disabled={!ready}
        >
          <Text
            style={[
              styles.saveText,
              { fontSize: layout.buttonFontSize },
            ]}
          >
            Save
          </Text>
        </Pressable>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
