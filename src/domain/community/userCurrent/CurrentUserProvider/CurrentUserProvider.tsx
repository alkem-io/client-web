import { createContext } from 'react';
import type { CurrentUserModel } from '../model/CurrentUserModel';

// The value comes from the native viewer (NativeCurrentUserProvider); this default stands before it is provided.
const CurrentUserContext = createContext<CurrentUserModel>({
  platformPrivilegeWrapper: undefined,
  userModel: undefined,
  accountId: undefined,
  loading: true,
  loadingMe: true, // Loading Authentication and Profile data. Once it's false that's enough for showing the page header and avatar.
  verified: false,
  isAuthenticated: false,
  platformRoles: [],
  accountPrivileges: [],
  accountEntitlements: [],
});

export { CurrentUserContext };
