import React, { useEffect, useMemo, useState } from 'react';
import Head from 'next/head';
import dynamic from 'next/dynamic';
import { useRouter } from 'next/router';
import useUsuario from '@/features/hooks/useUsuario';
import { getAuth, onAuthStateChanged } from 'firebase/auth';
import { useGlobalContext, useGlobalContextDispatch } from '@/features/context/GlolbalContext';
import { AppAction } from '@/features/actions/appAction';
import { app } from '@/firebase/firebase.config';
import { RiLoader4Line, RiEyeLine, RiEyeOffLine } from 'react-icons/ri';
import Image from 'next/image';
import logo from '../assets/cl-logo.webp';
import styles from '@/styles/login.module.css';

const ModalRecuperarContrasena = dynamic(
  () => import('@/modals/ModalRecuperarContrasena'),
  { ssr: false }
);

const initialValue = { usuario: '', contrasena: '' };
const ALLOWED_ROLES = [0, 1, 2, 3, 4, 5];

const Login = () => {
  const auth = useMemo(() => getAuth(app), []);
  const router = useRouter();
  const { signIn } = useUsuario();
  const { currentUserData, loaderLogin, warningLogin } = useGlobalContext();
  const dispatch = useGlobalContextDispatch();
  const [loginValues, setLoginValues] = useState(initialValue);
  const [showPassword, setShowPassword] = useState(false);
  const [capsLockOn, setCapsLockOn] = useState(false);
  const [showRecoverModal, setShowRecoverModal] = useState(false);

  const safeRedirect = useMemo(() => {
    const redirectParam = router.query.redirect;
    return typeof redirectParam === 'string' &&
      redirectParam.startsWith('/') &&
      !redirectParam.startsWith('//')
      ? redirectParam
      : '/inicio';
  }, [router.query.redirect]);

  const resolvedRol = useMemo(() => {
    const rawRol = currentUserData?.perfil?.rol ?? currentUserData?.rol;
    if (rawRol === undefined || rawRol === null || String(rawRol).trim() === '') {
      return null;
    }
    const parsed = Number(rawRol);
    return Number.isNaN(parsed) ? null : parsed;
  }, [currentUserData?.perfil?.rol, currentUserData?.rol]);

  // Precargar la ruta de destino para acelerar la transición tras el login
  useEffect(() => {
    router.prefetch(safeRedirect).catch(() => {
      // Prefetch no crítico
    });
  }, [router, safeRedirect]);

  // Limpiar cualquier advertencia previa al montar /login
  useEffect(() => {
    dispatch({ type: AppAction.WARNING_LOGIN, payload: '' });
  }, [dispatch]);

  // Redirección automática cuando el usuario ya está autenticado y tiene perfil con rol válido
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (user) => {
      if (user && resolvedRol !== null && ALLOWED_ROLES.includes(resolvedRol)) {
        try {
          if (typeof window !== 'undefined') {
            localStorage.setItem('eva_sidebar_collapsed', 'true');
          }
        } catch {
          // Ignorar error de almacenamiento
        }
        dispatch({ type: AppAction.TOGGLE_SIDEBAR_COLLAPSED, payload: true });
        router.replace(safeRedirect);
      }
    });
    return () => unsubscribe();
  }, [auth, resolvedRol, safeRedirect, dispatch, router]);

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (loaderLogin) return;

    const emailTrimmed = loginValues.usuario.trim();
    if (!emailTrimmed || !loginValues.contrasena) {
      dispatch({
        type: AppAction.WARNING_LOGIN,
        payload: 'Ingresa tu correo electrónico y contraseña.',
      });
      return;
    }

    signIn({
      usuario: emailTrimmed,
      contrasena: loginValues.contrasena,
    });
  };

  const handleChangeValuesLogin = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (warningLogin) {
      dispatch({ type: AppAction.WARNING_LOGIN, payload: '' });
    }
    setLoginValues((prev) => ({
      ...prev,
      [e.target.name]: e.target.value,
    }));
  };

  const handlePasswordKeyEvent = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (typeof e.getModifierState === 'function') {
      setCapsLockOn(e.getModifierState('CapsLock'));
    }
  };

  return (
    <>
      <Head>
        <title>Iniciar Sesión | Competence</title>
      </Head>
      <div className={styles.container}>
        <div className={styles.overlay}></div>

        <div className={styles.contentWrapper}>
          <div className={styles.leftColumn}>
            <div className={styles.logoContainer}>
              <Image
                alt="Logo de Competence"
                src={logo}
                width={160}
                height={160}
                priority
                className={styles.logoImage}
              />
            </div>
            <div className={styles.titleContainer}>
              <h1 className={styles.title}>BIENVENIDO A COMPETENCE</h1>
              <p className={styles.subtitle}>
                Plataforma integral para el seguimiento y evaluación del desarrollo de competencias, con las mejores herramientas digitales actualizadas.
              </p>
              <div className={styles.divider}></div>
            </div>
          </div>

          <div className={styles.rightColumn}>
            <div className={styles.loginCard}>
              <div className={styles.cardHeader}>
                <h2 className={styles.cardTitle}>Iniciar Sesión</h2>
                <p className={styles.cardSubtitle}>Ingresa tus credenciales para acceder</p>
              </div>

              <form onSubmit={handleSubmit} className={styles.form} noValidate>
                <div className={styles.inputContainer}>
                  <div className={styles.inputGroup}>
                    <label htmlFor="login-usuario" className={styles.srOnly}>
                      Correo Electrónico
                    </label>
                    <input
                      id="login-usuario"
                      value={loginValues.usuario}
                      onChange={handleChangeValuesLogin}
                      className={styles.input}
                      type="email"
                      inputMode="email"
                      autoComplete="username"
                      autoFocus
                      required
                      disabled={loaderLogin}
                      aria-invalid={Boolean(warningLogin)}
                      placeholder="Correo Electrónico"
                      name="usuario"
                    />
                  </div>
                  <div className={styles.inputGroup}>
                    <label htmlFor="login-contrasena" className={styles.srOnly}>
                      Contraseña
                    </label>
                    <div className={styles.passwordWrapper}>
                      <input
                        id="login-contrasena"
                        value={loginValues.contrasena}
                        onChange={handleChangeValuesLogin}
                        onKeyUp={handlePasswordKeyEvent}
                        onKeyDown={handlePasswordKeyEvent}
                        name="contrasena"
                        type={showPassword ? 'text' : 'password'}
                        autoComplete="current-password"
                        required
                        disabled={loaderLogin}
                        aria-invalid={Boolean(warningLogin)}
                        className={`${styles.input} ${styles.passwordInput}`}
                        placeholder="Contraseña"
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword((prev) => !prev)}
                        disabled={loaderLogin}
                        className={styles.togglePasswordBtn}
                        aria-label={showPassword ? 'Ocultar contraseña' : 'Mostrar contraseña'}
                        aria-pressed={showPassword}
                        title={showPassword ? 'Ocultar contraseña' : 'Mostrar contraseña'}
                      >
                        {showPassword ? (
                          <RiEyeOffLine aria-hidden="true" />
                        ) : (
                          <RiEyeLine aria-hidden="true" />
                        )}
                      </button>
                    </div>
                    {capsLockOn && (
                      <span className={styles.capsLockHint} role="status" aria-live="polite">
                        Bloq Mayús activado
                      </span>
                    )}
                  </div>
                </div>

                <div className={styles.forgotPasswordContainer}>
                  <button
                    type="button"
                    onClick={() => setShowRecoverModal(true)}
                    disabled={loaderLogin}
                    className={styles.forgotPasswordLink}
                  >
                    ¿Olvidaste tu contraseña?
                  </button>
                </div>

                {warningLogin?.length > 0 && (
                  <div className={styles.warning} role="alert" aria-live="polite">
                    {warningLogin}
                  </div>
                )}

                <button
                  type="submit"
                  disabled={loaderLogin}
                  aria-busy={loaderLogin}
                  className={styles.button}
                >
                  {loaderLogin ? (
                    <span className={styles.buttonLoadingContent}>
                      <RiLoader4Line className={styles.loaderIconInline} aria-hidden="true" />
                      <span>Validando datos...</span>
                    </span>
                  ) : (
                    'INGRESAR'
                  )}
                </button>
              </form>
            </div>
          </div>
        </div>
        {showRecoverModal && (
          <ModalRecuperarContrasena onClose={() => setShowRecoverModal(false)} />
        )}
      </div>
    </>
  );
};

export default Login;
