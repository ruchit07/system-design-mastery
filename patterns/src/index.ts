import { chattySequentialLatency, bffParallelLatency, type Downstream } from "./chatty-vs-bff.js";
import { Bulkhead } from "./bulkhead.js";

const services: Downstream[] = Array.from({ length: 15 }, (_, i) => ({ name: `svc-${i}`, latencyMs: 50 }));
console.log("chatty (sequential):", chattySequentialLatency(services), "ms");
console.log("BFF    (parallel):  ", bffParallelLatency(services), "ms");

const exports = new Bulkhead(2);
const login = new Bulkhead(2);
const heavy = exports.run(() => new Promise<void>(() => {})); // never resolves — pool saturated
void heavy;
await Promise.resolve();
console.log(`\nexport pool capacity: ${exports.hasCapacity} · login pool capacity: ${login.hasCapacity}`);
console.log("login still works while exports are saturated:", await login.run(async () => "ok"));
process.exit(0);
