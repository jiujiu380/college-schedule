export type OcrWord = { WordText?: string; Left?: number; Top?: number; Width?: number; Height?: number };
export type OcrLine = { LineText?: string; Words?: OcrWord[]; MinTop?: number; MaxHeight?: number };

export type OcrCourse = {
  name: string;
  weekday: number;
  startPeriod: number;
  endPeriod: number;
  location?: string;
};

const DAY_MAP: Record<string, number> = { 一: 1, 二: 2, 三: 3, 四: 4, 五: 5, 六: 6, 日: 7, 天: 7 };

function center(line: OcrLine): { x: number; y: number } {
  const words = line.Words ?? [];
  if (words.length) {
    const left = Math.min(...words.map((w) => w.Left ?? 0));
    const right = Math.max(...words.map((w) => (w.Left ?? 0) + (w.Width ?? 0)));
    return { x: (left + right) / 2, y: (line.MinTop ?? words[0]?.Top ?? 0) + (line.MaxHeight ?? 0) / 2 };
  }
  return { x: 0, y: line.MinTop ?? 0 };
}

export function parseOcrTimetable(lines: OcrLine[], totalWeeks = 16): OcrCourse[] {
  const usable = lines.filter((l) => (l.LineText ?? "").trim());
  const dayLines = usable
    .map((l) => {
      const text = (l.LineText ?? "").replace(/\s/g, "");
      const m = text.match(/周?([一二三四五六日天])/);
      if (!m) return null;
      return { day: DAY_MAP[m[1]], ...center(l) };
    })
    .filter((v): v is { day: number; x: number; y: number } => Boolean(v));

  const days: { day: number; x: number }[] = [];
  for (const d of dayLines.sort((a, b) => a.y - b.y)) {
    if (!days.some((x) => x.day === d.day)) days.push({ day: d.day, x: d.x });
  }
  if (days.length < 2) return [];
  days.sort((a, b) => a.x - b.x);

  const periodLines = usable
    .map((l) => {
      const text = (l.LineText ?? "").replace(/\s/g, "");
      const m = text.match(/第?(\d{1,2})节/);
      if (!m) return null;
      const p = Number(m[1]);
      if (p < 1 || p > 14) return null;
      return { period: p, ...center(l) };
    })
    .filter((v): v is { period: number; x: number; y: number } => Boolean(v));

  const periods: { period: number; y: number }[] = [];
  for (const p of periodLines.sort((a, b) => a.y - b.y)) {
    if (!periods.some((x) => x.period === p.period)) periods.push({ period: p.period, y: p.y });
  }
  if (periods.length < 2) return [];
  periods.sort((a, b) => a.y - b.y);

  const headerY = Math.min(...dayLines.map((d) => d.y));
  const firstPeriodY = periods[0].y;
  const lastPeriodY = periods[periods.length - 1].y;
  const leftBound = days[0].x - 100;
  const rightBound = days[days.length - 1].x + 100;
  const groups = new Map<string, { day: number; period: number; texts: string[] }>();

  for (const line of usable) {
    const text = (line.LineText ?? "").replace(/\s+/g, " ").trim();
    if (!text || text.length < 2 || text.length > 24) continue;
    if (/周[一二三四五六日天]|星期[一二三四五六日天]/.test(text) && text.length <= 4) continue;
    if (/^第?\d{1,2}节/.test(text)) continue;
    if (/^\d{1,2}:\d{2}/.test(text) || /^\d+$/.test(text) || /^[\d\s:.,/\-]+$/.test(text)) continue;
    if (/节次|课程表|星期|周次|教师|教室|时间|上午|下午|导出|滑动|查看|完整|高清版|日历|加入系统|文件|共\s*\d+\s*节/.test(text)) continue;
    const c = center(line);
    if (c.y <= headerY - 4 || c.y < firstPeriodY - 10 || c.y > lastPeriodY + 70) continue;
    if (c.x < leftBound || c.x > rightBound) continue;
    const day = days.reduce((best, d) => (Math.abs(d.x - c.x) < Math.abs(best.x - c.x) ? d : best), days[0]);
    if (Math.abs(day.x - c.x) > 150) continue;
    const period = periods.reduce((best, p) => (Math.abs(p.y - c.y) < Math.abs(best.y - c.y) ? p : best), periods[0]);
    const key = day.day + "-" + period.period;
    const g = groups.get(key) ?? { day: day.day, period: period.period, texts: [] };
    g.texts.push(text);
    groups.set(key, g);
  }

  const courses: OcrCourse[] = [];
  for (const g of groups.values()) {
    const name = g.texts[0];
    if (!name || name.length > 30) continue;
    if (/^\d+$/.test(name)) continue;
    const location = g.texts.slice(1).find((t) => /楼|室|馆|场|A\d|B\d/.test(t));
    courses.push({ name, weekday: g.day, startPeriod: g.period, endPeriod: g.period, location });
  }
  return courses.slice(0, 40);
}