import { createContext, useContext, type ReactNode } from 'react';

import { mobileTheme, type MobileTheme } from './theme';

const ThemeContext = createContext<MobileTheme>(mobileTheme);

export function ThemeProvider({ children }: { children: ReactNode }) {
  return <ThemeContext.Provider value={mobileTheme}>{children}</ThemeContext.Provider>;
}

export function useTheme(): MobileTheme {
  return useContext(ThemeContext);
}
