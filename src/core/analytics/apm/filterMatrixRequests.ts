import type { ApmBase } from '@elastic/apm-rum';
import { maskMatrixIds, UNRECORDED_MATRIX_REQUEST } from '@/core/analytics/matrixTelemetry';

type ApmPayload = Parameters<Parameters<ApmBase['addFilter']>[0]>[0];
type ApmTransaction = ApmPayload['transactions'][number];

const isRecorded = ({ name = '' }: { name?: string }) => !UNRECORDED_MATRIX_REQUEST.test(name);

const withoutUnrecordedRequests = (transaction: ApmTransaction): ApmTransaction | undefined => {
  const recorded = transaction.spans ?? [];
  const spans = recorded.filter(isRecorded);
  const span_count = { started: spans.length };

  if (transaction.type !== 'http-request' || (isRecorded(transaction) && spans.length === recorded.length)) {
    return { ...transaction, spans, span_count };
  }

  // The agent files a request made outside a page load or route change under whichever request is already
  // in flight, and `/sync` nearly always is. Such a transaction takes its name and duration from the
  // poll, so it is rebuilt around the requests that remain instead of being dropped with them.
  const first = spans.find(span => span.type?.startsWith('external'));
  if (!first) return undefined;
  const kept = spans
    .filter(span => span.start >= first.start)
    .map(span => ({ ...span, start: span.start - first.start, duration: span.duration }));

  return {
    ...transaction,
    name: first.name,
    outcome: first.outcome,
    duration: Math.max(...kept.map(span => span.start + span.duration)),
    spans: kept,
    span_count: { started: kept.length },
  };
};

/** `apm.addFilter` callback: runs on everything the agent recorded, just before it is sent. */
export const filterMatrixRequests = (payload: ApmPayload): ApmPayload =>
  maskMatrixIds({
    ...payload,
    transactions: payload.transactions.map(withoutUnrecordedRequests).filter(transaction => transaction !== undefined),
  });
