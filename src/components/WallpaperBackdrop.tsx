import React from "react";
import { StyleSheet, View } from "react-native";
import Svg, { Circle, Defs, LinearGradient, Rect, Stop } from "react-native-svg";
import { Scheme } from "../theme";
import { WallpaperId } from "../lib/wallpaper";

const GRADIENTS: Record<Exclude<WallpaperId, "none">, string[]> = {
  dawn: ["#FDE68A", "#FCA5A5", "#C4B5FD"],
  aurora: ["#A7F3D0", "#93C5FD", "#C4B5FD"],
  night: ["#0F172A", "#1E1B4B", "#0C4A6E"],
  lime: ["#ECFCCB", "#BBF7D0", "#A5F3FC"],
  paper: ["#FAF7F0", "#F5EFE3", "#EFE6D6"],
};

export function WallpaperBackdrop({ id, scheme, style }: { id: WallpaperId; scheme: Scheme; style?: any }) {
  if (id === "none") return null;
  const colors = GRADIENTS[id];
  const dark = scheme === "dark";
  return (
    <View pointerEvents="none" style={[StyleSheet.absoluteFill, style]}>
      <Svg width="100%" height="100%" viewBox="0 0 400 800" preserveAspectRatio="xMidYMid slice">
        <Defs>
          <LinearGradient id="wp" x1="0" y1="0" x2="0.7" y2="1">
            <Stop offset="0%" stopColor={colors[0]} />
            <Stop offset="52%" stopColor={colors[1]} />
            <Stop offset="100%" stopColor={colors[2]} />
          </LinearGradient>
        </Defs>
        <Rect width="400" height="800" fill="url(#wp)" />
        <Circle cx="70" cy="160" r="170" fill="#FFFFFF" opacity={dark ? 0.05 : 0.28} />
        <Circle cx="360" cy="560" r="210" fill="#FFFFFF" opacity={dark ? 0.04 : 0.18} />
        {id === "night" ? <Circle cx="320" cy="120" r="2.5" fill="#FFFFFF" opacity="0.7" /> : null}
        {id === "night" ? <Circle cx="250" cy="210" r="1.8" fill="#FFFFFF" opacity="0.65" /> : null}
        {id === "night" ? <Circle cx="120" cy="330" r="2" fill="#FFFFFF" opacity="0.55" /> : null}
      </Svg>
      {dark && id !== "night" ? <View style={[StyleSheet.absoluteFill, { backgroundColor: "rgba(4,8,18,0.52)" }]} /> : null}
      {!dark ? <View style={[StyleSheet.absoluteFill, { backgroundColor: "rgba(255,255,255,0.10)" }]} /> : null}
    </View>
  );
}
