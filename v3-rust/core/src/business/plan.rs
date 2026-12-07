use serde::Serialize;
use serde_json::Value;

#[derive(Clone, Debug, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct Plan {
    pub(super) flex_start: i64,
    pub(super) flex_end: i64,
    pub(super) off_start: i64,
    pub(super) off_end: i64,
    pub(super) lunch_start: i64,
    pub(super) lunch_end: i64,
    pub(super) duration_minutes: i64,
    pub(super) lunch_minutes: i64,
    pub(super) paid_minutes: i64,
    pub(super) paid_hours: f64,
    pub(super) pay_mode: String,
    pub(super) piece_rate: f64,
    pub(super) work_days_per_month: f64,
    pub(super) daily_pay: f64,
    pub(super) monthly_pay: f64,
    pub(super) annual_pay: f64,
    pub(super) per_second: f64,
    pub(super) per_minute: f64,
    pub(super) per_hour: f64,
    pub(super) paid_seconds: i64,
}

fn parse_time(value: &Value) -> Option<i64> {
    let (hours, minutes) = value.as_str()?.trim().split_once(':')?;
    if !(1..=2).contains(&hours.len())
        || minutes.len() != 2
        || !hours
            .bytes()
            .chain(minutes.bytes())
            .all(|c| c.is_ascii_digit())
    {
        return None;
    }
    let hours: i64 = hours.parse().ok()?;
    let minutes: i64 = minutes.parse().ok()?;
    (hours < 24 && minutes < 60).then_some(hours * 60 + minutes)
}

impl Plan {
    pub fn from_config(cfg: &Value) -> Self {
        let time = |key: &str, default| parse_time(&cfg[key]).unwrap_or(default);
        let number = |key: &str, default| {
            cfg.get(key)
                .and_then(|v| v.as_f64().or_else(|| v.as_str()?.trim().parse().ok()))
                .filter(|n| n.is_finite())
                .unwrap_or(default)
        };
        let flex_start = time("flexStart", 540);
        let flex_end = time("flexEnd", 600);
        let off_start = time("offStart", 1080);
        let off_end = time("offEnd", 1140);
        let lunch_start = time("lunchStart", 720);
        let lunch_end = time("lunchEnd", 810);
        let duration_minutes = (off_start - flex_start).rem_euclid(1440);
        let lunch_minutes = (lunch_end - lunch_start).rem_euclid(1440);
        // An overnight lunch or shift can intersect lunch on an adjacent day.
        let lunch_overlap: i64 = [-1440, 0, 1440]
            .iter()
            .map(|offset| {
                let start = lunch_start + offset;
                ((flex_start + duration_minutes).min(start + lunch_minutes) - flex_start.max(start))
                    .max(0)
            })
            .sum();
        let paid_minutes = (duration_minutes - lunch_overlap).max(0);
        let paid_seconds = paid_minutes * 60;
        let paid_hours = paid_minutes as f64 / 60.0;
        let pay_mode = match cfg["payMode"].as_str() {
            Some(mode @ ("month" | "year" | "hour" | "piece")) => mode,
            _ => "day",
        };
        let work_days_per_month = match number("workDaysPerMonth", 21.75) {
            0.0 => 21.75,
            days => days,
        };
        let piece_rate = number("pieceRate", 10.0);
        let daily_pay = match pay_mode {
            "month" => number("monthlySalary", 10000.0) / work_days_per_month,
            "year" => number("annualSalary", 120000.0) / (work_days_per_month * 12.0),
            "hour" => number("hourlyRate", 60.0) * paid_hours,
            "piece" => piece_rate,
            _ => number("dayRate", 551.72),
        };
        let monthly_pay = daily_pay * work_days_per_month;
        let per_second = if pay_mode == "piece" || paid_seconds == 0 {
            0.0
        } else {
            daily_pay / paid_seconds as f64
        };
        Self {
            flex_start,
            flex_end,
            off_start,
            off_end,
            lunch_start,
            lunch_end,
            duration_minutes,
            lunch_minutes,
            paid_minutes,
            paid_hours,
            paid_seconds,
            pay_mode: pay_mode.to_owned(),
            piece_rate,
            work_days_per_month,
            daily_pay,
            monthly_pay,
            annual_pay: monthly_pay * 12.0,
            per_second,
            per_minute: per_second * 60.0,
            per_hour: per_second * 3600.0,
        }
    }

    pub fn makeup_pay(&self, hours: f64) -> Option<f64> {
        if self.pay_mode == "piece" {
            return None;
        }
        if !hours.is_finite() || hours <= 0.0 {
            return Some(0.0);
        }
        let amount = if self.paid_hours > 0.0 {
            self.daily_pay * hours / self.paid_hours
        } else {
            self.daily_pay
        };
        Some((amount * 100.0).round() / 100.0)
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use serde_json::json;

    #[test]
    fn default_plan_uses_camel_case_and_standard_paid_hours() {
        let p = Plan::from_config(&json!({"flexStart": "24:00", "payMode": "unknown"}));
        let value = serde_json::to_value(&p).unwrap();
        assert_eq!(value["payMode"], "day");
        assert_eq!(value["flexStart"], 540);
        assert_eq!(value["paidSeconds"], 27000);
        assert_eq!(p.paid_hours, 7.5);
        assert_eq!(p.makeup_pay(3.75), Some(275.86));
        assert_eq!(p.makeup_pay(1.0), Some(73.56));
    }

    #[test]
    fn shift_intersects_lunch_across_either_midnight() {
        for (start, end, lunch_start, lunch_end, paid) in [
            ("22:00", " 6:00 ", "01:00", "02:30", 390),
            ("00:30", "04:00", "23:00", "01:30", 150),
            ("09:00", "12:00", "12:00", "13:00", 180),
        ] {
            let p = Plan::from_config(&json!({"flexStart":start,"offStart":end,
                "lunchStart":lunch_start,"lunchEnd":lunch_end}));
            assert_eq!(p.paid_minutes, paid);
        }
    }

    #[test]
    fn pay_modes_produce_daily_equivalents() {
        for (mode, daily) in [
            ("day", 551.72),
            ("year", 500.0),
            ("month", 500.0),
            ("hour", 450.0),
            ("piece", 10.0),
        ] {
            let p = Plan::from_config(&json!({"payMode":mode,"workDaysPerMonth":"20"}));
            assert_eq!(p.daily_pay, daily);
            assert_eq!(p.annual_pay, daily * 20.0 * 12.0);
            if mode == "piece" {
                assert_eq!(p.per_second, 0.0);
                assert_eq!(p.makeup_pay(0.0), None);
            } else {
                assert_eq!(p.per_second, daily / 27000.0);
            }
        }
    }

    #[test]
    fn zero_paid_time_and_invalid_makeup_hours() {
        let p = Plan::from_config(&json!({"offStart":"09:00"}));
        assert_eq!(p.duration_minutes, 0);
        assert_eq!(p.per_hour, 0.0);
        assert_eq!(p.makeup_pay(1.0), Some(551.72));
        for hours in [0.0, -1.0, f64::INFINITY, f64::NAN] {
            assert_eq!(p.makeup_pay(hours), Some(0.0));
        }
    }
}
