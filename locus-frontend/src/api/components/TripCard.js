import React, { useEffect, useState } from "react";
import {
  View,
  useWindowDimensions,
  TouchableOpacity,
  Text,
  ImageBackground,
} from "react-native";
import tripCardStyles from "../styles/tripCardStyles";
import { getTripCardLayoutMetrics } from "../utils/tripCardLayout";
import { tripCountryLabel, tripDayCount, tripTownsLabel } from "../utils/tripStore";
import { getPlacePhoto } from "../utils/placePhoto";

const styles = tripCardStyles;

export default function TripCard({ trip, onPress, layoutWidth, layoutHeight } = {}) {
  const { width, height } = useWindowDimensions();
  const {
    cardWidth,
    cardHeight,
    cardRadius,
    titleSize,
    locationSize,
    cardMarginTop,
    infoMargin,
    infoPadding,
    infoRadius,
  } = getTripCardLayoutMetrics(width, height);

  const country = tripCountryLabel(trip);
  const towns = tripTownsLabel(trip);
  const days = tripDayCount(trip);
  const location = towns || (days ? `Day 1 – ${days}` : "");

  const [photo, setPhoto] = useState(trip?.photo ?? null);

  // The card picture is a real photo of the place being visited.
  useEffect(() => {
    let active = true;
    setPhoto(trip?.photo ?? null);

    const place = trip?.towns?.[0] || trip?.destination;
    if (trip?.photo || !place) return;

    getPlacePhoto(place).then((url) => {
      if (active && url) setPhoto(url);
    });

    return () => {
      active = false;
    };
  }, [trip?.id, trip?.photo, trip?.destination, trip?.towns?.[0]]);

  // ==================================================
  // UI
  // ==================================================

  return (
    <TouchableOpacity
      activeOpacity={0.9}
      onPress={() => onPress?.(trip)}
      style={[
        styles.cardContainer,
        {
          width: layoutWidth ?? cardWidth,
          height: layoutHeight ?? cardHeight,
          borderRadius: cardRadius,
          marginTop: cardMarginTop,
          borderWidth: 4,
        },
      ]}
    >
      <ImageBackground
        source={
          photo
            ? { uri: photo }
            : require(
                "../components/photos/background.png"
              )
        }
        onError={() => setPhoto(null)}
        resizeMode="cover"
        style={styles.image}
        imageStyle={{
          borderRadius: cardRadius - 2,
        }}
      >

        {/* ==============================================
            INFO
        ============================================== */}

        <View
          style={[
            styles.infoContainer,
            {
              marginHorizontal: infoMargin,
              marginBottom: infoMargin,
              padding: infoPadding,
              borderRadius: infoRadius,
            },
          ]}
        >

          {/* ==============================================
              COUNTRY
          ============================================== */}

          <View style={styles.topRow}>

            <Text
              style={[
                styles.title,
                {
                  fontSize: titleSize,
                },
              ]}
              numberOfLines={1}
              adjustsFontSizeToFit
              minimumFontScale={0.8}
            >
              {country}
            </Text>

          </View>

          {/* ==============================================
              TOWNS OF THE PLAN
          ============================================== */}

          {!!location && (
            <Text
              style={[
                styles.location,
                {
                  fontSize: locationSize,
                  marginTop: 4,
                },
              ]}
              numberOfLines={2}
            >
              {location}
            </Text>
          )}

        </View>

      </ImageBackground>
    </TouchableOpacity>
  );
}
