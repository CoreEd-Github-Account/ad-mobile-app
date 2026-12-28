import React, { createContext, useContext } from 'react';

export interface ModalNavHandlers {
  openSearch: () => void;
  openNotifications: () => void;
  openWallet: () => void;
}

const ModalNavContext = createContext<ModalNavHandlers | null>(null);

export const ModalNavProvider = ModalNavContext.Provider;

/** When rendered inside FullScreenModal, routes header Search/Bell/Wallet actions inside the modal. */
export const useModalNav = () => useContext(ModalNavContext);
