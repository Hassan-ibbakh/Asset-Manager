import { Ionicons } from "@expo/vector-icons";
import React from "react";
import { StyleSheet, Text, View } from "react-native";

import { useColors } from "@/hooks/useColors";

export interface MapViewProps {
  latitude: number | null;
  longitude: number | null;
}

export default function PlatformMapView({ latitude, longitude }: MapViewProps) {
  const colors = useColors();
  return (
    <View style={[styles.container, { backgroundColor: colors.card }]}>
      <Ionicons name="map-outline" size={48} color={colors.mutedForeground} />
      <Text style={[styles.text, { color: colors.mutedForeground }]}>
        La carte est disponible sur l'application mobile
      </Text>
      {latitude && longitude && (
        <Text style={[styles.coords, { color: colors.mutedForeground }]}>
          {latitude.toFixed(5)}, {longitude.toFixed(5)}
        </Text>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    gap: 12,
    padding: 32,
  },
  text: {
    fontSize: 15,
    textAlign: "center",
    fontFamily: "Inter_400Regular",
  },
  coords: {
    fontSize: 13,
    fontFamily: "Inter_500Medium",
  },
});
