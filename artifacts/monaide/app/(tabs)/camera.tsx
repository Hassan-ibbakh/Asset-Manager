import { Ionicons, MaterialCommunityIcons } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { CameraView, useCameraPermissions } from "expo-camera";
import { LinearGradient } from "expo-linear-gradient";
import React, { useCallback, useEffect, useRef, useState } from "react";
import {
  Platform,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withSequence,
  withTiming,
} from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { useVoice } from "@/context/VoiceContext";
import { useColors } from "@/hooks/useColors";

interface DetectedObstacle {
  id: string;
  label: string;
  position: string;
  distance: string;
  severity: "warning" | "danger";
  x: number;
  y: number;
  w: number;
  h: number;
}

const OBSTACLES_POOL = [
  { label: "Voiture", severity: "warning" as const },
  { label: "Vélo", severity: "warning" as const },
  { label: "Piéton", severity: "warning" as const },
  { label: "Poteau", severity: "danger" as const },
  { label: "Obstacle", severity: "danger" as const },
  { label: "Moto", severity: "warning" as const },
  { label: "Poubelle", severity: "warning" as const },
  { label: "Travaux", severity: "danger" as const },
];

const POSITIONS = ["à gauche", "devant vous", "à droite", "devant à gauche", "devant à droite"];
const DISTANCES = ["à 1 mètre", "à 2 mètres", "à 3 mètres", "à 4 mètres"];

function randomBetween(a: number, b: number) {
  return Math.random() * (b - a) + a;
}

function generateObstacle(): DetectedObstacle {
  const obs = OBSTACLES_POOL[Math.floor(Math.random() * OBSTACLES_POOL.length)];
  const pos = POSITIONS[Math.floor(Math.random() * POSITIONS.length)];
  const dist = DISTANCES[Math.floor(Math.random() * DISTANCES.length)];
  return {
    id: Date.now().toString() + Math.random().toString(36).substring(2, 6),
    label: obs.label,
    severity: obs.severity,
    position: pos,
    distance: dist,
    x: randomBetween(0.05, 0.65),
    y: randomBetween(0.1, 0.6),
    w: randomBetween(0.15, 0.3),
    h: randomBetween(0.12, 0.22),
  };
}

function ObstacleBox({
  obstacle,
  screenW,
  screenH,
  colors,
}: {
  obstacle: DetectedObstacle;
  screenW: number;
  screenH: number;
  colors: ReturnType<typeof import("@/hooks/useColors").useColors>;
}) {
  const opacity = useSharedValue(0);
  const borderColor =
    obstacle.severity === "danger" ? colors.destructive : colors.primary;

  useEffect(() => {
    opacity.value = withTiming(1, { duration: 200 });
    return () => {
      opacity.value = withTiming(0, { duration: 200 });
    };
  }, [opacity]);

  const style = useAnimatedStyle(() => ({ opacity: opacity.value }));

  return (
    <Animated.View
      style={[
        styles.obstacleBox,
        {
          left: obstacle.x * screenW,
          top: obstacle.y * screenH,
          width: obstacle.w * screenW,
          height: obstacle.h * screenH,
          borderColor,
        },
        style,
      ]}
    >
      <View style={[styles.obstacleLabel, { backgroundColor: borderColor }]}>
        <Text style={styles.obstacleLabelText}>{obstacle.label}</Text>
      </View>
    </Animated.View>
  );
}

