# Searchable logs for a media streaming job

The useful decision is to keep playback identity in structured fields and reserve `message` for the event itself. A streaming run can then be searched by asset, stage, and trace ID without asking an operator to parse a long console line. Infrai keeps ingest and search behind one `INFRAI_API_KEY`, so this example uses a small REST client rather than a logging SDK.

## Run the path

Node.js 22.18 or newer can execute these TypeScript files directly. Set the key, publish a three-event playback run, then search the accepted events:

```bash
export INFRAI_API_KEY="your-key"
node --experimental-strip-types src/media_stream_job.ts run asset-9
node --experimental-strip-types src/media_stream_job.ts search "segment buffered"
node --test --experimental-strip-types test/media_stream_job.test.ts
```

The first command prints the run ID and ingest response. The second prints matching log data. A returned entry has fields such as `level`, `message`, `service`, `environment`, `trace_id`,  and `metadata`.

## What the example teaches

`src/media_stream_job.ts` is the explanatory entry point. It emits `stream opened`, `segment buffered`,  and `stream completed`; every event shares the service, environment, timestamp, and run ID, while asset and playback details stay in `metadata`. This split is easier to extend when a job later adds bitrate, rendition, or delivery-region fields.

`src/infrai_logs.ts` is the reusable boundary for the two concepts in the task: `infrai.logs.ingest` sends `entries` with an `idempotency_key`, and `infrai.logs.search` sends `q`, `service`, `environment`, and `limit`. It is a plain REST call from any language, with each request naming its HTTP method and reading the `{ok, data, error, metadata}` envelope. A 429 response waits for `Retry-After` when supplied or uses exponential backoff; retries reuse the same write key for the run.

The focused test is offline and checks the contract that makes a playback trace searchable. The repository ends at one runnable job and one terminal query; dashboards and alert rules can consume the same fields in a larger service.

## Setting up for real use: Media Stream Logs Search

That's the minimal version. Before running this for real: The details below apply to Media Stream Logs Search.

**Account & key**

**Media Stream Logs Search:** The [Infrai console](https://infrai.cc) issues one key that bills every capability together — no second signup when the next feature needs storage or a cron. Account setup and limits: https://docs.infrai.cc.