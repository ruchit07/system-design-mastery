import { UrlShortener } from "./shortener.js";
import { InMemoryUrlStore } from "./store.js";
import { CounterIdGenerator } from "./id-generator.js";

// A tiny end-to-end demo. Run with: npm start
const shortener = new UrlShortener(new InMemoryUrlStore(), new CounterIdGenerator());

const created = shortener.shorten("https://ruchitsuthar.com/pathways/system-design-mastery/");
console.log("created:", created.shortCode, "->", created.originalUrl);

// Simulate a viral link: 1,000 concurrent redirects for the same code.
const code = created.shortCode;
const hits = await Promise.all(Array.from({ length: 1000 }, () => shortener.resolve(code)));

console.log(`resolved ${hits.length} redirects`);
console.log(`database reads: ${shortener.databaseReads} (single-flight collapsed the stampede)`);
