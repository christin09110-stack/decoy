// Whose changes the drills are. The backend sends it with the room (headline.source); a payload without it is
// Kafka's, so Kafka's wording is unchanged. Team libraries (pnpm decoy-library) get neutral wording.
import type { source_view } from '@decoy/core';

export type { source_view };

export const KAFKA_VIEW: source_view = { kafka: true, name: 'Apache Kafka', sandbox: 'kafka-sandbox' };

export const source_or_kafka = (s: source_view | undefined | null): source_view => s ?? KAFKA_VIEW;

/** Plain-text copy that depends on the library. Kafka's strings are exactly the ones the app has always shown. */
export const copy = (s: source_view) => ({
  creating: `Creating the ${s.sandbox} repository…`,
  try_it: `Review three short pull requests from ${s.name}, one of which later needed a bug fix. Decoy creates a private ${s.sandbox} repository for them.`,
  lead: `Review three short pull requests from ${s.name}. One of them later needed a bug fix.`,
  history: s.kafka ? "Each drill is three real changes from Apache Kafka's history." : `Each drill is three real changes from the ${s.name} history.`,
});
