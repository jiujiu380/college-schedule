import AsyncStorage from "@react-native-async-storage/async-storage";
import * as Notifications from "expo-notifications";
import { Platform } from "react-native";
import { Timetable, weekOfDate } from "./timetables";
import { ensureChannel } from "./notifications";

const KEY = "college.nextclass.notify.v1";
const CHANNEL_ID = "class-reminders";

export async function isNextClassNotifyEnabled(): Promise<boolean> {
  return (await AsyncStorage.getItem(KEY)) === "1";
}

export async function setNextClassNotifyEnabled(on: boolean): Promise<void> {
  await AsyncStorage.setItem(KEY, on ? "1" : "0");
  if (!on) await cancelNextClassNotification();
}

export async function cancelNextClassNotification(): Promise<void> {
  const list = await Notifications.getAllScheduledNotificationsAsync();
  await Promise.all(
    list
      .filter((item) => (item.content.data as any)?.kind === "next-class")
      .map((item) => Notifications.cancelScheduledNotificationAsync(item.identifier).catch(() => undefined)),
  );
}

function toMin(t?: string): number {
  if (!t) return Number.POSITIVE_INFINITY;
  const [h, m] = t.split(":").map(Number);
  return h * 60 + m;
}

export async function refreshNextClassNotification(table: Timetable): Promise<boolean> {
  await cancelNextClassNotification();
  if (!(await isNextClassNotifyEnabled())) return false;
  if (Platform.OS !== "android") return false;
  const perm = await Notifications.getPermissionsAsync();
  if (!perm.granted) return false;

  const today = new Date().getDay() === 0 ? 7 : new Date().getDay();
  const week = weekOfDate(table.startDate);
  const nowMin = new Date().getHours() * 60 + new Date().getMinutes();
  const courses = table.courses
    .filter((c) => c.weekday === today && c.weeks.includes(week))
    .sort((a, b) => a.startPeriod - b.startPeriod);

  const current = courses.find((c) => nowMin >= toMin(table.periods[c.startPeriod - 1]?.start) && nowMin < toMin(table.periods[c.endPeriod - 1]?.end));
  const next = courses.find((c) => toMin(table.periods[c.startPeriod - 1]?.start) > nowMin);
  let title = "今日课程已结束";
  let body = "今天的课已经上完了，休息一下";
  if (current) {
    title = "正在上 · " + current.name;
    body = (table.periods[current.endPeriod - 1]?.end ?? "") + " 下课" + (current.location ? " · " + current.location : "") + " · 还剩 " + Math.max(0, toMin(table.periods[current.endPeriod - 1]?.end) - nowMin) + " 分钟";
  } else if (next) {
    const start = table.periods[next.startPeriod - 1]?.start ?? "";
    const diff = Math.max(0, toMin(start) - nowMin);
    title = "下一节 · " + start + " " + next.name;
    body = (next.location ? next.location + " · " : "") + (diff >= 60 ? Math.floor(diff / 60) + " 小时 " + (diff % 60) + " 分钟后" : diff + " 分钟后");
  } else if (!courses.length) {
    title = "今天没有课";
    body = "打开知酷课程表查看本周安排";
  }

  await ensureChannel();
  await Notifications.scheduleNotificationAsync({
    content: {
      title,
      body,
      sound: false,
      sticky: true,
      autoDismiss: false,
      data: { kind: "next-class" },
    },
    trigger: null,
  });
  return true;
}
