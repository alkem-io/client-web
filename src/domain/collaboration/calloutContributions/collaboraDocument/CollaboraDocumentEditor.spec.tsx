/** @vitest-environment jsdom */
import { MockedProvider, type MockedResponse } from '@apollo/client/testing';
import '@testing-library/jest-dom/vitest';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { OpenCollaboraDocumentDocument } from '@/core/apollo/generated-v2/apollo-hooks';
import { render, screen, waitFor } from '@/main/test/testUtils';
import CollaboraDocumentEditor from './CollaboraDocumentEditor';

const DOC_ID = 'doc-1';
const EXPIRES_AT = '2032-01-23T11:00:00Z';

function urlMock(editorUrl: string): MockedResponse {
  return {
    request: { query: OpenCollaboraDocumentDocument, variables: { id: DOC_ID } },
    result: {
      data: { openDocument: { __typename: 'DocumentSession', editorUrl, expiresAt: EXPIRES_AT } },
    },
  };
}

// Keeps a single MockedProvider (and its client) mounted while the reconnect nonce changes,
// so the second fetch consumes the second mock — reproducing a real in-place reconnect.
function Harness({ onAccessTokenTTL }: { onAccessTokenTTL: (milliseconds: number) => void }) {
  const [nonce, setNonce] = useState(0);
  return (
    <>
      <button type="button" onClick={() => setNonce(n => n + 1)}>
        bump
      </button>
      <CollaboraDocumentEditor
        collaboraDocumentId={DOC_ID}
        reconnectNonce={nonce}
        onAccessTokenTTL={onAccessTokenTTL}
      />
    </>
  );
}

describe('CollaboraDocumentEditor reconnect remount', () => {
  it('adopts a freshly-issued URL and remounts the iframe when the reconnect nonce changes', async () => {
    const onAccessTokenTTL = vi.fn();
    render(
      <MockedProvider mocks={[urlMock('https://collabora.test/first'), urlMock('https://collabora.test/second')]}>
        <Harness onAccessTokenTTL={onAccessTokenTTL} />
      </MockedProvider>
    );

    await waitFor(() =>
      expect(document.querySelector('iframe')).toHaveAttribute('src', 'https://collabora.test/first')
    );
    const firstIframe = document.querySelector('iframe');
    expect(firstIframe).not.toBeNull();
    expect(onAccessTokenTTL).toHaveBeenCalledWith(Date.parse(EXPIRES_AT));
    expect(firstIframe).toHaveAttribute('allow', 'clipboard-read; clipboard-write');

    await userEvent.click(screen.getByRole('button', { name: 'bump' }));

    // The old first-URL pin is gone: the fresh fetch adopts the new URL.
    await waitFor(() =>
      expect(document.querySelector('iframe')).toHaveAttribute('src', 'https://collabora.test/second')
    );
    // …and `key={reconnectNonce}` forces a real remount — a brand-new iframe node, not just a
    // src swap on the existing element (which would keep the dead Collabora session alive).
    expect(document.querySelector('iframe')).not.toBe(firstIframe);
  });
});
