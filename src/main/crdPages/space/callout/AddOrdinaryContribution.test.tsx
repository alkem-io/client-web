import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expect, test, vi } from 'vitest';
import type { PostCardFragment } from '@/core/apollo/generated-v2/graphql-schema';
import { mapPostToCallout } from '../dataMappers/calloutDataMapper';
import { nativePost } from '../dataMappers/nativePostFixtures.test-utils';
import { AddOrdinaryContribution } from './AddOrdinaryContribution';

vi.mock('react-i18next', () => ({ useTranslation: () => ({ t: (key: string) => key }) }));
vi.mock('./LinkContributionAddConnector', () => ({
  LinkContributionAddConnector: ({ open }: { open?: boolean }) => (open ? <div>Link editor</div> : null),
}));
vi.mock('./PostContributionAddConnector', () => ({
  PostContributionAddConnector: ({ open }: { open?: boolean }) => (open ? <div>Post editor</div> : null),
}));

const withChoices = (...allowedResponseTypes: PostCardFragment['allowedResponseTypes']) => {
  const post = nativePost('post');
  return mapPostToCallout({ ...post, allowedResponseTypes, can: { ...post.can, respond: true } }, []);
};

test('keeps Add available and the fallback editor closed when the picked type stops being allowed', async () => {
  const user = userEvent.setup();
  const { rerender } = render(<AddOrdinaryContribution callout={withChoices('post', 'link')} inline={true} />);
  await user.click(screen.getByRole('button', { name: 'common.add' }));
  await user.click(await screen.findByRole('menuitem', { name: 'callout.addLinkOrFile' }));
  expect(screen.getByText('Link editor')).toBeInTheDocument();

  rerender(<AddOrdinaryContribution callout={withChoices('post')} inline={true} />);
  expect(screen.queryByText('Link editor')).not.toBeInTheDocument();
  expect(screen.queryByText('Post editor')).not.toBeInTheDocument();
  await user.click(screen.getByRole('button', { name: 'callout.addPost' }));
  expect(screen.getByText('Post editor')).toBeInTheDocument();
});
