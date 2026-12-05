import React, { useCallback, useEffect, useState } from "react";
import {
  ImageBackground,
  View,
  Image,
  useWindowDimensions,
  TouchableOpacity,
  Text,
  SafeAreaView,
  ScrollView
} from "react-native";

import { BlurView } from "expo-blur";
import Menu from "../components/menu";
import { Ionicons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import AddTripCard from "../components/addTripCard";
import TripCard from "../components/TripCard";
import Line from "../components/line";
import PickTripPopup from "../components/PickTripPopup";
import Steps from "../components/Steps";
import MyProfile from "../components/myProfile";
import { TripModal } from "./trip";
import NavigationPopup from "../components/map";
import FinishedTripModal from "../components/FinishedTripModal";
import YourGuide from "../components/yourGuide";
import homeStyles from "../styles/homeStyles";
import { getHomeLayoutMetrics } from "../utils/homeLayout";
import {
  getCurrentTrip,
  getTrips,
  isTripFinished,
  setCurrentTripId,
  tripDateLabel,
  tripPeopleLabel,
} from "../utils/tripStore";
import {
  useFocusEffect,
  useNavigation,
  useRoute,
} from "@react-navigation/native";

const styles = homeStyles;

export default function HomeScreen() {
  const navigation = useNavigation();
  const route = useRoute();
  const { width, height } = useWindowDimensions();
  const [pickTripPopupVisible, setPickTripPopupVisible] = useState(false);
  const [StepsVisible, setStepsVisible] = useState(false);
  const [myProfileVisible, setmyProfileVisible] = useState(false);
  const [yourGuideVisible, setYourGuideVisible] = useState(false);
  const [trips, setTrips] = useState([]);
  const [currentTrip, setCurrentTrip] = useState(null);
  const [finishedTrip, setFinishedTrip] = useState(null);
  const [navTrip, setNavTrip] = useState(null);
  const [tripPopup, setTripPopup] = useState({
    trip: null,
    visible: false,
    assistantMode: undefined,
    requestId: undefined,
  });

  // Reload trips
  useFocusEffect(
    useCallback(() => {
      let active = true;

      (async () => {
        const [savedTrips, savedCurrentTrip] = await Promise.all([
          getTrips(),
          getCurrentTrip(),
        ]);

        if (active) {
          setTrips(savedTrips);
          setCurrentTrip(savedCurrentTrip);
        }
      })();

      return () => {
        active = false;
      };
    }, [])
  );

  const openTrip = async (trip, options = {}) => {
    if (!trip) return;

    if (isTripFinished(trip)) {
      setFinishedTrip(trip);
      return;
    }

    await setCurrentTripId(trip.id);
    setCurrentTrip(trip);

    setTripPopup({
      trip,
      visible: true,
      assistantMode: options.assistantMode,
      requestId: options.assistantRequestId ?? Date.now(),
    });
  };

  useEffect(() => {
    const incomingTrip = route?.params?.trip;
    if (!incomingTrip) return;

    navigation.setParams({ trip: undefined });
    openTrip(incomingTrip);
  }, [route?.params?.trip]);

  // Refresh
  const closeTripPopup = () => {
    setTripPopup((previous) => ({
      ...previous,
      visible: false,
      assistantMode: undefined,
      requestId: undefined,
    }));

    (async () => {
      const [savedTrips, savedCurrentTrip] = await Promise.all([
        getTrips(),
        getCurrentTrip(),
      ]);

      setTrips(savedTrips);
      setCurrentTrip(savedCurrentTrip);
    })();
  };

  const closeNavigation = () => {
    setNavTrip(null);

    (async () => {
      const [savedTrips, savedCurrentTrip] = await Promise.all([
        getTrips(),
        getCurrentTrip(),
      ]);

      setTrips(savedTrips);
      setCurrentTrip(savedCurrentTrip);
    })();
  };

  const {
    isVerySmall,
    isTablet,
    horizontalPadding,
    contentWidth,
    lokiSize,
    speechWidth,
    speechHeight,
    profileSize,
    profileIconSize,
    lokiTranslateX,
    grandientWidth,
    robotPadding,
    currentTripHeight,
    currentTripTitleSize,
    currentTripDateSize,
    peopleIconSize,
    peopleTextSize,
    myTripsSize,
    addTripTextSize,
    topMargin,
    headerMarginBottom,
    myTripsMarginTop,
    addTripMarginTop,
    cardMarginTop,
  } = getHomeLayoutMetrics(width, height);

  return (
    <ImageBackground
      source={require("../components/photos/background.png")}
      style={styles.background}
      resizeMode="cover"
    >
      {/* Blur */}

      <BlurView
        intensity={40}
        tint="dark"
        style={styles.blur}
      />

      {/* Dark overlay */}

      <View style={styles.overlay} />

      {/* Menu */}

      <Menu onStartNavigation={setNavTrip} />

      {/* Safe area */}

      <SafeAreaView
        style={[
          styles.safeArea,
          {
            paddingHorizontal: horizontalPadding,
            marginTop: topMargin,
          },
        ]}
      >
    

          {/* Content */}

          <ScrollView
            style={[
              styles.content,
              {
                width: contentWidth,
                alignSelf: "center",
              },
            ]}
            contentContainerStyle={{
              flexGrow: 1,
              paddingBottom: Math.max(90, height * 0.12),
            }}
            showsVerticalScrollIndicator={false}
          >
            {/* Header */}

            <View
              style={[
                styles.header,
                {
                  marginBottom: headerMarginBottom,
                },
              ]}
            >
              {/* Hero gradient */}

              <LinearGradient
                colors={[
                  "rgba(207, 146, 138, 0)",
                  "rgba(207, 146, 138, 0.36)",
                  "rgba(207, 146, 138, 0.7)",
                ]}
                start={{ x: 0, y: 0.5 }}
                end={{ x: 1, y: 0.5 }}
                style={[
                  styles.heroGradient,
                  {
                    height: speechHeight,
                    width: grandientWidth,
                    borderRadius: 28,
                    top: 12,
                    zIndex: 1
                  },
                ]}
              />

              {/* Hero content */}

              <View
                style={[
                  styles.heroContent,
                  {
                    minHeight: speechHeight + 25,
                  },
                ]}
              >
                {/* Loki */}

                <View
                  style={[
                    styles.lokiContainer,
                    {
                      width: lokiSize,
                       transform: [{ translateX: lokiTranslateX }],
                       zIndex: 3,
                    },
                  ]}
                >
                  <Image
                    source={require("../components/photos/botche 1.png")}
                    style={{
                      width: lokiSize,
                      height: lokiSize,
                      marginBottom: robotPadding,

                    }}
                    resizeMode="contain"
                  />
                </View>

                {/* Speech bubble */}

                <View
                  style={[
                    styles.speechBubble,
                    {
                      width: speechWidth,
                      minHeight: speechHeight,
                      borderRadius: 28,
                      paddingHorizontal: isVerySmall
                        ? 12
                        : 12,
                      paddingVertical: 9,
                      marginLeft: isVerySmall
                        ? 10
                        : 12,
                        zIndex: 2,
                    },
                  ]}
                >
                  <Text
                    style={[
                      styles.speechTitle,
                      {
                        fontSize: isVerySmall ? 12 : 14,
                        marginBottom: 4,
                      },
                    ]}
                  >
                    Hi, I'm Loki!
                  </Text>

                  <Text
                    style={[
                      styles.speechText,
                      {
                        fontSize: isVerySmall ? 11 : 13,
                        lineHeight: isVerySmall ? 14 : 16,
                      },
                    ]}
                  >
                    Where are we taking{"\n"}
                    you today?
                  </Text>
                </View>

                {/* Profile */}

                <TouchableOpacity
                 onPress={() => setmyProfileVisible(true)}
                  style={[
                    styles.profileButton,
                    {
                      width: profileSize,
                      height: profileSize,
                      borderRadius: profileSize / 2,
                      borderWidth: 2,
                      marginLeft: isVerySmall ? 3 : 6,
                    },
                  ]}
                >
                  <Ionicons
                    name="person-outline"
                    size={profileIconSize}
                    color="#F5F1D1"
                  />
                </TouchableOpacity>
              </View>

              {/* Current trip */}

              <LinearGradient
                colors={[
                  "#405D38",
                  "#899A5C",
                  "#405D38",
                ]}
                start={{ x: 0, y: 0.5 }}
                end={{ x: 1, y: 0.5 }}
                style={[
                  styles.currentTrip,
                  {
                    height: currentTripHeight,
                    borderRadius: isTablet ? 32 : 30,
                    padding: isVerySmall ? 13 : 16,
                    borderWidth: 4,
                    zIndex: 3
                  },
                ]}
              >
                <View style={styles.tripTextContainer}>
                  <Text
                    style={[
                      styles.currentTripTitle,
                      {
                        fontSize: currentTripTitleSize,
                      },
                    ]}
                    numberOfLines={1}
                    adjustsFontSizeToFit
                    minimumFontScale={0.8}
                  >
                    {currentTrip?.title || "No current trip"}
                  </Text>

                  <Text
                    style={[
                      styles.currentTripDate,
                      {
                        fontSize: currentTripDateSize,
                        marginTop: 1,
                      },
                    ]}
                  >
                    {tripDateLabel(currentTrip)}
                  </Text>

                  <View
                    style={[
                      styles.peopleRow,
                      {
                        marginTop: isVerySmall ? 7 : 10,
                      },
                    ]}
                  >
                    <Ionicons
                      name="people-outline"
                      size={peopleIconSize}
                      color="#F5F1D1"
                    />

                    <Text
                      style={[
                        styles.peopleText,
                        {
                          fontSize: peopleTextSize,
                          marginLeft: 5,
                        },
                      ]}
                      numberOfLines={1}
                    >
                      {tripPeopleLabel(currentTrip)}
                    </Text>
                  </View>
                </View>

                {/* Edit */}

                <TouchableOpacity
                  onPress={() => {
                    if (!currentTrip) return;

                    openTrip(currentTrip, {
                      assistantMode: "edit",
                      assistantRequestId: Date.now(),
                    });
                  }}
                  style={[
                    styles.editButton,
                    {
                      top: isVerySmall ? 14 : 18,
                      right: isVerySmall ? 13 : 17,
                    },
                  ]}
                >
                  <Ionicons
                    name="create-outline"
                    size={20}
                    color="#CF928A"
                  />
                </TouchableOpacity>

                {/* Next */}

                              <TouchableOpacity
                onPress={() => setPickTripPopupVisible(true)}
                style={[
                  styles.nextButton,
                  {
                    right: isVerySmall ? 11 : 14,
                    bottom: isVerySmall ? 14 : 17,
                    width: isVerySmall ? 31 : 34,
                    height: isVerySmall ? 31 : 34,
                    borderRadius: 18,
                  },
                ]}
              >
                
                  <Ionicons
                    name="chevron-forward"
                    size={isVerySmall ? 20 : 22}
                    color="#405D38"
                  />

                  <Ionicons
                    name="chevron-forward"
                    size={isVerySmall ? 20 : 22}
                    color="rgba(64, 93, 56, 0.6)"
                    style={{
                      marginLeft: -11,
                    }}
                  />
                </TouchableOpacity>
              </LinearGradient>
            </View>

            {/* My trips */}

            <Text
              style={[
                styles.myTrips,
                {
                  fontSize: myTripsSize,
                  marginTop: myTripsMarginTop,
                },
              ]}
            >
              My trips
            </Text>

            {/* Add trip */}

            <View
              style={{
                marginTop: addTripMarginTop,
              }}
            >
              <Line />

              <TouchableOpacity
              onPress={() => setStepsVisible(true)}
              >
                <Text
                  style={[
                    styles.addTripText,
                    {
                      fontSize: addTripTextSize,
                    },
                  ]}
                >
                  Add trip +
                </Text>
              </TouchableOpacity>
            </View>

            {/* Add trip */}
<ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.cards}
            decelerationRate="fast"
          >
            <View
              style={{
                marginTop: cardMarginTop,
                flexDirection: "row",
                gap: 25,
              }}
            >
              {trips.map((trip) => (
                <TripCard
                  key={trip.id}
                  trip={trip}
                  onPress={openTrip}
                />
              ))}

              <AddTripCard />

            </View>
            </ScrollView>
          </ScrollView>
      </SafeAreaView>
      <PickTripPopup
  visible={pickTripPopupVisible}
  onClose={() => setPickTripPopupVisible(false)}
  trips={trips}
  onSelect={(trip) => {
    setPickTripPopupVisible(false);
    openTrip(trip);
  }}
  onAddTrip={() => {
    setPickTripPopupVisible(false);
    setStepsVisible(true);
  }}
/>
<Steps
  visible={StepsVisible}
  onClose={() => setStepsVisible(false)}
  onComplete={(answers) => {
    navigation.navigate("GeneratingTrip", { answers });
  }}
/>

      {myProfileVisible && (
  <MyProfile
    visible={myProfileVisible}
    onClose={() => setmyProfileVisible(false)}
  />
)}

      {/* Trip popup */}
      {tripPopup.trip && (
        <TripModal
          key={`${tripPopup.trip.id}-${tripPopup.requestId ?? ""}`}
          visible={tripPopup.visible}
          trip={tripPopup.trip}
          navigation={navigation}
          route={{
            params: {
              assistantMode: tripPopup.assistantMode,
              assistantRequestId: tripPopup.requestId,
            },
          }}
          onClose={closeTripPopup}
        />
      )}

      {/* Finished trip */}

      {finishedTrip && (
        <FinishedTripModal
          visible={!!finishedTrip}
          trip={finishedTrip}
          onClose={() => setFinishedTrip(null)}
        />
      )}

      {/* Navigation */}

      {navTrip && (
        <NavigationPopup
          embedded
          trip={navTrip}
          onClose={closeNavigation}
        />
      )}
    </ImageBackground>
  );
}
