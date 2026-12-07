//! All durations are integer milliseconds. The host supplies local civil-time anchors.
mod plan;
mod reminders;
use plan::Plan;
use reminders::Reminders;
use serde::{Deserialize, Serialize};
use serde_json::{json, Value};
const MIN: i64 = 60_000;
const DATE_LIMIT: i64 = 8_640_000_000_000_000;
#[derive(Deserialize)]
#[serde(rename_all = "camelCase")]
struct Calendar {
    now: i64,
    midnight: i64,
    date: String,
    clock_date: Option<String>,
    flex_start: i64,
    flex_end: i64,
    off_start: i64,
    next_off_start: i64,
    // Resolved in the host time zone, from two days ago through tomorrow.
    lunches: [[i64; 2]; 4],
}
impl Calendar {
    fn parse(v: &Value) -> Result<Self, String> {
        let c: Self = serde_json::from_value(v.clone()).map_err(|e| format!("calendar: {e}"))?;
        if [
            c.now,
            c.midnight,
            c.flex_start,
            c.flex_end,
            c.off_start,
            c.next_off_start,
        ]
        .iter()
        .chain(c.lunches.iter().flatten())
        .any(|&x| !(-DATE_LIMIT..=DATE_LIMIT).contains(&x))
        {
            return Err("timestamp outside Date range".into());
        }
        Ok(c)
    }
    fn lunch(&self) -> [i64; 2] {
        let [a, b] = self.lunches[1];
        if (a..b).contains(&self.now) {
            [a, b]
        } else {
            self.lunches[2]
        }
    }
    fn paid(&self, start: i64, stop: i64, p: &Plan) -> i64 {
        let span = (stop - start).max(0);
        let overlap: i64 = self
            .lunches
            .iter()
            .map(|&[a, b]| (stop.min(b) - start.max(a)).max(0))
            .sum();
        (span - overlap).clamp(0, p.paid_seconds * 1000)
    }
}
fn stamp(v: &Value) -> Option<i64> {
    v.as_i64()
        .or_else(|| v.as_str()?.parse().ok())
        .filter(|&n| n != 0 && (-DATE_LIMIT..=DATE_LIMIT).contains(&n))
}
fn current(p: &Plan, r: &Value, c: &Calendar) -> bool {
    let date = r["date"].as_str();
    if date == Some(&c.date) {
        return true;
    }
    let Some(start) = stamp(&r["clockInAt"]) else {
        return false;
    };
    if p.pay_mode == "piece"
        || date.is_none()
        || date != c.clock_date.as_deref()
        || start >= c.now
        || stamp(&r["clockOutAt"]).is_some_and(|end| end < c.midnight)
    {
        return false;
    }
    let end = start + p.duration_minutes * MIN;
    end >= c.midnight && c.now < end.max(c.flex_start)
}
#[derive(Clone, Copy, Serialize)]
#[serde(rename_all = "lowercase")]
enum Mode {
    Before,
    Ready,
    Late,
    Working,
    Lunch,
    Done,
}
#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
struct Snapshot<'a> {
    now: i64,
    plan: &'a Plan,
    mode: Mode,
    clock_in_at: Option<i64>,
    clock_out_at: Option<i64>,
    planned_clock_in: i64,
    off_at: i64,
    remain_ms: i64,
    worked_ms: i64,
    paid_ms: i64,
    paid_remain_ms: i64,
    earned: f64,
    progress: f64,
    lunch_remain_ms: i64,
    until_lunch_ms: i64,
    late: bool,
    early: bool,
    #[serde(skip_serializing_if = "Option::is_none")]
    pieces: Option<i64>,
}
fn snapshot<'a>(p: &'a Plan, r: &Value, c: &Calendar) -> Snapshot<'a> {
    let start = stamp(&r["clockInAt"])
        .filter(|_| c.clock_date.as_ref() == Some(&c.date) || current(p, r, c));
    let end = stamp(&r["clockOutAt"]).filter(|&e| start.map_or(true, |s| e >= s));
    let now = c.now;
    let [ls, le] = c.lunch();
    let mut s = Snapshot {
        now,
        plan: p,
        mode: Mode::Ready,
        clock_in_at: start,
        clock_out_at: end,
        planned_clock_in: now,
        off_at: start.unwrap_or(now) + p.duration_minutes * MIN,
        remain_ms: 0,
        worked_ms: 0,
        paid_ms: 0,
        paid_remain_ms: 0,
        earned: 0.,
        progress: 0.,
        lunch_remain_ms: 0,
        until_lunch_ms: (ls - now).max(0),
        late: false,
        early: false,
        pieces: None,
    };
    let piece = p.pay_mode == "piece";
    let begin = if piece {
        s.planned_clock_in = c.flex_start;
        s.off_at = if p.off_start <= p.flex_start {
            c.next_off_start
        } else {
            c.off_start
        };
        let count = r["pieces"].as_f64().unwrap_or(0.).max(0.).floor() as i64;
        s.pieces = Some(count);
        s.earned = count as f64 * p.piece_rate;
        c.flex_start
    } else if let Some(begin) = start {
        begin
    } else {
        if now < c.flex_start {
            s.mode = Mode::Before
        } else if now > c.flex_end {
            s.mode = Mode::Late;
            s.late = true;
        }
        s.remain_ms = (c.flex_start - now).max(0);
        return s;
    };
    let done = now >= s.off_at || (!piece && end.is_some_and(|t| now >= t));
    s.mode = if done {
        Mode::Done
    } else if piece && now < begin {
        Mode::Before
    } else if (ls..le).contains(&now) {
        Mode::Lunch
    } else {
        Mode::Working
    };
    let mut stop = now.min(s.off_at);
    if !piece {
        if done {
            s.early = end.is_some_and(|t| t < s.off_at);
            s.clock_out_at = Some(end.unwrap_or(s.off_at).min(s.off_at));
        }
        if let Some(t) = end.filter(|&t| t < s.off_at) {
            stop = t;
        }
    }
    s.worked_ms = (now.min(s.off_at) - begin).max(0);
    s.remain_ms = if done { 0 } else { (s.off_at - now).max(0) };
    s.lunch_remain_ms = (le - now).max(0);
    s.paid_ms = c.paid(begin, stop, p);
    let max_paid = p.paid_seconds * 1000;
    s.paid_remain_ms = max_paid - s.paid_ms;
    if max_paid > 0 {
        s.progress = s.paid_ms as f64 / max_paid as f64;
        if !piece {
            s.earned = p.daily_pay * s.paid_ms as f64 / max_paid as f64;
        }
    }
    if piece && done {
        s.progress = 1.;
    }
    s
}
pub struct Business {
    plan: Plan,
    reminders: Reminders,
    foreground: bool,
}
impl Default for Business {
    fn default() -> Self {
        Self {
            plan: Plan::from_config(&Value::Null),
            reminders: Reminders::default(),
            foreground: true,
        }
    }
}
impl Business {
    pub fn dispatch(&mut self, op: &str, args: &Value) -> Result<Value, String> {
        match op {
            "business.configure" => {
                self.plan = Plan::from_config(args);
                Ok(json!(&self.plan))
            }
            "business.plan" => Ok(json!(&self.plan)),
            "business.makeupPay" => Ok(json!(self
                .plan
                .makeup_pay(args["hours"].as_f64().unwrap_or(0.)))),
            "business.offAt" => args["start"]
                .as_i64()
                .filter(|s| (-DATE_LIMIT..=DATE_LIMIT).contains(s))
                .map(|s| json!(s + self.plan.duration_minutes * MIN))
                .ok_or_else(|| "invalid start".into()),
            "business.foreground" => {
                self.foreground = args["visible"]
                    .as_bool()
                    .ok_or("expected visible boolean")?;
                Ok(json!(self.foreground))
            }
            "business.current" | "business.state" => {
                let c = Calendar::parse(&args["calendar"])?;
                if op == "business.current" {
                    Ok(json!(current(&self.plan, &args["record"], &c)))
                } else {
                    let mut v = json!(snapshot(&self.plan, &args["record"], &c));
                    v["foreground"] = json!(self.foreground);
                    v["currentShift"] = json!(current(&self.plan, &args["record"], &c));
                    Ok(v)
                }
            }
            "business.reminders" => self.reminders.dispatch(args),
            _ => Err(format!("unknown business operation: {op}")),
        }
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    const DAY: i64 = 86_400_000;
    fn calendar(now: i64) -> Calendar {
        let noon = DAY + 720 * MIN;
        Calendar {
            now: DAY + now * MIN,
            midnight: DAY,
            date: "2026-10-02".into(),
            clock_date: Some("2026-10-02".into()),
            flex_start: DAY + 540 * MIN,
            flex_end: DAY + 600 * MIN,
            off_start: DAY + 1080 * MIN,
            next_off_start: 2 * DAY + 1080 * MIN,
            lunches: [-2, -1, 0, 1].map(|d| [noon + d * DAY, noon + d * DAY + 90 * MIN]),
        }
    }
    #[test]
    fn shift_boundaries_and_early_out() {
        let p = Plan::from_config(&Value::Null);
        let rec = json!({"date":"2026-10-02","clockInAt":DAY+540*MIN});
        for (minute, mode, paid) in [
            (540, "working", 0),
            (720, "lunch", 180),
            (810, "working", 180),
            (1080, "done", 450),
        ] {
            let c = calendar(minute);
            let v = json!(snapshot(&p, &rec, &c));
            assert_eq!(v["mode"], mode);
            assert_eq!(v["paidMs"], paid * MIN);
        }
        let rec = json!({"date":"2026-10-02","clockInAt":DAY+540*MIN,"clockOutAt":DAY+600*MIN});
        let v = json!(snapshot(&p, &rec, &calendar(601)));
        assert_eq!(v["early"], true);
        assert_eq!(v["paidMs"], 60 * MIN);
    }
    #[test]
    fn overnight_shift_survives_midnight_and_expires_at_next_start() {
        let p = Plan::from_config(&json!({"flexStart":"22:00","offStart":"06:00"}));
        let rec = json!({"date":"2026-10-01","clockInAt":22*60*MIN});
        let mut c = calendar(90);
        c.clock_date = Some("2026-10-01".into());
        c.flex_start = DAY + 22 * 60 * MIN;
        assert!(current(&p, &rec, &c));
        assert_eq!(snapshot(&p, &rec, &c).paid_ms, 210 * MIN);
        c.now = c.flex_start;
        assert!(!current(&p, &rec, &c));
    }
    #[test]
    fn lifecycle_and_malformed_dates() {
        let mut b = Business::default();
        assert_eq!(
            b.dispatch("business.foreground", &json!({"visible":false})),
            Ok(json!(false))
        );
        assert!(!b.foreground);
        assert!(b.dispatch("business.state", &Value::Null).is_err());
    }
}
