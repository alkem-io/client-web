import { ApolloClient, ApolloLink, ApolloProvider } from '@apollo/client';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useEffect, useState } from 'react';
import { expect, test, vi } from 'vitest';
import { PostCardFragmentDoc } from '@/core/apollo/generated-v2/apollo-hooks';
import { createV2Cache } from '@/core/apollo/v2/createV2ApolloClient';
import { mapPostToCallout } from '../dataMappers/calloutDataMapper';
import { nativePost, nativeResponse } from '../dataMappers/nativePostFixtures.test-utils';
import { CalloutDetailDialogConnector } from './CalloutDetailDialogConnector';

vi.mock('react-i18next', () => ({
  useTranslation: () => ({ t: (key: string) => key, i18n: { language: 'en' } }),
  Trans: ({ i18nKey }: { i18nKey: string }) => i18nKey,
}));
vi.mock('./CalloutSettingsConnector', () => ({ CalloutSettingsConnector: () => null }));
vi.mock('./CalloutShareDialog', () => ({ CalloutShareDialog: () => null }));
vi.mock('@/core/ui/notifications/useNotification', () => ({ useNotification: () => vi.fn() }));
vi.mock('@/main/crdPages/topLevelPages/common/useSendMessageHandler', () => ({
  useMessageContributor: () => vi.fn(),
}));
vi.mock('@/domain/space/hooks/useSpacePage', () => ({
  usePostResponses: () => ({ responses: [nativeResponse('task')] }),
}));
// What counts as typed text is covered by the hook's own tests; here one box reports it.
vi.mock('../hooks/useCrdRoomComments', () => ({
  useCrdRoomComments: ({ onUnsavedTextChange }: { onUnsavedTextChange?: (unsaved: boolean) => void }) => {
    const [text, setText] = useState('');
    const unsaved = text !== '';
    useEffect(() => {
      onUnsavedTextChange?.(unsaved);
      return () => onUnsavedTextChange?.(false);
    }, [unsaved, onUnsavedTextChange]);
    return {
      thread: null,
      commentInput: <textarea aria-label="comment" value={text} onChange={event => setText(event.target.value)} />,
      commentCount: 0,
    };
  },
}));

const room = { __typename: 'Room' as const, id: 'room-1', messageCount: 0, can: { react: false, deleteAny: false } };
const post = nativePost('p1', { responseKind: 'text', responseCount: 1, room });

/** Keeps the connector mounted while closed, as the feed does. */
function Host({ onClosed, task }: { onClosed: () => void; task: boolean }) {
  const [open, setOpen] = useState(true);
  const callout = mapPostToCallout(post, [], 'space-1');
  callout.settings.contribution.commentsEnabled = true;
  return (
    <>
      <button type="button" onClick={() => setOpen(true)}>
        reopen
      </button>
      <CalloutDetailDialogConnector
        open={open}
        onOpenChange={next => {
          setOpen(next);
          if (!next) onClosed();
        }}
        callout={callout}
        {...(task && { elevated: true, initialContributionId: 'task' })}
      />
    </>
  );
}

function setup(task = false) {
  const client = new ApolloClient({ cache: createV2Cache(), link: ApolloLink.empty() });
  client.writeFragment({ fragment: PostCardFragmentDoc, fragmentName: 'PostCard', id: 'Post:p1', data: post });
  const onClosed = vi.fn();
  // Radix blocks pointer events on the page behind a dialog; the outside click lands on its overlay.
  const user = userEvent.setup({ pointerEventsCheck: 0 });
  render(
    <ApolloProvider client={client}>
      <Host onClosed={onClosed} task={task} />
    </ApolloProvider>
  );
  return { onClosed, user };
}

type User = ReturnType<typeof userEvent.setup>;
const box = () => screen.getByRole('textbox', { name: 'comment', hidden: true });
const overlay = () => document.querySelector('[data-slot="dialog-overlay"]') as HTMLElement;
const waysToClose: [string, (user: User) => Promise<void>][] = [
  ['X', user => user.click(screen.getByRole('button', { name: 'calloutDialog.close' }))],
  ['Escape', user => user.keyboard('{Escape}')],
  ['an outside click', user => user.click(overlay())],
];

test.each(waysToClose)('closing by %s with typed text asks first, and cancelling keeps the text', async (_, close) => {
  const { onClosed, user } = setup();
  await user.type(box(), 'Half a thought');
  await close(user);

  const prompt = screen.getByRole('alertdialog');
  expect(onClosed).not.toHaveBeenCalled();
  await user.click(within(prompt).getByRole('button', { name: 'dialogs.discardChanges.cancel' }));

  expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument();
  expect(onClosed).not.toHaveBeenCalled();
  expect(box()).toHaveValue('Half a thought');
});

test.each(waysToClose)('closing by %s with nothing typed closes at once', async (_, close) => {
  const { onClosed, user } = setup();
  await close(user);

  expect(onClosed).toHaveBeenCalledOnce();
  expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument();
});

test('confirming closes and discards, so the reopened dialog starts empty', async () => {
  const { onClosed, user } = setup();
  await user.type(box(), 'Half a thought');
  await user.keyboard('{Escape}');
  await user.click(screen.getByRole('button', { name: 'dialogs.discardChanges.confirm' }));

  expect(onClosed).toHaveBeenCalledOnce();
  expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument();
  await user.click(screen.getByRole('button', { name: 'reopen' }));
  expect(box()).toHaveValue('');
  await user.keyboard('{Escape}');
  expect(onClosed).toHaveBeenCalledTimes(2);
});

test("a task's own close control asks too, with the prompt above the task dialog", async () => {
  const { onClosed, user } = setup(true);
  await user.type(box(), 'Half a thought');
  await user.click(screen.getByRole('button', { name: 'postPreview.close' }));

  expect(onClosed).not.toHaveBeenCalled();
  expect(box().closest('[role="dialog"]')).toHaveClass('z-[110]');
  expect(screen.getByRole('alertdialog')).toHaveClass('z-[120]');
  expect(document.querySelector('[data-slot="alert-dialog-overlay"]')).toHaveClass('z-[120]');
});
