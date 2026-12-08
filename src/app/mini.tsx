import { Ionicons } from "@expo/vector-icons";
import React, { useEffect, useMemo, useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { useRouter } from "expo-router";
import { useSchedule } from "../lib/schedule-store";
import { weekOfDate } from "../lib/timetables";

function toMin(t?: string): number {
  if (!t) return Number.POSITIVE_INFINITY;
  const [h, m] = t.split(":").map(Number);
  return h * 60 + m;
}

export default function MiniScreen() {
  const router = useRouter();
  const { activeTable } = useSchedule();
  const [now, setNow] = useState(new Date());
  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  const today = now.getDay() === 0 ? 7 : now.getDay();
  const week = activeTable ? weekOfDate(activeTable.startDate) : 1;
  const courses = useMemo(
    () => activeTable.courses.filter((c) => c.weekday === today && c.weeks.includes(week)).sort((a, b) => a.startPeriod - b.startPeriod),
    [activeTable, today, week],
  );
  const nowMin = now.getHours() * 60 + now.getMinutes();
  const current = courses.find((c) => nowMin >= toMin(activeTable.periods[c.startPeriod - 1]?.start) && nowMin < toMin(activeTable.periods[c.endPeriod - 1]?.end));
  const next = courses.find((c) => toMin(activeTable.periods[c.startPeriod - 1]?.start) > nowMin);
  const target = current ?? next;
  const targetMin = current ? toMin(activeTable.periods[current.endPeriod - 1]?.end) : next ? toMin(activeTable.periods[next.startPeriod - 1]?.start) : 0;
  const diff = Math.max(0, targetMin - nowMin);
  const clock = String(now.getHours()).padStart(2, "0") + ":" + String(now.getMinutes()).padStart(2, "0");

  return (
    <View style={styles.root}>
      <View style={styles.top}>
        <View>
          <Text style={styles.week}>第 {week} 周 · 周{["一","二","三","四","五","六","日"][today - 1]}</Text>
          <Text style={styles.clock}>{clock}</Text>
        </View>
        <Pressable style={styles.iconBtn} onPress={() => router.replace("/home")}><Ionicons name="open-outline" size={15} color="rgba(255,255,255,0.7)" /></Pressable>
      </View>
      {target ? (
        <>
          <Text style={styles.label}>{current ? "正在上课" : "下一节"}</Text>
          <Text style={styles.name} numberOfLines={1}>{target.name}</Text>
          <Text style={styles.meta}>{activeTable.periods[target.startPeriod - 1]?.start} - {activeTable.periods[target.endPeriod - 1]?.end}{target.location ? " · " + target.location : ""}</Text>
          <View style={styles.countRow}>
            <Text style={styles.count}>{diff}</Text>
            <Text style={styles.countUnit}>分钟后{current ? "下课" : "上课"}</Text>
          </View>
        </>
      ) : (
        <>
          <Text style={styles.label}>今天</Text>
          <Text style={styles.name}>{courses.length ? "课程已结束" : "今天没有课"}</Text>
          <Text style={styles.meta}>打开主窗口查看本周课表</Text>
        </>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: "#080D18", padding: 18, justifyContent: "center" },
  top: { position: "absolute", top: 14, left: 18, right: 18, flexDirection: "row", alignItems: "flex-start", justifyContent: "space-between" },
  week: { fontSize: 9, color: "rgba(255,255,255,0.45)" },
  clock: { fontSize: 16, fontWeight: "700", color: "#FFFFFF", marginTop: 3 },
  iconBtn: { width: 28, height: 28, borderRadius: 8, backgroundColor: "rgba(255,255,255,0.08)", alignItems: "center", justifyContent: "center" },
  label: { fontSize: 10, color: "rgba(255,255,255,0.45)", marginTop: 26 },
  name: { fontSize: 22, fontWeight: "800", color: "#FFFFFF", marginTop: 6, letterSpacing: -0.4 },
  meta: { fontSize: 10, color: "rgba(255,255,255,0.5)", marginTop: 5 },
  countRow: { flexDirection: "row", alignItems: "baseline", gap: 5, marginTop: 10 },
  count: { fontSize: 30, fontWeight: "800", color: "#7AA7FF", letterSpacing: -1 },
  countUnit: { fontSize: 11, color: "rgba(255,255,255,0.6)" },
});
