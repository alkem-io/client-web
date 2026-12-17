import { ApolloError } from '@apollo/client';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { GraphQLError } from 'graphql';
import { beforeEach, describe, expect, test, vi } from 'vitest';
import { NativeConfigurationDocument } from '@/core/apollo/generated-v2/apollo-hooks';
import type { NativeConfigurationQuery } from '@/core/apollo/generated-v2/graphql-schema';
import { createV2Cache } from '@/core/apollo/v2/createV2ApolloClient';
import { foundationTestData } from '@/core/foundation/foundationTestData';
import CrdAdminLogoPage from '../CrdAdminLogoPage';

vi.mock('react-i18next', () => ({
  useTranslation: () => ({ t: (key: string) => key }),
}));

const notify = vi.fn();
vi.mock('@/core/ui/notifications/useNotification', () => ({ useNotification: () => notify }));
const handleError = vi.fn();
vi.mock('@/core/apollo/hooks/useApolloErrorHandler', () => ({ useApolloErrorHandler: () => handleError }));

let mockLogo = '';
let mockSaving = false;
const setLogo = vi.fn();
vi.mock('@/core/apollo/generated-v2/apollo-hooks', async importOriginal => ({
  ...(await importOriginal<typeof import('@/core/apollo/generated-v2/apollo-hooks')>()),
  useNativeConfigurationQuery: () => ({ data: { config: { platformId: 'platform', logo: mockLogo } } }),
  useSetPlatformLogoMutation: () => [setLogo, { loading: mockSaving }],
}));

const radio = (id: string) => screen.getByRole('radio', { name: `logo.options.${id}` });
const save = () => screen.getByRole('button', { name: 'logo.save' });

describe('CrdAdminLogoPage', () => {
  beforeEach(() => {
    mockLogo = '';
    mockSaving = false;
    setLogo.mockReset();
    notify.mockReset();
    handleError.mockReset();
  });

  test('selects the stored logo and keeps Save disabled until the choice changes', async () => {
    mockLogo = 'halloween';
    const { unmount } = render(<CrdAdminLogoPage />);
    expect(radio('halloween')).toBeChecked();
    expect(save()).toBeDisabled();
    await userEvent.click(radio('easter'));
    expect(save()).toBeEnabled();
    unmount();

    mockLogo = '';
    render(<CrdAdminLogoPage />);
    expect(radio('standard')).toBeChecked();
  });

  test('Save is disabled while the save is in flight', async () => {
    mockSaving = true;
    render(<CrdAdminLogoPage />);
    await userEvent.click(radio('easter'));
    expect(save()).toBeDisabled();
  });

  test('saving sends only the logo key', async () => {
    render(<CrdAdminLogoPage />);
    await userEvent.click(radio('halloween'));
    await userEvent.click(save());

    expect(setLogo).toHaveBeenCalledTimes(1);
    const options = setLogo.mock.calls[0][0];
    expect(options.variables).toEqual({ platformId: 'platform', value: { logo: 'halloween' } });

    const cache = createV2Cache();
    cache.writeQuery({ query: NativeConfigurationDocument, data: { config: foundationTestData().config } });
    options.update(cache);
    expect(cache.readQuery<NativeConfigurationQuery>({ query: NativeConfigurationDocument })?.config.logo).toBe(
      'halloween'
    );

    options.onCompleted();
    expect(notify).toHaveBeenCalledTimes(1);
    expect(notify).toHaveBeenCalledWith('logo.saved', 'success');
  });

  test('a refused save is reported once by the error handler and keeps the selection', async () => {
    const refusal = new ApolloError({
      graphQLErrors: [new GraphQLError('refused', { extensions: { code: 'FORBIDDEN' } })],
    });
    setLogo.mockImplementation((options: { onError: (error: ApolloError) => void }) => options.onError(refusal));
    render(<CrdAdminLogoPage />);
    await userEvent.click(radio('halloween'));
    await userEvent.click(save());

    expect(handleError).toHaveBeenCalledTimes(1);
    expect(handleError).toHaveBeenCalledWith(refusal);
    expect(notify).not.toHaveBeenCalledWith(expect.anything(), 'success');
    expect(radio('halloween')).toBeChecked();
  });
});
