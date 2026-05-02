import { Ionicons, MaterialCommunityIcons } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { LinearGradient } from "expo-linear-gradient";
import { router } from "expo-router";
import React, { useCallback, useEffect, useRef, useState } from "react";
import {
  Alert,
  Keyboard,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withSequence,
  withTiming,
} from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { useFavorites } from "@/context/FavoritesContext";
import { useNavigation } from "@/context/NavigationContext";
import { useVoice } from "@/context/VoiceContext";
import { useColors } from "@/hooks/useColors";

function PulseRing({ delay, color }: { delay: number; color: string }) {
  const scale = useSharedValue(1);
  const opacity = useSharedValue(0.6);

  useEffect(() => {
    const timeout = setTimeout(() => {
      scale.value = withRepeat(
        withSequence(
          withTiming(2.2, { duration: 1400, easing: Easing.out(Easing.ease) }),
          withTiming(1, { duration: 0 })
        ),
        -1
      );
      opacity.value = withRepeat(
        withSequence(
          withTiming(0, { duration: 1400, easing: Easing.out(Easing.ease) }),
          withTiming(0.6, { duration: 0 })
        ),
        -1
      );
    }, delay);
    return () => clearTimeout(timeout);
  }, [delay, scale, opacity]);

  const style = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
    opacity: opacity.value,
  }));

  return (
    <Animated.View
      style={[
        styles.pulseRing,
        { borderColor: color, position: "absolute" },
        style,
      ]}
    />
  );
}

