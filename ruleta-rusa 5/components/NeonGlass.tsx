import { GlassView } from "expo-glass-effect";
import React from "react";
import { Platform, StyleProp, View, ViewStyle } from "react-native";

interface NeonGlassProps {
  style?: StyleProp<ViewStyle>;
  children?: React.ReactNode;
}

export default function NeonGlass({ style, children }: NeonGlassProps) {
  if (Platform.OS === "web") {
    return (
      <View style={[{ backgroundColor: "rgba(13,26,13,0.80)" }, style]}>
        {children}
      </View>
    );
  }
  return <GlassView style={style}>{children}</GlassView>;
}
