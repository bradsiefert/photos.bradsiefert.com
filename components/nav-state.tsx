"use client";

import { createContext, useContext, useState } from "react";

type NavState = {
  open: boolean;
  toggle: () => void;
};

const NavStateContext = createContext<NavState | null>(null);

export function NavStateProvider({ children }: { children: React.ReactNode }) {
  const [open, setOpen] = useState(false);

  return (
    <NavStateContext.Provider value={{ open, toggle: () => setOpen((value) => !value) }}>
      {children}
    </NavStateContext.Provider>
  );
}

export function useNavState() {
  const value = useContext(NavStateContext);
  if (!value) {
    throw new Error("Navigation state is missing");
  }
  return value;
}
