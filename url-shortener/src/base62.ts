// Base62 encoding (0-9 a-z A-Z). A 7-char code addresses 62^7 ≈ 3.5 trillion URLs.
// Pairing this with a monotonic counter makes short codes unique *by construction* —
// no collision check, no retry loop on the write path (see article §3, "The Core Algorithm").
const ALPHABET = "0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ";
const BASE = 62n;

export function encode(num: number | bigint): string {
  let n = BigInt(num);
  if (n < 0n) throw new RangeError("base62: cannot encode a negative number");
  if (n === 0n) return ALPHABET[0]!;
  let out = "";
  while (n > 0n) {
    out = ALPHABET[Number(n % BASE)]! + out;
    n /= BASE;
  }
  return out;
}

export function decode(str: string): bigint {
  let n = 0n;
  for (const ch of str) {
    const idx = ALPHABET.indexOf(ch);
    if (idx === -1) throw new RangeError(`base62: invalid character '${ch}'`);
    n = n * BASE + BigInt(idx);
  }
  return n;
}