export default function HomeScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { speak, isSpeaking } = useVoice();
  const { favorites } = useFavorites();
  const { startNavigation, requestLocationPermission, locationPermission } =
    useNavigation();
  const [showInput, setShowInput] = useState(false);
  const [inputText, setInputText] = useState("");
  const inputRef = useRef<TextInput>(null);

  const micScale = useSharedValue(1);
  const micStyle = useAnimatedStyle(() => ({
    transform: [{ scale: micScale.value }],
  }));

  useEffect(() => {
    const timer = setTimeout(() => {
      speak(
        "MonAide est prête. Appuyez sur le bouton microphone pour parler.",
        true
      );
    }, 800);
    return () => clearTimeout(timer);
  }, [speak]);

  const handleMicPress = useCallback(async () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy);
    micScale.value = withSequence(
      withTiming(0.92, { duration: 100 }),
      withTiming(1, { duration: 100 })
    );
    if (!locationPermission) {
      const granted = await requestLocationPermission();
      if (!granted) {
        speak(
          "Permission de localisation refusée. Veuillez l'activer dans les paramètres.",
          true
        );
        return;
      }
    }
    setShowInput(true);
    setTimeout(() => inputRef.current?.focus(), 300);
    speak("Dites ou tapez votre destination.", true);
  }, [locationPermission, requestLocationPermission, speak, micScale]);

  const handleNavigate = useCallback(() => {
    if (!inputText.trim()) return;
    Keyboard.dismiss();
    setShowInput(false);
    const dest = inputText.trim();
    setInputText("");
    startNavigation(dest);
    speak(`Navigation vers ${dest} démarrée.`, true);
    router.push("/(tabs)/navigate");
  }, [inputText, startNavigation, speak]);

  const handleFavoritePress = useCallback(
    (name: string, address: string) => {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
      startNavigation(address || name);
      speak(`Navigation vers ${name} démarrée.`, true);
      router.push("/(tabs)/navigate");
    },
    [startNavigation, speak]
  );

  const bg = colors.background;
  const primary = colors.primary;

  return (
    <KeyboardAvoidingView
      style={[styles.flex, { backgroundColor: bg }]}
      behavior={Platform.OS === "ios" ? "padding" : "height"}
    >
      <LinearGradient
        colors={[bg, colors.card]}
        style={[styles.flex, { paddingTop: insets.top + 20 }]}
      >
        {/* Header */}
        <View style={styles.header}>
          <MaterialCommunityIcons
            name="eye-outline"
            size={28}
            color={primary}
          />
          <Text style={[styles.appName, { color: colors.foreground }]}>
            MonAide
          </Text>
          {isSpeaking && (
            <View style={[styles.speakingBadge, { backgroundColor: colors.accent }]}>
              <Ionicons name="volume-high" size={14} color={colors.accentForeground} />
            </View>
          )}
        </View>

        {/* Mic Button Section */}
        <View style={styles.centerSection}>
          <Text style={[styles.subtitle, { color: colors.mutedForeground }]}>
            {showInput ? "Entrez votre destination" : "Appuyez pour parler"}
          </Text>

          <View style={styles.micContainer}>
            <PulseRing delay={0} color={primary} />
            <PulseRing delay={500} color={primary} />
            <Animated.View style={micStyle}>
              <TouchableOpacity
                activeOpacity={0.85}
                onPress={handleMicPress}
                accessibilityLabel="Bouton microphone. Appuyez pour indiquer votre destination."
                accessibilityRole="button"
                style={[styles.micButton, { backgroundColor: primary }]}
              >
                <Ionicons
                  name="mic"
                  size={52}
                  color={colors.primaryForeground}
                />
              </TouchableOpacity>
            </Animated.View>
          </View>

          {showInput && (
            <View style={[styles.inputCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
              <TextInput
                ref={inputRef}
                value={inputText}
                onChangeText={setInputText}
                placeholder="Ex: Gare du Nord, Pharmacie..."
                placeholderTextColor={colors.mutedForeground}
                style={[styles.input, { color: colors.foreground }]}
                onSubmitEditing={handleNavigate}
                returnKeyType="go"
                autoCorrect={false}
                accessibilityLabel="Champ de destination"
              />
              <TouchableOpacity
                onPress={handleNavigate}
                style={[styles.goButton, { backgroundColor: primary }]}
                accessibilityLabel="Démarrer la navigation"
                accessibilityRole="button"
              >
                <Ionicons
                  name="arrow-forward"
                  size={22}
                  color={colors.primaryForeground}
                />
              </TouchableOpacity>
            </View>
          )}
        </View>

        {/* Quick Actions */}
        <View style={[styles.quickSection, { paddingBottom: insets.bottom + 100 }]}>
          <Text style={[styles.sectionLabel, { color: colors.mutedForeground }]}>
            Lieux favoris
          </Text>
          {favorites.length === 0 ? (
            <TouchableOpacity
              onPress={() => router.push("/(tabs)/favorites")}
              style={[styles.emptyFav, { borderColor: colors.border }]}
              accessibilityLabel="Ajouter des lieux favoris"
            >
              <Ionicons name="star-outline" size={20} color={colors.mutedForeground} />
              <Text style={[styles.emptyFavText, { color: colors.mutedForeground }]}>
                Ajoutez vos lieux favoris
              </Text>
            </TouchableOpacity>
          ) : (
            <View style={styles.favRow}>
              {favorites.slice(0, 4).map((fav) => (
                <TouchableOpacity
                  key={fav.id}
                  style={[styles.favChip, { backgroundColor: colors.card, borderColor: colors.border }]}
                  onPress={() => handleFavoritePress(fav.name, fav.address)}
                  accessibilityLabel={`Aller à ${fav.name}`}
                  accessibilityRole="button"
                >
                  <Ionicons name="star" size={14} color={primary} />
                  <Text
                    style={[styles.favChipText, { color: colors.foreground }]}
                    numberOfLines={1}
                  >
                    {fav.name}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          )}

          {/* Quick nav buttons */}
          <View style={styles.actionRow}>
            <TouchableOpacity
              style={[styles.actionBtn, { backgroundColor: colors.card, borderColor: colors.border }]}
              onPress={() => router.push("/(tabs)/camera")}
              accessibilityLabel="Détecter les obstacles"
              accessibilityRole="button"
            >
              <Ionicons name="camera" size={24} color={colors.accent} />
              <Text style={[styles.actionBtnText, { color: colors.foreground }]}>
                Obstacles
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.actionBtn, { backgroundColor: colors.card, borderColor: colors.border }]}
              onPress={() => router.push("/(tabs)/navigate")}
              accessibilityLabel="Navigation GPS"
              accessibilityRole="button"
            >
              <Ionicons name="navigate" size={24} color={primary} />
              <Text style={[styles.actionBtnText, { color: colors.foreground }]}>
                Navigation
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.actionBtn, { backgroundColor: colors.card, borderColor: colors.border }]}
              onPress={() => router.push("/(tabs)/favorites")}
              accessibilityLabel="Gérer les favoris"
              accessibilityRole="button"
            >
              <Ionicons name="star" size={24} color="#FFB800" />
              <Text style={[styles.actionBtnText, { color: colors.foreground }]}>
                Favoris
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      </LinearGradient>
    </KeyboardAvoidingView>
  );
}

