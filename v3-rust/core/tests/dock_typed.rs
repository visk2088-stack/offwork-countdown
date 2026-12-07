use offwork_core::dock::Dock;

fn record(bytes: &mut [u8], ns: i64, x: f32) {
    bytes[..8].copy_from_slice(&ns.to_ne_bytes());
    bytes[8..12].copy_from_slice(&x.to_ne_bytes());
    bytes[12..16].copy_from_slice(&0f32.to_ne_bytes());
}
fn drag() -> Dock {
    let mut d = Dock::default();
    d.layout([20., 120., 220., 320.], 1).unwrap();
    d.down(10., 0.).unwrap();
    d
}
fn position(d: &Dock) -> f32 {
    f32::from_bits((d.packed() as u64 >> 32) as u32)
}
#[test]
fn large_batches_match_individual_samples_at_variable_intervals() {
    let mut single = drag();
    let mut batched = drag();
    let mut bytes = [0u8; 4096];
    let mut t = 0i64;
    let mut x = 0f32;
    for block in 0..1000 {
        for (i, b) in bytes.chunks_exact_mut(16).enumerate() {
            t += [4_166_667, 6_944_444, 8_333_333, 11_111_111][(block + i) % 4];
            x = ((block * 256 + i) % 509) as f32 * 0.5 - 50.;
            record(b, t, x);
            single.move_to(x.into(), t as f64 * 1e-6).unwrap();
        }
        batched.batch(&bytes).unwrap();
        assert_eq!(single.packed(), batched.packed());
    }
    let end = t as f64 * 1e-6;
    for d in [&mut single, &mut batched] {
        d.up(x.into(), end).unwrap();
        assert_ne!(d.packed() & 256, 0);
    }
    single.frame(end + 100.).unwrap();
    for dt in [2., 19., 20., 31., 72., 100.] {
        batched.frame(end + dt).unwrap();
    }
    assert!((position(&single) - position(&batched)).abs() < 0.0001);
    for d in [&mut single, &mut batched] {
        d.frame(end + 1000.).unwrap();
        assert_eq!(d.packed() & 256, 0);
    }
    assert_eq!(single.packed(), batched.packed());
}
#[test]
fn rejects_invalid_batch_without_partial_application() {
    let mut d = drag();
    let original = d.packed();
    let mut bytes = [0u8; 32];
    record(&mut bytes[..16], 10_000_000, 24.);
    record(&mut bytes[16..], 9_000_000, 25.);
    assert!(d.batch(&bytes).is_err());
    assert_eq!(d.packed(), original);
    record(&mut bytes[16..], 11_000_000, f32::NAN);
    assert!(d.batch(&bytes).is_err());
    assert_eq!(d.packed(), original);
    assert!(d.batch(&bytes[..31]).is_err());
    assert!(d.batch(&[0; 4112]).is_err());
    d.batch(&bytes[..16]).unwrap();
    assert_eq!(position(&d), 134.);
}
