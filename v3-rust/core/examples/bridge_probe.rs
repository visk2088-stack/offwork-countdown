//! Local parity-test driver. Reads one JSON call per line, keeps a single Core alive.
use offwork_core::Core;
use serde_json::Value;
use std::io::{self, BufRead};

fn main() -> Result<(), Box<dyn std::error::Error>> {
    let mut core = Core::default();
    for line in io::stdin().lock().lines() {
        let command: Value = serde_json::from_str(&line?)?;
        println!(
            "{}",
            core.call_json(
                command["op"].as_str().ok_or("missing op")?,
                &command["args"].to_string()
            )
        );
    }
    Ok(())
}
