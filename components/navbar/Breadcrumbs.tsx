import React, { useMemo } from 'react';
import { useRouter } from 'next/router';
import Link from 'next/link';
import { IoIosArrowForward } from 'react-icons/io';
import { AiOutlineHome } from 'react-icons/ai';
import { InicioPalette } from '@/components/inicio/inicioPalettes';
import styles from './navbar.module.css';

const NON_NAVIGABLE_PATHS = new Set([
  '/admin',
  '/docentes',
  '/dashboard',
  '/especialistas',
  '/directores',
  '/admin/evaluaciones/evaluacion',
]);

interface BreadcrumbsProps {
  palette?: InicioPalette;
}

const Breadcrumbs: React.FC<BreadcrumbsProps> = () => {
  const router = useRouter();

  const breadcrumbs = useMemo(() => {
    const rawPath = router?.asPath || '/';
    const pathWithoutQuery = rawPath.split('?')[0];
    const pathSegments = pathWithoutQuery.split('/').filter((v) => v.length > 0);

    return pathSegments.map((segment, index) => {
      const href = '/' + pathSegments.slice(0, index + 1).join('/');

      let title = segment.replace(/-/g, ' ');
      if (
        title.length > 20 ||
        /^\d+$/.test(title) ||
        /^[0-9a-fA-F]{24}$/.test(title) ||
        title === '[id]'
      ) {
        title = 'Detalles';
      } else {
        title = title.replace(/\b\w/g, (char) => char.toUpperCase());
      }

      return { href, title };
    });
  }, [router?.asPath]);

  if (breadcrumbs.length === 0) return null;

  return (
    <nav aria-label="Ruta de navegación" className="hidden md:block min-w-0 max-w-full">
      <ol className="inline-flex items-center gap-1 sm:gap-1.5 max-w-full">
        <li className="inline-flex items-center shrink-0">
          <Link
            prefetch={false}
            href="/inicio"
            aria-label="Ir a Inicio"
            title="Inicio"
            className={`inline-flex items-center justify-center min-w-[32px] min-h-[32px] px-1.5 rounded-lg transition-all duration-150 focus:outline-none focus-visible:ring-2 focus-visible:ring-white/70 focus-visible:ring-offset-1 ${styles.breadcrumbHomeBtn}`}
          >
            <AiOutlineHome aria-hidden="true" className="w-4 h-4" />
          </Link>
        </li>

        {breadcrumbs.map((crumb, index) => {
          const isLast = index === breadcrumbs.length - 1;
          const isNavigable = !NON_NAVIGABLE_PATHS.has(crumb.href.toLowerCase());

          return (
            <React.Fragment key={crumb.href}>
              <li
                aria-hidden="true"
                className={`${
                  isLast ? 'inline-flex' : 'hidden md:inline-flex'
                } items-center opacity-55 shrink-0`}
                style={{
                  color: 'var(--color-navbar-contrast, var(--color-principal-contrast, #ffffff))',
                }}
              >
                <IoIosArrowForward className="w-3.5 h-3.5" />
              </li>
              <li
                className={`${
                  isLast ? 'inline-flex min-w-0' : 'hidden md:inline-flex shrink-0'
                } items-center`}
              >
                {isLast ? (
                  <span
                    aria-current="page"
                    data-testid="navbar-breadcrumb-current"
                    className={`inline-flex items-center min-h-[28px] px-2.5 py-0.5 rounded-lg text-xs font-extrabold tracking-wide backdrop-blur-xs truncate max-w-[140px] xsm:max-w-[200px] sm:max-w-[260px] ${styles.breadcrumbCurrent}`}
                    style={{
                      color:
                        'var(--color-navbar-contrast, var(--color-principal-contrast, #ffffff))',
                    }}
                    title={crumb.title}
                  >
                    {crumb.title}
                  </span>
                ) : isNavigable ? (
                  <Link
                    prefetch={false}
                    href={crumb.href}
                    className={`inline-flex items-center min-h-[28px] px-2 py-0.5 rounded-lg text-xs font-semibold transition-all whitespace-nowrap focus:outline-none focus-visible:ring-2 focus-visible:ring-white/70 focus-visible:ring-offset-1 ${styles.breadcrumbLink}`}
                  >
                    {crumb.title}
                  </Link>
                ) : (
                  <span
                    className="inline-flex items-center min-h-[28px] px-1.5 py-0.5 text-xs font-medium opacity-70 whitespace-nowrap cursor-default"
                    style={{
                      color:
                        'var(--color-navbar-contrast, var(--color-principal-contrast, #ffffff))',
                    }}
                  >
                    {crumb.title}
                  </span>
                )}
              </li>
            </React.Fragment>
          );
        })}
      </ol>
    </nav>
  );
};

export default Breadcrumbs;
