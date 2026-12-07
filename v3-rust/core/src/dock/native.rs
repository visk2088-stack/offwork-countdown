//! UI-thread-only native Dock. JNI calls never borrow the business Core or create Java objects.
use super::Dock;
use jni::{
    objects::{JByteBuffer, JClass},
    JNIEnv,
};
use std::cell::RefCell;

thread_local! { static DOCK: RefCell<Dock> = RefCell::new(Dock::default()); }

fn apply(f: impl FnOnce(&mut Dock) -> Result<(), &'static str>) -> i64 {
    DOCK.with(|cell| {
        let mut dock = cell.borrow_mut();
        let _ = f(&mut dock);
        dock.packed()
    })
}
fn ms(nanos: i64) -> f64 {
    nanos as f64 * 1e-6
}

#[no_mangle]
pub extern "system" fn Java_com_offwork_countdown_NativeDock_layout(
    _: JNIEnv,
    _: JClass,
    a: f32,
    b: f32,
    c: f32,
    d: f32,
    i: i32,
) -> i64 {
    apply(|dock| dock.layout([a.into(), b.into(), c.into(), d.into()], i as usize))
}
#[no_mangle]
pub extern "system" fn Java_com_offwork_countdown_NativeDock_down(
    _: JNIEnv,
    _: JClass,
    x: f32,
    t: i64,
) -> i64 {
    apply(|dock| dock.down(x.into(), ms(t)))
}
#[no_mangle]
pub extern "system" fn Java_com_offwork_countdown_NativeDock_batch(
    env: JNIEnv,
    _: JClass,
    buffer: JByteBuffer,
    count: i32,
) -> i64 {
    apply(|dock| {
        if !(0..=256).contains(&count) || buffer.is_null() {
            return Err("invalid buffer");
        }
        let len = count as usize * 16;
        if len == 0 {
            return Ok(());
        }
        let capacity = env
            .get_direct_buffer_capacity(&buffer)
            .map_err(|_| "non-direct buffer")?;
        if capacity < len {
            return Err("short buffer");
        }
        let ptr = env
            .get_direct_buffer_address(&buffer)
            .map_err(|_| "missing buffer address")?;
        // Java holds a reference throughout this synchronous call and exclusively owns the
        // buffer on the UI thread. Byte reads allow sliced/unaligned DirectByteBuffers.
        dock.batch(unsafe { std::slice::from_raw_parts(ptr, len) })
    })
}
#[no_mangle]
pub extern "system" fn Java_com_offwork_countdown_NativeDock_up(
    _: JNIEnv,
    _: JClass,
    x: f32,
    t: i64,
) -> i64 {
    apply(|dock| dock.up(x.into(), ms(t)))
}
#[no_mangle]
pub extern "system" fn Java_com_offwork_countdown_NativeDock_cancel(
    _: JNIEnv,
    _: JClass,
    t: i64,
) -> i64 {
    apply(|dock| dock.cancel(ms(t)))
}
#[no_mangle]
pub extern "system" fn Java_com_offwork_countdown_NativeDock_frame(
    _: JNIEnv,
    _: JClass,
    t: i64,
) -> i64 {
    apply(|dock| dock.frame(ms(t)))
}
