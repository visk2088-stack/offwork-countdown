//! Stateful synchronous API shared by the Android WebView and host-side tests.
pub mod business;
pub mod dock;

use serde_json::{json, Value};

#[derive(Default)]
pub struct Core {
    business: business::Business,
    dock: dock::Dock,
}

impl Core {
    pub fn call(&mut self, op: &str, args: &Value) -> Result<Value, String> {
        if !args.is_object() {
            return Err("expected a JSON object".into());
        }
        match op {
            "core.version" => Ok(json!(1)),
            "core.reset" => {
                *self = Self::default();
                Ok(Value::Null)
            }
            _ if op.starts_with("dock.") => self.dock.dispatch(op, args),
            _ => self.business.dispatch(op, args),
        }
    }

    pub fn call_json(&mut self, op: &str, args: &str) -> String {
        let result = serde_json::from_str(args)
            .map_err(|e| e.to_string())
            .and_then(|args| self.call(op, &args));
        match result {
            Ok(value) => json!({"ok":true,"value":value}),
            Err(error) => json!({"ok":false,"error":error}),
        }
        .to_string()
    }
}

#[cfg(target_os = "android")]
mod android {
    use super::*;
    use jni::{
        objects::{JClass, JString},
        sys::jstring,
        JNIEnv,
    };
    use std::sync::{Mutex, OnceLock};

    #[no_mangle]
    pub extern "system" fn Java_com_offwork_countdown_NativeCore_call(
        mut env: JNIEnv<'_>,
        _: JClass<'_>,
        op: JString<'_>,
        args: JString<'_>,
    ) -> jstring {
        static CORE: OnceLock<Mutex<Core>> = OnceLock::new();
        let run = || -> Result<String, String> {
            let op: String = env.get_string(&op).map_err(|e| e.to_string())?.into();
            let args: String = env.get_string(&args).map_err(|e| e.to_string())?.into();
            let mut state = CORE
                .get_or_init(Default::default)
                .lock()
                .map_err(|_| "core lock poisoned".to_string())?;
            Ok(state.call_json(&op, &args))
        };
        let reply = std::panic::catch_unwind(std::panic::AssertUnwindSafe(run))
            .unwrap_or_else(|_| Err("core panicked".into()))
            .unwrap_or_else(|error| json!({"ok":false,"error":error}).to_string());
        env.new_string(reply)
            .map(|s| s.into_raw())
            .unwrap_or(std::ptr::null_mut())
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    #[test]
    fn bridge_contract() {
        let mut core = Core::default();
        for args in ["{", "null", "[]"] {
            assert_eq!(
                serde_json::from_str::<Value>(&core.call_json("core.version", args)).unwrap()["ok"],
                false
            );
        }
        assert_eq!(core.call("core.version", &json!({})).unwrap(), 1);
        assert!(core.call("missing", &json!({})).is_err());
    }
}
