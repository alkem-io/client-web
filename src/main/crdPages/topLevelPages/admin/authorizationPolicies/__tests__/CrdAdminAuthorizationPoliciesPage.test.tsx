import { MockedProvider, type MockedResponse } from '@apollo/client/testing';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { GraphQLError } from 'graphql';
import { describe, expect, test, vi } from 'vitest';
import {
  NativeAccessInspectionDocument,
  NativeAccessInspectionUsersDocument,
} from '@/core/apollo/generated-v2/apollo-hooks';
import CrdAdminAuthorizationPoliciesPage from '../CrdAdminAuthorizationPoliciesPage';

vi.mock('react-i18next', () => ({
  useTranslation: () => ({ t: (key: string) => key }),
}));

const actor = 'ae19d400-28ac-4cd7-97ce-ce75132e526d';
const target = '00000000-0000-0000-0000-000000000001';
const root = 'e3ddbd45-c809-4d54-bd7d-7abbeadb3b93';
const request = { query: NativeAccessInspectionDocument, variables: { actor, target } };

const form = () => ({
  target: screen.getByRole('textbox', { name: 'authPolicies.targetId' }),
  actor: screen.getByRole('textbox', { name: 'authPolicies.actorId' }),
  inspect: screen.getByRole('button', { name: 'authPolicies.lookup' }),
});

const mount = (mocks: MockedResponse[]) =>
  render(
    <MockedProvider mocks={mocks} addTypename={false}>
      <CrdAdminAuthorizationPoliciesPage />
    </MockedProvider>
  );

describe('CrdAdminAuthorizationPoliciesPage', () => {
  test('uses the directory only as a picker and sends one inspection on explicit submit', async () => {
    const result = vi.fn(() => ({
      data: { inspectAccess: { privileges: ['READ'], proofs: null } },
      errors: [
        new GraphQLError('Unavailable', { path: ['inspectAccess', 'proofs'], extensions: { code: 'UNAVAILABLE' } }),
      ],
    }));
    mount([
      {
        request: { query: NativeAccessInspectionUsersDocument, variables: { terms: 'Ada' } },
        result: { data: { actors: { edges: [{ node: { id: actor, about: { displayName: 'Ada Example' } } }] } } },
      },
      { request, result },
    ]);
    const user = userEvent.setup();
    const fields = form();
    await user.click(fields.target);
    await user.paste(target);
    expect(fields.inspect).toBeDisabled();
    await user.click(screen.getByPlaceholderText('authPolicies.userSearchPlaceholder'));
    await user.paste('Ada');
    await user.click(await screen.findByRole('button', { name: 'Ada Example' }));
    expect(fields.actor).toHaveValue(actor);
    expect(result).not.toHaveBeenCalled();
    await user.click(fields.inspect);
    expect(await screen.findByText('READ')).toBeInTheDocument();
    expect(screen.getByText('authPolicies.proofsUnavailable')).toBeInTheDocument();
    expect(screen.queryByRole('alert')).toBeNull();
    expect(result).toHaveBeenCalledTimes(1);
  });

  test('renders provenance and clears a previous verdict on a whole-operation refusal', async () => {
    mount([
      {
        request,
        result: {
          data: {
            inspectAccess: {
              privileges: ['UPDATE'],
              proofs: [
                {
                  grantId: 7,
                  criterion: 9,
                  origin: root,
                  path: [target],
                  privilege: 'UPDATE',
                  basePrivilege: 'READ',
                  implicationId: 11,
                },
              ],
            },
          },
        },
      },
      {
        request,
        result: {
          data: null,
          errors: [new GraphQLError('Forbidden', { extensions: { code: 'FORBIDDEN' } })],
        },
      },
      { request, error: new Error('Connection lost') },
    ]);
    const user = userEvent.setup();
    const fields = form();
    await user.click(fields.target);
    await user.paste(target);
    await user.click(fields.actor);
    await user.paste(actor);
    await user.click(fields.inspect);
    expect(await screen.findByText(`${root} → ${target}`)).toBeInTheDocument();
    expect(screen.getByText('authPolicies.implication', { exact: false })).toBeInTheDocument();
    await user.click(fields.inspect);
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'apollo.errors.userMessages.authorization.forbiddenPolicy'
    );
    expect(screen.queryByText('UPDATE')).toBeNull();
    await user.click(fields.inspect);
    expect(await screen.findByRole('alert')).toHaveTextContent('apollo.errors.network.generic');
    expect(screen.queryByText('UPDATE')).toBeNull();
  });

  test('does not restore a delayed result after either input changes, and renders an admitted empty verdict', async () => {
    mount([
      { request, delay: 150, result: { data: { inspectAccess: { privileges: ['UPDATE'], proofs: [] } } } },
      { request, result: { data: { inspectAccess: { privileges: [], proofs: [] } } } },
    ]);
    const user = userEvent.setup();
    const fields = form();
    await user.click(fields.target);
    await user.paste(target);
    await user.click(fields.actor);
    await user.paste(actor);
    await user.click(fields.inspect);
    await user.clear(fields.actor);
    await user.click(fields.actor);
    await user.paste(actor);
    await waitFor(() => expect(fields.inspect).toBeEnabled());
    expect(screen.queryByText('UPDATE')).toBeNull();
    await user.click(fields.inspect);
    expect(await screen.findByText('authPolicies.noPrivileges')).toBeInTheDocument();
    await user.clear(fields.target);
    expect(screen.queryByText('authPolicies.noPrivileges')).toBeNull();
  });
});
