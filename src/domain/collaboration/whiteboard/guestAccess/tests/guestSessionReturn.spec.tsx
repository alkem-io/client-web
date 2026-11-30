import { act, renderHook } from '@testing-library/react';
import type { PropsWithChildren } from 'react';
import { MemoryRouter, useLocation } from 'react-router-dom';
import { describe, expect, it } from 'vitest';
import { useGuestSessionReturn } from '../hooks/useGuestSessionReturn';
import { setGuestWhiteboardUrl } from '../utils/sessionStorage';

describe('the way back from sign-up to a guest board', () => {
  it('is offered for a stored board without a typed guest name and returns with the issued link intact', () => {
    window.sessionStorage.clear();
    setGuestWhiteboardUrl('/public/whiteboard/019a0000-0000-7000-8000-0000000000b1#offer=b64url-token');
    const wrapper = ({ children }: PropsWithChildren) => (
      <MemoryRouter initialEntries={['/sign_up']}>{children}</MemoryRouter>
    );
    const { result } = renderHook(() => ({ back: useGuestSessionReturn(), location: useLocation() }), { wrapper });
    expect(result.current.back.shouldShowNotification).toBe(true);
    act(() => result.current.back.handleBackToWhiteboard());
    expect(result.current.location.pathname).toBe('/public/whiteboard/019a0000-0000-7000-8000-0000000000b1');
    expect(result.current.location.hash).toBe('#offer=b64url-token');
  });
});
