import assert from "node:assert/strict";
import test from "node:test";
import { streamEvents } from "../src/media_stream_job.ts";

test("keeps playback identity and stage searchable", () => {
  const entries = streamEvents("run-42", "asset-9");
  assert.equal(entries.length, 3);
  assert.ok(entries.every((entry) => entry.service === "media-stream-job"));
  assert.ok(entries.every((entry) => entry.trace_id === "run-42"));
  assert.deepEqual(entries.map((entry) => entry.metadata.stage), ["open", "buffer", "complete"]);
});
