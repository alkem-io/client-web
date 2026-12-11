import { ApolloClient, ApolloLink, ApolloProvider, Observable } from '@apollo/client';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { ReactNode } from 'react';
import { MemoryRouter, Route, Routes, useLocation, useNavigate } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createV2Cache } from '@/core/apollo/v2/createV2ApolloClient';
import { foundationTestData, memberFoundationTestData } from '@/core/foundation/foundationTestData';
import { NativeFoundationContext } from '@/core/foundation/NativeFoundationProvider';
import {
  getGuestName,
  getGuestWhiteboardUrl,
  setGuestName,
} from '@/domain/collaboration/whiteboard/guestAccess/utils/sessionStorage';
import { AssistantProvider, useAssistantContext } from '@/main/assistant/AssistantContext';
import CrdPublicWhiteboardPage from '@/main/crdPages/whiteboard/CrdPublicWhiteboardPage';
import { buildSignUpUrl } from '@/main/routing/urlBuilders';

vi.mock('react-i18next', () => ({
  useTranslation: () => ({ t: (key: string) => key, i18n: { language: 'en' } }),
}));

type DialogProps = {
  entities: { whiteboard: { id: string; profile: { displayName: string }; authorization: { myPrivileges: string[] } } };
  actions: { onCancel: () => void };
  options: { canEdit: boolean; headerActions?: (state: never) => ReactNode };
};
const dialog = vi.fn();
vi.mock('@/main/crdPages/whiteboard/CrdWhiteboardDialog', () => ({
  default: (props: DialogProps) => {
    // The real dialog's assistant rail needs AssistantProvider above it, which src/root.tsx provides (it throws otherwise).
    useAssistantContext();
    dialog(props);
    return (
      <>
        <button type="button" onClick={props.actions.onCancel}>
          {props.entities.whiteboard.profile.displayName}
        </button>
        {props.options.headerActions?.({} as never)}
      </>
    );
  },
}));
vi.mock('@/crd/components/common/ShareButton', () => ({
  ShareButton: ({ url }: { url: string }) => <output aria-label="share url">{url}</output>,
}));

const BOARD = '019a0000-0000-7000-8000-0000000000b1';
const documentRead = (can: { edit: boolean; share: boolean }) => ({
  node: {
    __typename: 'Document',
    id: BOARD,
    url: '/space/board',
    preview: null,
    about: { __typename: 'About', displayName: 'Board' },
    can: { __typename: 'DocumentCan', ...can },
  },
});

type Viewer = 'anonymous' | 'member' | 'guest';
const foundationOf = (viewer: Viewer) => {
  if (viewer === 'anonymous') return foundationTestData();
  const member = memberFoundationTestData();
  return viewer === 'member'
    ? member
    : { ...member, viewer: { ...member.viewer, actor: { ...member.viewer.actor, actorType: 'guest' } } };
};

function setup(
  url: string,
  answers: (Response | Promise<Response>)[],
  {
    viewer = 'anonymous' as Viewer,
    can = { edit: true, share: false },
    readable = true,
    next = undefined as string | undefined,
  } = {}
) {
  // The guest identity is read from the real address, which a MemoryRouter does not move.
  window.history.replaceState(null, '', url);
  const exchanges: unknown[] = [];
  vi.stubGlobal(
    'fetch',
    vi.fn(async (_input: RequestInfo | URL, init?: RequestInit) => {
      exchanges.push({ body: JSON.parse(String(init?.body)), credentials: init?.credentials });
      const answer = answers.shift();
      if (!answer) throw new Error('Unexpected exchange');
      return answer;
    })
  );
  const reads: { name: string; variables: Record<string, unknown> }[] = [];
  const client = new ApolloClient({
    cache: createV2Cache(),
    link: new ApolloLink(
      operation =>
        new Observable(observer => {
          reads.push({ name: operation.operationName, variables: operation.variables });
          observer.next({ data: readable ? documentRead(can) : { node: null } });
          observer.complete();
        })
    ),
  });
  const foundation = foundationOf(viewer) as ReturnType<typeof foundationTestData>;
  const Location = () => <output aria-label="location">{useLocation().pathname + useLocation().search}</output>;
  const GoTo = ({ next }: { next?: string }) => {
    const navigate = useNavigate();
    return next ? (
      <button type="button" onClick={() => navigate(next)}>
        next link
      </button>
    ) : null;
  };
  render(
    <ApolloProvider client={client}>
      <NativeFoundationContext
        value={{ data: foundation, loading: false, error: undefined, refetch: async () => ({}) as never }}
      >
        <AssistantProvider>
          <MemoryRouter initialEntries={[url]}>
            <Routes>
              <Route path="/public/whiteboard/:whiteboardId" element={<CrdPublicWhiteboardPage />} />
              <Route path="*" element={<Location />} />
            </Routes>
            <Routes>
              <Route path="*" element={<GoTo next={next} />} />
            </Routes>
          </MemoryRouter>
        </AssistantProvider>
      </NativeFoundationContext>
    </ApolloProvider>
  );
  return { exchanges, reads };
}

const json = (status: number, body: unknown) =>
  new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });

