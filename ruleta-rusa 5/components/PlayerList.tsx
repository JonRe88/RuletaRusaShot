import * as Haptics from "expo-haptics";
import NeonGlass from "@/components/NeonGlass";
import React, { useRef, useState } from "react";
import {
  Animated,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { Feather } from "@expo/vector-icons";
import colors from "@/constants/colors";
import { Player } from "@/context/GameContext";

interface PlayerRowProps {
  player: Player;
  rank: number;
  onRemove: () => void;
}

function PlayerRow({ player, rank, onRemove }: PlayerRowProps) {
  const scaleAnim = useRef(new Animated.Value(1)).current;

  const handlePressIn = () => {
    Animated.spring(scaleAnim, {
      toValue: 0.97,
      useNativeDriver: true,
      speed: 50,
    }).start();
  };
  const handlePressOut = () => {
    Animated.spring(scaleAnim, {
      toValue: 1,
      useNativeDriver: true,
      speed: 50,
    }).start();
  };

  return (
    <Animated.View style={{ transform: [{ scale: scaleAnim }] }}>
      <NeonGlass style={styles.row}>
        <View style={styles.rankBadge}>
          <Text style={styles.rankText}>{rank}</Text>
        </View>
        <Text style={styles.playerName}>{player.name}</Text>
        <View style={styles.shotsContainer}>
          <Text style={styles.shotsText}>{player.shots}</Text>
          <Text style={styles.shotsLabel}>shots</Text>
        </View>
        <Pressable
          style={({ pressed }) => [styles.removeBtn, pressed && styles.pressed]}
          onPress={() => {
            if (Platform.OS !== "web")
              Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
            onRemove();
          }}
          onPressIn={handlePressIn}
          onPressOut={handlePressOut}
        >
          <Feather name="x" size={16} color={colors.light.mutedForeground} />
        </Pressable>
      </NeonGlass>
    </Animated.View>
  );
}

interface PlayerListProps {
  players: Player[];
  onRemove: (id: string) => void;
  onAdd: (name: string) => void;
}

export default function PlayerList({
  players,
  onRemove,
  onAdd,
}: PlayerListProps) {
  const [inputValue, setInputValue] = useState("");

  const handleAdd = () => {
    const trimmed = inputValue.trim();
    if (!trimmed) return;
    onAdd(trimmed);
    setInputValue("");
    if (Platform.OS !== "web")
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
  };

  return (
    <View style={styles.container}>
      <Text style={styles.sectionTitle}>Jugadores</Text>

      {players.map((p, i) => (
        <PlayerRow
          key={p.id}
          player={p}
          rank={i + 1}
          onRemove={() => onRemove(p.id)}
        />
      ))}

      {players.length === 0 && (
        <View style={styles.emptyState}>
          <Feather name="users" size={28} color={colors.light.mutedForeground} />
          <Text style={styles.emptyText}>Agrega jugadores para comenzar</Text>
        </View>
      )}

      <NeonGlass style={styles.addRow}>
        <TextInput
          style={styles.input}
          value={inputValue}
          onChangeText={setInputValue}
          placeholder="Nombre del jugador..."
          placeholderTextColor={colors.light.mutedForeground}
          onSubmitEditing={handleAdd}
          returnKeyType="done"
          maxLength={20}
        />
        <Pressable
          style={({ pressed }) => [
            styles.addBtn,
            pressed && styles.pressed,
            !inputValue.trim() && styles.addBtnDisabled,
          ]}
          onPress={handleAdd}
          disabled={!inputValue.trim()}
        >
          <Feather name="plus" size={20} color="#fff" />
        </Pressable>
      </NeonGlass>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: 8,
  },
  sectionTitle: {
    color: colors.light.gold,
    fontSize: 12,
    fontWeight: "700",
    letterSpacing: 2,
    textTransform: "uppercase",
    marginBottom: 4,
  },
  row: {
    flexDirection: "row",
    alignItems: "center",
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderWidth: 1,
    borderColor: colors.light.border,
    gap: 10,
    overflow: "hidden",
  },
  rankBadge: {
    width: 26,
    height: 26,
    borderRadius: 13,
    backgroundColor: "rgba(57,255,20,0.15)",
    alignItems: "center",
    justifyContent: "center",
  },
  rankText: {
    color: colors.light.gold,
    fontSize: 12,
    fontWeight: "700",
  },
  playerName: {
    flex: 1,
    color: colors.light.foreground,
    fontSize: 16,
    fontWeight: "600",
  },
  shotsContainer: {
    alignItems: "center",
    minWidth: 40,
  },
  shotsText: {
    color: colors.light.primary,
    fontSize: 18,
    fontWeight: "800",
    lineHeight: 20,
  },
  shotsLabel: {
    color: colors.light.mutedForeground,
    fontSize: 10,
    fontWeight: "600",
  },
  removeBtn: {
    padding: 4,
  },
  addRow: {
    flexDirection: "row",
    gap: 10,
    marginTop: 4,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderWidth: 1,
    borderColor: colors.light.border,
    alignItems: "center",
    overflow: "hidden",
  },
  input: {
    flex: 1,
    color: colors.light.foreground,
    fontSize: 15,
    paddingVertical: 6,
  },
  addBtn: {
    backgroundColor: colors.light.primary,
    borderRadius: 10,
    width: 36,
    height: 36,
    alignItems: "center",
    justifyContent: "center",
  },
  addBtnDisabled: {
    opacity: 0.4,
  },
  emptyState: {
    alignItems: "center",
    paddingVertical: 24,
    gap: 8,
  },
  emptyText: {
    color: colors.light.mutedForeground,
    fontSize: 14,
  },
  pressed: {
    opacity: 0.7,
  },
});
