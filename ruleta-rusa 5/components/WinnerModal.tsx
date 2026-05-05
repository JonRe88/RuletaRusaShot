import * as Haptics from "expo-haptics";
import NeonGlass from "@/components/NeonGlass";
import React, { useEffect, useRef, useState } from "react";
import {
  Animated,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { Feather } from "@expo/vector-icons";
import colors from "@/constants/colors";
import { RETOS, VERDADES } from "@/constants/gameData";
import { Player } from "@/context/GameContext";

type Step = "choose" | "question" | "result";
type Choice = "verdad" | "reto" | null;

interface WinnerModalProps {
  winner: Player | null;
  onDismiss: () => void;
  onRecordShot: () => void;
}

function randomFrom<T>(arr: T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}

export default function WinnerModal({
  winner,
  onDismiss,
  onRecordShot,
}: WinnerModalProps) {
  const scaleAnim = useRef(new Animated.Value(0.3)).current;
  const opacityAnim = useRef(new Animated.Value(0)).current;
  const contentOpacity = useRef(new Animated.Value(1)).current;

  const [step, setStep] = useState<Step>("choose");
  const [choice, setChoice] = useState<Choice>(null);
  const [prompt, setPrompt] = useState("");
  const [tookShot, setTookShot] = useState(false);

  useEffect(() => {
    if (winner) {
      setStep("choose");
      setChoice(null);
      setPrompt("");
      setTookShot(false);
      scaleAnim.setValue(0.3);
      opacityAnim.setValue(0);
      contentOpacity.setValue(1);

      Animated.parallel([
        Animated.spring(scaleAnim, {
          toValue: 1,
          tension: 60,
          friction: 8,
          useNativeDriver: true,
        }),
        Animated.timing(opacityAnim, {
          toValue: 1,
          duration: 250,
          useNativeDriver: true,
        }),
      ]).start();

      if (Platform.OS !== "web") {
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
      }
    }
  }, [winner, scaleAnim, opacityAnim, contentOpacity]);

  const fadeToNext = (fn: () => void) => {
    Animated.timing(contentOpacity, {
      toValue: 0,
      duration: 150,
      useNativeDriver: true,
    }).start(() => {
      fn();
      Animated.timing(contentOpacity, {
        toValue: 1,
        duration: 200,
        useNativeDriver: true,
      }).start();
    });
  };

  const handleChoice = (picked: Choice) => {
    if (Platform.OS !== "web") {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    }
    const text = picked === "verdad" ? randomFrom(VERDADES) : randomFrom(RETOS);
    fadeToNext(() => {
      setChoice(picked);
      setPrompt(text);
      setStep("question");
    });
  };

  const handleResult = (completed: boolean) => {
    if (Platform.OS !== "web") {
      Haptics.impactAsync(
        completed
          ? Haptics.ImpactFeedbackStyle.Light
          : Haptics.ImpactFeedbackStyle.Heavy,
      );
    }
    const shotTaken = !completed;
    fadeToNext(() => {
      if (shotTaken) onRecordShot();
      setTookShot(shotTaken);
      setStep("result");
    });
  };

  const handleClose = () => {
    Animated.timing(opacityAnim, {
      toValue: 0,
      duration: 200,
      useNativeDriver: true,
    }).start(() => {
      onDismiss();
    });
  };

  return (
    <Modal
      visible={!!winner}
      transparent
      animationType="none"
      statusBarTranslucent
    >
      <Animated.View style={[styles.overlay, { opacity: opacityAnim }]}>
        <Animated.View
          style={[styles.cardWrapper, { transform: [{ scale: scaleAnim }] }]}
        >
          <NeonGlass style={styles.card}>
            <Animated.View style={{ opacity: contentOpacity, width: "100%" }}>
              {step === "choose" && (
                <ChooseStep winner={winner} onChoice={handleChoice} />
              )}
              {step === "question" && (
                <QuestionStep
                  winner={winner}
                  choice={choice}
                  prompt={prompt}
                  onResult={handleResult}
                />
              )}
              {step === "result" && (
                <ResultStep
                  winner={winner}
                  choice={choice}
                  tookShot={tookShot}
                  onClose={handleClose}
                />
              )}
            </Animated.View>
          </NeonGlass>
        </Animated.View>
      </Animated.View>
    </Modal>
  );
}

function ChooseStep({
  winner,
  onChoice,
}: {
  winner: Player | null;
  onChoice: (c: Choice) => void;
}) {
  return (
    <View style={styles.stepContainer}>
      <Text style={styles.slotEmoji}>🎰</Text>
      <Text style={styles.labelSmall}>LE TOCÓ A</Text>
      <Text style={styles.nameText}>{winner?.name}</Text>
      <Text style={styles.subtitle}>¿Qué eliges?</Text>

      <View style={styles.choiceRow}>
        <Pressable
          style={({ pressed }) => [
            styles.choiceBtn,
            styles.choiceBtnVerdad,
            pressed && styles.pressed,
          ]}
          onPress={() => onChoice("verdad")}
        >
          <NeonGlass style={styles.choiceBtnGlass}>
            <Text style={styles.choiceIcon}>🤔</Text>
            <Text style={styles.choiceBtnText}>VERDAD</Text>
            <Text style={styles.choiceBtnSub}>Responde con la verdad</Text>
          </NeonGlass>
        </Pressable>

        <Pressable
          style={({ pressed }) => [
            styles.choiceBtn,
            styles.choiceBtnReto,
            pressed && styles.pressed,
          ]}
          onPress={() => onChoice("reto")}
        >
          <NeonGlass style={styles.choiceBtnGlass}>
            <Text style={styles.choiceIcon}>🔥</Text>
            <Text style={styles.choiceBtnText}>RETO</Text>
            <Text style={styles.choiceBtnSub}>Atrévete a cumplirlo</Text>
          </NeonGlass>
        </Pressable>
      </View>
    </View>
  );
}

function QuestionStep({
  winner,
  choice,
  prompt,
  onResult,
}: {
  winner: Player | null;
  choice: Choice;
  prompt: string;
  onResult: (completed: boolean) => void;
}) {
  const isVerdad = choice === "verdad";
  return (
    <View style={styles.stepContainer}>
      <View
        style={[
          styles.choicePill,
          isVerdad ? styles.pillVerdad : styles.pillReto,
        ]}
      >
        <Text style={styles.pillText}>
          {isVerdad ? "🤔 VERDAD" : "🔥 RETO"}
        </Text>
      </View>

      <Text style={styles.nameTextSmall}>{winner?.name}</Text>

      <NeonGlass style={styles.promptBox}>
        <ScrollView showsVerticalScrollIndicator={false}>
          <Text style={styles.promptText}>{prompt}</Text>
        </ScrollView>
      </NeonGlass>

      {isVerdad ? (
        <>
          <Text style={styles.rulesText}>¿Es verdad lo que respondiste?</Text>
          <View style={styles.resultRow}>
            <Pressable
              style={({ pressed }) => [
                styles.resultBtn,
                styles.resultBtnSuccess,
                pressed && styles.pressed,
              ]}
              onPress={() => onResult(true)}
            >
              <Feather name="check" size={18} color="#fff" />
              <Text style={styles.resultBtnText}>Verdad</Text>
            </Pressable>
            <Pressable
              style={({ pressed }) => [
                styles.resultBtn,
                styles.resultBtnDanger,
                pressed && styles.pressed,
              ]}
              onPress={() => onResult(false)}
            >
              <Feather name="x" size={18} color="#fff" />
              <Text style={styles.resultBtnText}>Mentí 🥃</Text>
            </Pressable>
          </View>
        </>
      ) : (
        <>
          <Text style={styles.rulesText}>¿Cumpliste el reto?</Text>
          <View style={styles.resultRow}>
            <Pressable
              style={({ pressed }) => [
                styles.resultBtn,
                styles.resultBtnSuccess,
                pressed && styles.pressed,
              ]}
              onPress={() => onResult(true)}
            >
              <Feather name="check" size={18} color="#fff" />
              <Text style={styles.resultBtnText}>Lo cumplí</Text>
            </Pressable>
            <Pressable
              style={({ pressed }) => [
                styles.resultBtn,
                styles.resultBtnDanger,
                pressed && styles.pressed,
              ]}
              onPress={() => onResult(false)}
            >
              <Feather name="x" size={18} color="#fff" />
              <Text style={styles.resultBtnText}>Me rajé 🥃</Text>
            </Pressable>
          </View>
        </>
      )}
    </View>
  );
}

function ResultStep({
  winner,
  choice,
  tookShot,
  onClose,
}: {
  winner: Player | null;
  choice: Choice;
  tookShot: boolean;
  onClose: () => void;
}) {
  return (
    <View style={styles.stepContainer}>
      <Text style={styles.resultEmoji}>{tookShot ? "🥃" : "🎉"}</Text>
      <Text style={styles.nameText}>{winner?.name}</Text>
      <Text style={styles.resultMessage}>
        {tookShot ? "¡Toma el shot!" : "¡Salvado! Sin shot esta vez."}
      </Text>
      <Pressable
        style={({ pressed }) => [styles.closeBtn, pressed && styles.pressed]}
        onPress={onClose}
      >
        <Text style={styles.closeBtnText}>Siguiente giro</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.82)",
    alignItems: "center",
    justifyContent: "center",
    padding: 20,
  },
  cardWrapper: {
    width: "100%",
    maxWidth: 380,
  },
  card: {
    borderRadius: 24,
    padding: 24,
    width: "100%",
    alignItems: "center",
    borderWidth: 1.5,
    borderColor: colors.light.gold,
    shadowColor: colors.light.gold,
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.6,
    shadowRadius: 24,
    overflow: "hidden",
  },
  stepContainer: {
    width: "100%",
    alignItems: "center",
    gap: 14,
  },
  slotEmoji: {
    fontSize: 48,
  },
  labelSmall: {
    color: colors.light.gold,
    fontSize: 11,
    fontWeight: "700",
    letterSpacing: 3,
    textTransform: "uppercase",
  },
  nameText: {
    color: colors.light.foreground,
    fontSize: 34,
    fontWeight: "800",
    textAlign: "center",
  },
  nameTextSmall: {
    color: colors.light.gold,
    fontSize: 18,
    fontWeight: "700",
    textAlign: "center",
  },
  subtitle: {
    color: colors.light.mutedForeground,
    fontSize: 16,
    fontWeight: "500",
    marginBottom: 4,
  },
  choiceRow: {
    flexDirection: "row",
    gap: 12,
    width: "100%",
  },
  choiceBtn: {
    flex: 1,
    borderRadius: 14,
    overflow: "hidden",
    borderWidth: 1.5,
  },
  choiceBtnVerdad: {
    borderColor: colors.light.gold,
    shadowColor: colors.light.gold,
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.5,
    shadowRadius: 8,
  },
  choiceBtnReto: {
    borderColor: colors.light.accent,
    shadowColor: colors.light.accent,
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.5,
    shadowRadius: 8,
  },
  choiceBtnGlass: {
    paddingVertical: 18,
    paddingHorizontal: 12,
    alignItems: "center",
    gap: 4,
  },
  choiceIcon: {
    fontSize: 28,
  },
  choiceBtnText: {
    color: colors.light.foreground,
    fontSize: 16,
    fontWeight: "800",
    letterSpacing: 1,
  },
  choiceBtnSub: {
    color: colors.light.mutedForeground,
    fontSize: 11,
    textAlign: "center",
  },
  choicePill: {
    paddingHorizontal: 16,
    paddingVertical: 6,
    borderRadius: 20,
    marginBottom: 4,
    borderWidth: 1,
    borderColor: colors.light.border,
  },
  pillVerdad: {
    borderColor: colors.light.gold,
  },
  pillReto: {
    borderColor: colors.light.accent,
  },
  pillText: {
    color: colors.light.foreground,
    fontSize: 13,
    fontWeight: "700",
    letterSpacing: 1,
  },
  promptBox: {
    borderRadius: 14,
    padding: 18,
    width: "100%",
    maxHeight: 160,
    borderWidth: 1,
    borderColor: colors.light.border,
    overflow: "hidden",
  },
  promptText: {
    color: colors.light.foreground,
    fontSize: 17,
    fontWeight: "600",
    textAlign: "center",
    lineHeight: 26,
  },
  rulesText: {
    color: colors.light.mutedForeground,
    fontSize: 14,
    textAlign: "center",
  },
  resultRow: {
    flexDirection: "row",
    gap: 10,
    width: "100%",
  },
  resultBtn: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 14,
    borderRadius: 12,
    gap: 6,
  },
  resultBtnSuccess: {
    backgroundColor: "#1a6b00",
    borderWidth: 1,
    borderColor: colors.light.gold,
  },
  resultBtnDanger: {
    backgroundColor: "#cc2200",
    borderWidth: 1,
    borderColor: "#ff4444",
  },
  resultBtnText: {
    color: "#fff",
    fontSize: 15,
    fontWeight: "700",
  },
  resultEmoji: {
    fontSize: 56,
  },
  resultMessage: {
    color: colors.light.foreground,
    fontSize: 20,
    fontWeight: "700",
    textAlign: "center",
  },
  closeBtn: {
    backgroundColor: colors.light.primary,
    borderRadius: 14,
    paddingVertical: 15,
    paddingHorizontal: 40,
    marginTop: 8,
  },
  closeBtnText: {
    color: colors.light.primaryForeground,
    fontSize: 16,
    fontWeight: "800",
    letterSpacing: 1,
  },
  pressed: {
    opacity: 0.72,
  },
});
