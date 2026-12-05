import React from "react";
import { View } from "react-native";
import timelineStyles from "../styles/timelineStyles";
import { getTimelineLayoutMetrics } from "../utils/timelineLayout";

const styles = timelineStyles;

export default function Timeline({
  currentStep = 1,
  rowHeight = 44,
  rowGap = 45,
  pointCount = 3,
}) {
  const { passed, totalHeight } = getTimelineLayoutMetrics(
    currentStep,
    rowHeight,
    rowGap
  );

  // Render

  return (
    <View
      style={[
        styles.container,
        {
          height: totalHeight,
        },
      ]}
    >

      {/* Line */}

      <View
        pointerEvents="none"
        style={[
          styles.line,
          {
            top: rowHeight / 2,

           height:
  rowHeight * (pointCount - 1) +
  rowGap * (pointCount - 1),
          },
        ]}
      >
        {Array.from({ length: 6 }).map(
          (_, index) => (
            <View
              key={index}
              style={[
                styles.dash,
                {
                  opacity:
                    index < passed
                      ? 1
                      : 0.35,
                },
              ]}
            />
          )
        )}
      </View>

      {/* Points */}

      {Array.from({ length: pointCount }).map((_, index) => (
        <View
          key={index}
          style={[
            styles.row,
            {
              height: rowHeight,

              marginBottom:
  index < pointCount - 1
    ? rowGap
    : 0,
            },
          ]}
        >
          <View style={styles.pointContainer}>

            {currentStep === index + 1 ? (
              <ActiveCircle />
            ) : (
              <InactiveCircle />
            )}

          </View>
        </View>
      ))}

    </View>
  );
}

// Active circle

function ActiveCircle() {
  return (
    <View style={styles.activeOuter}>
      <View style={styles.activeInner} />
    </View>
  );
}

// Inactive circle

function InactiveCircle() {
  return (
    <View style={styles.inactiveCircle} />
  );
}
