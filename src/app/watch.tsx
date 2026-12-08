import React, { useEffect, useMemo, useState } from "react";
import { StyleSheet, Text, View } from "react-native";
import { useSchedule } from "../lib/schedule-store";
import { weekOfDate } from "../lib/timetables";

function toMin(t?: string): number {
  if (!t) return Number.POSITIVE_INFINITY;
  const [h, m] = t.split(":").map(Number);
  return h * 60 + m;
}

export default function WatchScreen() {
  const { activeTable } = useSchedule();
  const [now, setNow] = useState(new Date());
  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  const today = now.getDay() === 0 ? 7 : now.getDay();
  const week = weekOfDate(activeTable.startDate);
  const courses = useMemo(
    () => activeTable.courses.filter((c) => c.weekday === today && c.weeks.includes(week)).sort((a, b) => a.startPeriod - b.startPeriod),
    [activeTable, today, week],
  );
  const nowMin = now.getHours() * 60 + now.getMinutes();
  const current = courses.find((c) => nowMin >= toMin(activeTable.periods[c.startPeriod - 1]?.start) && nowMin < toMin(activeTable.periods[c.endPeriod - 1]?.end));
  const next = courses.find((c) => toMin(activeTable.periods[c.startPeriod - 1]?.start) > nowMin);
  const target = current ?? next;
  const diff = target
    ? Math.max(0, (current ? toMin(activeTable.periods[current.endPeriod - 1]?.end) : toMin(activeTable.periods[next!.startPeriod - 1]?.start)) - nowMin)
    : 0;

  return (
    <View style={styles.root}>
      <Text style={styles.time}>{String(now.getHours()).padStart(2, "0")}:{String(now.getMinutes()).padStart(2, "0")}</Text>
      <Text style={styles.week}>第 {week} 周 · 周{["一", "二", "三", "四", "五", "六", "日"][today - 1]}</Text>
      {target ? (
        <>
          <Text style={styles.label}>{current ? "正在上课" : "下一节"}</Text>
          <Text style={styles.name} numberOfLines={2}>{target.name}</Text>
          <Text style={styles.meta}>{activeTable.periods[target.startPeriod - 1]?.start}{target.location ? " · " + target.location : ""}</Text>
          <Text style={styles.count}>{diff} 分钟</Text>
        </>
      ) : (
        <>
          <Text style={styles.label}>今天</Text>
          <Text style={styles.name}>{courses.length ? "课程已结束" : "今天没有课"}</Text>
        </>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: "#000000", alignItems: "center", justifyContent: "center", padding: 12 },
  time: { fontSize: 28, fontWeight: "800", color: "#FFFFFF" },
  week: { fontSize: 9, color: "rgba(255,255,255,0.45)", marginTop: 2 },
  label: { fontSize: 9, color: "#7AA7FF", marginTop: 12 },
  name: { fontSize: 14, fontWeight: "700", color: "#FFFFFF", marginTop: 3, textAlign: "center" },
  meta: { fontSize: 8, color: "rgba(255,255,255,0.5)", marginTop: 3, textAlign: "center" },
  count: { fontSize: 16, fontWeight: "700", color: "#7AA7FF", marginTop: 5 },
});
