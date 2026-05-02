import { Ionicons, MaterialCommunityIcons } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { LinearGradient } from "expo-linear-gradient";
import { router } from "expo-router";
import React, { useCallback, useEffect, useState } from "react";
import {
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import PlatformMapView from "@/components/MapView";
import { useNavigation } from "@/context/NavigationContext";
import { useVoice } from "@/context/VoiceContext";
import { useColors } from "@/hooks/useColors";

const MANEUVER_ICONS: Record<string, string> = {
  straight: "arrow-up",
  "turn-right": "arrow-forward",
  "turn-left": "arrow-back",
  arrive: "flag",
};

export default function NavigateScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { speak } = useVoice();
  const {
    currentLocation,
    locationPermission,
    requestLocationPermission,
    isNavigating,
    steps,
    currentStepIndex,
    startNavigation,
    stopNavigation,
    nextStep,
  } = useNavigation();

  const [destInput, setDestInput] = useState("");

  // Announce current step when it changes
  useEffect(() => {
    if (isNavigating && steps[currentStepIndex]) {
      const step = steps[currentStepIndex];
      const text = step.distance
        ? `${step.instruction} — ${step.distance}`
        : step.instruction;
      speak(text, true);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    }
  }, [currentStepIndex, isNavigating, steps, speak]);

  useEffect(() => {
    if (!locationPermission) {
      requestLocationPermission();
    }
  }, [locationPermission, requestLocationPermission]);

  const handleStartNav = useCallback(() => {
    if (!destInput.trim()) return;
    startNavigation(destInput.trim());
    setDestInput("");
  }, [destInput, startNavigation]);

  const handleStop = useCallback(() => {
    stopNavigation();
    speak("Navigation arrêtée.", true);
  }, [stopNavigation, speak]);

  const handleNext = useCallback(() => {
    nextStep();
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
  }, [nextStep]);

  const currentStep = steps[currentStepIndex];
  const isArrived = isNavigating && currentStep?.maneuver === "arrive";

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      {/* Map */}
      <View style={styles.mapContainer}>
        {locationPermission && currentLocation ? (
          <PlatformMapView
            latitude={currentLocation.latitude}
            longitude={currentLocation.longitude}
          />
        ) : (
          <View
            style={[styles.mapPlaceholder, { backgroundColor: colors.card }]}
          >
            {!locationPermission ? (
              <View style={styles.permissionCard}>
                <Ionicons
                  name="location-outline"
                  size={48}
                  color={colors.primary}
                />
                <Text
                  style={[styles.permissionTitle, { color: colors.foreground }]}
                >
                  Localisation requise
                </Text>
                <TouchableOpacity
                  style={[
                    styles.permissionBtn,
                    { backgroundColor: colors.primary },
                  ]}
                  onPress={requestLocationPermission}
                  accessibilityLabel="Autoriser la localisation"
                >
                  <Text
                    style={[
                      styles.permissionBtnText,
                      { color: colors.primaryForeground },
                    ]}
                  >
                    Autoriser la localisation
                  </Text>
                </TouchableOpacity>
              </View>
            ) : (
              <View style={styles.permissionCard}>
                <MaterialCommunityIcons
                  name="map-clock"
                  size={48}
                  color={colors.mutedForeground}
                />
                <Text
                  style={[styles.permissionTitle, { color: colors.foreground }]}
                >
                  Chargement de la carte...
                </Text>
              </View>
            )}
          </View>
        )}

        <LinearGradient
          colors={["transparent", colors.background]}
          style={styles.mapGradient}
          pointerEvents="none"
        />
      </View>

      {/* Bottom Panel */}
      <View
        style={[styles.bottomPanel, { paddingBottom: insets.bottom + 90 }]}
      >
        {isNavigating && currentStep ? (
          <>
            {/* Step Instruction */}
            <View
              style={[
                styles.stepCard,
                {
                  backgroundColor: isArrived ? colors.accent : colors.card,
                  borderColor: isArrived ? colors.accent : colors.border,
                },
              ]}
            >
              <View
                style={[
                  styles.maneuverIcon,
                  {
                    backgroundColor: isArrived
                      ? colors.accentForeground + "20"
                      : colors.primary + "20",
                  },
                ]}
              >
                <Ionicons
                  name={MANEUVER_ICONS[currentStep.maneuver] as any}
                  size={32}
                  color={isArrived ? colors.accentForeground : colors.primary}
                />
              </View>
              <View style={styles.stepTextContainer}>
                <Text
                  style={[
                    styles.stepInstruction,
                    {
                      color: isArrived
                        ? colors.accentForeground
                        : colors.foreground,
                    },
                  ]}
                >
                  {currentStep.instruction}
                </Text>
                {currentStep.distance ? (
                  <Text
                    style={[
                      styles.stepDistance,
                      {
                        color: isArrived
                          ? colors.accentForeground
                          : colors.primary,
                      },
                    ]}
                  >
                    {currentStep.distance}
                  </Text>
                ) : null}
              </View>
            </View>

            {/* Progress dots */}
            <View style={styles.progressRow}>
              {steps.map((_, idx) => (
                <View
                  key={idx}
                  style={[
                    styles.progressDot,
                    {
                      backgroundColor:
                        idx < currentStepIndex
                          ? colors.accent
                          : idx === currentStepIndex
                          ? colors.primary
                          : colors.border,
                      width: idx === currentStepIndex ? 20 : 6,
                    },
                  ]}
                />
              ))}
            </View>

            {/* Buttons */}
            <View style={styles.navButtons}>
              <TouchableOpacity
                style={[
                  styles.stopBtn,
                  {
                    backgroundColor: colors.destructive + "20",
                    borderColor: colors.destructive,
                  },
                ]}
                onPress={handleStop}
                accessibilityLabel="Arrêter la navigation"
              >
                <Ionicons name="stop" size={20} color={colors.destructive} />
                <Text
                  style={[styles.stopBtnText, { color: colors.destructive }]}
                >
                  Arrêter
                </Text>
              </TouchableOpacity>

              {!isArrived && (
                <TouchableOpacity
                  style={[
                    styles.nextBtn,
                    { backgroundColor: colors.primary },
                  ]}
                  onPress={handleNext}
                  accessibilityLabel="Étape suivante"
                >
                  <Text
                    style={[
                      styles.nextBtnText,
                      { color: colors.primaryForeground },
                    ]}
                  >
                    Suivant
                  </Text>
                  <Ionicons
                    name="chevron-forward"
                    size={20}
                    color={colors.primaryForeground}
                  />
                </TouchableOpacity>
              )}
            </View>
          </>
        ) : (
          <>
            <Text style={[styles.panelTitle, { color: colors.foreground }]}>
              Où voulez-vous aller ?
            </Text>
            <View
              style={[
                styles.inputRow,
                {
                  backgroundColor: colors.card,
                  borderColor: colors.border,
                },
              ]}
            >
              <Ionicons
                name="search"
                size={20}
                color={colors.mutedForeground}
              />
              <TextInput
                value={destInput}
                onChangeText={setDestInput}
                placeholder="Entrez une destination..."
                placeholderTextColor={colors.mutedForeground}
                style={[styles.destInput, { color: colors.foreground }]}
                onSubmitEditing={handleStartNav}
                returnKeyType="go"
                accessibilityLabel="Champ de destination"
              />
              {destInput.length > 0 && (
                <TouchableOpacity
                  onPress={handleStartNav}
                  style={[
                    styles.searchGoBtn,
                    { backgroundColor: colors.primary },
                  ]}
                  accessibilityLabel="Démarrer la navigation"
                >
                  <Ionicons
                    name="navigate"
                    size={18}
                    color={colors.primaryForeground}
                  />
                </TouchableOpacity>
              )}
            </View>

            <TouchableOpacity
              style={[
                styles.cameraShortcut,
                { backgroundColor: colors.card, borderColor: colors.border },
              ]}
              onPress={() => router.push("/(tabs)/camera")}
              accessibilityLabel="Activer la détection d'obstacles"
            >
              <Ionicons name="camera" size={20} color={colors.accent} />
              <Text
                style={[
                  styles.cameraShortcutText,
                  { color: colors.foreground },
                ]}
              >
                Activer la détection d'obstacles
              </Text>
              <Ionicons
                name="chevron-forward"
                size={16}
                color={colors.mutedForeground}
              />
            </TouchableOpacity>
          </>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  mapContainer: { flex: 1, position: "relative" },
  mapPlaceholder: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  mapGradient: {
    position: "absolute",
    left: 0,
    right: 0,
    bottom: 0,
    height: 120,
  },
  permissionCard: {
    alignItems: "center",
    gap: 16,
    padding: 32,
  },
  permissionTitle: {
    fontSize: 18,
    fontFamily: "Inter_600SemiBold",
    textAlign: "center",
  },
  permissionBtn: {
    paddingHorizontal: 24,
    paddingVertical: 14,
    borderRadius: 14,
  },
  permissionBtnText: {
    fontSize: 16,
    fontFamily: "Inter_600SemiBold",
  },
  bottomPanel: {
    paddingHorizontal: 20,
    paddingTop: 16,
    gap: 12,
  },
  panelTitle: {
    fontSize: 20,
    fontFamily: "Inter_700Bold",
    marginBottom: 4,
  },
  inputRow: {
    flexDirection: "row",
    alignItems: "center",
    borderWidth: 1,
    borderRadius: 16,
    paddingHorizontal: 16,
    paddingVertical: 6,
    gap: 10,
  },
  destInput: {
    flex: 1,
    fontSize: 16,
    paddingVertical: 10,
    fontFamily: "Inter_400Regular",
  },
  searchGoBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: "center",
    justifyContent: "center",
  },
  cameraShortcut: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    borderWidth: 1,
    borderRadius: 14,
    paddingHorizontal: 16,
    paddingVertical: 14,
  },
  cameraShortcutText: {
    flex: 1,
    fontSize: 15,
    fontFamily: "Inter_500Medium",
  },
  stepCard: {
    flexDirection: "row",
    alignItems: "center",
    gap: 16,
    borderWidth: 1,
    borderRadius: 20,
    padding: 18,
  },
  maneuverIcon: {
    width: 60,
    height: 60,
    borderRadius: 30,
    alignItems: "center",
    justifyContent: "center",
  },
  stepTextContainer: { flex: 1, gap: 4 },
  stepInstruction: {
    fontSize: 17,
    fontFamily: "Inter_600SemiBold",
    lineHeight: 24,
  },
  stepDistance: {
    fontSize: 22,
    fontFamily: "Inter_700Bold",
  },
  progressRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    justifyContent: "center",
  },
  progressDot: {
    height: 6,
    borderRadius: 3,
  },
  navButtons: {
    flexDirection: "row",
    gap: 12,
  },
  stopBtn: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    borderWidth: 1,
    borderRadius: 16,
    paddingVertical: 16,
  },
  stopBtnText: {
    fontSize: 16,
    fontFamily: "Inter_600SemiBold",
  },
  nextBtn: {
    flex: 2,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    borderRadius: 16,
    paddingVertical: 16,
  },
  nextBtnText: {
    fontSize: 16,
    fontFamily: "Inter_600SemiBold",
  },
});
