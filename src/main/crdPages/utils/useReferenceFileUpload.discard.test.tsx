import { act, fireEvent, render, screen } from '@testing-library/react';
import { useState } from 'react';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import { type ReferenceRow, ReferencesEditor } from '@/crd/forms/references/ReferencesEditor';
import type { StorageConfig } from '@/domain/storage/StorageBucket/useStorageConfig';
import { useReferenceFileUpload } from './useReferenceFileUpload';

vi.mock('react-i18next', () => {
  const t = (key: string) => key;
  return { useTranslation: () => ({ t }) };
});

type Request = { name: string; resolve: () => void };
const requests: Request[] = [];
// Each settled grant's PUT answers the published file, named here after the uploaded file.
const uploadFileMock = vi.fn(
  ({ variables }: { variables: { displayName: string } }) =>
    new Promise(resolve => {
      requests.push({
        name: variables.displayName,
        resolve: () => resolve({ data: { requestUpload: { token: 'tok', url: '/api/storage/bucket/files' } } }),
      });
    })
);

vi.mock('@/core/apollo/generated-v2/apollo-hooks', () => ({ useRequestVisualUploadMutation: () => [uploadFileMock] }));

vi.mock('@/core/ui/notifications/useNotification', () => ({
  useNotification: () => vi.fn(),
}));

const storageConfig: StorageConfig = {
  storageBucketId: '',
  nativeOwner: 'owner-1',
  allowedMimeTypes: [],
  maxFileSize: 1024,
  canUpload: true,
};

const emptyRow: ReferenceRow = { name: '', uri: '', description: '' };

/** A settings tab: one upload hook for the tab's lifetime, a references editor keyed on the
 *  confirmed-Discard generation, and Save withheld while the hook reports uploads. */
function SettingsTab() {
  const upload = useReferenceFileUpload(storageConfig);
  const [resetGeneration, setResetGeneration] = useState(0);
  const [rows, setRows] = useState<ReferenceRow[]>([emptyRow]);
  return (
    <>
      <button
        type="button"
        onClick={() => {
          setRows([emptyRow]);
          setResetGeneration(n => n + 1);
        }}
      >
        discard
      </button>
      <button type="button" disabled={upload.uploading}>
        save
      </button>
      <ReferencesEditor key={resetGeneration} rows={rows} onChange={setRows} onFileUpload={upload.onFileUpload} />
    </>
  );
}

const pick = (files: string[]) =>
  fireEvent.change(document.querySelector('input[type="file"]') as HTMLInputElement, {
    target: { files: files.map(name => new File(['x'], name)) },
  });
const paperclip = () => screen.getByRole('button', { name: 'references.attachFile' });
const save = () => screen.getByRole('button', { name: 'save' });
const uris = () => (screen.getAllByLabelText('references.uriLabel') as HTMLInputElement[]).map(input => input.value);
const settle = async (names: string[]) => {
  for (const name of names) {
    const request = requests.find(r => r.name === name);
    await act(async () => {
      request?.resolve();
      await new Promise(resolve => setTimeout(resolve, 0));
    });
  }
};

beforeEach(() => {
  requests.length = 0;
  uploadFileMock.mockClear();
  vi.stubGlobal(
    'fetch',
    vi.fn(async (_url: string, init: { body: File }) => ({ ok: true, json: async () => ({ id: init.body.name }) }))
  );
});
afterEach(() => vi.unstubAllGlobals());

describe('Discard while a multi-file pick uploads, then a new pick', () => {
  test('the old pick writes nothing and starts no queued file; Save waits for both picks', async () => {
    render(<SettingsTab />);

    pick(['a.pdf', 'b.pdf', 'c.pdf', 'd.pdf']);
    expect(requests.map(r => r.name)).toEqual(['a.pdf', 'b.pdf', 'c.pdf']);
    expect(paperclip()).toBeDisabled();
    expect(save()).toBeDisabled();

    fireEvent.click(screen.getByRole('button', { name: 'discard' }));
    expect(paperclip()).toBeEnabled();
    expect(save()).toBeDisabled();

    pick(['x.pdf', 'y.pdf']);
    expect(requests.map(r => r.name)).toEqual(['a.pdf', 'b.pdf', 'c.pdf', 'x.pdf', 'y.pdf']);

    await settle(['a.pdf', 'b.pdf', 'c.pdf']);
    expect(uploadFileMock).toHaveBeenCalledTimes(5);
    expect(uris()).toEqual(['']);
    expect(save()).toBeDisabled();

    await settle(['x.pdf', 'y.pdf']);
    expect(uris()).toEqual(['/api/files/x.pdf', '/api/files/y.pdf']);
    expect(save()).toBeEnabled();
  });

  test('Save stays withheld while only the old pick is still on the network', async () => {
    render(<SettingsTab />);

    pick(['a.pdf', 'b.pdf']);
    fireEvent.click(screen.getByRole('button', { name: 'discard' }));
    pick(['x.pdf']);
    await settle(['x.pdf']);

    expect(uris()).toEqual(['/api/files/x.pdf']);
    expect(save()).toBeDisabled();

    await settle(['a.pdf', 'b.pdf']);
    expect(uris()).toEqual(['/api/files/x.pdf']);
    expect(save()).toBeEnabled();
  });
});
