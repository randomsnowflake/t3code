import { useAtomValue } from "@effect/atom-react";
import { threadUsageLabel } from "@t3tools/client-runtime/thread-row-layout";
import type { EnvironmentId, ThreadId } from "@t3tools/contracts/baseSchemas";
import type { ThreadUsageSnapshot } from "@t3tools/contracts/resourceTelemetry";
import * as AsyncResult from "effect/reactivity/AsyncResult";
import * as Atom from "effect/reactivity/Atom";

import { environmentPresentations } from "../../state/environments.ts";
import { serverEnvironment } from "../../state/server.ts";
import { environmentServerConfigsAtom } from "../../state/threadList.ts";

const IDLE_ATOM = Atom.make(AsyncResult.initial<ThreadUsageSnapshot, never>()).pipe(
  Atom.withLabel("thread-row:thread-usage:idle"),
);

/** The row's CPU and memory text. Asks the server only while `shown`. */
export function useThreadUsageLabel(
  environmentId: EnvironmentId,
  threadId: ThreadId,
  shown: boolean,
): string | null {
  const supported = useAtomValue(
    environmentServerConfigsAtom,
    (configs) => configs.get(environmentId)?.environment.capabilities.threadUsage === true,
  );
  const connected = useAtomValue(
    environmentPresentations.presentationsAtom,
    (presentations) => presentations.get(environmentId)?.connection.phase === "connected",
  );
  const polls = shown && supported && connected;
  return useAtomValue(
    polls ? serverEnvironment.threadUsage({ environmentId, input: {} }) : IDLE_ATOM,
    (result) => threadUsageLabel(result._tag === "Success" ? result.value : null, threadId),
  );
}
