import { createContext } from 'react';

/**
 * The z-index class for what is portalled to `<body>` (menus, popovers, tooltips, dialogs) from inside a surface
 * that itself sits above their default layer. Unset everywhere else, so they keep that default.
 */
export const OverlayLayerContext = createContext<string | undefined>(undefined);
