import React from "react";
import { StyleSheet, View } from "react-native";
import MapViewNative, {
  Marker,
  UrlTile,
  PROVIDER_DEFAULT,
} from "react-native-maps";

import { useColors } from "@/hooks/useColors";

export interface MapViewProps {
  latitude: number | null;
  longitude: number | null;
}

export default function PlatformMapView({ latitude, longitude }: MapViewProps) {
  const colors = useColors();

  if (!latitude || !longitude) return null;

  return (
    <MapViewNative
      style={StyleSheet.absoluteFill}
      provider={PROVIDER_DEFAULT}
      region={{
        latitude,
        longitude,
        latitudeDelta: 0.003,
        longitudeDelta: 0.003,
      }}
      showsUserLocation
      showsMyLocationButton={false}
      showsCompass={false}
    >
      <UrlTile
        urlTemplate="https://tile.openstreetmap.org/{z}/{x}/{y}.png"
        maximumZ={19}
        flipY={false}
      />
      <Marker coordinate={{ latitude, longitude }} anchor={{ x: 0.5, y: 0.5 }}>
        <View style={[styles.dot, { borderColor: colors.primary }]}>
          <View style={[styles.dotInner, { backgroundColor: colors.primary }]} />
        </View>
      </Marker>
    </MapViewNative>
  );
}

const styles = StyleSheet.create({
  dot: {
    width: 24,
    height: 24,
    borderRadius: 12,
    borderWidth: 3,
    backgroundColor: "white",
    alignItems: "center",
    justifyContent: "center",
  },
  dotInner: {
    width: 10,
    height: 10,
    borderRadius: 5,
  },
});
