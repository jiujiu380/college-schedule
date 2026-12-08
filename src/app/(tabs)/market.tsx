import { Ionicons } from "@expo/vector-icons";
import React, { useEffect, useMemo, useState } from "react";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { ScreenStatusBar } from "../../components/ScreenStatusBar";
import { WallpaperBackdrop } from "../../components/WallpaperBackdrop";
import { setAccent } from "../../lib/accent";
import { useSchedule } from "../../lib/schedule-store";
import { useTheme } from "../../lib/theme-context";
import { THEME_PRESETS } from "../../lib/theme-presets";
import { WALLPAPERS, WallpaperId, getWallpaper, setWallpaper, subscribeWallpaper } from "../../lib/wallpaper";
import { Colors, radius } from "../../theme";

export default function MarketScreen() {
  const insets = useSafeAreaInsets();
  const { colors, scheme, accent } = useTheme();
  const styles = useMemo(() => makeStyles(colors), [colors]);
  const { activeTable, updateTable } = useSchedule();
  const [wallpaper, setWallpaperState] = useState<WallpaperId>(getWallpaper());

  useEffect(() => subscribeWallpaper(setWallpaperState), []);

  const applyTheme = (id: string) => {
    setAccent(id);
    updateTable({ themeId: id });
  };

  return (
    <ScrollView style={{ flex: 1, backgroundColor: colors.bg }} contentContainerStyle={{ paddingBottom: 126 }} showsVerticalScrollIndicator={false}>
      <ScreenStatusBar style={scheme === "dark" ? "light" : "dark"} />
      <View style={{ paddingTop: insets.top + 16, paddingHorizontal: 18 }}>
        <Text style={styles.title}>美化</Text>
        <Text style={styles.sub}>换一套配色或壁纸，让每天的课表更顺眼。</Text>
      </View>

      <View style={styles.sectionHead}>
        <Text style={styles.sectionTitle}>主题</Text>
        <Text style={styles.sectionHint}>{THEME_PRESETS.length} 套 · 已应用 {THEME_PRESETS.find((p) => p.id === accent)?.name ?? "经典蓝"}</Text>
      </View>
      <View style={styles.themeGrid}>
        {THEME_PRESETS.map((p) => {
          const active = accent === p.id;
          return (
            <Pressable key={p.id} style={[styles.themeCard, active && { borderColor: p.brand }]} onPress={() => applyTheme(p.id)}>
              <View style={styles.themePreview}>
                {p.tints.slice(0, 4).map((t, i) => (
                  <View key={i} style={[styles.themeRow, { backgroundColor: t.bg }]}>
                    <View style={[styles.themeBar, { backgroundColor: t.bar }]} />
                    <View style={[styles.themeLine, { backgroundColor: t.fg, opacity: 0.45 }]} />
                    <View style={[styles.themeLine, { backgroundColor: t.fg, opacity: 0.22, width: 18 }]} />
                  </View>
                ))}
              </View>
              <View style={styles.themeFoot}>
                <View style={[styles.brandDot, { backgroundColor: p.brand }]} />
                <Text style={[styles.themeName, active && { color: p.brand }]}>{p.name}</Text>
                {active ? <Ionicons name="checkmark-circle" size={15} color={p.brand} /> : null}
              </View>
            </Pressable>
          );
        })}
      </View>

      <View style={styles.sectionHead}>
        <Text style={styles.sectionTitle}>壁纸</Text>
        <Text style={styles.sectionHint}>仅首页显示 · 自动适配深浅色</Text>
      </View>
      <View style={styles.wallpaperGrid}>
        {WALLPAPERS.map((w) => {
          const active = wallpaper === w.id;
          return (
            <Pressable
              key={w.id}
              style={[styles.wallpaperCard, active && { borderColor: colors.brand }]}
              onPress={() => { void setWallpaper(w.id); }}
            >
              <View style={styles.wallpaperPreview}>
                {w.id === "none" ? (
                  <View style={[StyleSheet.absoluteFill, { backgroundColor: colors.chipBg, alignItems: "center", justifyContent: "center" }]}>
                    <Ionicons name="ban-outline" size={20} color={colors.faint} />
                  </View>
                ) : (
                  <WallpaperBackdrop id={w.id} scheme={scheme} />
                )}
                {active ? (
                  <View style={[styles.wallpaperCheck, { backgroundColor: colors.brand }]}><Ionicons name="checkmark" size={12} color="#FFFFFF" /></View>
                ) : null}
              </View>
              <Text style={styles.wallpaperName}>{w.name}</Text>
              <Text style={styles.wallpaperDesc}>{w.desc}</Text>
            </Pressable>
          );
        })}
      </View>

      <View style={styles.tipCard}>
        <Ionicons name="sparkles-outline" size={16} color={colors.brand} />
        <Text style={styles.tipText}>主题会同时应用到课程色块、按钮和底部栏；壁纸只影响首页背景，不影响阅读。</Text>
      </View>
    </ScrollView>
  );
}

const makeStyles = (colors: Colors) =>
  StyleSheet.create({
    title: { fontSize: 28, fontWeight: "800", color: colors.ink, letterSpacing: -0.7 },
    sub: { fontSize: 12, color: colors.sub, lineHeight: 19, marginTop: 6 },
    sectionHead: { flexDirection: "row", alignItems: "baseline", justifyContent: "space-between", paddingHorizontal: 18, marginTop: 24, marginBottom: 10 },
    sectionTitle: { fontSize: 16, fontWeight: "700", color: colors.ink },
    sectionHint: { fontSize: 9.5, color: colors.faint },
    themeGrid: { flexDirection: "row", flexWrap: "wrap", paddingHorizontal: 14, gap: 8 },
    themeCard: { width: "47%", flexGrow: 1, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.line, borderRadius: 14, padding: 6 },
    themePreview: { gap: 3, borderRadius: 9, overflow: "hidden" },
    themeRow: { height: 24, flexDirection: "row", alignItems: "center", gap: 4, paddingHorizontal: 6 },
    themeBar: { width: 4, height: 14, borderRadius: 2 },
    themeLine: { width: 30, height: 4, borderRadius: 2 },
    themeFoot: { flexDirection: "row", alignItems: "center", gap: 5, paddingHorizontal: 4, paddingTop: 8, paddingBottom: 2 },
    brandDot: { width: 7, height: 7, borderRadius: 4 },
    themeName: { flex: 1, fontSize: 11.5, color: colors.ink, fontWeight: "500" },
    wallpaperGrid: { flexDirection: "row", flexWrap: "wrap", paddingHorizontal: 14, gap: 8 },
    wallpaperCard: { width: "47%", flexGrow: 1, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.line, borderRadius: 14, padding: 6 },
    wallpaperPreview: { height: 92, borderRadius: 9, overflow: "hidden" },
    wallpaperCheck: { position: "absolute", right: 6, top: 6, width: 20, height: 20, borderRadius: 10, alignItems: "center", justifyContent: "center" },
    wallpaperName: { fontSize: 11.5, fontWeight: "600", color: colors.ink, marginTop: 7, marginLeft: 3 },
    wallpaperDesc: { fontSize: 9, color: colors.faint, marginTop: 2, marginBottom: 2, marginLeft: 3 },
    tipCard: { flexDirection: "row", gap: 8, marginHorizontal: 18, marginTop: 22, padding: 14, borderRadius: radius.md, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.line },
    tipText: { flex: 1, fontSize: 10.5, color: colors.faint, lineHeight: 17 },
  });