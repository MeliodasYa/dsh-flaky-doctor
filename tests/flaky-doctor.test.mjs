import assert from "node:assert/strict";
import test from "node:test";
import { apply as applyPlugin } from "../index.mjs";
import { generate } from "../server/generator.mjs";
import { scanText } from "../server/scanner.mjs";

test("Catches all 6 test flakiness & determinism hazards across JS and Python", () => {
  const js = `
it.only("flaky spec", async () => {
  await new Promise((r) => setTimeout(r, 500));
  const id = Math.random();
  assert.ok(Date.now() > 0);
  srv.listen(3000);
  await fetch("https://api.thirdparty.invalid/ping");
});
`;
  const jsRules = new Set(scanText(js, "tests/queue.test.ts").map((f) => f.ruleId));
  for (const r of [
    "LEAKED_FOCUS_TEST_ONLY",
    "FIXED_SLEEP_IN_TEST",
    "UNSEEDED_RANDOM_IN_TEST",
    "WALL_CLOCK_NOW_ASSERTION",
    "HARDCODED_TEST_PORT",
    "LIVE_EXTERNAL_HTTP_IN_TEST",
  ]) {
    assert.ok(jsRules.has(r), r);
  }

  const py = `
def test_job():
    time.sleep(1.5)
    x = random.randint(1, 10)
    assert datetime.now().year >= 2026
    app.run(port=8000)
    requests.get("https://api.thirdparty.invalid/check")
`;
  const pyRules = new Set(scanText(py, "tests/test_job.py").map((f) => f.ruleId));
  for (const r of [
    "FIXED_SLEEP_IN_TEST",
    "UNSEEDED_RANDOM_IN_TEST",
    "WALL_CLOCK_NOW_ASSERTION",
    "HARDCODED_TEST_PORT",
    "LIVE_EXTERNAL_HTTP_IN_TEST",
  ]) {
    assert.ok(pyRules.has(r), r);
  }
});

test("Determinism kit runs repeatably at runtime and passes self-audit cleanly", async () => {
  assert.equal(generate({ input: "seed=0" }).ok, false);
  const res = generate({ input: "seed=42 timeoutMs=2000" });
  assert.equal(res.ok, true);
  assert.equal(scanText(res.js, "tests/helpers.ts").length, 0);
  assert.equal(scanText(res.py, "tests/helpers.py").length, 0);

  const mod = await import("data:text/javascript," + encodeURIComponent(res.js));
  const r1 = mod.createSeededRandom(42);
  const r2 = mod.createSeededRandom(42);
  assert.equal(r1(), r2());
  assert.equal(r1(), r2());
  let ticks = 0;
  const waited = await mod.waitFor(() => (++ticks >= 2 ? "ready" : null), 500, 5);
  assert.equal(waited, "ready");
});

test("Cordis plugin registration enforces ownerAdmission 403/200", async () => {
  const routes = []; const tools = [];
  applyPlugin({
    inject(deps, fn) {
      if (deps.includes("tools")) fn({ tools: { register: (t) => tools.push(t) } });
      if (deps.includes("webServer")) fn({ connection: { admit: () => ({ peer: { principal: { kind: "owner" } } }) }, webServer: { register: (r) => routes.push(r) } });
    },
  });
  assert.equal(tools.length, 2);
  let status = 0;
  const res = { headersSent: false, writeHead(s) { status = s; }, end() {} };
  await routes[0].handler({ url: "/dsh-flaky-doctor/api/state", method: "GET" }, res, { principal: { kind: "guest" } });
  assert.equal(status, 403);
  await routes[0].handler({ url: "/dsh-flaky-doctor/api/state", method: "GET" }, res, { principal: { kind: "owner" } });
  assert.equal(status, 200);
});
