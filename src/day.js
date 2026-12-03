// The learner's "study day": whole days since 1970-01-01 in local time, a day running from 04:00 to
// 03:59 the next morning, so studying past midnight still counts for the evening before.
const ROLLOVER_H = 4;

export function studyDay(date = new Date()) {
  const d = new Date(date.getTime() - ROLLOVER_H * 3600e3);
  return Math.round(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 864e5);
}
