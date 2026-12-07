//! Dock geometry is in CSS pixels and timestamps are monotonic milliseconds.
use serde_json::{json, Value};
#[cfg(any(target_os = "android", feature = "dock-jni-test"))]
mod native;

#[derive(Default, PartialEq, Debug)]
enum Phase {
    #[default]
    Idle,
    Dragging,
    Settling,
}
#[derive(Default)]
pub struct Dock {
    phase: Phase,
    anchors: [f64; 4],
    pos: f64,
    velocity: f64,
    origin: f64,
    finger: f64,
    time: f64,
    selected: usize,
    target: usize,
}
fn number(args: &Value, key: &str) -> Result<f64, String> {
    args[key]
        .as_f64()
        .filter(|v| v.is_finite() && v.abs() <= 1e15)
        .ok_or_else(|| format!("invalid dock {key}"))
}
impl Dock {
    fn limit(&self) -> f64 {
        ((self.anchors[3] - self.anchors[0]) * 0.10).clamp(2., 36.)
    }
    fn bounds(&self, raw: f64, inverse: bool) -> f64 {
        let edge = raw.clamp(self.anchors[0], self.anchors[3]);
        let d = raw - edge;
        if inverse {
            edge + d / (1. - (d.abs() / self.limit()).min(0.99999999))
        } else {
            edge + d / (1. + d.abs() / self.limit())
        }
    }
    fn tick(&mut self, t: f64) {
        if self.phase != Phase::Settling {
            return;
        }
        let dt = (t - self.time).clamp(0., 2000.);
        self.time = self.time.max(t);
        let end = self.anchors[self.target];
        let delta = self.pos - end;
        // Exact critically damped spring step. Splitting a frame preserves its trajectory.
        let w = 0.022;
        let b = self.velocity + w * delta;
        let decay = (-w * dt).exp();
        self.pos = end + (delta + b * dt) * decay;
        self.velocity = (self.velocity - w * b * dt) * decay;
        if (self.pos - end).abs() < 0.05 && self.velocity.abs() < 0.002 {
            self.pos = end;
            self.velocity = 0.;
            self.selected = self.target;
            self.phase = Phase::Idle;
        }
    }
    fn sample(&mut self, x: f64, t: f64) {
        let pos = self.bounds(self.origin + (x - self.finger), false);
        let dt = t - self.time;
        if dt > 0. {
            self.velocity +=
                (1. - (-dt / 30.).exp()) * (((pos - self.pos) / dt).clamp(-3., 3.) - self.velocity);
            self.time = t;
        }
        self.pos = pos;
    }
    /// Returns an allocation-free snapshot for native rendering.
    pub fn packed(&self) -> i64 {
        ((self.pos as f32).to_bits() as i64) << 32
            | self.selected as i64
            | if self.phase == Phase::Settling {
                256
            } else {
                0
            }
    }
    pub fn layout(&mut self, anchors: [f64; 4], index: usize) -> Result<(), &'static str> {
        if index >= 4
            || anchors.iter().any(|x| !x.is_finite() || x.abs() > 1e6)
            || anchors.windows(2).any(|p| p[1] <= p[0])
        {
            return Err("invalid dock geometry");
        }
        *self = Self {
            anchors,
            selected: index,
            target: index,
            pos: anchors[index],
            ..Self::default()
        };
        Ok(())
    }
    pub fn down(&mut self, x: f64, t: f64) -> Result<(), &'static str> {
        if self.anchors[3] <= self.anchors[0] || !x.is_finite() || !t.is_finite() {
            return Err("invalid dock down");
        }
        self.origin = self.bounds(self.pos, true);
        self.finger = x;
        self.time = t;
        self.velocity = 0.;
        self.phase = Phase::Dragging;
        Ok(())
    }
    pub fn move_to(&mut self, x: f64, t: f64) -> Result<(), &'static str> {
        if self.phase != Phase::Dragging || !x.is_finite() || !t.is_finite() || t < self.time {
            return Err("invalid dock sample");
        }
        self.sample(x, t);
        Ok(())
    }
    pub fn up(&mut self, x: f64, t: f64) -> Result<(), &'static str> {
        self.move_to(x, t)?;
        let projected = self.pos + self.velocity * 100.;
        self.target = (0..4)
            .min_by(|&a, &b| {
                (self.anchors[a] - projected)
                    .abs()
                    .total_cmp(&(self.anchors[b] - projected).abs())
            })
            .unwrap();
        self.velocity = self.velocity.clamp(
            -0.022 * (self.pos - self.anchors[0] + self.limit()).max(0.),
            0.022 * (self.anchors[3] + self.limit() - self.pos).max(0.),
        );
        self.phase = Phase::Settling;
        Ok(())
    }
    pub fn cancel(&mut self, t: f64) -> Result<(), &'static str> {
        if self.anchors[3] <= self.anchors[0] || !t.is_finite() {
            return Err("invalid dock cancel");
        }
        self.target = self.selected;
        self.velocity = 0.;
        self.phase = Phase::Settling;
        self.time = t;
        Ok(())
    }
    pub fn frame(&mut self, t: f64) -> Result<(), &'static str> {
        if self.anchors[3] <= self.anchors[0] || !t.is_finite() {
            return Err("invalid dock frame");
        }
        self.tick(t);
        Ok(())
    }
    /// Native-endian 16-byte records (i64 ns, f32 x, f32 y). Validate the whole batch before applying.
    pub fn batch(&mut self, bytes: &[u8]) -> Result<(), &'static str> {
        if self.phase != Phase::Dragging || bytes.len() > 4096 || bytes.len() % 16 != 0 {
            return Err("invalid dock batch");
        }
        fn sample(b: &[u8]) -> (f64, f64, f64) {
            (
                i64::from_ne_bytes(b[..8].try_into().unwrap()) as f64 * 1e-6,
                f32::from_ne_bytes(b[8..12].try_into().unwrap()) as f64,
                f32::from_ne_bytes(b[12..16].try_into().unwrap()) as f64,
            )
        }
        let mut previous = self.time;
        for b in bytes.chunks_exact(16) {
            let (t, x, y) = sample(b);
            if t < previous || !x.is_finite() || !y.is_finite() {
                return Err("invalid dock batch sample");
            }
            previous = t;
        }
        for b in bytes.chunks_exact(16) {
            let (t, x, _) = sample(b);
            self.sample(x, t);
        }
        Ok(())
    }
    pub fn dispatch(&mut self, op: &str, args: &Value) -> Result<Value, String> {
        if op == "dock.layout" {
            self.layout(
                serde_json::from_value(args["anchors"].clone())
                    .map_err(|_| "expected four dock anchors")?,
                args["index"]
                    .as_u64()
                    .filter(|i| *i < 4)
                    .ok_or("invalid dock index")? as usize,
            )?;
        } else {
            let t = number(args, "t")?;
            match op {
                "dock.down" => self.down(number(args, "x")?, t)?,
                "dock.move" => self.move_to(number(args, "x")?, t)?,
                "dock.up" => self.up(number(args, "x")?, t)?,
                "dock.cancel" => self.cancel(t)?,
                "dock.frame" => self.frame(t)?,
                _ => return Err(format!("invalid dock operation {op}")),
            }
        }
        Ok(
            json!({"position":self.pos,"selected":self.selected,"settling":self.phase==Phase::Settling}),
        )
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    fn setup() -> Dock {
        let mut d = Dock::default();
        d.dispatch(
            "dock.layout",
            &json!({"anchors":[20,100,180,260],"index":1}),
        )
        .unwrap();
        d
    }
    fn call(d: &mut Dock, op: &str, x: f64, t: f64) {
        d.dispatch(op, &json!({"x":x,"t":t})).unwrap();
    }
    #[test]
    fn continuous_both_directions_and_edges() {
        let mut d = setup();
        call(&mut d, "dock.down", 0., 0.);
        for x in [0.25, 8.75, 127.5, -45.5] {
            call(&mut d, "dock.move", x, 20.);
            assert_eq!(d.pos, 100. + x);
        }
        call(&mut d, "dock.move", 500., 40.);
        assert!(d.pos > 260. && d.pos < 284.);
        call(&mut d, "dock.move", -500., 55.);
        assert!(d.pos < 20. && d.pos > -4.);
        call(&mut d, "dock.cancel", 0., 60.);
        call(&mut d, "dock.frame", 0., 1200.);
        assert_eq!(d.pos, 100.);
    }
    #[test]
    fn inertia_interrupt_and_frame_rate() {
        fn fling() -> Dock {
            let mut d = setup();
            call(&mut d, "dock.down", 0., 0.);
            call(&mut d, "dock.up", 36., 15.);
            assert!(d.target > 1);
            d
        }
        let mut d = fling();
        let mut fast = fling();
        for n in 1..=6 {
            call(&mut d, "dock.frame", 0., 15. + n as f64 * 100. / 6.);
        }
        for n in 1..=12 {
            call(&mut fast, "dock.frame", 0., 15. + n as f64 * 100. / 12.);
        }
        assert!((d.pos - fast.pos).abs() < 1e-8);
        let pos = d.pos;
        call(&mut d, "dock.down", 11., 120.);
        call(&mut d, "dock.move", 11., 124.);
        assert_eq!(d.pos, pos);
        call(&mut d, "dock.move", 9., 128.);
        assert!((d.pos - pos + 2.).abs() < 1e-8);
    }
    #[test]
    fn rejects_bad_geometry_atomically() {
        let mut d = setup();
        assert!(d
            .dispatch("dock.layout", &json!({"anchors":[1,3,2,4],"index":0}))
            .is_err());
        assert_eq!(d.pos, 100.);
    }
}
