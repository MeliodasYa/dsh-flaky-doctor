/**
 * Zero-dependency deterministic test harness generator (seeded PRNG, condition polling, port-0 binding).
 */
export function generate({ input = "seed=42 timeoutMs=2000" } = {}) {
  const cfg = { seed: 42, timeoutMs: 2000 };
  for (const tok of String(input || "").trim().split(/\s+/).filter(Boolean)) {
    const eq = tok.indexOf("=");
    if (eq <= 0) {
      return { ok: false, error: "Provide key=value numbers, e.g. 'seed=42 timeoutMs=2000'." };
    }
    const k = tok.slice(0, eq).trim().toLowerCase();
    const v = Number(tok.slice(eq + 1).trim());
    if (!Number.isInteger(v) || v < 1 || v > 600000) {
      return { ok: false, error: `Parameter '${k}' must be an integer between 1 and 600000.` };
    }
    if (k === "seed") cfg.seed = v;
    else if (k === "timeoutms" || k === "timeout") cfg.timeoutMs = v;
    else return { ok: false, error: `Unknown parameter '${k}'. Supported: seed, timeoutMs.` };
  }

  const js = `// Zero-dependency deterministic test helpers (JS/TS).
export function createSeededRandom(seed = ${cfg.seed}) {
  let state = seed >>> 0;
  return () => {
    state = (Math.imul(1664525, state) + 1013904223) >>> 0;
    return state / 4294967296;
  };
}

export async function waitFor(predicate, timeoutMs = ${cfg.timeoutMs}, intervalMs = 25) {
  const deadline = Date.now() + timeoutMs;
  while (true) {
    const res = await predicate();
    if (res) return res;
    if (Date.now() >= deadline) throw new Error(\`Condition not met within \${timeoutMs}ms\`);
    await new Promise((resolve) => setTimeout(resolve, intervalMs));
  }
}

export function listenEphemeral(server) {
  return new Promise((resolve, reject) => {
    server.once("error", reject);
    server.listen(0, "127.0.0.1", () => resolve(server.address().port));
  });
}
`;

  const py = `# Zero-dependency deterministic test helpers (Python).
import random
import socket
import time


def seeded_rng(seed: int = ${cfg.seed}) -> random.Random:
    return random.Random(seed)


def wait_until(predicate, timeout_sec: float = ${Number((cfg.timeoutMs / 1000).toFixed(2))}, interval_sec: float = 0.025):
    deadline = time.monotonic() + timeout_sec
    while True:
        val = predicate()
        if val:
            return val
        if time.monotonic() >= deadline:
            raise TimeoutError(f"Condition not met within {timeout_sec}s")
        time.sleep(interval_sec)


def bind_ephemeral_port() -> int:
    with socket.socket(socket.AF_INET, socket.SOCK_STREAM) as s:
        s.bind(("127.0.0.1", 0))
        return int(s.getsockname()[1])
`;

  return {
    ok: true,
    config: cfg,
    js,
    py,
    code: `// ===== JavaScript / TypeScript =====\n${js}\n# ===== Python =====\n${py}`,
  };
}
