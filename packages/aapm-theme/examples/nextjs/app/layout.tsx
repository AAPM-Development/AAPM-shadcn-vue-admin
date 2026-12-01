// Next.js App Router root layout with the AAPM theme.
// Fonts: the same self-hosted packages as the Vue template (npm i @fontsource-variable/inter
// @fontsource-variable/outfit). Their family names, 'Inter Variable' and 'Outfit Variable', are the
// first entries of the AAPM font stacks, so `font-sans` and `font-display` pick them up unchanged.
// Dark mode: next-themes writes class="dark" (attribute="class") or data-theme="dark"; both switch AAPM.
import type { ReactNode } from 'react'

import { ThemeProvider } from 'next-themes'
import '@fontsource-variable/inter'
import '@fontsource-variable/outfit'

import './globals.css'

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="id" suppressHydrationWarning>
      <body className="bg-background font-sans text-foreground antialiased">
        <ThemeProvider attribute="class" defaultTheme="system" enableSystem disableTransitionOnChange>
          {children}
        </ThemeProvider>
      </body>
    </html>
  )
}
