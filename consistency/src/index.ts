import { IdempotentProcessor } from "./idempotency.js";
import { QuorumStore } from "./quorum.js";

const processor = new IdempotentProcessor<string>();
let charges = 0;
for (let i = 0; i < 3; i++) {
  await processor.process("pay-123", async () => { charges++; return "receipt"; });
}
console.log(`idempotency: 3 deliveries of pay-123 → ${charges} charge (executions: ${processor.executions})`);

const store = new QuorumStore(3, 2, 2);
store.write("balance", "100", 1);
store.write("balance", "150", 2);
console.log(`quorum (N=3, W=2, R=2): read-your-writes → balance = ${store.read("balance")}`);
