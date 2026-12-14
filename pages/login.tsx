import React, { useEffect, useState } from 'react'
import { useRouter } from 'next/router'
import useUsuario from '@/features/hooks/useUsuario'
import { getAuth, onAuthStateChanged } from 'firebase/auth'
import { useGlobalContext, useGlobalContextDispatch } from '@/features/context/GlolbalContext'
import { AppAction } from '@/features/actions/appAction'
import { app } from '@/firebase/firebase.config'
import { RiLoader4Line } from 'react-icons/ri'
import Image from 'next/image'
import logo from '../assets/cl-logo.webp'
import styles from '@/styles/login.module.css'
import ModalRecuperarContrasena from '@/modals/ModalRecuperarContrasena'

const initialValue = { usuario: "", contrasena: "" }
const Login = () => {
  const auth = getAuth(app)
  const router = useRouter()
  const { signIn } = useUsuario()
  const { currentUserData, loaderLogin, warningLogin } = useGlobalContext()
  const dispatch = useGlobalContextDispatch()
  const [loginValues, setLoginValues] = useState(initialValue)
  const [showRecoverModal, setShowRecoverModal] = useState(false)

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (user) => {
      if (user && currentUserData.perfil?.rol) {
        const redirectParam = router.query.redirect;
        const safeRedirect =
          typeof redirectParam === 'string' &&
          redirectParam.startsWith('/') &&
          !redirectParam.startsWith('//')
            ? redirectParam
            : '/inicio';

        if ([1, 2, 3, 4, 5].includes(currentUserData.perfil.rol)) {
          try {
            if (typeof window !== 'undefined') {
              localStorage.setItem('eva_sidebar_collapsed', 'true');
            }
          } catch {
            // Ignorar error de almacenamiento
          }
          dispatch({ type: AppAction.TOGGLE_SIDEBAR_COLLAPSED, payload: true });
          router.push(safeRedirect);
        }
      }
    });
    return () => unsubscribe();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentUserData.perfil?.rol, loaderLogin, warningLogin, router.query.redirect])

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    signIn(loginValues)
  }

  const handleChangeValuesLogin = (e: React.ChangeEvent<HTMLInputElement>) => {
    setLoginValues({
      ...loginValues,
      [e.target.name]: e.target.value
    })
  }

  return (
    <div className={styles.container}>
      <div className={styles.overlay}></div>

      <div className={styles.contentWrapper}>
        <div className={styles.leftColumn}>
          <div className={styles.logoContainer}>
            <Image
              alt="logo"
              src={logo}
              width={160}
              height={160}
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

            <form onSubmit={handleSubmit} className={styles.form}>
              <div className={styles.inputContainer}>
                <div className={styles.inputGroup}>
                  <input
                    onChange={handleChangeValuesLogin}
                    className={styles.input}
                    type="email"
                    placeholder="Correo Electrónico"
                    name="usuario"
                  />
                </div>
                <div className={styles.inputGroup}>
                  <input
                    onChange={handleChangeValuesLogin}
                    name="contrasena"
                    type="password"
                    className={styles.input}
                    placeholder="Contraseña"
                  />
                </div>
              </div>

              <div className={styles.forgotPasswordContainer}>
                <button
                  type="button"
                  onClick={() => setShowRecoverModal(true)}
                  className={styles.forgotPasswordLink}
                >
                  ¿Olvidaste tu contraseña?
                </button>
              </div>

              {loaderLogin ? (
                <div className={styles.loaderContainer}>
                  <RiLoader4Line className={styles.loaderIcon} />
                  <span className={styles.loaderText}>Validando datos...</span>
                </div>
              ) : (
                <>
                  {warningLogin?.length > 0 && (
                    <span className={styles.warning}>
                      * {warningLogin}
                    </span>
                  )}
                  <button className={styles.button}>
                    INGRESAR
                  </button>
                </>
              )}
            </form>
          </div>
        </div>
      </div>
      {showRecoverModal && (
        <ModalRecuperarContrasena onClose={() => setShowRecoverModal(false)} />
      )}
    </div>
  )
}

export default Login