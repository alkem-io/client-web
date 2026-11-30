import { print } from 'graphql';
import { describe, expect, it } from 'vitest';
import {
  CalloutContributionsDocument,
  CalloutDetailsDocument,
  MemoSignedCopiesDocument,
  MemoSigningAttemptDocument,
} from '@/core/apollo/generated/apollo-hooks';

describe('memo signing browse and return GraphQL contracts', () => {
  it('selects complete actionable history rows for the dedicated signed-copies connector', () => {
    const source = print(MemoSignedCopiesDocument);
    expect(source).toMatch(/signatures\s*\{[^}]*id\s+document\s*\{[^}]*id[^}]*url[^}]*displayName/s);
    expect(source).toMatch(/actor\s*\{[^}]*profile\s*\{[^}]*displayName[^}]*url/s);
    expect(source).toMatch(/updatedDate/);
  });

  it('selects only the fields needed to count actionable saved copies in callout details', () => {
    expect(print(CalloutDetailsDocument)).toMatch(/memo\s*\{[^}]*signatures\s*\{\s*id\s+document\s*\{\s*id\s*\}/s);
  });

  it('selects only the fields needed to count actionable saved copies in memo contributions', () => {
    expect(print(CalloutContributionsDocument)).toMatch(
      /fragment CalloutContributionsMemoCard on Memo\s*\{[^}]*signatures\s*\{\s*id\s+document\s*\{\s*id\s*\}/s
    );
  });

  it('selects the exact returned attempt document and attribution for saved-success actions', () => {
    const source = print(MemoSigningAttemptDocument);

    expect(source).toMatch(/signingAttempt[^}]*id\s+status\s+document\s*\{[^}]*id[^}]*url[^}]*displayName/s);
    expect(source).toMatch(/actor\s*\{[^}]*profile\s*\{[^}]*displayName[^}]*url/s);
    expect(source).toMatch(/updatedDate/);
  });
});
