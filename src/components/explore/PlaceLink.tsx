import type { ComponentProps, MouseEvent } from 'react'
import { Link } from 'react-router-dom'

/**
 * A link to a place page that morphs the tapped photo into the place hero.
 * The view transition name is given to the tapped image only, just before navigation,
 * and taken off again afterwards so names never clash.
 */
export function PlaceLink({ slug, onClick, ...p }: Omit<ComponentProps<typeof Link>, 'to'> & { slug: string }) {
  const tag = (e: MouseEvent<HTMLAnchorElement>) => {
    onClick?.(e)
    const el = e.currentTarget.querySelector<HTMLElement>('[data-morph]')
    document.querySelectorAll<HTMLElement>('[style*="place-hero"]').forEach((x) => { x.style.viewTransitionName = '' })
    if (el) { el.style.viewTransitionName = 'place-hero'; window.setTimeout(() => { el.style.viewTransitionName = '' }, 900) }
  }
  return <Link to={`/app/place/${slug}`} viewTransition onClick={tag} {...p} />
}
