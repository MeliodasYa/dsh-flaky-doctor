/**
 * Flaky-test & test-determinism scanner across JS/TS and Python suites (zero dependencies).
 */
import path from "node:path";

const EXTS = new Set([".js", ".mjs", ".cjs", ".jsx", ".ts", ".tsx", ".mts", ".cts", ".py"]);

export function isEligibleFile(filePath) {
  const norm = String(filePath || "").toLowerCase();
  if (norm.endsWith(".d.ts") || norm.endsWith(".min.js")) return false;
  return EXTS.has(path.extname(norm));
}

function codeLines(text, ext) {
  let src = String(text || "");
  if (ext !== ".py") src = src.replace(/\/\*[\s\S]*?\*\//g, (m) => m.replace(/[^\n]/g, " "));
  return src.split(/\r?\n/).map((line) => (ext === ".py" ? line.replace(/(^|\s)#.*$/, "$1") : line.replace(/(^|[^:"'`\\])\/\/.*$/, "$1")));
}

export function scanText(rawText, fileLabel = "tests/suite.test.ts") {
  const ext = path.extname(String(fileLabel).toLowerCase());
  const rawLines = String(rawText || "").split(/\r?\n/);
  const lines = codeLines(rawText, ext);
  const fullCode = lines.join("\n");
  const hasSeededRng = /\brandom\.seed\s*\(|\bcreateSeededRandom\b|\bseeded_rng\b/.test(fullCode);
  const hasFakeClock = /\buseFakeTimers\b|\bsetSystemTime\b|\bfreeze_time\b|\bfreezegun\b/.test(fullCode);
  const hasHttpMock = /\b(?:msw|nock|responses|respx|unittest\.mock|jest\.spyOn|vi\.spyOn)\b/.test(fullCode);
  const findings = [];
  const push = (ruleId, severity, i, col, message, fixHint) => {
    findings.push({ ruleId, severity, file: fileLabel, line: i + 1, column: Math.max(1, col + 1), snippet: String(rawLines[i] || "").trim().slice(0, 140), message, fixHint });
  };

  for (let i = 0; i < lines.length; i += 1) {
    const code = lines[i];
    if (!code.trim()) continue;

    // 1. FIXED_SLEEP_IN_TEST
    const sleepM = /\bsetTimeout\s*\([^,\n]+,\s*\d{2,}\s*\)|\b(?:time|asyncio)\.sleep\s*\(\s*\d|\bsleep\s*\(\s*\d{2,}\s*\)/.exec(code);
    if (sleepM) {
      push("FIXED_SLEEP_IN_TEST", "HIGH", i, sleepM.index,
        "Fixed sleep timers flake under slow CI CPU contention and unnecessarily stretch test suite runtime.",
        "Replace blind sleeps with condition polling (`waitFor(predicate, timeoutMs)` / `wait_until`) or fake timers.");
    }

    // 2. UNSEEDED_RANDOM_IN_TEST
    if (!hasSeededRng) {
      const randM = /\bMath\.random\s*\(|\brandom\.(?:random|randint|choice|uniform)\s*\(/.exec(code);
      if (randM) {
        push("UNSEEDED_RANDOM_IN_TEST", "HIGH", i, randM.index,
          "Unseeded PRNG in tests creates non-reproducible edge-case failures that vanish when re-run.",
          "Use a deterministic seeded PRNG (`createSeededRandom(42)` / `random.Random(42)`).");
      }
    }

    // 3. WALL_CLOCK_NOW_ASSERTION
    if (!hasFakeClock && /\b(?:expect|assert)\b/.test(code)) {
      const clkM = /\bDate\.now\s*\(|\bnew\s+Date\s*\(\s*\)|\bdatetime\.now\s*\(/.exec(code);
      if (clkM) {
        push("WALL_CLOCK_NOW_ASSERTION", "HIGH", i, clkM.index,
          "Asserting directly against wall-clock `now()` flakes across millisecond boundaries, midnight rollovers, or DST shifts.",
          "Freeze or inject deterministic clock fixtures (`vi.useFakeTimers()`, `freezegun`, or dependency injection).");
      }
    }

    // 4. HARDCODED_TEST_PORT
    const portM = /\.(?:listen|bind)\s*\(\s*[1-9]\d{3,4}\b|\bport\s*=\s*[1-9]\d{3,4}\b/.exec(code);
    if (portM) {
      push("HARDCODED_TEST_PORT", "MEDIUM", i, portM.index,
        "Hardcoded TCP test port collides with parallel workers or leftover processes (`EADDRINUSE`).",
        "Bind to ephemeral port `0` (`server.listen(0)` / `sock.bind(('127.0.0.1', 0))`) and read the assigned port dynamically.");
    }

    // 5. LIVE_EXTERNAL_HTTP_IN_TEST
    if (!hasHttpMock) {
      const netM = /\b(?:fetch|requests\.(?:get|post)|httpx\.(?:get|post))\s*\(\s*["']https?:\/\/(?!(?:localhost|127\.0\.0\.1|\[::1\]|[\w.-]*example\.com\b))[^"']+["']/.exec(code);
      if (netM) {
        push("LIVE_EXTERNAL_HTTP_IN_TEST", "HIGH", i, netM.index,
          "Test calls a live external HTTP host directly, breaking offline runs and introducing third-party network flakiness.",
          "Intercept with `msw`/`nock`/`respx` or stand up a local ephemeral `127.0.0.1:0` stub server.");
      }
    }

    // 6. LEAKED_FOCUS_TEST_ONLY
    const onlyM = /\b(?:test|it|describe|suite)\.only\s*\(|\b(?:fit|fdescribe)\s*\(/.exec(code);
    if (onlyM) {
      push("LEAKED_FOCUS_TEST_ONLY", "CRITICAL", i, onlyM.index,
        "Focused `.only` / `fit` silently skips the rest of the test suite, yielding false green CI runs.",
        "Remove `.only`/`fit` before committing or fail CI when focus markers remain.");
    }
  }

  return findings;
}
