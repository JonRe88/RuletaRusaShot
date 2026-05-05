import React, { useCallback } from "react";
import {
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import * as Haptics from "expo-haptics";
import NeonGlass from "@/components/NeonGlass";
import PlayerList from "@/components/PlayerList";
import SpinningWheel from "@/components/SpinningWheel";
import WinnerModal from "@/components/WinnerModal";
import colors from "@/constants/colors";
import { Player, useGame } from "@/context/GameContext";

export default function HomeScreen() {
  const insets = useSafeAreaInsets();
  const {
    players,
    addPlayer,
    removePlayer,
    recordShot,
    resetShots,
    currentWinner,
    setCurrentWinner,
    isSpinning,
    setIsSpinning,
  } = useGame();

  const handleSpinEnd = useCallback(
    (player: Player) => {
      setCurrentWinner(player);
    },
    [setCurrentWinner],
  );

  const handleRecordShot = useCallback(() => {
    if (currentWinner) {
      recordShot(currentWinner.id);
    }
  }, [currentWinner, recordShot]);

  const handleDismiss = useCallback(() => {
    setCurrentWinner(null);
  }, [setCurrentWinner]);

  const topPad = Platform.OS === "web" ? 67 : insets.top;
  const bottomPad = Platform.OS === "web" ? 34 : insets.bottom;

  const totalShots = players.reduce((sum, p) => sum + p.shots, 0);

  return (
    <View
      style={[styles.root, { paddingTop: topPad, paddingBottom: bottomPad }]}
    >
      <NeonGlass style={styles.header}>
        <Text style={styles.headerTitle}>RULETA</Text>
        <Text style={styles.headerSub}>DE SHOTS</Text>
        {totalShots > 0 && (
          <Pressable
            style={({ pressed }) => [
              styles.resetBtn,
              pressed && styles.pressed,
            ]}
            onPress={() => {
              if (Platform.OS !== "web") {
                Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
              }
              resetShots();
            }}
          >
            <Text style={styles.resetText}>Reiniciar shots</Text>
          </Pressable>
        )}
      </NeonGlass>

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        <View style={styles.wheelSection}>
          <SpinningWheel
            players={players}
            onSpinEnd={handleSpinEnd}
            isSpinning={isSpinning}
            setIsSpinning={setIsSpinning}
          />
        </View>

        <View style={styles.divider} />

        <PlayerList
          players={players}
          onRemove={removePlayer}
          onAdd={addPlayer}
        />
      </ScrollView>

      <WinnerModal
        winner={currentWinner}
        onDismiss={handleDismiss}
        onRecordShot={handleRecordShot}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: colors.light.background,
  },
  header: {
    alignItems: "center",
    paddingVertical: 14,
    paddingHorizontal: 20,
    position: "relative",
    borderRadius: 100,
    overflow: "hidden",
  },
  headerTitle: {
    color: colors.light.gold,
    fontSize: 30,
    fontWeight: "300",
    letterSpacing: 9,
  },
  headerSub: {
    color: colors.light.primary,
    fontSize: 13,
    fontWeight: "700",
    letterSpacing: 5,
    marginTop: -4,
  },
  resetBtn: {
    position: "absolute",
    right: 16,
    top: "50%",
    transform: [{ translateY: -10 }],
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 100,
    backgroundColor: "rgba(57,255,20,0.1)",
    borderWidth: 1,
    borderColor: colors.light.border,
  },
  resetText: {
    color: colors.light.mutedForeground,
    fontSize: 11,
    fontWeight: "600",
  },
  scroll: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: 20,
    paddingBottom: 40,
    gap: 24,
  },
  wheelSection: {
    alignItems: "center",
    paddingTop: 8,
  },
  divider: {
    height: 1,
    backgroundColor: colors.light.border,
    marginHorizontal: 4,
  },
  pressed: {
    opacity: 0.75,
  },
});
