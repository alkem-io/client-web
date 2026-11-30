import { AuthorizationPrivilege } from '@/core/apollo/generated/graphql-schema';
import { useMemoDocumentQuery } from '@/core/apollo/generated-v2/apollo-hooks';

export type MemoDocumentModel = {
  id: string;
  displayName: string;
  url?: string;
  /** The served Document.can verdicts in the privilege terms the memo dialog gates on. */
  myPrivileges: AuthorizationPrivilege[];
  /** The served Document.can.sign verdict. */
  canSign: boolean;
};

/** The memo dialog's document, read from the native node: its name, link and the server's verdicts. */
const useMemoManager = ({ id }: { id: string | undefined }) => {
  const { data, loading, refetch } = useMemoDocumentQuery({ variables: { id: id ?? '' }, skip: !id });
  const document = data?.node?.__typename === 'Document' ? data.node : undefined;
  const memo: MemoDocumentModel | undefined = document && {
    id: document.id,
    displayName: document.about?.displayName ?? '',
    url: document.url ?? undefined,
    myPrivileges: [
      ...(document.can.edit ? [AuthorizationPrivilege.Contribute, AuthorizationPrivilege.UpdateContent] : []),
      ...(document.can.rename ? [AuthorizationPrivilege.Update] : []),
      ...(document.can.delete ? [AuthorizationPrivilege.Delete] : []),
    ],
    canSign: document.can.sign,
  };
  const refreshMemo = async () => {
    if (id) await refetch({ id });
  };
  return { memo, loading, refreshMemo };
};

export default useMemoManager;
