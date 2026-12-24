import React, { useState } from "react";
import {
  Modal,
  View,
  Text,
  Pressable,
  useWindowDimensions,
  Image,
  SafeAreaView,
} from "react-native";
import { LinearGradient } from "expo-linear-gradient";

import Timeline from "./Timeline";
import AvoidStep from "./AvoidStep";
import PriorityStep from "./PriorityStep";
import JourneyStep from "./JourneyStep";
import { useNavigation } from "@react-navigation/native";
import stepsStyles from "../styles/tripWizardStyles";
import { getTripWizardLayoutMetrics } from "../layouts/tripWizardLayout";
import TravelStylePopup from "./TravelStylePopup";
import BudgetPopup from "./BudgetPopup";
import TransportPopup from "./TransportPopup";
import AccommodationPopup from "./AccommodationPopup";
import InterestsPopup from "./InterestsPopup";
import TravelPacePopup from "./TravelPacePopup";
import CountryPicker from "./CountryPicker";
import DatePicker from "./DatePicker";
import TravelersPicker from "./TravelersPicker";
import { GRADIENT, GRADIENT_LOCATIONS } from "../theme/colors";

const INITIAL_ANSWERS = { adults: 2, children: 0, rooms: 1 };

const fmtDate = (iso) =>
  new Date(iso + "T00:00:00").toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
  });

const travelersText = ({ adults, children, rooms }) =>
  `${adults} ${adults === 1 ? "adult" : "adults"} · ` +
  `${children} ${children === 1 ? "child" : "children"} · ` +
  `${rooms} ${rooms === 1 ? "room" : "rooms"}`;

const styles = stepsStyles;

