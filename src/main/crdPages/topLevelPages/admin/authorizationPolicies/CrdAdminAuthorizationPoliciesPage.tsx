import { useId, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  useNativeAccessInspectionMutation,
  useNativeAccessInspectionUsersQuery,
} from '@/core/apollo/generated-v2/apollo-hooks';
import type { NativeAccessInspectionMutation } from '@/core/apollo/generated-v2/graphql-schema';
import { OWN_ERROR_HANDLING } from '@/core/apollo/graphqlLinks/ownErrorHandling';
import { useServerErrorMessage } from '@/core/apollo/hooks/useApolloErrorHandler';
import { UserPrivilegesLookup } from '@/crd/components/admin/authorizationPolicies/UserPrivilegesLookup';
import { Badge } from '@/crd/primitives/badge';
import { Button } from '@/crd/primitives/button';
import { Input } from '@/crd/primitives/input';

const uuid = /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;

const CrdAdminAuthorizationPoliciesPage = () => {
  const { t } = useTranslation('crd-admin');
  const { t: translateError } = useTranslation();
  const serverErrorMessage = useServerErrorMessage();
  const targetInputId = useId();
  const actorInputId = useId();
  const [target, setTarget] = useState('');
  const [actor, setActor] = useState('');
  const [search, setSearch] = useState('');
  const [result, setResult] = useState<NativeAccessInspectionMutation['inspectAccess'] | string>();
  const request = useRef(0);
  const { data: directory, loading: searching } = useNativeAccessInspectionUsersQuery({
    variables: { terms: search.trim() },
    skip: !search.trim(),
  });
  const [inspect, { loading }] = useNativeAccessInspectionMutation({
    errorPolicy: 'all',
    context: OWN_ERROR_HANDLING,
  });
  const valid = uuid.test(target.trim()) && uuid.test(actor.trim());

  const edit = (value: string, setValue: (value: string) => void) => {
    request.current += 1;
    setResult(undefined);
    setValue(value);
  };

  const submit = async () => {
    if (!valid || loading) return;
    const generation = ++request.current;
    setResult(undefined);
    try {
      const answer = await inspect({ variables: { actor: actor.trim(), target: target.trim() } });
      if (generation !== request.current) return;
      setResult(
        answer.data?.inspectAccess ??
          serverErrorMessage({ graphQLErrors: answer.errors }, t('authPolicies.inspectionUnavailable'))
      );
    } catch (error) {
      if (generation === request.current) {
        setResult(serverErrorMessage(error, translateError('apollo.errors.network.generic')));
      }
    }
  };

  return (
    <div className="flex flex-col gap-6">
      <form
        className="flex flex-col gap-2 sm:flex-row sm:items-end"
        onSubmit={event => {
          event.preventDefault();
          void submit();
        }}
      >
        <label htmlFor={targetInputId} className="flex flex-1 flex-col gap-1">
          {t('authPolicies.targetId')}
          <Input id={targetInputId} value={target} onChange={event => edit(event.target.value, setTarget)} />
        </label>
        <label htmlFor={actorInputId} className="flex flex-1 flex-col gap-1">
          {t('authPolicies.actorId')}
          <Input id={actorInputId} value={actor} onChange={event => edit(event.target.value, setActor)} />
        </label>
        <Button type="submit" disabled={!valid || loading}>
          {t('authPolicies.lookup')}
        </Button>
      </form>
      <UserPrivilegesLookup
        searchTerm={search}
        onSearchTermChange={setSearch}
        users={(directory?.actors.edges ?? []).map(({ node }) => ({
          id: node.id,
          label: node.about?.displayName ?? node.id,
        }))}
        loadingUsers={searching}
        onSelectUser={id => edit(id, setActor)}
      />
      {typeof result === 'string' && <p role="alert">{result}</p>}
      {result && typeof result !== 'string' && (
        <section className="flex flex-col gap-3">
          <h3 className="text-subheader font-semibold">{t('authPolicies.grantedPrivileges')}</h3>
          {result.privileges.length ? (
            <div className="flex flex-wrap gap-1">
              {result.privileges.map(privilege => (
                <Badge key={privilege} variant="secondary">
                  {privilege}
                </Badge>
              ))}
            </div>
          ) : (
            <p>{t('authPolicies.noPrivileges')}</p>
          )}
          <h3 className="text-subheader font-semibold">{t('authPolicies.proofs')}</h3>
          {result.proofs == null ? (
            <output>{t('authPolicies.proofsUnavailable')}</output>
          ) : (
            <ul className="flex flex-col gap-2">
              {result.proofs.map(proof => (
                <li
                  key={JSON.stringify([
                    proof.grantId,
                    proof.criterion,
                    proof.privilege,
                    proof.path,
                    proof.implicationId,
                  ])}
                  className="rounded-lg border border-border p-3 break-all"
                >
                  <Badge variant="outline">{proof.privilege}</Badge> {t('authPolicies.provenance', proof)}{' '}
                  {proof.implicationId != null && t('authPolicies.implication', { id: proof.implicationId })}{' '}
                  <span>{[proof.origin, ...proof.path].join(' → ')}</span>
                </li>
              ))}
            </ul>
          )}
        </section>
      )}
    </div>
  );
};

export default CrdAdminAuthorizationPoliciesPage;