// A visitor who already entered a name in this tab; the name prompt has its own tests below.
beforeEach(() => setGuestName('Earlier Visitor'));
afterEach(() => {
  vi.unstubAllGlobals();
  dialog.mockClear();
  sessionStorage.clear();
  window.history.replaceState(null, '', '/');
});

describe('the public whiteboard page redeems its offer, then opens the admitted Document', () => {
  it('exchanges the bare alias and opens the returned target with the access the offer grants', async () => {
    const { exchanges, reads } = setup('/public/whiteboard/legacy-id', [
      json(200, { actorId: '019a0000-0000-7000-8000-0000000000a1', targetId: BOARD }),
    ]);
    expect(await screen.findByRole('button', { name: 'Board' })).toBeVisible();
    expect(exchanges).toEqual([{ body: { whiteboard: 'legacy-id' }, credentials: 'same-origin' }]);
    expect(reads).toEqual([{ name: 'PublicWhiteboardDocument', variables: { id: BOARD } }]);
    expect(screen.getByRole('status', { name: 'share url' }).textContent).toMatch(/\/public\/whiteboard\/legacy-id$/);
    const { entities, options } = dialog.mock.calls[dialog.mock.calls.length - 1][0] as DialogProps;
    expect(entities.whiteboard.id).toBe(BOARD);
    expect(entities.whiteboard.authorization.myPrivileges).toEqual(['READ', 'UPDATE_CONTENT']);
    expect(options.canEdit).toBe(true);
  });

  it("exchanges an issued link's token from the URL fragment", async () => {
    const { exchanges } = setup(
      `/public/whiteboard/${BOARD}#offer=b64url-token`,
      [json(200, { actorId: '019a0000-0000-7000-8000-0000000000a1', targetId: BOARD })],
      { can: { edit: false, share: false } }
    );
    expect(await screen.findByRole('button', { name: 'Board' })).toBeVisible();
    expect(exchanges).toEqual([{ body: { token: 'b64url-token' }, credentials: 'same-origin' }]);
    expect((dialog.mock.calls[0][0] as DialogProps).options.canEdit).toBe(false);
  });

  it.each([
    ['invalid_offer', 400, 'invalidOffer'],
    ['exchange_unavailable', 503, 'serverError'],
  ])('shows the refusal %s with its reason and leaves the board unopened', async (code, status, wording) => {
    const { reads } = setup(`/public/whiteboard/${BOARD}`, [json(status, { error: code })]);
    expect(await screen.findByText(`error.${wording}.title`)).toBeVisible();
    expect(screen.getByText(`error.${wording}.message`)).toBeVisible();
    expect(dialog).not.toHaveBeenCalled();
    expect(reads).toEqual([]);
  });

  it('refuses an unavailable offer when the viewer has no grant of their own on the board', async () => {
    const { reads } = setup(`/public/whiteboard/${BOARD}`, [json(404, { error: 'offer_unavailable' })], {
      readable: false,
    });
    expect(await screen.findByText('error.notFound.title')).toBeVisible();
    expect(dialog).not.toHaveBeenCalled();
    expect(reads).toEqual([{ name: 'PublicWhiteboardDocument', variables: { id: BOARD } }]);
  });

  it("opens the board by the viewer's own grant when the alias has no live offer (signed up from a guest link)", async () => {
    setup(`/public/whiteboard/${BOARD}`, [json(404, { error: 'offer_unavailable' })], { viewer: 'member' });
    expect(await screen.findByRole('button', { name: 'Board' })).toBeVisible();
  });

  it('keeps a refused issued link refused for a viewer who could read the board, with no native read', async () => {
    const { exchanges, reads } = setup(
      `/public/whiteboard/${BOARD}#offer=revoked-token`,
      [json(404, { error: 'offer_unavailable' })],
      { viewer: 'member' }
    );
    expect(await screen.findByText('error.notFound.title')).toBeVisible();
    expect(exchanges).toEqual([{ body: { token: 'revoked-token' }, credentials: 'same-origin' }]);
    expect(reads).toEqual([]);
    expect(dialog).not.toHaveBeenCalled();
  });

  it('exchanges an empty #offer= as an empty token, never as the bare alias', async () => {
    const { exchanges } = setup(`/public/whiteboard/${BOARD}#offer=`, [json(400, { error: 'invalid_offer' })]);
    expect(await screen.findByText('error.invalidOffer.title')).toBeVisible();
    expect(exchanges).toEqual([{ body: { token: '' }, credentials: 'same-origin' }]);
  });

  it('shares the admitted issued link with its token', async () => {
    setup(`/public/whiteboard/${BOARD}#offer=b64url-token`, [json(200, { actorId: 'guest', targetId: BOARD })]);
    expect(await screen.findByRole('status', { name: 'share url' })).toHaveTextContent(
      `/public/whiteboard/${BOARD}#offer=b64url-token`
    );
  });

  it('shows no previous board while a changed link is being admitted', async () => {
    let answerNext: (response: Response) => void = () => undefined;
    const pending = new Promise<Response>(resolve => {
      answerNext = resolve;
    });
    const { exchanges } = setup(
      `/public/whiteboard/${BOARD}#offer=first-token`,
      [json(200, { actorId: 'guest', targetId: BOARD }), pending],
      { next: `/public/whiteboard/${BOARD}#offer=second-token` }
    );
    expect(await screen.findByRole('button', { name: 'Board' })).toBeVisible();
    await userEvent.click(screen.getByRole('button', { name: 'next link' }));
    await waitFor(() => expect(screen.queryByRole('button', { name: 'Board' })).toBeNull());
    expect(exchanges).toEqual([
      { body: { token: 'first-token' }, credentials: 'same-origin' },
      { body: { token: 'second-token' }, credentials: 'same-origin' },
    ]);
    answerNext(json(404, { error: 'offer_unavailable' }));
    expect(await screen.findByText('error.notFound.title')).toBeVisible();
    expect(screen.queryByRole('button', { name: 'Board' })).toBeNull();
  });

  it('exchanges again after an ended session, then opens the board', async () => {
    const { exchanges } = setup(`/public/whiteboard/${BOARD}`, [
      json(401, { error: 'session_ended' }),
      json(200, { actorId: '019a0000-0000-7000-8000-0000000000a1', targetId: BOARD }),
    ]);
    await userEvent.click(await screen.findByRole('button', { name: 'error.retry' }));
    expect(await screen.findByRole('button', { name: 'Board' })).toBeVisible();
    expect(exchanges).toHaveLength(2);
  });

  it.each(['anonymous', 'guest'] as const)(
    'sends a %s visitor to sign up on close, keeping the issued link only in local return state',
    async viewer => {
      window.sessionStorage.clear();
      setGuestName('Earlier Visitor');
      setup(`/public/whiteboard/${BOARD}#offer=b64url-token`, [json(200, { actorId: 'guest', targetId: BOARD })], {
        viewer,
      });
      await userEvent.click(await screen.findByRole('button', { name: 'Board' }));
      await waitFor(() =>
        expect(screen.getByRole('status', { name: 'location' })).toHaveTextContent(
          buildSignUpUrl(`/public/whiteboard/${BOARD}`)
        )
      );
      expect(screen.getByRole('status', { name: 'location' })).not.toHaveTextContent('b64url-token');
      expect(getGuestWhiteboardUrl()).toBe(`/public/whiteboard/${BOARD}#offer=b64url-token`);
    }
  );

  it('returns a signed-in visitor, who kept their own session, to /home when the board closes', async () => {
    setup(`/public/whiteboard/${BOARD}`, [json(200, { actorId: 'member', targetId: BOARD })], { viewer: 'member' });
    await userEvent.click(await screen.findByRole('button', { name: 'Board' }));
    await waitFor(() => expect(screen.getByRole('status', { name: 'location' })).toHaveTextContent('/home'));
  });
});

