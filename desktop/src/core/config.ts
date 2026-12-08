export interface Config {
  flexibleEnabled: boolean;
  flexStart: string;
  flexEnd: string;
  offStart: string;
  offEnd: string;
  lunchEnabled: boolean;
  lunchStart: string;
  lunchEnd: string;
  payMode: 'day' | 'month';
  dayRate: number;
  monthlySalary: number;
  workDaysPerMonth: number;
  theme: 'system' | 'light' | 'dark';
  privacy: boolean;
  overtimeMultiplier: number;
}

export const DEFAULT_CONFIG: Config = Object.freeze({
  flexibleEnabled: true, flexStart: '09:00', flexEnd: '10:00', offStart: '18:00', offEnd: '19:00',
  lunchEnabled: true, lunchStart: '12:00', lunchEnd: '13:30',
  payMode: 'day', dayRate: 551.72, monthlySalary: 10000, workDaysPerMonth: 21.75,
  theme: 'system', privacy: false, overtimeMultiplier: 1.5,
});

const times = ['flexStart', 'flexEnd', 'offStart', 'offEnd', 'lunchStart', 'lunchEnd'] as const;
const timeLabels = ['上班时间', '上班窗口结束', '下班时间', '下班窗口结束', '午休开始', '午休结束'];
const dayMinutes = 1440;

function isRecord(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}
function clockTime(value: unknown): string | null {
  if (typeof value !== 'string') return null;
  const match = /^(\d{1,2}):([0-5]\d)$/.exec(value.trim());
  return match && Number(match[1]) < 24 ? `${match[1].padStart(2, '0')}:${match[2]}` : null;
}
function minutes(time: string): number {
  return Number(time.slice(0, 2)) * 60 + Number(time.slice(3));
}
function windowWidth(start: string, end: string): number {
  return (minutes(end) - minutes(start) + dayMinutes) % dayMinutes;
}
function endAfter(start: string, width: number): string {
  const end = (minutes(start) + width) % dayMinutes;
  return [Math.floor(end / 60), end % 60].map(n => String(n).padStart(2, '0')).join(':');
}
function paidMinutes(config: Config): number {
  const start = minutes(config.flexStart);
  const duration = (minutes(config.offStart) - start + dayMinutes) % dayMinutes;
  if (!config.lunchEnabled) return duration;
  const lunch = minutes(config.lunchStart);
  const breakDuration = (minutes(config.lunchEnd) - lunch + dayMinutes) % dayMinutes;
  let overlap = 0;
  for (const delta of [-dayMinutes, 0, dayMinutes]) {
    const from = lunch + delta;
    overlap += Math.max(0, Math.min(start + duration, from + breakDuration) - Math.max(start, from));
  }
  return duration - overlap;
}
function numeric(value: unknown, min: number, max: number): number | null {
  const n = typeof value === 'number' ? value : typeof value === 'string' && value.trim() ? Number(value) : NaN;
  return Number.isFinite(n) && n >= min && n <= max ? n : null;
}

export function parseOvertimeMultiplier(value: unknown): number | null {
  if (typeof value === 'string' && !/^\d+(?:\.\d+)?$/.test(value.trim())) return null;
  return numeric(value, 1, 3);
}

function payFields(raw: Record<string, unknown>) {
  const legacyMode = raw.salaryMode;
  const monthly = legacyMode === 'monthly' || legacyMode === 'month';
  const mode = raw.payMode ?? (monthly ? 'month' : 'day');
  const salary = numeric(raw.salary, 0.01, 100_000_000);
  const legacyDay = legacyMode === 'hourly' && salary !== null ? salary * 7.5 : salary;
  return {
    mode,
    dayRate: raw.dayRate ?? (!monthly ? legacyDay : undefined),
    monthlySalary: raw.monthlySalary ?? (monthly ? salary : undefined),
  };
}

