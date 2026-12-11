// copied from https://reactrouter.com/web/guides/scroll-restoration/scroll-to-top
// If a route doesn't require scrolling to top the `Route` component can be extended with option to enable/diable
// scrolling on top.

import { useEffect, useRef } from 'react';
import { useLocation, useNavigationType } from 'react-router-dom';

export interface NavigationState {
  keepScroll?: boolean;
}

export default function ScrollToTop() {
  const { state, pathname } = useLocation();
  const navigationType = useNavigationType();
  const previousKeptScroll = useRef(false);

  useEffect(() => {
    const keepScroll = (state as NavigationState | undefined)?.keepScroll === true;
    // An entry that kept the scroll shows the same page as the entry beneath it
    // (a dialog route over its page), so going Back out of it keeps the scroll too.
    const isBackOutOfKeptScroll = navigationType === 'POP' && previousKeptScroll.current;
    previousKeptScroll.current = keepScroll;
    if (!keepScroll && !isBackOutOfKeptScroll) {
      window.scrollTo(0, 0);
    }
  }, [state, pathname]);

  return null;
}
