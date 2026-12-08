export * from './config';
import { normalizeConfig, parseOvertimeMultiplier, formatMoney, formatClock, type Config } from './config';

export interface OvertimePeriod { start: number; end: number | null; multiplier: number }
export interface Session {
  shiftKey: string;
  clockInAt: number | null;
  clockOutAt: number | null;
  overtime: OvertimePeriod[];
}
export type Phase = 'before' | 'working' | 'lunch' | 'soon' | 'done' | 'overtime';
export type Instant = Date | number;
const labels: Record<Phase,string> = {before:'等待上班',working:'正在入账中',lunch:'午休回血中 · 薪资照常到账',soon:'即将解放',done:'今日达成',overtime:'加班入账中'};
const minute = (time:string) => { const [h,m]=time.split(':').map(Number); return h*60+m; };
function civil(day: Date, offset: number, minutes: number): number {
  return +new Date(day.getFullYear(),day.getMonth(),day.getDate()+offset,0,minutes);
}
export function dateKey(at: Instant): string {
  const d = new Date(+at);
  return [String(d.getFullYear()).padStart(4,'0'),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-');
}
function dayFor(key:string): Date | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(key)) return null;
  const [y,m,d]=key.split('-').map(Number), day=new Date(y,m-1,d,12);
  return dateKey(day)===key ? day : null;
}
function timing(c:Config, day:Date) {
  const start=minute(c.flexStart), end=minute(c.offStart);
  const startMs=civil(day,0,start), endMs=civil(day,Number(end<start),end);
  return {startMs,endMs:Math.max(startMs,endMs)};
}
function scheduleDay(c:Config, t:number):Date {
  const now=new Date(t);
  if (minute(c.offStart)<minute(c.flexStart) && t<civil(now,0,minute(c.flexStart))) return new Date(civil(now,-1,720));
  return now;
}
function pauses(c:Config, day:Date):[number,number][] {
  const a=minute(c.lunchStart), b=minute(c.lunchEnd);
  if(!c.lunchEnabled || a===b) return [];
  return [-1,0,1,2].map(k=>[civil(day,k,a),civil(day,k+Number(b<a),b)]);
}
function payable(a:number,b:number,breaks:[number,number][]):number {
  const rest=breaks.reduce((sum,[x,y])=>sum+Math.max(0,Math.min(b,y)-Math.max(x,a)),0);
  return Math.max(0,b-a-rest);
}
export function normalizeSession(raw:unknown):Session|null {
  if (!raw || typeof raw!=='object') return null;
  const r=raw as Partial<Session>;
  const stamp=(x:unknown):x is number=>typeof x==='number' && Number.isSafeInteger(x) && Math.abs(x)<8.64e15;
  if(typeof r.shiftKey!=='string' || !dayFor(r.shiftKey)) return null;
  const overtime:OvertimePeriod[]=[];
  if(Array.isArray(r.overtime)) for(const entry of r.overtime) {
    if(!entry || !stamp(entry.start) || (entry.end!==null && (!stamp(entry.end) || entry.end<entry.start))) continue;
    const last=overtime[overtime.length-1];
    if(last && (last.end===null || entry.start<last.end)) continue;
    const multiplier=parseOvertimeMultiplier(entry.multiplier);
    if(multiplier!==null) overtime.push({start:entry.start,end:entry.end,multiplier});
  }
  return {shiftKey:r.shiftKey,clockInAt:stamp(r.clockInAt)?r.clockInAt:null,clockOutAt:stamp(r.clockOutAt)?r.clockOutAt:null,overtime};
}
export function snapshot(config:Config, now:Instant, stored?:Session|null) {
  const c=normalizeConfig(config), t=+now;
  if (!Number.isFinite(+new Date(t))) throw new RangeError('时间无效');
  let day=scheduleDay(c,t), s=normalizeSession(stored);
  // Outside the previous night shift, show today's upcoming punch window.
  if(c.flexibleEnabled && !s && t>=timing(c,day).endMs) day=new Date(t);
  if(s && dateKey(day)!==s.shiftKey) {
    const original=dayFor(s.shiftKey)!;
    const prev=timing(c,original);
    const next=civil(original,1,minute(c.flexStart));
    // A completed or active overnight punch stays with its starting day until next shift.
    const actualEnd=(s.clockInAt??prev.startMs)+(prev.endMs-prev.startMs);
    const overlapsMidnight=s.clockInAt!==null && actualEnd>=civil(original,1,0);
    if(t>=(s.clockInAt??prev.startMs) && t<Math.max(next,actualEnd) && (overlapsMidnight || s.overtime.length)) day=original;
    else s=null;
  }
  if(c.flexibleEnabled && !s && t>=timing(c,day).endMs) day=new Date(t);
  const plan=timing(c,day);
  const awaitingClockIn=c.flexibleEnabled && s?.clockInAt==null;
  const startMs=s?.clockInAt ?? (awaitingClockIn?Math.max(plan.startMs,t):plan.startMs);
  const windowEnd=civil(day,Number(minute(c.flexEnd)<minute(c.flexStart)),minute(c.flexEnd));
  const clockInWindow:'before'|'inside'|'after'=t<plan.startMs?'before':t<=windowEnd?'inside':'after';
  const endMs=startMs+plan.endMs-plan.startMs;
  const breaks=pauses(c,new Date(startMs));
  const stop=Math.min(t,endMs,s?.clockOutAt??Infinity);
  const paidTotalMs=payable(startMs,endMs,breaks), paidMs=awaitingClockIn?0:payable(startMs,stop,breaks);
  const dailyPay=c.payMode==='month'?c.monthlySalary/c.workDaysPerMonth:c.dayRate;
  const progress=paidTotalMs>0 ? Math.min(1,paidMs/paidTotalMs) : 0;
  let overtimeMs=0, overtimePay=0, active=false;
  for(const item of awaitingClockIn?[]:(s?.overtime??[])) {
    const ms=Math.max(0,Math.min(t,item.end??t)-Math.max(endMs,item.start));
    overtimeMs+=ms;
    if(paidTotalMs>0) overtimePay+=dailyPay*ms/paidTotalMs*item.multiplier;
    if(item.end===null && t>=item.start) active=true;
  }
  const early=(s?.clockOutAt??Infinity)<=t;
  const remainingMs=Math.max(0,(t<startMs?startMs:endMs)-t);
  let phase:Phase='working';
  if(awaitingClockIn || t<startMs) phase='before';
  else if(active && t>=endMs) phase='overtime';
  else if(early || t>=endMs) phase='done';
  else if(breaks.some(([x,y])=>x<=t&&t<y)) phase='lunch';
  else if(remainingMs<=5*60_000) phase='soon';
  const lunchEnd=phase==='lunch' ? breaks.find(([x,y])=>x<=t && t<y)?.[1] : undefined;
  const lunchRemainingMs=lunchEnd===undefined?0:Math.max(0,Math.min(lunchEnd,endMs)-t);
  return {phase,label:awaitingClockIn?'等待打卡':labels[phase],awaitingClockIn,canClockIn:awaitingClockIn,clockInWindow,lunchRemainingMs,canClockOut:s?.clockInAt!=null && s.clockOutAt===null,expectedOffAt:endMs,shiftKey:dateKey(day),startMs,endMs,earned:dailyPay*progress+overtimePay,progress,remainingMs:awaitingClockIn?Math.max(0,plan.startMs-t):early?0:remainingMs,dailyPay,paidMs,paidTotalMs,overtimeMs};
}
export type Snapshot = ReturnType<typeof snapshot>;
export type PresentationPhase = 'working' | 'lunch' | 'sprint' | 'offwork' | 'overtime';
/** Render once per clock tick, then distribute this privacy-filtered object to all views. */
export function presentationSnapshot(config:Config, now:Instant, session?:Session|null, privacy=config.privacy) {
  const raw=snapshot(config,now,session);
  const beforeShift=raw.phase==='before';
  let phase:PresentationPhase;
  if(beforeShift || raw.phase==='done') phase='offwork';
  else if(raw.phase==='lunch' || raw.phase==='overtime') phase=raw.phase;
  else phase=raw.remainingMs<=30*60_000 ? 'sprint' : 'working';
  return {
    phase, label:phase==='sprint' ? '即将解放' : raw.label, beforeShift,
    awaitingClockIn:raw.awaitingClockIn, canClockIn:raw.canClockIn, canClockOut:raw.canClockOut, clockInWindow:raw.clockInWindow,
    expectedOffAt:raw.endMs, lunchRemainingMs:raw.lunchRemainingMs, lunchClock:formatClock(raw.lunchRemainingMs),
    earnedAmount:formatMoney(raw.earned,privacy).slice(2),
    miniEarnedAmount:formatMoney(raw.earned,privacy,true).slice(2),
    countdown:formatClock(raw.remainingMs), overtimeClock:formatClock(raw.overtimeMs),
    progress:Math.round(100*raw.progress),
    canStartOvertime:raw.phase==='done' && +now>=raw.endMs
  };
}
export type PresentationSnapshot=ReturnType<typeof presentationSnapshot>;
/** Adapter for the original mobile config/today JSON. The caller owns storage and clock selection. */
export function mobileSnapshot(rawConfig:unknown, rawRecord:unknown, now:Instant):Snapshot {
  const config=normalizeConfig(rawConfig);
  const row=rawRecord && typeof rawRecord==='object' ? rawRecord as Record<string,unknown> : {};
  const session=normalizeSession({shiftKey:row.date,clockInAt:row.clockInAt,clockOutAt:row.clockOutAt,overtime:[]});
  return snapshot(config,now,session);
}
function empty(shiftKey:string):Session {return {shiftKey,clockInAt:null,clockOutAt:null,overtime:[]};}
export function clockIn(config:Config,now:Instant,stored?:Session|null):Session {
  const existing=normalizeSession(stored), checked=snapshot(config,now,existing);
  if(existing && existing.clockInAt!==null && checked.shiftKey===existing.shiftKey && checked.startMs===existing.clockInAt) return existing;
  // A manual punch outside the previous overnight shift starts today's shift.
  const s=snapshot(config,now); const key=s.phase==='done'?dateKey(now):s.shiftKey;
  return {...empty(key),clockInAt:+now};
}
export function clockOut(config:Config,now:Instant,stored?:Session|null):Session {
  const s=snapshot(config,now,stored), existing=normalizeSession(stored);
  const session=existing?.shiftKey===s.shiftKey?existing:empty(s.shiftKey);
  if(s.awaitingClockIn) return session;
  return {...session,clockOutAt:session.clockOutAt??Math.max(s.startMs,+now),overtime:session.overtime.map(p=>p.end===null?{...p,end:Math.max(p.start,+now)}:p)};
}
export function startOvertime(config:Config,now:Instant,stored?:Session|null):Session {
  const s=snapshot(config,now,stored), existing=normalizeSession(stored);
  const session=existing?.shiftKey===s.shiftKey?existing:empty(s.shiftKey);
  if(s.awaitingClockIn || +now<s.endMs || session.overtime.some(p=>p.end===null)) return session;
  const multiplier=parseOvertimeMultiplier(config.overtimeMultiplier);
  if(multiplier===null) throw new RangeError('加班倍率须为 1 至 3 之间的数字');
  return {...session,overtime:[...session.overtime,{start:+now,end:null,multiplier}]};
}
export function stopOvertime(config:Config,now:Instant,stored?:Session|null):Session {
  const s=snapshot(config,now,stored), existing=normalizeSession(stored);
  const session=existing?.shiftKey===s.shiftKey?existing:empty(s.shiftKey);
  return {...session,overtime:session.overtime.map(p=>p.end===null?{...p,end:Math.max(+now,p.start)}:p)};
}
