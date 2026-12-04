// Pure scheduling parts of the reminder worker: which subscriptions are due now, and what to say.

// The local hour (0-23) and study day (whole days since 1970 in local time, a day running 04:00-03:59,
// as `studyDay` in the app) of a time zone at `nowMs`, or null for an unknown zone.
export function localParts(tz, nowMs) {
  try {
    const parts = new Intl.DateTimeFormat('en-US', {
      timeZone: tz,
      hourCycle: 'h23',
      year: 'numeric',
      month: 'numeric',
      day: 'numeric',
      hour: 'numeric',
      minute: 'numeric',
    }).formatToParts(new Date(nowMs));
    const v = Object.fromEntries(parts.filter((p) => p.type !== 'literal').map((p) => [p.type, Number(p.value)]));
    const local = Date.UTC(v.year, v.month - 1, v.day, v.hour, v.minute);
    return { hour: v.hour, day: Math.floor((local - 4 * 3600e3) / 864e5) };
  } catch {
    return null;
  }
}

// A subscription is due in its chosen local hour, once per study day.
export function isDue(sub, nowMs) {
  const p = localParts(sub.tz, nowMs);
  return !!p && p.hour === sub.hour && sub.last_sent !== p.day;
}

// The notification: streak and XP left to the goal, or the thirsty tree when there is no streak.
export function reminderText({ streak, left }) {
  const rest = `còn ${left} XP nữa là đạt mục tiêu`;
  return {
    title: 'Đến giờ học HSK4',
    body: streak > 0 ? `🔥 Chuỗi ${streak} ngày đang chờ bạn · ${rest}` : `🌳 Cây của bạn khát nước rồi · ${rest}`,
    url: '/dashboard',
  };
}
