//! Reminder policy; local calendar conversion and playback stay on the host.
use serde_json::{json, Value};

#[derive(Default)]
pub(super) struct Reminders;

impl Reminders {
    pub(super) fn dispatch(&mut self, args: &Value) -> Result<Value, String> {
        let number = |key: &str| {
            args[key]
                .as_f64()
                .ok_or_else(|| format!("missing number: {key}"))
        };
        let flag = |key: &str| {
            args[key]
                .as_bool()
                .ok_or_else(|| format!("missing flag: {key}"))
        };
        match args["action"].as_str() {
            Some("partition") => {
                let now = number("now")?;
                // loadReminders and saveReminders keep the list sorted stably.
                let times = args["times"].as_array().ok_or("missing times")?;
                for (i, time) in times.iter().enumerate() {
                    let at = time.as_f64().ok_or("invalid reminder time")?;
                    if at > now {
                        return Ok(json!({"due":i,"soon":at - now <= 600_000.0}));
                    }
                }
                Ok(json!({"due":times.len(),"soon":false}))
            }
            Some("validTime") => {
                let earliest = number("now")? + 1000.0;
                Ok(json!(args["at"].as_f64().is_some_and(|at| at > earliest)))
            }
            Some("chime") => Ok(json!(if !flag("sound")? || flag("hidden")? {
                "silent"
            } else if flag("native")? {
                "native"
            } else {
                "audio"
            })),
            Some("modeChime") => {
                let kind = match (
                    args["previous"].as_str(),
                    args["mode"].as_str(),
                    flag("native")?,
                ) {
                    (Some(prev), Some("lunch"), false) if prev != "lunch" => "lunch",
                    (Some("lunch"), Some("working"), false) => "afternoon",
                    (Some(prev), Some("done"), false) if prev != "done" => "done",
                    _ => "silent",
                };
                Ok(json!(kind))
            }
            Some("punch") => {
                let start = number("start")?;
                let end = number("end")?;
                let now = number("now")?;
                let active = !flag("piece")? && start != 0.0 && now >= start;
                let current = active
                    && match args["kind"].as_str() {
                        Some("clockout") => {
                            args["clockIn"].as_f64() == Some(start)
                                && !flag("clockedOut")?
                                && number("expectedEnd")? == end
                        }
                        Some("clockin") => {
                            !flag("clockedIn")?
                                && now < end
                                && number("expectedStart")? == start
                                && end
                                    == start
                                        + ((number("lastMinute")? - number("firstMinute")?
                                            + 1440.0)
                                            % 1440.0
                                            + 1.0)
                                            * 60_000.0
                        }
                        _ => false,
                    };
                Ok(json!(current))
            }
            _ => Err("unknown reminder action".into()),
        }
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    fn decide(args: Value) -> Value {
        Reminders.dispatch(&args).unwrap()
    }

    #[test]
    fn partitions_ties_and_soon_boundary() {
        for (times, due, soon) in [
            (vec![9, 10, 10, 600010], 3, true),
            (vec![600011], 0, false),
            (vec![8, 10], 2, false),
            (vec![], 0, false),
        ] {
            assert_eq!(
                decide(json!({"action":"partition","now":10,"times":times})),
                json!({"due":due,"soon":soon})
            );
        }
    }
    #[test]
    fn creation_requires_more_than_a_second() {
        for (at, valid) in [
            (json!(1100), false),
            (json!(1101), true),
            (Value::Null, false),
        ] {
            assert_eq!(
                decide(json!({"action":"validTime","at":at,"now":100})),
                valid
            );
        }
    }
    #[test]
    fn playback_respects_foreground_and_native_sound() {
        for (sound, hidden, native, route) in [
            (false, false, true, "silent"),
            (true, true, true, "silent"),
            (true, false, true, "native"),
            (true, false, false, "audio"),
        ] {
            assert_eq!(
                decide(json!({"action":"chime","sound":sound,"hidden":hidden,"native":native})),
                route
            );
        }
    }
    #[test]
    fn chimes_only_on_transitions_without_native_scheduling() {
        for (prev, mode, native, kind) in [
            (None, "done", false, "silent"),
            (Some("working"), "lunch", false, "lunch"),
            (Some("lunch"), "working", false, "afternoon"),
            (Some("working"), "done", false, "done"),
            (Some("done"), "done", false, "silent"),
            (Some("working"), "lunch", true, "silent"),
        ] {
            assert_eq!(
                decide(json!({"action":"modeChime","previous":prev,"mode":mode,"native":native})),
                kind
            );
        }
    }
    #[test]
    fn overnight_punch_window_and_stale_notifications() {
        let mut args = json!({"action":"punch","kind":"clockin","piece":false,"clockedIn":false,"start":100,"expectedStart":100,"end":1260100,"firstMinute":1430,"lastMinute":10,"now":100});
        assert_eq!(decide(args.clone()), true);
        args["now"] = args["end"].clone();
        assert_eq!(decide(args.clone()), false);
        args["kind"] = json!("clockout");
        args["clockIn"] = json!(100);
        args["clockedOut"] = json!(false);
        args["expectedEnd"] = args["end"].clone();
        assert_eq!(decide(args.clone()), true);
        args["clockedOut"] = json!(true);
        assert_eq!(decide(args), false);
    }
}