export default function TripWizard({ visible, onClose, onComplete }) {
  const { width, height } = useWindowDimensions();
  const navigation = useNavigation();
  const [currentStep, setCurrentStep] = useState(1);

  // Answers
  const [answers, setAnswers] = useState(INITIAL_ANSWERS);
  const setAnswer = (key, value) => setAnswers((prev) => ({ ...prev, [key]: value }));

  // Step 1
  const [showCountry, setShowCountry] = useState(false);
  const [showDates, setShowDates] = useState(false);
  const [showTravelers, setShowTravelers] = useState(false);

  // Steps 2-3
  const [showTravelStyle, setShowTravelStyle] = useState(false);
  const [showBudget, setShowBudget] = useState(false);
  const [showTripType, setShowTripType] = useState(false);
  const [showAccommodation, setShowAccommodation] = useState(false);
  const [showInterests, setShowInterests] = useState(false);
  const [showTravelPace, setShowTravelPace] = useState(false);

  const step1Ready = !!answers.destination && !!answers.checkIn;

  const handleClose = () => {
    if (onClose) {
      onClose();
    }
  };

  const handleNext = () => {
    if (currentStep === 1 && !step1Ready) return;

    setCurrentStep((prev) => {
      if (prev < 5) {
        return prev + 1;
      }

      return prev;
    });
  };

  const handleBack = () => {
    setCurrentStep((prev) => {
      if (prev > 1) {
        return prev - 1;
      }

      return prev;
    });
  };

  const {
    modalHorizontalPadding,
    modalWidth,
    modalHeight,
    modalFormHeight = modalHeight,
    questionPanelHeight,
    modalRadius,
    modalTopPadding,
    modalSidePadding,
    closeSize,
    closeFontSize,
    closeRight,
    closeTop,
    questionHeight,
    questionGap,
    stepFontSize,
    underlineWidth,
    underlineHeight,
    underlineMarginTop,
    underlineMarginBottom,
    inputFontSize,
    valueFontSize,
    inputBorderRadius,
    inputBorderWidth,
    inputPaddingHorizontal,
    buttonHeight,
    buttonBottom,
    buttonRadius,
    buttonFontSize,
  } = getTripWizardLayoutMetrics(width, height);

  const getQuestion = (index) => {
    const questions = {
      1: [
        {
          title: "Choose your destination:",
          value: answers.destination,
        },
        {
          title: answers.checkIn
            ? `${fmtDate(answers.checkIn)} → ${fmtDate(answers.checkOut)}`
            : "Check-in / Check-out",
        },
        { title: travelersText(answers) },
      ],
      2: [
        { title: "What's your travel style?" },
        { title: "What's your budget?" },
        { title: "How would you like to travel?" },
      ],
      3: [
        { title: "Where would you like to stay?" },
        { title: "What are you interested in?" },
        { title: "What's your preferred travel pace?" },
      ],
    };

    return (
      questions[currentStep]?.[index] ?? {
        title: "Question",
      }
    );
  };

  const handleRowPress = (index) => {
    // Step 1
    if (currentStep === 1 && index === 0) setShowCountry(true);
    if (currentStep === 1 && index === 1) setShowDates(true);
    if (currentStep === 1 && index === 2) setShowTravelers(true);

    // Step 2
    if (currentStep === 2 && index === 0) setShowTravelStyle(true);
    if (currentStep === 2 && index === 1) setShowBudget(true);
    if (currentStep === 2 && index === 2) setShowTripType(true);

    // Step 3
    if (currentStep === 3 && index === 0) setShowAccommodation(true);
    if (currentStep === 3 && index === 1) setShowInterests(true);
    if (currentStep === 3 && index === 2) setShowTravelPace(true);
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={handleClose}
      statusBarTranslucent
    >
      <View
        style={[
          styles.overlay,
          {
            paddingHorizontal: modalHorizontalPadding,
          },
        ]}
      >
        <LinearGradient
          colors={GRADIENT}
          locations={GRADIENT_LOCATIONS}
          start={{ x: 0.5, y: 0 }}
          end={{ x: 0.5, y: 1 }}
          style={[
            styles.modal,
            {
              width: modalWidth,
              height:
                currentStep <= 3
                  ? questionPanelHeight
                  : currentStep === 6
                    ? modalFormHeight
                    : modalHeight,
              borderRadius: modalRadius,
              paddingTop: modalTopPadding,
              paddingHorizontal: modalSidePadding,
            },
          ]}
        >
          {/* Decorations */}
          <Image
            source={require("../assets/images/wizard-decorations.png")}
            resizeMode="stretch"
            style={styles.decorations}
          />

          {/* Close */}
          <Pressable
            style={[
              styles.close,
              {
                width: closeSize,
                height: closeSize,
                right: closeRight,
                top: closeTop,
              },
            ]}
            onPress={handleClose}
          >
            <Text
              style={[
                styles.closeText,
                {
                  fontSize: closeFontSize,
                },
              ]}
            >
              ×
            </Text>
          </Pressable>

          {/* Content */}
          <SafeAreaView style={styles.content}>
            {currentStep <= 3 ? (
              <>
                {/* Header */}
                <Text style={[styles.step, { fontSize: stepFontSize }]}>Step {currentStep}:</Text>

                <View
                  style={[
                    styles.underline,
                    {
                      width: underlineWidth,
                      height: underlineHeight,
                      marginTop: underlineMarginTop,
                      marginBottom: underlineMarginBottom,
                    },
                  ]}
                />

                {/* Questions area */}
                <View style={styles.questionsArea}>
                  <Timeline
                    currentStep={currentStep}
                    rowHeight={questionHeight}
                    rowGap={questionGap}
                  />

                  <View style={styles.questionsColumn}>
                    {[0, 1, 2].map((index) => {
                      const question = getQuestion(index);

                      return (
                        <View
                          key={index}
                          style={[
                            styles.questionRow,
                            {
                              height: questionHeight,
                              marginBottom: index < 2 ? questionGap : 0,
                            },
                          ]}
                        >
                          <Pressable
                            style={[
                              styles.input,
                              {
                                borderRadius: inputBorderRadius,
                                borderWidth: inputBorderWidth,
                                paddingHorizontal: inputPaddingHorizontal,
                              },
                            ]}
                            onPress={() => handleRowPress(index)}
                          >
                            <Text style={[styles.inputText, { fontSize: inputFontSize }]}>
                              {question.title}
                            </Text>

                            {question.value && (
                              <Text
                                style={[
                                  styles.valueText,
                                  {
                                    fontSize: valueFontSize,
                                    marginLeft: 5 * (valueFontSize / 17),
                                  },
                                ]}
                              >
                                {question.value}
                              </Text>
                            )}
                          </Pressable>
                        </View>
                      );
                    })}
                  </View>
                </View>

                {/* Next */}
                <Pressable
                  style={[
                    styles.nextButton,
                    {
                      height: buttonHeight,
                      bottom: buttonBottom,
                      borderRadius: buttonRadius,
                      borderWidth: Math.max(1, 2 * (buttonFontSize / 20)),
                    },
                    currentStep === 1 && !step1Ready && { opacity: 0.6 },
                  ]}
                  onPress={handleNext}
                >
                  <Text style={[styles.nextText, { fontSize: buttonFontSize }]}>Next</Text>
                </Pressable>
              </>
            ) : currentStep === 4 ? (
              <AvoidStep
                onClose={handleClose}
                onNext={(avoid) => {
                  setAnswer("avoid", avoid);
                  handleNext();
                }}
                onBack={handleBack}
              />
            ) : currentStep === 5 ? (
              <PriorityStep
                onNext={(priority) => {
                  setAnswer("priority", priority);
                  setCurrentStep(6);
                }}
                onBack={handleBack}
              />
            ) : (
              <JourneyStep
                transport={answers.transport}
                onNext={(travel) => {
                  const finalAnswers = {
                    ...answers,
                    travel,
                    specifications: travel.specifications,
                  };

                  setCurrentStep(1);
                  setAnswers(INITIAL_ANSWERS);
                  handleClose();

                  navigation.navigate("GeneratingTrip", { answers: finalAnswers });
                }}
              />
            )}
          </SafeAreaView>

          {/* Step 1 */}

          <CountryPicker
            visible={showCountry}
            onClose={() => setShowCountry(false)}
            selected={answers.destination}
            onSelect={(country) => setAnswer("destination", country)}
          />

          <DatePicker
            visible={showDates}
            onClose={() => setShowDates(false)}
            onConfirm={(checkIn, checkOut) => {
              const nights = Math.round((new Date(checkOut) - new Date(checkIn)) / 86400000);
              setAnswers((prev) => ({
                ...prev,
                checkIn,
                checkOut,
                days: nights + 1,
              }));
            }}
          />

          <TravelersPicker
            visible={showTravelers}
            onClose={() => setShowTravelers(false)}
            onConfirm={({ adults, children, rooms }) =>
              setAnswers((prev) => ({ ...prev, adults, children, rooms }))
            }
          />

          {/* Steps 2-3 */}

          <TravelStylePopup
            visible={showTravelStyle}
            onClose={() => setShowTravelStyle(false)}
            onSelect={(v) => setAnswer("style", v)}
          />

          <BudgetPopup
            visible={showBudget}
            onClose={() => setShowBudget(false)}
            onSelect={(v) => setAnswer("budget", v)}
          />

          <TransportPopup
            visible={showTripType}
            onClose={() => setShowTripType(false)}
            onSelect={(v) => setAnswer("transport", v)}
          />

          <AccommodationPopup
            visible={showAccommodation}
            onClose={() => setShowAccommodation(false)}
            onSelect={(v) => setAnswer("accommodation", v)}
          />

          <InterestsPopup
            visible={showInterests}
            onClose={() => setShowInterests(false)}
            onSelect={(v) => setAnswer("interests", v)}
          />

          <TravelPacePopup
            visible={showTravelPace}
            onClose={() => setShowTravelPace(false)}
            onSelect={(v) => setAnswer("pace", v)}
          />
        </LinearGradient>
      </View>
    </Modal>
  );
}
