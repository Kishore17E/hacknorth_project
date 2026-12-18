import { LinkProvider } from '@astryxdesign/core/Link'
import { Theme } from '@astryxdesign/core/theme'
import { forwardRef, type AnchorHTMLAttributes, type ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { useSettings } from '../../context/SettingsContext'
import { defaultThemeSlug, themes } from '../../astryx-themes'

/** Astryx's Stone theme around the whole app, in the light or dark mode the person chose in Settings. */
export function AstryxTheme({ children }: { children: ReactNode }) {
  const { resolvedTheme } = useSettings()
  return <Theme theme={themes[defaultThemeSlug]} mode={resolvedTheme}>{children}</Theme>
}

/** Astryx links (SideNav items, Buttons with href, Link) go through React Router, so pages change without a reload. */
const RouterLink = forwardRef<HTMLAnchorElement, AnchorHTMLAttributes<HTMLAnchorElement> & { href?: string }>(function RouterLink({ href = '', ...rest }, ref) {
  const external = /^([a-z]+:|#|\/\/)/i.test(href)
  return external ? <a ref={ref} href={href} {...rest} /> : <Link ref={ref} to={href} {...rest} />
})

export function AstryxLinks({ children }: { children: ReactNode }) {
  return <LinkProvider component={RouterLink}>{children}</LinkProvider>
}