describe('the public whiteboard page names its visitor before the board opens (RUL-03)', () => {
  const admit = () => [json(200, { actorId: '019a0000-0000-7000-8000-0000000000a1', targetId: BOARD })];

  it('asks a visitor for a name, and opens the board under that name', async () => {
    sessionStorage.clear();
    setup(`/public/whiteboard/${BOARD}#offer=tok`, admit());

    const name = await screen.findByRole('textbox');
    expect(dialog).not.toHaveBeenCalled();
    await userEvent.type(name, '  Ada Lovelace ');
    await userEvent.click(screen.getByRole('button', { name: 'join.joinButton' }));

    expect(await screen.findByRole('button', { name: 'Board' })).toBeInTheDocument();
    expect(getGuestName()).toBe('Ada Lovelace');
  });

  it('keeps the board closed on a name that is not allowed', async () => {
    sessionStorage.clear();
    setup(`/public/whiteboard/${BOARD}#offer=tok`, admit());

    await userEvent.type(await screen.findByRole('textbox'), '<Ada>');
    await userEvent.tab();

    expect(screen.getByRole('button', { name: 'join.joinButton' })).toBeDisabled();
    // The refusal is worded from the translations, never the validator's English text.
    expect(screen.getByText('join.error.invalidCharacters')).toBeVisible();
    expect(dialog).not.toHaveBeenCalled();
    expect(getGuestName()).toBeNull();
  });

  it('asks a returning guest session too, when this tab has no name yet', async () => {
    sessionStorage.clear();
    setup(`/public/whiteboard/${BOARD}#offer=tok`, admit(), { viewer: 'guest' });

    expect(await screen.findByRole('textbox')).toBeInTheDocument();
    expect(dialog).not.toHaveBeenCalled();
  });

  it('opens the board for a signed-in person without asking, under their first name and initial', async () => {
    sessionStorage.clear();
    const member = memberFoundationTestData().viewer.actor as { firstName: string; lastName: string };
    setup(`/public/whiteboard/${BOARD}#offer=tok`, admit(), { viewer: 'member' });

    expect(await screen.findByRole('button', { name: 'Board' })).toBeInTheDocument();
    expect(screen.queryByRole('textbox')).not.toBeInTheDocument();
    expect(getGuestName()).toBe(`${member.firstName} ${member.lastName[0].toUpperCase()}`);
  });
});
