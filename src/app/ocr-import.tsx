import { Ionicons } from "@expo/vector-icons";
import * as ImagePicker from "expo-image-picker";
import { useRouter } from "expo-router";
import React, { useMemo, useState } from "react";
import { ActivityIndicator, Alert, Image, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { ScreenStatusBar } from "../components/ScreenStatusBar";
import { OcrCourse, parseOcrTimetable } from "../lib/ocr";
import { useSchedule } from "../lib/schedule-store";
import { useTheme } from "../lib/theme-context";
import { Colors, radius } from "../theme";
import { WEEKDAYS } from "../lib/time";

export default function OcrImportScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { colors, scheme } = useTheme();
  const styles = useMemo(() => makeStyles(colors), [colors]);
  const { activeTable, updateTable } = useSchedule();
  const [image, setImage] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [courses, setCourses] = useState<OcrCourse[]>([]);
  const [raw, setRaw] = useState("");

  const pick = async () => {
    const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!perm.granted) {
      Alert.alert("没有相册权限", "请在系统设置中允许访问照片。");
      return;
    }
    const res = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ["images"], quality: 0.6 });
    if (res.canceled || !res.assets?.[0]) return;
    const asset = res.assets[0];
    if (asset.fileSize && asset.fileSize > 1024 * 1024) {
      Alert.alert("图片太大", "OCR 免费接口限制约 1MB，请先裁剪或压缩截图后重试。");
      return;
    }
    setImage(asset.uri);
    setCourses([]);
    setRaw("");
    void recognize(asset.uri);
  };

  const recognize = async (uri: string) => {
    setBusy(true);
    try {
      const form = new FormData();
      form.append("apikey", "helloworld");
      form.append("language", "chs");
      form.append("isOverlayRequired", "true");
      form.append("OCREngine", "2");
      form.append("scale", "true");
      form.append("file", { uri, name: "timetable.jpg", type: "image/jpeg" } as any);
      const res = await fetch("https://api.ocr.space/parse/image", { method: "POST", body: form });
      const json: any = await res.json();
      if (json?.IsErroredOnProcessing) {
        throw new Error(String([].concat(json?.ErrorMessage ?? []).join("；") || "识别服务返回错误"));
      }
      const lines = json?.ParsedResults?.[0]?.TextOverlay?.Lines ?? [];
      const text = String(json?.ParsedResults?.[0]?.ParsedText ?? "");
      setRaw(text.slice(0, 500));
      const parsed = parseOcrTimetable(lines, activeTable.totalWeeks);
      if (!parsed.length) {
        Alert.alert("没有识别出课表结构", "可以换一张更清晰、完整的课表截图，或使用网页/文件导入。OCR 结果会受截图清晰度和排版影响。");
      }
      setCourses(parsed);
    } catch (e) {
      Alert.alert("识别失败", String(e instanceof Error ? e.message : e));
    } finally {
      setBusy(false);
    }
  };

  const rename = (index: number, name: string) => {
    setCourses((list) => list.map((c, i) => (i === index ? { ...c, name } : c)));
  };

  const remove = (index: number) => setCourses((list) => list.filter((_, i) => i !== index));

  const doImport = () => {
    const valid = courses.filter((c) => c.name.trim());
    if (!valid.length) return;
    const now = new Date().toISOString();
    const weeks = Array.from({ length: Math.max(1, activeTable.totalWeeks) }, (_, i) => i + 1);
    const next = valid.map((c, i) => ({
      id: "ocr-" + Date.now().toString(36) + "-" + i,
      name: c.name.trim(),
      teacher: undefined,
      location: c.location,
      weekday: c.weekday,
      startPeriod: c.startPeriod,
      endPeriod: c.endPeriod,
      weeks,
    }));
    Alert.alert("导入识别结果", `将新增 ${next.length} 门课程，周次默认第 1-${activeTable.totalWeeks} 周，可在课表里再修改。`, [
      { text: "取消", style: "cancel" },
      {
        text: "导入",
        onPress: () => {
          updateTable({ courses: [...activeTable.courses, ...next] });
          Alert.alert("已导入", "识别出的课程已加入当前课表。", [{ text: "好", onPress: () => router.replace("/schedule") }]);
        },
      },
    ]);
  };

  return (
    <ScrollView style={{ flex: 1, backgroundColor: colors.bg }} contentContainerStyle={{ padding: 16, paddingBottom: insets.bottom + 28 }} showsVerticalScrollIndicator={false}>
      <ScreenStatusBar style={scheme === "dark" ? "light" : "dark"} />
      <View style={styles.hero}>
        <View style={styles.heroIcon}><Ionicons name="scan-outline" size={22} color={colors.brand} /></View>
        <View style={{ flex: 1 }}>
          <Text style={styles.heroTitle}>截图识别课表</Text>
          <Text style={styles.heroSub}>选择教务系统截图或课表照片，自动识别成课程，导入前可以逐条修改。</Text>
        </View>
      </View>

      <Pressable style={styles.pickBtn} onPress={pick} disabled={busy}>
        <Ionicons name={image ? "refresh-outline" : "image-outline"} size={17} color="#FFFFFF" />
        <Text style={styles.pickText}>{image ? "重新选择截图" : "选择截图 / 照片"}</Text>
      </Pressable>

      {image ? <Image source={{ uri: image }} style={styles.preview} resizeMode="contain" /> : null}

      {busy ? (
        <View style={styles.busyBox}><ActivityIndicator color={colors.brand} /><Text style={styles.busyText}>正在上传并识别，通常需要几秒…</Text></View>
      ) : null}

      {courses.length > 0 ? (
        <>
          <View style={styles.listHead}>
            <Text style={styles.listTitle}>识别结果 · {courses.length} 门</Text>
            <Text style={styles.listHint}>可修改课程名</Text>
          </View>
          {courses.map((c, i) => (
            <View key={i} style={styles.courseRow}>
              <View style={{ flex: 1 }}>
                <TextInput value={c.name} onChangeText={(v) => rename(i, v)} style={styles.nameInput} />
                <Text style={styles.courseMeta}>周{WEEKDAYS[c.weekday - 1]} · 第 {c.startPeriod}-{c.endPeriod} 节{c.location ? " · " + c.location : ""}</Text>
              </View>
              <Pressable onPress={() => remove(i)} hitSlop={8}><Ionicons name="trash-outline" size={16} color={colors.faint} /></Pressable>
            </View>
          ))}
          <Pressable style={styles.importBtn} onPress={doImport}>
            <Text style={styles.importText}>导入这 {courses.length} 门课程</Text>
          </Pressable>
          <Text style={styles.weeksTip}>导入的课程默认全学期；识别不出周次时，请在课表里编辑周次。</Text>
        </>
      ) : null}

      {raw ? (
        <View style={styles.rawCard}>
          <Text style={styles.rawTitle}>OCR 原文（前 500 字）</Text>
          <Text style={styles.rawText}>{raw}</Text>
        </View>
      ) : null}

      <Text style={styles.privacy}>识别使用 OCR.space 免费接口，截图会临时上传用于识别；如在意隐私，请使用网页/文件导入。免费接口可能限流。</Text>
    </ScrollView>
  );
}