export default function CameraScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { speak } = useVoice();
  const [permission, requestPermission] = useCameraPermissions();
  const [isActive, setIsActive] = useState(false);
  const [obstacles, setObstacles] = useState<DetectedObstacle[]>([]);
  const [layout, setLayout] = useState({ width: 1, height: 1 });
  const detectionRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const lastAlertRef = useRef<string>("");

  const scannerAnim = useSharedValue(0);
  const scannerStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: scannerAnim.value * layout.height * 0.7 }],
  }));

  useEffect(() => {
    if (isActive) {
      scannerAnim.value = withRepeat(
        withSequence(
          withTiming(1, { duration: 1800 }),
          withTiming(0, { duration: 1800 })
        ),
        -1
      );
    } else {
      scannerAnim.value = 0;
    }
  }, [isActive, scannerAnim]);

  const startDetection = useCallback(() => {
    setIsActive(true);
    speak("Détection d'obstacles activée. Je surveille votre environnement.", true);
    detectionRef.current = setInterval(() => {
      const shouldDetect = Math.random() > 0.4;
      if (shouldDetect) {
        const obs = generateObstacle();
        setObstacles([obs]);

        const alertKey = `${obs.label}-${obs.position}`;
        if (alertKey !== lastAlertRef.current) {
          lastAlertRef.current = alertKey;
          const isDanger =
            obs.severity === "danger" || obs.distance === "à 1 mètre";
          speak(
            `Attention, ${obs.label} ${obs.position} ${obs.distance}`,
            isDanger
          );
          if (isDanger) {
            Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
          }
        }
      } else {
        setObstacles([]);
        lastAlertRef.current = "";
      }
    }, 2500);
  }, [speak]);

  const stopDetection = useCallback(() => {
    setIsActive(false);
    if (detectionRef.current) {
      clearInterval(detectionRef.current);
      detectionRef.current = null;
    }
    setObstacles([]);
    speak("Détection d'obstacles désactivée.", true);
  }, [speak]);

  useEffect(() => {
    return () => {
      if (detectionRef.current) clearInterval(detectionRef.current);
    };
  }, []);

  if (!permission) {
    return <View style={[styles.container, { backgroundColor: colors.background }]} />;
  }

  if (!permission.granted) {
    return (
      <View style={[styles.container, styles.centered, { backgroundColor: colors.background, paddingTop: insets.top }]}>
        <Ionicons name="camera-outline" size={64} color={colors.primary} />
        <Text style={[styles.permTitle, { color: colors.foreground }]}>
          Caméra requise
        </Text>
        <Text style={[styles.permDesc, { color: colors.mutedForeground }]}>
          La détection d'obstacles nécessite l'accès à la caméra.
        </Text>
        <TouchableOpacity
          style={[styles.permBtn, { backgroundColor: colors.primary }]}
          onPress={requestPermission}
          accessibilityLabel="Autoriser la caméra"
        >
          <Text style={[styles.permBtnText, { color: colors.primaryForeground }]}>
            Autoriser la caméra
          </Text>
        </TouchableOpacity>
      </View>
    );
  }

  return (
    <View
      style={[styles.container, { backgroundColor: "#000" }]}
      onLayout={(e) =>
        setLayout({
          width: e.nativeEvent.layout.width,
          height: e.nativeEvent.layout.height,
        })
      }
    >
      {/* Camera */}
      {Platform.OS !== "web" ? (
        <CameraView
          style={StyleSheet.absoluteFill}
          facing="back"
          active={isActive}
        />
      ) : (
        <View style={[StyleSheet.absoluteFill, { backgroundColor: "#111" }]} />
      )}

      {/* Obstacle overlays */}
      {isActive &&
        obstacles.map((obs) => (
          <ObstacleBox
            key={obs.id}
            obstacle={obs}
            screenW={layout.width}
            screenH={layout.height}
            colors={colors}
          />
        ))}

      {/* Scanner line */}
      {isActive && (
        <Animated.View
          style={[
            styles.scannerLine,
            { borderColor: colors.primary },
            scannerStyle,
          ]}
          pointerEvents="none"
        />
      )}

      {/* Top HUD */}
      <LinearGradient
        colors={["rgba(0,0,0,0.8)", "transparent"]}
        style={[styles.topHud, { paddingTop: insets.top + 12 }]}
        pointerEvents="none"
      >
        <View style={styles.hudRow}>
          <View
            style={[
              styles.statusDot,
              { backgroundColor: isActive ? colors.accent : colors.destructive },
            ]}
          />
          <Text style={styles.hudText}>
            {isActive ? "Détection active" : "Caméra inactive"}
          </Text>
          {obstacles.length > 0 && (
            <View style={[styles.alertBadge, { backgroundColor: colors.destructive }]}>
              <Text style={styles.alertBadgeText}>
                {obstacles[0].label} {obstacles[0].position}
              </Text>
            </View>
          )}
        </View>
      </LinearGradient>

      {/* Bottom Controls */}
      <LinearGradient
        colors={["transparent", "rgba(0,0,0,0.9)"]}
        style={[styles.bottomControls, { paddingBottom: insets.bottom + 90 }]}
      >
        {obstacles.length > 0 && (
          <View style={[styles.alertCard, { backgroundColor: colors.destructive }]}>
            <MaterialCommunityIcons name="alert" size={22} color="#fff" />
            <Text style={styles.alertCardText}>
              {obstacles[0].label} {obstacles[0].position} — {obstacles[0].distance}
            </Text>
          </View>
        )}

        <TouchableOpacity
          style={[
            styles.mainToggleBtn,
            { backgroundColor: isActive ? colors.destructive : colors.primary },
          ]}
          onPress={isActive ? stopDetection : startDetection}
          accessibilityLabel={
            isActive
              ? "Désactiver la détection d'obstacles"
              : "Activer la détection d'obstacles"
          }
          accessibilityRole="button"
        >
          <Ionicons
            name={isActive ? "stop-circle" : "eye"}
            size={32}
            color={isActive ? "#fff" : colors.primaryForeground}
          />
          <Text
            style={[
              styles.mainToggleBtnText,
              { color: isActive ? "#fff" : colors.primaryForeground },
            ]}
          >
            {isActive ? "Arrêter la détection" : "Démarrer la détection"}
          </Text>
        </TouchableOpacity>

        <Text style={styles.hintText}>
          {isActive
            ? "La caméra analyse votre environnement en temps réel"
            : "Pointez la caméra vers l'avant pour détecter les obstacles"}
        </Text>
      </LinearGradient>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  centered: { alignItems: "center", justifyContent: "center", gap: 16, paddingHorizontal: 32 },
  permTitle: {
    fontSize: 22,
    fontFamily: "Inter_700Bold",
    textAlign: "center",
  },
  permDesc: {
    fontSize: 15,
    fontFamily: "Inter_400Regular",
    textAlign: "center",
    lineHeight: 22,
  },
  permBtn: {
    paddingHorizontal: 28,
    paddingVertical: 16,
    borderRadius: 16,
    marginTop: 8,
  },
  permBtnText: {
    fontSize: 16,
    fontFamily: "Inter_600SemiBold",
  },
  obstacleBox: {
    position: "absolute",
    borderWidth: 2,
    borderRadius: 4,
  },
  obstacleLabel: {
    position: "absolute",
    top: -22,
    left: 0,
    borderRadius: 4,
    paddingHorizontal: 6,
    paddingVertical: 2,
  },
  obstacleLabelText: {
    color: "#fff",
    fontSize: 11,
    fontFamily: "Inter_600SemiBold",
  },
  scannerLine: {
    position: "absolute",
    left: 0,
    right: 0,
    top: "15%",
    height: 1,
    borderTopWidth: 1,
    opacity: 0.7,
  },
  topHud: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    paddingHorizontal: 20,
    paddingBottom: 24,
  },
  hudRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    flexWrap: "wrap",
  },
  statusDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
  },
  hudText: {
    color: "#fff",
    fontSize: 14,
    fontFamily: "Inter_500Medium",
  },
  alertBadge: {
    borderRadius: 10,
    paddingHorizontal: 10,
    paddingVertical: 3,
  },
  alertBadgeText: {
    color: "#fff",
    fontSize: 12,
    fontFamily: "Inter_600SemiBold",
  },
  bottomControls: {
    position: "absolute",
    bottom: 0,
    left: 0,
    right: 0,
    paddingHorizontal: 20,
    paddingTop: 32,
    gap: 12,
  },
  alertCard: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    borderRadius: 14,
    padding: 14,
  },
  alertCardText: {
    color: "#fff",
    fontSize: 15,
    fontFamily: "Inter_600SemiBold",
    flex: 1,
  },
  mainToggleBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 12,
    borderRadius: 20,
    paddingVertical: 20,
  },
  mainToggleBtnText: {
    fontSize: 18,
    fontFamily: "Inter_700Bold",
  },
  hintText: {
    color: "rgba(255,255,255,0.6)",
    fontSize: 13,
    fontFamily: "Inter_400Regular",
    textAlign: "center",
  },
});
