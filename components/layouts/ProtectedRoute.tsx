import React, { useEffect, useRef } from 'react';
import { getAuth, onAuthStateChanged } from 'firebase/auth';
import { useRouter } from 'next/router';
import { app, authPersistenceReady } from '@/firebase/firebase.config';
import { useGlobalContext } from '@/features/context/GlolbalContext';
import useUsuario from '@/features/hooks/useUsuario';

interface ProtectedRouteProps {
  children: React.ReactNode;
  allowedRoles?: number[];
}

/**
 * Guard compartido para rutas privadas:
 * - Limpia correctamente la suscripción de `onAuthStateChanged` en Fast Refresh / desmontaje.
 * - Espera a `authStateReady()` antes de redirigir a `/login` por falta de sesión.
 * - Solo evalúa `allowedRoles` cuando `rol` ya está hidratado en `currentUserData`.
 */
const ProtectedRoute: React.FC<ProtectedRouteProps> = ({ children, allowedRoles }) => {
  const router = useRouter();
  const auth = getAuth(app);
  const { getUserData } = useUsuario();
  const { currentUserData } = useGlobalContext();
  const hasFetchedUserRef = useRef(false);

  useEffect(() => {
    let isMounted = true;
    let unsubscribe: (() => void) | undefined;

    const initAuthGuard = async () => {
      try {
        await authPersistenceReady;
        if (typeof (auth as any).authStateReady === 'function') {
          await (auth as any).authStateReady();
        }
      } catch {
        // Continuar con onAuthStateChanged
      }
      if (!isMounted) return;

      unsubscribe = onAuthStateChanged(auth, (user) => {
        if (!isMounted) return;
        if (user) {
          if (!hasFetchedUserRef.current) {
            hasFetchedUserRef.current = true;
            getUserData();
          }
        } else {
          hasFetchedUserRef.current = false;
          if (typeof window !== 'undefined') {
            try {
              localStorage.removeItem('eva_cached_user_profile');
            } catch {
              // ignore
            }
          }
          if (router.pathname !== '/login') {
            console.warn('[ProtectedRoute] Redirigiendo a /login: sin sesión activa en Firebase Auth.');
            const targetUrl =
              router.asPath && router.asPath !== '/login'
                ? `/login?redirect=${encodeURIComponent(router.asPath)}`
                : '/login';
            router.push(targetUrl);
          }
        }
      });
    };

    initAuthGuard();

    return () => {
      isMounted = false;
      if (unsubscribe) {
        unsubscribe();
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const rolRaw =
    currentUserData?.perfil?.rol !== undefined
      ? currentUserData.perfil.rol
      : currentUserData?.rol;

  useEffect(() => {
    if (!allowedRoles || allowedRoles.length === 0) return;
    if (!currentUserData?.dni || rolRaw === undefined || rolRaw === null) return;

    const rol = Number(rolRaw);
    if (!Number.isNaN(rol) && !allowedRoles.includes(rol)) {
      router.push('/login');
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentUserData?.dni, rolRaw]);

  return <>{children}</>;
};

export default ProtectedRoute;
