import * as Haptics from "expo-haptics";
import * as Speech from "expo-speech";
import React, {
  createContext,
  useCallback,
  useContext,
  useRef,
  useState,
} from "react";

interface VoiceContextType {
  speak: (text: string, priority?: boolean) => void;
  stopSpeaking: () => void;
  isSpeaking: boolean;
  lastAnnouncement: string;
}

const VoiceContext = createContext<VoiceContextType | null>(null);

export function VoiceProvider({ children }: { children: React.ReactNode }) {
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [lastAnnouncement, setLastAnnouncement] = useState("");
  const queueRef = useRef<string[]>([]);
  const processingRef = useRef(false);

  const processQueue = useCallback(() => {
    if (processingRef.current || queueRef.current.length === 0) return;
    const text = queueRef.current.shift()!;
    processingRef.current = true;
    setIsSpeaking(true);
    setLastAnnouncement(text);
    Speech.speak(text, {
      language: "fr-FR",
      pitch: 1.0,
      rate: 0.9,
      onDone: () => {
        processingRef.current = false;
        setIsSpeaking(false);
        processQueue();
      },
      onError: () => {
        processingRef.current = false;
        setIsSpeaking(false);
        processQueue();
      },
    });
  }, []);

  const speak = useCallback(
    (text: string, priority = false) => {
      if (priority) {
        Speech.stop();
        processingRef.current = false;
        queueRef.current = [text];
      } else {
        queueRef.current.push(text);
      }
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      processQueue();
    },
    [processQueue]
  );

  const stopSpeaking = useCallback(() => {
    Speech.stop();
    queueRef.current = [];
    processingRef.current = false;
    setIsSpeaking(false);
  }, []);

  return (
    <VoiceContext.Provider
      value={{ speak, stopSpeaking, isSpeaking, lastAnnouncement }}
    >
      {children}
    </VoiceContext.Provider>
  );
}

export function useVoice(): VoiceContextType {
  const ctx = useContext(VoiceContext);
  if (!ctx) throw new Error("useVoice must be used within VoiceProvider");
  return ctx;
}
