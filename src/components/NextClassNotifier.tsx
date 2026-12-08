import { useEffect } from "react";
import { AppState } from "react-native";
import { useSchedule } from "../lib/schedule-store";
import { isNextClassNotifyEnabled, refreshNextClassNotification } from "../lib/next-class";

export function NextClassNotifier() {
  const { activeTable } = useSchedule();

  useEffect(() => {
    let timer: ReturnType<typeof setTimeout> | null = null;
    const run = () => {
      if (timer) clearTimeout(timer);
      timer = setTimeout(() => {
        void isNextClassNotifyEnabled().then((on) => {
          if (on) void refreshNextClassNotification(activeTable);
        });
      }, 600);
    };
    run();
    const sub = AppState.addEventListener("change", (state) => {
      if (state === "active") run();
    });
    return () => {
      if (timer) clearTimeout(timer);
      sub.remove();
    };
  }, [activeTable]);

  return null;
}