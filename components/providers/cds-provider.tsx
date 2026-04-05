"use client";

import { ThemeProvider, MediaQueryProvider } from '@coinbase/cds-web/system';
import { PortalProvider } from '@coinbase/cds-web/overlays/PortalProvider';
import { defaultTheme } from '@coinbase/cds-web/themes/defaultTheme';
import { useTheme } from 'next-themes';
import { ReactNode, useEffect, useState } from 'react';

function CDSThemeSync({ children }: { children: ReactNode }) {
  const { resolvedTheme } = useTheme();
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  // Always use dark theme to prevent white flash (since we're forcing dark mode)
  const colorScheme = 'dark';

  return (
    <ThemeProvider theme={defaultTheme} activeColorScheme={colorScheme}>
      <PortalProvider>
        {children}
      </PortalProvider>
    </ThemeProvider>
  );
}

/** Wrap outside next-themes ThemeProvider */
export function CDSMediaProvider({ children }: { children: ReactNode }) {
  return <MediaQueryProvider>{children}</MediaQueryProvider>;
}

/** Wrap inside next-themes ThemeProvider so useTheme() works */
export function CDSThemeProvider({ children }: { children: ReactNode }) {
  return <CDSThemeSync>{children}</CDSThemeSync>;
}
