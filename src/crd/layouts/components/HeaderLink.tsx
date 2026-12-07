import { type ComponentPropsWithRef, forwardRef } from 'react';
import { Link, useInRouterContext } from 'react-router-dom';

export const HeaderLink = forwardRef<HTMLAnchorElement, ComponentPropsWithRef<'a'>>(function HeaderLink(
  { href, ...props },
  ref
) {
  const inRouter = useInRouterContext();
  // React Router preserves the href and handles modifiers and cross-origin links.
  return inRouter && href ? <Link {...props} ref={ref} to={href} /> : <a {...props} ref={ref} href={href} />;
});
