import AsyncStorage from "@react-native-async-storage/async-storage";

const KEY = "college.wallpaper.v1";

export type WallpaperId = "none" | "dawn" | "aurora" | "night" | "lime" | "paper";

export const WALLPAPERS: { id: WallpaperId; name: string; desc: string }[] = [
  { id: "none", name: "无壁纸", desc: "保持当前纯色背景" },
  { id: "dawn", name: "晨雾", desc: "暖橙与雾紫的清晨" },
  { id: "aurora", name: "极光", desc: "青蓝紫的柔和极光" },
  { id: "night", name: "星夜", desc: "深蓝夜空与微光" },
  { id: "lime", name: "青柠", desc: "清爽的绿与浅青" },
  { id: "paper", name: "纸张", desc: "米白纸感，适合长时间看" },
];

let current: WallpaperId = "none";
const listeners = new Set<(id: WallpaperId) => void>();

export async function initWallpaper(): Promise<WallpaperId> {
  try {
    const raw = await AsyncStorage.getItem(KEY);
    const id = WALLPAPERS.some((w) => w.id === raw) ? (raw as WallpaperId) : "none";
    current = id;
    listeners.forEach((fn) => fn(id));
    return id;
  } catch {
    return "none";
  }
}

export function getWallpaper(): WallpaperId {
  return current;
}

export async function setWallpaper(id: WallpaperId): Promise<void> {
  current = id;
  listeners.forEach((fn) => fn(id));
  await AsyncStorage.setItem(KEY, id);
}

export function subscribeWallpaper(fn: (id: WallpaperId) => void): () => void {
  listeners.add(fn);
  return () => listeners.delete(fn);
}