export function normalizeConfig(raw: unknown): Config {
  const source = isRecord(raw) ? raw : {};
  const result = { ...DEFAULT_CONFIG };
  for (const field of times) result[field] = clockTime(source[field]) ?? result[field];
  result.flexibleEnabled = source.flexibleEnabled !== false;
  result.lunchEnabled = source.lunchEnabled !== false;
  // Older desktop settings stored only shift starts. Anchor the missing ends to
  // those starts rather than absolute defaults, preserving custom overnight shifts.
  const width = source.flexEnd !== undefined ? windowWidth(result.flexStart, result.flexEnd)
    : source.offEnd !== undefined ? windowWidth(result.offStart, result.offEnd) : 60;
  if (source.flexEnd === undefined) result.flexEnd = endAfter(result.flexStart, width);
  if (source.offEnd === undefined) result.offEnd = endAfter(result.offStart, width);
  const pay = payFields(source);
  result.payMode = pay.mode === 'month' ? 'month' : 'day';
  result.dayRate = numeric(pay.dayRate, 0.01, 100_000_000) ?? result.dayRate;
  result.monthlySalary = numeric(pay.monthlySalary, 0.01, 100_000_000) ?? result.monthlySalary;
  result.workDaysPerMonth = numeric(source.workDaysPerMonth, 1, 31) ?? result.workDaysPerMonth;
  result.theme = source.theme === 'light' || source.theme === 'dark' ? source.theme : 'system';
  result.privacy = source.privacy === true;
  result.overtimeMultiplier = parseOvertimeMultiplier(source.overtimeMultiplier) ?? DEFAULT_CONFIG.overtimeMultiplier;
  return result;
}

export function validateConfig(raw: unknown): string[] {
  if (!isRecord(raw)) return ['设置格式有误'];
  const errors: string[] = [];
  const config = normalizeConfig(raw);
  times.forEach((field, i) => {
    if ((field === 'flexEnd' || field === 'offEnd') && (!config.flexibleEnabled || raw[field] === undefined)) return;
    if ((field === 'lunchStart' || field === 'lunchEnd') && !config.lunchEnabled) return;
    if (clockTime(raw[field]) === null) errors.push(`${timeLabels[i]}须为 00:00 至 23:59 的时间`);
  });
  if (!errors.length) {
    if (config.flexibleEnabled && windowWidth(config.flexStart, config.flexEnd) !== windowWidth(config.offStart, config.offEnd)) {
      errors.push('弹性上下班窗口的宽度须一致');
    }
    if (paidMinutes(config) <= 0) errors.push('工作时段没有有效计薪时长');
  }
  const pay = payFields(raw);
  if (pay.mode !== 'day' && pay.mode !== 'month') errors.push('请选择日薪或月薪');
  if (pay.mode === 'day' && numeric(pay.dayRate, 0.01, 100_000_000) === null) errors.push('日薪须为 0.01 至 100000000 元');
  if (pay.mode === 'month') {
    if (numeric(pay.monthlySalary, 0.01, 100_000_000) === null) errors.push('月薪须为 0.01 至 100000000 元');
    if (numeric(raw.workDaysPerMonth, 1, 31) === null) errors.push('每月计薪天数须为 1 至 31 天');
  }
  if (raw.theme !== undefined && !['system','light','dark'].includes(String(raw.theme))) errors.push('请选择有效的主题');
  if (raw.privacy !== undefined && typeof raw.privacy !== 'boolean') errors.push('请选择有效的隐私模式');
  if (raw.overtimeMultiplier !== undefined && parseOvertimeMultiplier(raw.overtimeMultiplier) === null) errors.push('加班倍率须为 1 至 3 之间的数字');
  return errors;
}

export function formatMoney(amount: number, privacy = false, mini = false): string {
  if (privacy) return mini ? '¥ ***.**' : '¥ ***.***';
  return `¥ ${(Number.isFinite(amount) ? amount : 0).toFixed(mini ? 2 : 3)}`;
}

export function formatClock(ms: number): string {
  const sec = Number.isFinite(ms) ? Math.max(0, Math.ceil(ms / 1000)) : 0;
  return [Math.floor(sec / 3600), Math.floor(sec / 60) % 60, sec % 60]
    .map(value => String(value).padStart(2, '0')).join(':');
}
