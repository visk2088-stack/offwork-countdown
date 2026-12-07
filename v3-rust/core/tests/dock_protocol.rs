use offwork_core::Core;
use serde_json::{json, Value};

// Exercise the serialized protocol used by the JNI entry point, with a 120 Hz clock.
fn call(core: &mut Core, op: &str, args: Value) -> Value {
    let reply: Value = serde_json::from_str(&core.call_json(op, &args.to_string())).unwrap();
    assert_eq!(reply["ok"], true, "{reply}");
    reply["value"].clone()
}

#[test]
fn high_refresh_drag_crosses_multiple_anchors_without_rounding() {
    let mut core = Core::default();
    let start = 45.125;
    call(
        &mut core,
        "dock.layout",
        json!({"index":0,"anchors":[start,129.75,218.5,301.875]}),
    );
    call(&mut core, "dock.down", json!({"x":70.5,"t":0}));
    let frame_ms = 1000.0 / 120.0;
    let delta = 2.0625;
    for i in 1..=120 {
        let distance = i as f64 * delta;
        let frame = call(
            &mut core,
            "dock.move",
            json!({"x":70.5+distance,"t":i as f64*frame_ms}),
        );
        assert!((frame["position"].as_f64().unwrap() - start - distance).abs() < 1e-8);
        assert_eq!(frame["selected"], 0);
    }
    call(
        &mut core,
        "dock.up",
        json!({"x":70.5+120.0*delta,"t":121.0*frame_ms}),
    );
    for i in 122..=245 {
        let frame = call(&mut core, "dock.frame", json!({"t":i as f64*frame_ms}));
        if frame["settling"] == false {
            assert_eq!(frame["selected"], 3);
            assert_eq!(frame["position"], 301.875);
            return;
        }
    }
    panic!("spring failed to settle within one second");
}