const RING_SIZE = 140;

const styles = StyleSheet.create({
  flex: { flex: 1 },
  header: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 28,
    paddingVertical: 12,
    gap: 10,
  },
  appName: {
    fontSize: 26,
    fontWeight: "700",
    fontFamily: "Inter_700Bold",
    flex: 1,
  },
  speakingBadge: {
    borderRadius: 12,
    paddingHorizontal: 8,
    paddingVertical: 4,
  },
  subtitle: {
    fontSize: 16,
    textAlign: "center",
    marginBottom: 40,
    fontFamily: "Inter_400Regular",
  },
  centerSection: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 24,
  },
  micContainer: {
    width: RING_SIZE,
    height: RING_SIZE,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 32,
  },
  pulseRing: {
    width: RING_SIZE,
    height: RING_SIZE,
    borderRadius: RING_SIZE / 2,
    borderWidth: 2,
  },
  micButton: {
    width: RING_SIZE,
    height: RING_SIZE,
    borderRadius: RING_SIZE / 2,
    alignItems: "center",
    justifyContent: "center",
    shadowColor: "#F5A623",
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.4,
    shadowRadius: 16,
    elevation: 12,
  },
  inputCard: {
    flexDirection: "row",
    alignItems: "center",
    borderWidth: 1,
    borderRadius: 16,
    paddingHorizontal: 16,
    paddingVertical: 8,
    width: "100%",
    gap: 8,
  },
  input: {
    flex: 1,
    fontSize: 17,
    paddingVertical: 10,
    fontFamily: "Inter_400Regular",
  },
  goButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: "center",
    justifyContent: "center",
  },
  quickSection: {
    paddingHorizontal: 24,
    gap: 12,
  },
  sectionLabel: {
    fontSize: 13,
    fontFamily: "Inter_500Medium",
    textTransform: "uppercase",
    letterSpacing: 0.8,
  },
  emptyFav: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    borderWidth: 1,
    borderStyle: "dashed",
    borderRadius: 12,
    padding: 16,
  },
  emptyFavText: {
    fontSize: 15,
    fontFamily: "Inter_400Regular",
  },
  favRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
  },
  favChip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    borderWidth: 1,
    borderRadius: 24,
    paddingHorizontal: 14,
    paddingVertical: 10,
    maxWidth: "47%",
  },
  favChipText: {
    fontSize: 14,
    fontFamily: "Inter_500Medium",
    flex: 1,
  },
  actionRow: {
    flexDirection: "row",
    gap: 10,
    marginTop: 4,
  },
  actionBtn: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    borderWidth: 1,
    borderRadius: 16,
    paddingVertical: 16,
  },
  actionBtnText: {
    fontSize: 12,
    fontFamily: "Inter_500Medium",
  },
});