const makeStyles = (colors: Colors) =>
  StyleSheet.create({
    hero: { flexDirection: "row", gap: 12, alignItems: "center", backgroundColor: colors.surface, borderRadius: radius.md, borderWidth: 1, borderColor: colors.line, padding: 16 },
    heroIcon: { width: 42, height: 42, borderRadius: 12, backgroundColor: colors.brandSoft, alignItems: "center", justifyContent: "center" },
    heroTitle: { fontSize: 15, fontWeight: "700", color: colors.ink },
    heroSub: { fontSize: 11, color: colors.sub, lineHeight: 17, marginTop: 4 },
    pickBtn: { marginTop: 12, height: 46, borderRadius: radius.sm, backgroundColor: colors.brand, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 7 },
    pickText: { color: "#FFFFFF", fontSize: 13.5, fontWeight: "600" },
    preview: { width: "100%", height: 220, marginTop: 12, borderRadius: 12, backgroundColor: colors.chipBg },
    busyBox: { alignItems: "center", paddingVertical: 24, gap: 9 },
    busyText: { fontSize: 11.5, color: colors.faint },
    listHead: { flexDirection: "row", alignItems: "baseline", justifyContent: "space-between", marginTop: 18, marginBottom: 8 },
    listTitle: { fontSize: 13, fontWeight: "700", color: colors.ink },
    listHint: { fontSize: 9.5, color: colors.faint },
    courseRow: { flexDirection: "row", alignItems: "center", gap: 10, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.line, borderRadius: radius.sm, padding: 10, marginBottom: 7 },
    nameInput: { fontSize: 13, color: colors.ink, padding: 0, fontWeight: "600" },
    courseMeta: { fontSize: 10, color: colors.faint, marginTop: 4 },
    importBtn: { marginTop: 8, height: 46, borderRadius: radius.sm, backgroundColor: colors.brand, alignItems: "center", justifyContent: "center" },
    importText: { color: "#FFFFFF", fontSize: 13.5, fontWeight: "600" },
    weeksTip: { fontSize: 10, color: colors.faint, lineHeight: 16, marginTop: 8 },
    rawCard: { marginTop: 16, padding: 12, borderRadius: radius.md, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.line },
    rawTitle: { fontSize: 10, color: colors.faint, marginBottom: 6 },
    rawText: { fontSize: 10, color: colors.sub, lineHeight: 16 },
    privacy: { fontSize: 9.5, color: colors.faint, lineHeight: 16, marginTop: 16 },
  });
