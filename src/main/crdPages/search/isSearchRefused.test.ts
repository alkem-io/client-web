import { ApolloError } from '@apollo/client';
import { describe, expect, test } from 'vitest';
import { isSearchRefused } from './isSearchRefused';

const graphQLError = (code: string, path?: string[]) => ({ message: code.toLowerCase(), path, extensions: { code } });

describe('isSearchRefused', () => {
  test('UNAVAILABLE on the search field is a refusal (search off, index unreachable)', () => {
    expect(isSearchRefused(new ApolloError({ graphQLErrors: [graphQLError('UNAVAILABLE', ['search'])] }))).toBe(true);
  });

  test('the server not serving the operation is a refusal', () => {
    expect(isSearchRefused(new ApolloError({ graphQLErrors: [graphQLError('UNAVAILABLE')] }))).toBe(true);
    const schema = { ...graphQLError('VALIDATION'), locations: [{ line: 1, column: 1 }] };
    const networkError = Object.assign(new Error('schema refused the operation'), { result: { errors: [schema] } });
    expect(isSearchRefused(new ApolloError({ networkError }))).toBe(true);
    expect(isSearchRefused(new ApolloError({ networkError, graphQLErrors: [graphQLError('INTERNAL')] }))).toBe(false);
  });

  test('any other code is not a refusal', () => {
    expect(isSearchRefused(new ApolloError({ graphQLErrors: [graphQLError('VALIDATION', ['search'])] }))).toBe(false);
    expect(isSearchRefused(new ApolloError({ graphQLErrors: [graphQLError('INTERNAL', ['search'])] }))).toBe(false);
    expect(
      isSearchRefused(
        new ApolloError({ graphQLErrors: [graphQLError('UNAVAILABLE', ['search']), graphQLError('INTERNAL')] })
      )
    ).toBe(false);
    expect(
      isSearchRefused(new ApolloError({ graphQLErrors: [graphQLError('UNAVAILABLE'), graphQLError('INTERNAL')] }))
    ).toBe(false);
    expect(isSearchRefused(new ApolloError({ graphQLErrors: [graphQLError('UNAVAILABLE', ['viewer'])] }))).toBe(false);
  });

  test('a network failure without GraphQL errors, or no error, is not a refusal', () => {
    expect(isSearchRefused(new ApolloError({ networkError: new Error('offline') }))).toBe(false);
    expect(isSearchRefused(undefined)).toBe(false);
  });
});
