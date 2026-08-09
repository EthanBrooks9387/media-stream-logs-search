import { randomUUID } from "node:crypto";
import { pathToFileURL } from "node:url";
import { infrai, type MediaLog } from "./infrai_logs.ts";

const SERVICE = "media-stream-job";
const ENVIRONMENT = "development";

export function streamEvents(runId: string, assetId: string): MediaLog[] {
  const common = { service: SERVICE, environment: ENVIRONMENT, timestamp: new Date().toISOString(), trace_id: runId };
  return [
    { ...common, level: "info", message: "stream opened", metadata: { asset_id: assetId, stage: "open" } },
    { ...common, level: "info", message: "segment buffered", metadata: { asset_id: assetId, stage: "buffer", segment: 12 } },
    { ...common, level: "info", message: "stream completed", metadata: { asset_id: assetId, stage: "complete", segments: 12 } },
  ];
}

export async function shipStream(runId: string, assetId: string): Promise<unknown> {
  return infrai.logs.ingest(streamEvents(runId, assetId), `media-stream:${runId}`);
}

export async function findStreamLogs(text: string): Promise<unknown> {
  return infrai.logs.search({ q: text, service: SERVICE, environment: ENVIRONMENT, limit: 20 });
}

async function main(): Promise<void> {
  const [command = "run", value = "asset-demo"] = process.argv.slice(2);
  const runId = process.env.MEDIA_RUN_ID ?? randomUUID();
  if (command === "run") {
    const ingest = await shipStream(runId, value);
    console.log(JSON.stringify({ run_id: runId, ingest }, null, 2));
    return;
  }
  if (command === "search") {
    console.log(JSON.stringify(await findStreamLogs(value), null, 2));
    return;
  }
  throw new Error("Use the run or search command.");
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) await main();
