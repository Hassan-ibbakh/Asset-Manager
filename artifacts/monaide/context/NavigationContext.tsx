import * as Location from "expo-location";
import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from "react";

export interface Coords {
  latitude: number;
  longitude: number;
}

export interface NavigationStep {
  instruction: string;
  distance: string;
  maneuver: "straight" | "turn-right" | "turn-left" | "arrive";
}

interface NavigationContextType {
  currentLocation: Coords | null;
  locationPermission: boolean;
  requestLocationPermission: () => Promise<boolean>;
  destination: string;
  setDestination: (d: string) => void;
  isNavigating: boolean;
  steps: NavigationStep[];
  currentStepIndex: number;
  startNavigation: (dest: string) => void;
  stopNavigation: () => void;
  nextStep: () => void;
}

const NavigationContext = createContext<NavigationContextType | null>(null);

function generateSteps(destination: string): NavigationStep[] {
  return [
    {
      instruction: `Démarrage de l'itinéraire vers ${destination}`,
      distance: "",
      maneuver: "straight",
    },
    {
      instruction: "Continuez tout droit pendant 50 mètres",
      distance: "50 m",
      maneuver: "straight",
    },
    {
      instruction: "Tournez à droite dans 30 mètres",
      distance: "30 m",
      maneuver: "turn-right",
    },
    {
      instruction: "Continuez tout droit pendant 100 mètres",
      distance: "100 m",
      maneuver: "straight",
    },
    {
      instruction: "Tournez à gauche dans 20 mètres",
      distance: "20 m",
      maneuver: "turn-left",
    },
    {
      instruction: "Continuez tout droit pendant 50 mètres",
      distance: "50 m",
      maneuver: "straight",
    },
    {
      instruction: `Vous êtes arrivé à ${destination}`,
      distance: "",
      maneuver: "arrive",
    },
  ];
}

export function NavigationProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const [currentLocation, setCurrentLocation] = useState<Coords | null>(null);
  const [locationPermission, setLocationPermission] = useState(false);
  const [destination, setDestination] = useState("");
  const [isNavigating, setIsNavigating] = useState(false);
  const [steps, setSteps] = useState<NavigationStep[]>([]);
  const [currentStepIndex, setCurrentStepIndex] = useState(0);
  const watchRef = useRef<Location.LocationSubscription | null>(null);

  const requestLocationPermission = useCallback(async () => {
    const { status } = await Location.requestForegroundPermissionsAsync();
    const granted = status === "granted";
    setLocationPermission(granted);
    return granted;
  }, []);

  useEffect(() => {
    Location.getForegroundPermissionsAsync().then(({ status }) => {
      if (status === "granted") {
        setLocationPermission(true);
        Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.High })
          .then((pos) => {
            setCurrentLocation({
              latitude: pos.coords.latitude,
              longitude: pos.coords.longitude,
            });
          })
          .catch(() => {});
      }
    });
  }, []);

  useEffect(() => {
    if (locationPermission && !watchRef.current) {
      Location.watchPositionAsync(
        { accuracy: Location.Accuracy.High, distanceInterval: 5 },
        (pos) => {
          setCurrentLocation({
            latitude: pos.coords.latitude,
            longitude: pos.coords.longitude,
          });
        }
      ).then((sub) => {
        watchRef.current = sub;
      });
    }
    return () => {
      watchRef.current?.remove();
      watchRef.current = null;
    };
  }, [locationPermission]);

  const startNavigation = useCallback(
    (dest: string) => {
      setDestination(dest);
      const newSteps = generateSteps(dest);
      setSteps(newSteps);
      setCurrentStepIndex(0);
      setIsNavigating(true);
    },
    []
  );

  const stopNavigation = useCallback(() => {
    setIsNavigating(false);
    setSteps([]);
    setCurrentStepIndex(0);
    setDestination("");
  }, []);

  const nextStep = useCallback(() => {
    setCurrentStepIndex((prev) => Math.min(prev + 1, steps.length - 1));
  }, [steps.length]);

  return (
    <NavigationContext.Provider
      value={{
        currentLocation,
        locationPermission,
        requestLocationPermission,
        destination,
        setDestination,
        isNavigating,
        steps,
        currentStepIndex,
        startNavigation,
        stopNavigation,
        nextStep,
      }}
    >
      {children}
    </NavigationContext.Provider>
  );
}

export function useNavigation(): NavigationContextType {
  const ctx = useContext(NavigationContext);
  if (!ctx)
    throw new Error("useNavigation must be used within NavigationProvider");
  return ctx;
}
