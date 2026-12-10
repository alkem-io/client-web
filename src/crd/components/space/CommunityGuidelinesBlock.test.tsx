import { render, screen } from '@testing-library/react';
import { describe, expect, test, vi } from 'vitest';

vi.mock('react-i18next', () => ({
  useTranslation: () => ({ t: (key: string) => key }),
}));

const { CommunityGuidelinesBlock } = await import('./CommunityGuidelinesBlock');

describe('CommunityGuidelinesBlock', () => {
  test('empty guidelines show an editor the hint and the edit button, without the default heading', () => {
    render(<CommunityGuidelinesBlock canEdit={true} onEditClick={() => {}} />);

    expect(screen.getByText('about.guidelinesAdminsOnly')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'about.edit' })).toBeInTheDocument();
    expect(screen.queryByText('about.guidelines')).not.toBeInTheDocument();
  });

  test('guidelines with content and no title of their own keep the default heading', () => {
    render(<CommunityGuidelinesBlock description="Be kind" />);

    expect(screen.getByRole('heading', { name: 'about.guidelines' })).toBeInTheDocument();
  });
});
