/**
 * Runs `worker(item, index)` over `items` with at most `concurrency` in flight.
 * Never rejects: resolves to `[{ status: "fulfilled", value } | { status: "rejected", reason }]`
 * in input order.
 */
export async function runPool(items, concurrency, worker) {
  const results = new Array(items.length);
  let next = 0;
  const lanes = Array.from({ length: Math.max(1, Math.min(concurrency, items.length)) }, async () => {
    while (next < items.length) {
      const index = next;
      next += 1;
      try {
        results[index] = { status: "fulfilled", value: await worker(items[index], index) };
      } catch (reason) {
        results[index] = { status: "rejected", reason };
      }
    }
  });
  await Promise.all(lanes);
  return results;
}
