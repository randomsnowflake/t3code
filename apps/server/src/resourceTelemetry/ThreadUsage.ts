import { ThreadId } from "@t3tools/contracts/baseSchemas";
import type { ThreadUsage } from "@t3tools/contracts/resourceTelemetry";

interface SampledProcess {
  readonly pid: number;
  readonly ppid: number;
  readonly cpuPercent: number;
  readonly residentBytes: number;
}

/**
 * Sums each process into the thread of its nearest owning ancestor, itself included. An owner of
 * `null` belongs to no single thread, so nothing under it is charged to one above it.
 */
export function attributeThreadUsage(
  processes: ReadonlyArray<SampledProcess>,
  owners: ReadonlyMap<number, string | null>,
): ReadonlyArray<ThreadUsage> {
  const parents = new Map(processes.map((process) => [process.pid, process.ppid]));
  const totals = new Map<string, { cpuPercent: number; memoryBytes: number }>();
  for (const process of processes) {
    const seen = new Set<number>();
    let pid: number | undefined = process.pid;
    while (pid !== undefined && !owners.has(pid) && !seen.has(pid)) {
      seen.add(pid);
      pid = parents.get(pid);
    }
    const threadId = pid === undefined ? null : owners.get(pid);
    if (threadId == null) continue;
    const total = totals.get(threadId) ?? { cpuPercent: 0, memoryBytes: 0 };
    total.cpuPercent += process.cpuPercent;
    total.memoryBytes += process.residentBytes;
    totals.set(threadId, total);
  }
  return [...totals].map(([threadId, total]) => ({
    threadId: ThreadId.make(threadId),
    cpuPercent: Math.round(total.cpuPercent),
    memoryBytes: total.memoryBytes,
  }));
}
