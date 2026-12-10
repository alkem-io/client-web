import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createInstance } from 'i18next';
import { I18nextProvider } from 'react-i18next';
import { beforeAll, describe, expect, it, vi } from 'vitest';
import spaceSettingsEn from '@/crd/i18n/spaceSettings/spaceSettings.en.json';
import { TooltipProvider } from '@/crd/primitives/tooltip';
import { MemberSettingsDialog } from './MemberSettingsDialog';
import type { MemberSettingsSubject } from './memberSettingsTypes';

const i18n = createInstance();

beforeAll(async () => {
  await i18n.init({
    lng: 'en',
    resources: { en: { 'crd-spaceSettings': spaceSettingsEn } },
    interpolation: { escapeValue: false },
  });
});

const userSubject = (roles: { isLead: boolean; isAdmin: boolean }): MemberSettingsSubject => ({
  type: 'user',
  id: 'u-1',
  displayName: 'Ada Lovelace',
  ...roles,
});

const renderDialog = (subject: MemberSettingsSubject, onRolesChange = vi.fn().mockResolvedValue(undefined)) => {
  const onOpenChange = vi.fn();
  render(
    <I18nextProvider i18n={i18n}>
      <TooltipProvider>
        <MemberSettingsDialog
          open={true}
          onOpenChange={onOpenChange}
          subject={subject}
          leadGate={{ canAddLead: true, canRemoveLead: true }}
          onRolesChange={onRolesChange}
        />
      </TooltipProvider>
    </I18nextProvider>
  );
  return { onRolesChange, onOpenChange };
};

const leadBox = () => screen.getByRole('checkbox', { name: /lead/i });
const adminBox = () => screen.getByRole('checkbox', { name: /admin/i });
const save = () => userEvent.click(screen.getByRole('button', { name: 'Save' }));

describe('MemberSettingsDialog — saving roles', () => {
  it('sends Lead and Admin together in one call when both are unticked', async () => {
    const { onRolesChange, onOpenChange } = renderDialog(userSubject({ isLead: true, isAdmin: true }));

    await userEvent.click(leadBox());
    await userEvent.click(adminBox());
    await save();

    await waitFor(() => expect(onOpenChange).toHaveBeenCalledWith(false));
    expect(onRolesChange).toHaveBeenCalledTimes(1);
    expect(onRolesChange).toHaveBeenCalledWith('u-1', { isLead: false, isAdmin: false });
  });

  it('carries the untouched role unchanged when only one box is toggled', async () => {
    const { onRolesChange } = renderDialog(userSubject({ isLead: true, isAdmin: false }));

    await userEvent.click(adminBox());
    await save();

    await waitFor(() => expect(onRolesChange).toHaveBeenCalledTimes(1));
    expect(onRolesChange).toHaveBeenCalledWith('u-1', { isLead: true, isAdmin: true });
  });

  it('closes without a write when nothing changed', async () => {
    const { onRolesChange, onOpenChange } = renderDialog(userSubject({ isLead: true, isAdmin: true }));

    await save();

    expect(onOpenChange).toHaveBeenCalledWith(false);
    expect(onRolesChange).not.toHaveBeenCalled();
  });

  it('offers an organization no Admin control and saves its Lead role', async () => {
    const { onRolesChange } = renderDialog({ type: 'organization', id: 'o-1', displayName: 'Acme', isLead: false });

    expect(screen.queryByRole('checkbox', { name: /admin/i })).toBeNull();
    await userEvent.click(leadBox());
    await save();

    await waitFor(() => expect(onRolesChange).toHaveBeenCalledTimes(1));
    expect(onRolesChange).toHaveBeenCalledWith('o-1', { isLead: true, isAdmin: false });
  });

  it('stays open when the save is refused', async () => {
    const { onOpenChange } = renderDialog(
      userSubject({ isLead: true, isAdmin: false }),
      vi.fn().mockRejectedValue(new Error('refused'))
    );

    await userEvent.click(leadBox());
    await save();

    await waitFor(() => expect(screen.getByRole('button', { name: 'Save' })).toBeEnabled());
    expect(onOpenChange).not.toHaveBeenCalledWith(false);
  });
});
