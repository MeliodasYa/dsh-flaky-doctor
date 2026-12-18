# dsh-flaky-doctor

Zero-token flaky-test & test-determinism auditor for JS/TS and Python test suites: flags fixed setTimeout/time.sleep waits, unseeded Math.random/random, wall-clock Date.now/datetime.now assertions, hardcoded test ports instead of port 0, live external HTTP calls, and leaked .only/fit markers, plus a harness generator.

Built for **DeepSeek Harness (`dsh`)**: zero npm dependencies, zero LLM tokens, owner-only API routes.

## Agent tools

- `flaky_doctor_scan`: Scan JS/TS and Python test files for flakiness hazards: fixed setTimeout/time.sleep waits, unseeded randomness, wall-clock assertions, hardcoded ports, live external HTTP calls, and leaked .only/fit.
- `flaky_doctor_generate_harness`: Generate zero-dependency JS & Python determinism helpers (seeded PRNG, waitFor/wait_until polling, port-0 binding) from 'seed=42 timeoutMs=2000'.

## Develop

```bash
npm run check
```

## License

MIT
