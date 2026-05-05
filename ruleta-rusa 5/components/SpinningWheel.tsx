import * as Haptics from "expo-haptics";
import React, { useCallback, useEffect, useRef } from "react";
import {
  Animated,
  Dimensions,
  Easing,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";
import Svg, { Circle, G, Path, Text as SvgText } from "react-native-svg";
import colors from "@/constants/colors";
import { Player } from "@/context/GameContext";

const { width } = Dimensions.get("window");
const WHEEL_SIZE = Math.min(width - 40, 340);
const RADIUS = WHEEL_SIZE / 2;
const CENTER = RADIUS;

const SEGMENT_COLORS = [
  "#0d2e0d",
  "#0a1a0a",
  "#0f3a0f",
  "#081408",
  "#113311",
  "#0b1f0b",
  "#0e280e",
  "#091509",
  "#123c12",
  "#0a1c0a",
  "#0f3010",
  "#0b1b0b",
];

interface SpinningWheelProps {
  players: Player[];
  onSpinEnd: (player: Player) => void;
  isSpinning: boolean;
  setIsSpinning: (v: boolean) => void;
}

function polarToCartesian(cx: number, cy: number, r: number, angleDeg: number) {
  const angleRad = ((angleDeg - 90) * Math.PI) / 180;
  return {
    x: cx + r * Math.cos(angleRad),
    y: cy + r * Math.sin(angleRad),
  };
}

function describeArc(
  cx: number,
  cy: number,
  r: number,
  startAngle: number,
  endAngle: number
) {
  const start = polarToCartesian(cx, cy, r, endAngle);
  const end = polarToCartesian(cx, cy, r, startAngle);
  const largeArcFlag = endAngle - startAngle <= 180 ? "0" : "1";
  return `M ${cx} ${cy} L ${start.x} ${start.y} A ${r} ${r} 0 ${largeArcFlag} 0 ${end.x} ${end.y} Z`;
}

export default function SpinningWheel({
  players,
  onSpinEnd,
  isSpinning,
  setIsSpinning,
}: SpinningWheelProps) {
  const spinAnim = useRef(new Animated.Value(0)).current;
  const currentRotation = useRef(0);
  const animationRef = useRef<Animated.CompositeAnimation | null>(null);

  useEffect(() => {
    return () => {
      spinAnim.removeAllListeners();
    };
  }, [spinAnim]);

  const spin = useCallback(() => {
    if (isSpinning || players.length < 2) return;

    setIsSpinning(true);
    if (Platform.OS !== "web") {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy);
    }

    // Capture players at spin time to avoid stale closure
    const currentPlayers = players;
    const segAngle = 360 / currentPlayers.length;

    // R is always kept normalized (0–360) so numbers stay small and precise
    const R = currentRotation.current; // 0–360

    // Pick a random target segment and land in its center
    const targetIndex = Math.floor(Math.random() * currentPlayers.length);
    const targetDeg = targetIndex * segAngle + segAngle / 2;

    // How much MORE the wheel must rotate to bring targetDeg to the pointer (top)
    // After adding delta clockwise: (targetDeg + R + delta) % 360 === 0
    let delta = ((360 - targetDeg - R) % 360 + 360) % 360;
    // If delta is nearly 0 the wheel barely moves — add a full lap to avoid it
    if (delta < segAngle * 0.5) delta += 360;

    const extraSpins = 5 + Math.floor(Math.random() * 5);
    const totalRotation = delta + extraSpins * 360;
    // finalRotation is the raw Animated value target (can grow large, that's fine)
    const finalRotation = R + totalRotation;

    const anim = Animated.timing(spinAnim, {
      toValue: finalRotation,
      duration: 4000 + Math.random() * 1000,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: true,
    });

    animationRef.current = anim;

    anim.start(({ finished }) => {
      if (finished) {
        // Normalize back to 0–360 so the next spin's delta stays precise
        const normalizedFinal = ((finalRotation % 360) + 360) % 360;
        currentRotation.current = normalizedFinal;
        spinAnim.setValue(normalizedFinal); // same visual angle, small number

        setIsSpinning(false);
        if (Platform.OS !== "web") {
          Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
        }
        // Determine winner from the actual final angle
        const pointerAngle = (360 - normalizedFinal + 360) % 360;
        const winnerIndex = Math.floor(pointerAngle / segAngle) % currentPlayers.length;
        onSpinEnd(currentPlayers[winnerIndex]);
      }
    });
  }, [isSpinning, players, onSpinEnd, setIsSpinning, spinAnim]);

  const segmentAngle = players.length > 0 ? 360 / players.length : 360;

  const spinDeg = spinAnim.interpolate({
    inputRange: [0, 360],
    outputRange: ["0deg", "360deg"],
    extrapolate: "extend",
  });

  if (players.length < 2) {
    return (
      <View style={styles.wrapper}>
        <View style={[styles.emptyWheel, { width: WHEEL_SIZE, height: WHEEL_SIZE }]}>
          <Text style={styles.emptyText}>
            {players.length === 0 ? "Agrega jugadores" : "Necesitas al menos"}
          </Text>
          <Text style={styles.emptySubText}>
            {players.length === 0 ? "para comenzar" : "2 jugadores"}
          </Text>
        </View>
        <View style={[styles.spinBtn, styles.spinBtnDisabled]}>
          <Text style={[styles.spinBtnText, { color: colors.light.mutedForeground }]}>Agrega jugadores</Text>
        </View>
      </View>
    );
  }

  return (
    <View style={styles.wrapper}>
      <View style={styles.container}>
        <View style={styles.pointerContainer}>
          <View style={styles.pointer} />
        </View>
        <Animated.View
          style={[styles.wheelContainer, { transform: [{ rotate: spinDeg }] }]}
        >
          <Svg width={WHEEL_SIZE} height={WHEEL_SIZE}>
            <G>
              {players.map((player, index) => {
                const startAngle = index * segmentAngle;
                const endAngle = (index + 1) * segmentAngle;
                const segColor = SEGMENT_COLORS[index % SEGMENT_COLORS.length];
                const midAngle = startAngle + segmentAngle / 2;
                const textRadius = RADIUS * 0.65;
                const textPos = polarToCartesian(
                  CENTER,
                  CENTER,
                  textRadius,
                  midAngle
                );
                const maxLen = Math.max(6, Math.floor(12 / (players.length / 4)));
                const label =
                  player.name.length > maxLen
                    ? player.name.slice(0, maxLen - 1) + "…"
                    : player.name;
                const fontSize = Math.max(9, Math.min(14, 60 / players.length));

                return (
                  <G key={player.id}>
                    <Path
                      d={describeArc(
                        CENTER,
                        CENTER,
                        RADIUS - 3,
                        startAngle,
                        endAngle
                      )}
                      fill={segColor}
                      stroke={colors.light.gold}
                      strokeWidth={1.5}
                    />
                    <SvgText
                      x={textPos.x}
                      y={textPos.y}
                      fill="#ffffff"
                      fontSize={fontSize}
                      fontWeight="bold"
                      textAnchor="middle"
                      alignmentBaseline="middle"
                      transform={`rotate(${midAngle}, ${textPos.x}, ${textPos.y})`}
                    >
                      {label}
                    </SvgText>
                  </G>
                );
              })}
              <Circle
                cx={CENTER}
                cy={CENTER}
                r={RADIUS - 3}
                fill="none"
                stroke={colors.light.gold}
                strokeWidth={4}
              />
              <Circle cx={CENTER} cy={CENTER} r={18} fill={colors.light.gold} />
              <Circle
                cx={CENTER}
                cy={CENTER}
                r={10}
                fill={colors.light.goldDark}
              />
            </G>
          </Svg>
        </Animated.View>
      </View>

      <Pressable
        style={({ pressed }) => [
          styles.spinBtn,
          isSpinning && styles.spinBtnSpinning,
          pressed && !isSpinning && styles.spinBtnPressed,
        ]}
        onPress={spin}
        disabled={isSpinning}
      >
        <Text style={[styles.spinBtnText, isSpinning && { color: colors.light.mutedForeground }]}>
          {isSpinning ? "Girando..." : "¡GIRAR!"}
        </Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    alignItems: "center",
    gap: 20,
  },
  container: {
    alignItems: "center",
    justifyContent: "center",
    position: "relative",
  },
  pointerContainer: {
    position: "absolute",
    top: -2,
    zIndex: 10,
    alignItems: "center",
  },
  pointer: {
    width: 0,
    height: 0,
    borderLeftWidth: 14,
    borderRightWidth: 14,
    borderTopWidth: 36,
    borderLeftColor: "transparent",
    borderRightColor: "transparent",
    borderTopColor: colors.light.gold,
    elevation: 8,
  },
  wheelContainer: {
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.9,
    shadowRadius: 20,
    elevation: 20,
  },
  emptyWheel: {
    borderRadius: 9999,
    backgroundColor: colors.light.card,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 4,
    borderColor: colors.light.gold,
  },
  emptyText: {
    color: colors.light.mutedForeground,
    fontSize: 18,
    fontWeight: "700",
  },
  emptySubText: {
    color: colors.light.mutedForeground,
    fontSize: 14,
    marginTop: 4,
  },
  spinBtn: {
    backgroundColor: colors.light.primary,
    borderRadius: 16,
    paddingVertical: 16,
    paddingHorizontal: 48,
    minWidth: 200,
    alignItems: "center",
    shadowColor: colors.light.primary,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.5,
    shadowRadius: 12,
    elevation: 8,
  },
  spinBtnDisabled: {
    backgroundColor: colors.light.secondary,
    shadowOpacity: 0,
    elevation: 0,
  },
  spinBtnSpinning: {
    backgroundColor: colors.light.secondary,
    shadowOpacity: 0,
    elevation: 0,
  },
  spinBtnPressed: {
    opacity: 0.8,
  },
  spinBtnText: {
    color: colors.light.primaryForeground,
    fontSize: 18,
    fontWeight: "800",
    letterSpacing: 2,
  },
});
