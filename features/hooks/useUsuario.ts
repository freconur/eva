import { Estudiante, LoginData, Region, User } from '../types/types';
import {
  browserLocalPersistence,
  getAuth,
  onAuthStateChanged,
  setPersistence,
  signInWithEmailAndPassword,
  signOut,
} from 'firebase/auth';
import { useGlobalContext, useGlobalContextDispatch } from '../context/GlolbalContext';
// import { getFirestore, doc, getDoc } from "firebase/firestore/lite"
import { AppAction } from '../actions/appAction';

import { app } from '@/firebase/firebase.config';
import axios from 'axios';
import { ToastContainer, toast } from 'react-toastify';
import {
  onSnapshot,
  where,
  query,
  getFirestore,
  doc,
  getDoc,
  setDoc,
  collection,
  getDocs,
  orderBy,
  updateDoc,
  deleteDoc,
  increment,
  deleteField,
  serverTimestamp,
  limit,
  arrayUnion,
  arrayRemove,
} from 'firebase/firestore';
import { currentYear } from '@/fuctions/dates';
import { preloadAndCacheUserPhoto } from '../utils/userPhotoCache';
const useUsuario = () => {
  const URL_API = 'https://api-ugel-production.up.railway.app/';
  /* const URL_API = "http://localhost:3001/" */
  const auth = getAuth(app);
  const db = getFirestore(app);
  const { currentUserData, docentesDeDirectores, usuariosDirectores } = useGlobalContext();
  const dispatch = useGlobalContextDispatch();

  const checkAuditReadOnly = (): boolean => {
    if (typeof window !== 'undefined' && sessionStorage.getItem('audited_user')) {
      const realAdminStr = sessionStorage.getItem('real_admin_user');
      if (realAdminStr) {
        try {
          const realAdmin = JSON.parse(realAdminStr);
          const rol = Number(realAdmin.rol || realAdmin.perfil?.rol);
          const rolNombre = realAdmin.perfil?.nombre?.toLowerCase() || '';
          if (rol === 4 || rol === 5 || rolNombre.includes('admin')) {
            return false;
          }
        } catch (e) {
          console.error('Error al verificar real_admin_user:', e);
        }
      }
      toast.warning('Modo de Auditoría: No se permite modificar información en este modo.');
      return true;
    }
    return false;
  };

  const getUsersDirectores = () => {
    if (!currentUserData?.region) return () => {};
    const q = query(
      collection(db, 'usuarios'),
      where('rol', '==', 2),
      where('region', '==', Number(currentUserData.region)),
      orderBy('rol', 'asc')
    );
    const unsubscribe = onSnapshot(q, (querysanpshot) => {
      const arryaDirectores: User[] = [];
      querysanpshot.forEach((doc) => {
        arryaDirectores.push(doc.data());
      });
      dispatch({
        type: AppAction.USUARIOS_DIRECTORES,
        payload: arryaDirectores,
      });
    });
    return unsubscribe;
  };
  const getDirectorById = async (dni: string) => {
    dispatch({ type: AppAction.WARNING_USUARIO_NO_ENCONTRADO, payload: '' });
    const pathRef = doc(db, 'usuarios', `${dni}`);
    await getDoc(pathRef).then((res) => {
      if (res.exists()) {
        dispatch({ type: AppAction.DATA_DIRECTOR, payload: res.data() });
      } else {
        dispatch({
          type: AppAction.WARNING_USUARIO_NO_ENCONTRADO,
          payload: 'no se encontro usuario prueba con otro dni',
        });
      }
    });
  };
  const updateDirector = async (dniDirector: string, data: User) => {
    if (checkAuditReadOnly()) return;
    const pathRef = doc(db, 'usuarios', `${dniDirector}`);
    await updateDoc(pathRef, data).then((res) => {
      dispatch({ type: AppAction.DATA_DIRECTOR, payload: {} });
    });
  };

  const getUser = async (id: string) => {
    const auditedUserStr = typeof window !== 'undefined' ? sessionStorage.getItem('audited_user') : null;
    let targetDocId = id as string;
    let auditedUserFallback: any = null;

    if (auditedUserStr) {
      try {
        auditedUserFallback = JSON.parse(auditedUserStr);
        if (auditedUserFallback?.dni) {
          targetDocId = String(auditedUserFallback.dni);
        } else if (auditedUserFallback?.id) {
          targetDocId = String(auditedUserFallback.id);
        }
      } catch (e) {
        console.error('Error parsing audited_user from sessionStorage:', e);
      }
    }

    const refUser = doc(db, 'usuarios', targetDocId);
    let user;
    try {
      user = await getDoc(refUser);
    } catch (error) {
      console.error('Error al obtener perfil del usuario:', error);
      dispatch({ type: AppAction.LOADER_LOGIN, payload: false });
      dispatch({
        type: AppAction.WARNING_LOGIN,
        payload: 'No se pudo cargar tu perfil. Verifica tu conexión e inténtalo nuevamente.',
      });
      return;
    }

    if (user.exists()) {
      const userData = user.data();
      if (!auditedUserStr && userData?.activo === false) {
        try {
          await signOut(auth);
        } catch {
          // Ignorar error de signOut
        }
        if (typeof window !== 'undefined') {
          try {
            localStorage.removeItem('eva_cached_user_profile');
          } catch {
            // Ignorar error de almacenamiento
          }
        }
        dispatch({ type: AppAction.LOADER_LOGIN, payload: false });
        dispatch({
          type: AppAction.WARNING_LOGIN,
          payload:
            'Tu cuenta se encuentra inactiva (dada de baja). Comunícate con tu institución o UGEL.',
        });
        return;
      }

      const userPayload = {
        ...userData,
        id: user.id,
        nombres: userData?.nombres || '',
        apellidos: userData?.apellidos || '',
        dni: userData?.dni || '',
        foto: userData?.foto || '',
        institucion: userData?.institucion || '',
        dniDirector: userData?.dniDirector || '',
        modular: userData?.modular || '',
        perfil: userData?.perfil || {},
        region: userData?.region || 0,
        rol: userData?.rol || 0,
        nivelDeInstitucion: userData?.nivelDeInstitucion || [],
        nivel: userData?.nivel || 0,
        nivelesInstitucion: userData?.nivelesInstitucion || [],
        area: userData?.area,
        caracteristicaCurricular: userData?.caracteristicaCurricular,
        distrito: userData?.distrito || '',
        email: userData?.email || '',
        celular: userData?.celular || '',
        tipoGestion: userData?.tipoGestion || undefined,
        seguridad: userData?.seguridad || undefined,
        debeCambiarContrasena: userData?.debeCambiarContrasena || false,
        asignaciones: userData?.asignaciones || [],
        grados: userData?.grados || [],
        secciones: userData?.secciones || [],
        activo: userData?.activo !== false,
        motivoBaja: userData?.motivoBaja || '',
        fechaBaja: userData?.fechaBaja || null,
        dadoDeBajaPor: userData?.dadoDeBajaPor || '',
        permisoEvolucionEstudiantes: userData?.permisoEvolucionEstudiantes === true,
      };

      // Si está en modo auditoría, sincronizar sessionStorage; si es sesión normal, persistir caché local para render inmediato
      if (typeof window !== 'undefined') {
        if (auditedUserStr) {
          sessionStorage.setItem('audited_user', JSON.stringify(userPayload));
        } else {
          try {
            localStorage.setItem('eva_cached_user_profile', JSON.stringify(userPayload));
          } catch {
            // Ignorar si localStorage excede cuota
          }
        }
      }

      if (userPayload.foto) {
        void preloadAndCacheUserPhoto(userPayload.foto);
      }

      dispatch({ type: AppAction.LOADER_LOGIN, payload: false });
      dispatch({
        type: AppAction.CURRENT_USER_DATA,
        payload: userPayload,
      });
    } else if (auditedUserFallback) {
      // Fallback a los datos de auditoría en memoria si no se pudo cargar el doc
      dispatch({ type: AppAction.LOADER_LOGIN, payload: false });
      dispatch({
        type: AppAction.CURRENT_USER_DATA,
        payload: auditedUserFallback,
      });
    } else {
      dispatch({ type: AppAction.LOADER_LOGIN, payload: false });
      dispatch({
        type: AppAction.WARNING_LOGIN,
        payload:
          'No se encontró el perfil asociado a tu cuenta. Comunícate con tu institución o UGEL.',
      });
    }
  };

  const getRegiones = async () => {
    const regionRef = collection(db, 'region');
    const queryRegiones = await getDocs(regionRef);
    const arrayRegiones: Region[] = [];
    queryRegiones.forEach((doc) => {
      arrayRegiones.push(doc.data());
    });

    dispatch({ type: AppAction.REGIONES, payload: arrayRegiones });
  };
  const signIn = async (loginData: LoginData) => {
    const email = (loginData.usuario || '').trim();
    const password = loginData.contrasena || '';

    if (!email || !password) {
      dispatch({
        type: AppAction.WARNING_LOGIN,
        payload: 'Ingresa tu correo electrónico y contraseña.',
      });
      return;
    }

    dispatch({ type: AppAction.LOADER_LOGIN, payload: true });
    dispatch({ type: AppAction.WARNING_LOGIN, payload: '' });

    // Limpiar cualquier sesión de auditoría residual antes de autenticar
    if (typeof window !== 'undefined') {
      try {
        sessionStorage.removeItem('audited_user');
        sessionStorage.removeItem('real_admin_user');
      } catch {
        // Ignorar error de almacenamiento
      }
    }

    try {
      const response = await signInWithEmailAndPassword(auth, email, password);

      // Refrescar custom claims en segundo plano sin bloquear la lectura del perfil
      void response.user.getIdToken(true).catch((error) => {
        console.warn('Error al refrescar token:', error);
      });

      // Al iniciar sesión, el sidebar inicia plegado por defecto
      try {
        if (typeof window !== 'undefined') {
          localStorage.setItem('eva_sidebar_collapsed', 'true');
        }
      } catch {
        // Ignorar error de almacenamiento
      }
      dispatch({ type: AppAction.TOGGLE_SIDEBAR_COLLAPSED, payload: true });

      await getUser(response.user.uid);
    } catch (error: any) {
      dispatch({ type: AppAction.LOADER_LOGIN, payload: false });
      if (error) {
        let message = 'El correo o la contraseña son incorrectos.';
        switch (error?.code) {
          case 'auth/user-disabled':
            message =
              'Tu cuenta se encuentra inactiva (dada de baja). Comunícate con tu institución o UGEL.';
            break;
          case 'auth/too-many-requests':
            message =
              'Demasiados intentos fallidos. Espera unos minutos antes de volver a intentar.';
            break;
          case 'auth/network-request-failed':
            message =
              'No se pudo conectar con el servidor. Verifica tu conexión a internet.';
            break;
          case 'auth/invalid-email':
            message = 'El formato del correo electrónico no es válido.';
            break;
        }
        dispatch({
          type: AppAction.WARNING_LOGIN,
          payload: message,
        });
      }
    }
  };
  const logout = () => {
    signOut(auth);
    if (typeof window !== 'undefined') {
      try {
        localStorage.removeItem('eva_cached_user_profile');
        sessionStorage.removeItem('audited_user');
        sessionStorage.removeItem('real_admin_user');
      } catch {
        // ignore
      }
    }
    dispatch({
      type: AppAction.CURRENT_USER_DATA,
      payload: {},
    });
  };

  const getUserData = () => {
    if (auth.currentUser) {
      getUser(auth.currentUser.uid);
      return;
    }
    const unsubscribe = onAuthStateChanged(auth, (currentUser) => {
      unsubscribe();
      if (currentUser) {
        getUser(currentUser.uid);
      }
    });
  };

  // Función para verificar los custom claims del usuario actual
  const checkCustomClaims = async () => {
    try {
      const currentUser = auth.currentUser;
      if (!currentUser) {
        console.log('No hay usuario autenticado');
        return null;
      }

      const token = await currentUser.getIdTokenResult(true);
      console.log('Custom claims del usuario:', token.claims);

      return token.claims;
    } catch (error) {
      console.error('Error al obtener custom claims:', error);
      return null;
    }
  };

  const createNewEspecialista = async (data: User) => {
    if (checkAuditReadOnly()) return;
    console.log('data', data)
    dispatch({ type: AppAction.LOADER_PAGES, payload: true });
    try {
      const { functions } = await import('@/firebase/firebase.config');
      const { httpsCallable } = await import('firebase/functions');
      const crearUsuarioFn = httpsCallable(functions, 'crearUsuario');

      const result = await crearUsuarioFn({
        email: `${data.dni}@competencelab.com`,
        password: `${data.dni}`,
        dni: `${data.dni}`,
        rol: data.perfil?.rol || 4, // Rol de especialista
        data: {
          ...data,
          dniEspecialistaRegional: currentUserData.rol === 5 ? currentUserData.dni : undefined,
        }
      });

      const resData = result.data as any;
      if (resData.exists === true) {
        // Podrías manejar el warning aquí si fuera necesario
      }

      dispatch({ type: AppAction.LOADER_PAGES, payload: false });
    } catch (error) {
      console.log('error', error);
      dispatch({ type: AppAction.LOADER_PAGES, payload: false });
    }
  };

  const createNewDirector = async (data: User): Promise<{ success: boolean; exists?: boolean; message?: string }> => {
    if (checkAuditReadOnly()) return { success: false, message: 'Modo de Auditoría: No se permite crear directores.' };
    console.log('data', data);
    dispatch({ type: AppAction.LOADER_PAGES, payload: true });
    try {
      const { functions } = await import('@/firebase/firebase.config');
      const { httpsCallable } = await import('firebase/functions');
      const crearUsuarioFn = httpsCallable(functions, 'crearUsuario');

      const result = await crearUsuarioFn({
        email: `${data.dni}@competencelab.com`,
        password: `${data.dni}`,
        dni: `${data.dni}`,
        rol: data.perfil?.rol || 2, // Rol de director
        data: {
          ...data,
          // Campos específicos si fueran necesarios
        }
      });

      const resData = result.data as any;

      if (resData.exists === true) {
        dispatch({
          type: AppAction.WARNING_USUARIO_EXISTE,
          payload: `${data.dni} ${resData.warning || 'ya existe'}`,
        });
        dispatch({ type: AppAction.LOADER_PAGES, payload: false });
        return { success: false, exists: true, message: resData.warning };
      } else {
        dispatch({ type: AppAction.WARNING_USUARIO_EXISTE, payload: '' });
        dispatch({ type: AppAction.LOADER_PAGES, payload: false });
        return { success: true };
      }
    } catch (error: any) {
      console.log('error', error);
      dispatch({ type: AppAction.LOADER_PAGES, payload: false });
      return { success: false, message: error.message || 'Error desconocido' };
    }
  };

  const createMassiveDirectors = async (directores: any[]): Promise<{ success: boolean; message?: string; detalles?: any }> => {
    if (checkAuditReadOnly()) return { success: false, message: 'Modo de Auditoría: No se permite la carga masiva.' };
    dispatch({ type: AppAction.LOADER_PAGES, payload: true });
    try {
      const { functions } = await import('@/firebase/firebase.config');
      const { httpsCallable } = await import('firebase/functions');
      const crearDirectoresMasivoFn = httpsCallable(functions, 'crearDirectoresMasivo');

      const result = await crearDirectoresMasivoFn({ directores });
      const resData = result.data as any;

      dispatch({ type: AppAction.LOADER_PAGES, payload: false });
      return { success: resData.success, message: resData.message, detalles: resData.detalles };

    } catch (error: any) {
      console.error('Error createMassiveDirectors', error);
      dispatch({ type: AppAction.LOADER_PAGES, payload: false });
      return { success: false, message: error.message || 'Error desconocido' };
    }
  };

  const crearNuevoDocente = async (
    data: User
  ): Promise<{ success: boolean; exists?: boolean; warning?: string; message?: string }> => {
    if (checkAuditReadOnly()) {
      return {
        success: false,
        message: 'Modo de Auditoría: No se permite registrar docentes.',
      };
    }
    dispatch({ type: AppAction.LOADER_PAGES, payload: true });
    console.log('data', data);
    try {
      const { functions } = await import('@/firebase/firebase.config');
      const { httpsCallable } = await import('firebase/functions');
      const crearUsuarioFn = httpsCallable(functions, 'crearUsuario');

      const result = await crearUsuarioFn({
        email: `${data.dni}@competencelab.com`,
        password: `${data.dni}`,
        dni: `${data.dni}`,
        rol: 3, // Rol de docente
        data: {
          institucion: currentUserData.institucion,
          dniDirector: currentUserData.dni,
          region: currentUserData.region,
          area: currentUserData.area,
          distrito: currentUserData.distrito,
          ...data,
        }
      });

      const resData = result.data as any;

      if (resData?.exists === true || resData?.success === false) {
        const warningMsg = `${data.dni} ${resData?.warning || 'ya existe'}`;
        console.log('ya existe el usuario');
        dispatch({
          type: AppAction.WARNING_USUARIO_EXISTE,
          payload: warningMsg,
        });
        dispatch({ type: AppAction.LOADER_PAGES, payload: false });
        return {
          success: false,
          exists: Boolean(resData?.exists),
          warning: warningMsg,
          message: warningMsg,
        };
      } else {
        console.log('usuario creado exitosamente via Cloud Function');
        dispatch({ type: AppAction.WARNING_USUARIO_EXISTE, payload: '' });
        dispatch({ type: AppAction.LOADER_PAGES, payload: false });
        return { success: true, exists: false };
      }
    } catch (error: any) {
      console.log('error', error);
      dispatch({ type: AppAction.LOADER_PAGES, payload: false });
      return {
        success: false,
        message: error?.message || 'Error al registrar el docente',
      };
    }
  };

  const createMassiveTeachers = async (docentes: any[], dataComun: any) => {
    if (checkAuditReadOnly()) return { success: false, message: 'Modo de Auditoría: No se permite la carga masiva.' };
    dispatch({ type: AppAction.LOADER_PAGES, payload: true });
    try {
      const { functions } = await import('@/firebase/firebase.config');
      const { httpsCallable } = await import('firebase/functions');
      const crearDocentesMasivoFn = httpsCallable(functions, 'crearDocentesMasivo');

      const result = await crearDocentesMasivoFn({
        docentes,
        dataComun
      });

      console.log('Carga masiva de docentes completada:', result.data);
      dispatch({ type: AppAction.LOADER_PAGES, payload: false });
      return result.data as any;
    } catch (error: any) {
      console.error('Error en carga masiva de docentes:', error);
      dispatch({ type: AppAction.LOADER_PAGES, payload: false });
      return {
        success: false,
        message: error.message || 'Error en la comunicación con el servidor'
      };
    }
  };
  const deleteUsuarioById = async (idUsuario: string) => {
    if (checkAuditReadOnly()) return Promise.resolve(false);
    console.log('idUsuario', idUsuario);
    return new Promise<boolean>(async (resolve, reject) => {
      try {
        const { functions } = await import('@/firebase/firebase.config');
        const { httpsCallable } = await import('firebase/functions');
        const borrarUsuarioFn = httpsCallable(functions, 'borrarUsuario');

        await borrarUsuarioFn({ dni: idUsuario });
        console.log('Usuario eliminado exitosamente vía Cloud Function');
        resolve(true);
      } catch (error) {
        console.error('Error al eliminar usuario:', error);
        reject(error);
      }
    });
  };

  const updateUsuarioById = async (dni: string, data: Partial<User>) => {
    if (checkAuditReadOnly()) return false;
    dispatch({ type: AppAction.LOADER_PAGES, payload: true });
    try {
      const { functions } = await import('@/firebase/firebase.config');
      const { httpsCallable } = await import('firebase/functions');
      const actualizarUsuarioFn = httpsCallable(functions, 'actualizarUsuario');

      await actualizarUsuarioFn({
        dni,
        data: {
          ...data,
          // Asegurar que campos críticos se mantengan o se formateen correctamente si es necesario
        }
      });

      console.log('Usuario actualizado exitosamente vía Cloud Function');
      dispatch({ type: AppAction.LOADER_PAGES, payload: false });
      return true;
    } catch (error) {
      console.error('Error al actualizar usuario:', error);
      dispatch({ type: AppAction.LOADER_PAGES, payload: false });
      return false;
    }
  };

  const deleteEvaluacionEstudiante = async (
    idEvaluacion: string,
    idEstudiante: string,
    monthSelected: number,
    realtimeEnabled?: boolean
  ) => {
    if (checkAuditReadOnly()) return;
    console.log('idEvaluacion', idEvaluacion);
    console.log('idEstudiante', idEstudiante);
    console.log('monthSelected', monthSelected);
    console.log('realtimeEnabled (parámetro):', realtimeEnabled);

    dispatch({ type: AppAction.LOADER_SALVAR_PREGUNTA, payload: true });
    try {
      let isRealtime = realtimeEnabled;
      let añoExamen = currentYear.toString();

      const evalDocRef = doc(db, 'evaluaciones', idEvaluacion);
      const evalSnap = await getDoc(evalDocRef);
      if (evalSnap.exists()) {
        const evalData = evalSnap.data();
        if (!isRealtime) {
          isRealtime = evalData?.realtimeEnabled === true;
        }
        if (evalData?.añoDelExamen) {
          añoExamen = evalData.añoDelExamen;
        }
      }

      console.log('¿Borrar usando flujo en tiempo real?:', isRealtime, 'Año:', añoExamen);

      if (isRealtime) {
        const { functions } = await import('@/firebase/firebase.config');
        const { httpsCallable } = await import('firebase/functions');
        const deleteFn = httpsCallable(functions, 'deleteStudentEvaluationRealtime');
        await deleteFn({
          idEvaluacion,
          año: añoExamen,
          mes: `${monthSelected}`,
          dniEstudiante: idEstudiante,
          dniDocente: currentUserData.dni
        });
      } else {
        const pathRefBorrarEstudianteEvaluacion = doc(
          db,
          `/evaluaciones/${idEvaluacion}/estudiantes-evaluados/${añoExamen}/${monthSelected}`,
          idEstudiante
        );
        await deleteDoc(pathRefBorrarEstudianteEvaluacion);
      }
    } catch (error) {
      console.error('Error al eliminar evaluación:', error);
    } finally {
      dispatch({ type: AppAction.LOADER_SALVAR_PREGUNTA, payload: false });
    }
  };
  const deleteEstudianteById = async (id: string, idExamen: string, estudiantes: Estudiante[]) => {
    if (checkAuditReadOnly()) return;
    dispatch({ type: AppAction.LOADER_SALVAR_PREGUNTA, payload: true });
    const rta = estudiantes.find((es) => es.dni === id);
    console.log('primero');
    const newPRomise = new Promise<boolean>((resolve, reject) => {
      try {
        rta?.respuestas?.forEach(async (respuesta) => {
          const pathRef = doc(
            db,
            `/evaluaciones/${idExamen}/${currentUserData.dni}`,
            `${respuesta.order}`
          );
          //obtener los valores de cada pregunta para poder validar y llege a valores negativos si el valor que tiene es 0 y tiene que restar aun mas se que dara con el valor de 0
          const pathValidateRef = doc(
            db,
            `/evaluaciones/${idExamen}/${currentUserData.dni}`,
            `${respuesta.order}`
          );
          const dataValidate = await getDoc(pathValidateRef);

          if (respuesta.alternativas?.length === 3) {
            respuesta.alternativas?.map(async (al) => {
              if (al.selected === true && al.alternativa === 'a') {
                await updateDoc(pathRef, {
                  a: Number(dataValidate.data()?.a) === 0 ? 0 : increment(-1),
                });
              } else if (al.selected === true && al.alternativa === 'b') {
                await updateDoc(pathRef, {
                  b: Number(dataValidate.data()?.b) === 0 ? 0 : increment(-1),
                });
              } else if (al.selected === true && al.alternativa === 'c') {
                await updateDoc(pathRef, {
                  c: Number(dataValidate.data()?.c) === 0 ? 0 : increment(-1),
                });
              }
            });
          }
          //esto es nuevo para mas alternativas
          if (respuesta.alternativas?.length === 4) {
            respuesta.alternativas?.map(async (al) => {
              if (al.selected === true && al.alternativa === 'a') {
                await updateDoc(pathRef, {
                  a: Number(dataValidate.data()?.a) === 0 ? 0 : increment(-1),
                });
              } else if (al.selected === true && al.alternativa === 'b') {
                await updateDoc(pathRef, {
                  b: Number(dataValidate.data()?.b) === 0 ? 0 : increment(-1),
                });
              } else if (al.selected === true && al.alternativa === 'c') {
                await updateDoc(pathRef, {
                  c: Number(dataValidate.data()?.c) === 0 ? 0 : increment(-1),
                });
              } else if (al.selected === true && al.alternativa === 'd') {
                await updateDoc(pathRef, {
                  d: Number(dataValidate.data()?.d) === 0 ? 0 : increment(-1),
                });
              }
            });
          }
        });
        resolve(true);
        console.log('segundo');
      } catch (error) {
        reject(false);
      }
    });
    newPRomise.then((res) => {
      if (res === true) {
        console.log('tercero');
        console.log('rta estudiante', rta);

        setTimeout(async () => {
          const pathRef = doc(db, `/usuarios/${currentUserData.dni}/${idExamen}/`, id);
          await deleteDoc(pathRef);
          dispatch({ type: AppAction.LOADER_SALVAR_PREGUNTA, payload: false });
        }, 5000);
      }
    });
  };

  const getAllEspecialistas = () => {
    const pathRef = collection(db, 'usuarios');
    const q = query(pathRef, where('rol', '==', 1));
    const unsubscribe = onSnapshot(q, (querySnapshot) => {
      const arrayEspecialistas: User[] = [];
      querySnapshot.forEach((doc) => {
        arrayEspecialistas.push(doc.data());
      });
      dispatch({ type: AppAction.ALL_ESPECIALISTAS, payload: arrayEspecialistas });
    });
    return unsubscribe;
  };

  const updateEspecialista = async (dniEspecialista: string, data: User) => {
    if (checkAuditReadOnly()) return;
    const pathRef = doc(db, 'usuarios', `${dniEspecialista}`);
    await updateDoc(pathRef, data);
  };

  const updateTipoGestion = async (dni: string, tipoGestion: 'publico' | 'privado') => {
    if (checkAuditReadOnly()) return false;
    dispatch({ type: AppAction.LOADER_PAGES, payload: true });
    try {
      const { functions } = await import('@/firebase/firebase.config');
      const { httpsCallable } = await import('firebase/functions');
      const actualizarUsuarioFn = httpsCallable(functions, 'actualizarUsuario');

      await actualizarUsuarioFn({ dni, data: { tipoGestion } });

      // Si el DNI actualizado es el del usuario logueado, actualizamos su contexto (para cerrar el modal)
      if (dni === currentUserData.dni) {
        dispatch({
          type: AppAction.CURRENT_USER_DATA,
          payload: { ...currentUserData, tipoGestion },
        });
      }

      // Actualizar en tiempo real las listas de directores que puedan estar mostrándose
      const nuevaListaDocentes = docentesDeDirectores.map((d) =>
        d.dni === dni ? { ...d, tipoGestion } : d
      );
      dispatch({ type: AppAction.DOCENTES_DIRECTORES, payload: nuevaListaDocentes });

      const nuevaListaUsuarios = usuariosDirectores.map((d) =>
        d.dni === dni ? { ...d, tipoGestion } : d
      );
      dispatch({ type: AppAction.USUARIOS_DIRECTORES, payload: nuevaListaUsuarios });

      toast.success(`Gestión actualizada a ${tipoGestion}`);
      dispatch({ type: AppAction.LOADER_PAGES, payload: false });
      return true;
    } catch (error) {
      console.error('Error al actualizar tipoGestion:', error);
      toast.error("Error al actualizar el tipo de gestión");
      dispatch({ type: AppAction.LOADER_PAGES, payload: false });
      return false;
    }
  };

  const cambiarRolUsuario = async (
    dni: string,
    nuevoRol: number,
    nuevoDniDirector?: string
  ): Promise<{ success: boolean; message?: string }> => {
    if (checkAuditReadOnly()) return { success: false, message: 'Modo de Auditoría: No se permite modificar roles.' };
    dispatch({ type: AppAction.LOADER_PAGES, payload: true });
    try {
      // 1. Intentar llamar a la Cloud Function oficial
      const { functions } = await import('@/firebase/firebase.config');
      const { httpsCallable } = await import('firebase/functions');
      const cambiarRolFn = httpsCallable(functions, 'cambiarRolUsuario');

      const result = await cambiarRolFn({ dni, nuevoRol, nuevoDniDirector });
      const resData = result.data as any;

      dispatch({ type: AppAction.LOADER_PAGES, payload: false });
      return { success: true, message: resData?.message || 'Rol actualizado exitosamente' };
    } catch (cfError: any) {
      console.warn('Cloud Function cambiarRolUsuario no disponible o falló, intentando actualización directa en Firestore:', cfError);

      try {
        // 2. Fallback de contingencia directa en Firestore
        const rolNum = Number(nuevoRol);
        const userDocRef = doc(db, 'usuarios', dni);
        const userDocSnap = await getDoc(userDocRef);
        const userData = userDocSnap.data();

        const rolesNombres: Record<number, string> = {
          1: 'especialista',
          2: 'director',
          3: 'docente',
          4: 'admin',
          5: 'especialista regional'
        };

        const updatePayload: any = {
          rol: rolNum,
          'perfil.rol': rolNum,
          'perfil.nombre': rolesNombres[rolNum] || 'usuario',
          ultimaActualizacion: new Date(),
        };

        // Regla (Opción A): si el nuevo rol es Director (2) o no-docente, respaldar en dniDirectorAnterior y eliminar dniDirector
        if (rolNum === 2 || rolNum === 1 || rolNum === 4 || rolNum === 5) {
          if (userData?.dniDirector) {
            updatePayload.dniDirectorAnterior = userData.dniDirector;
          }
          updatePayload.dniDirector = deleteField();
        } else if (rolNum === 3) {
          // Opción B & A: Si pasa a Docente (3), asignar el nuevo dniDirector o restaurar dniDirectorAnterior
          const effectiveDirectorDni = String(nuevoDniDirector || userData?.dniDirectorAnterior || '').trim();
          if (effectiveDirectorDni) {
            updatePayload.dniDirector = effectiveDirectorDni;
          }
        }

        await updateDoc(userDocRef, updatePayload);

        dispatch({ type: AppAction.LOADER_PAGES, payload: false });
        return { success: true, message: `Rol actualizado a ${rolesNombres[rolNum] || rolNum} correctamente en Firestore` };
      } catch (fsError: any) {
        console.error('Error al actualizar rol en Firestore:', fsError);
        dispatch({ type: AppAction.LOADER_PAGES, payload: false });
        return { success: false, message: fsError?.message || cfError?.message || 'Error al cambiar de rol' };
      }
    }
  };

  const desvincularDirectorPredecesor = async (
    dniDirectorActual: string,
    dniPredecesorRemover: string
  ): Promise<{ success: boolean; message: string; remainingPredecesores?: string[] }> => {
    dispatch({ type: AppAction.LOADER_PAGES, payload: true });
    try {
      if (!dniDirectorActual) {
        throw new Error('El DNI del director actual es requerido');
      }

      let directorDocRef = doc(db, 'usuarios', dniDirectorActual);
      let curData: any = null;
      const curSnap = await getDoc(directorDocRef);
      if (!curSnap.exists()) {
        const qCur = query(collection(db, 'usuarios'), where('dni', '==', dniDirectorActual), limit(1));
        const snapCur = await getDocs(qCur);
        if (snapCur.empty) {
          throw new Error(`No se encontró el director con DNI ${dniDirectorActual}`);
        }
        directorDocRef = snapCur.docs[0].ref;
        curData = snapCur.docs[0].data();
      } else {
        curData = curSnap.data();
      }

      let cleanRemover = dniPredecesorRemover?.trim() || '';
      if (!cleanRemover && curData?.dniDirectorPredecesor) {
        cleanRemover = curData.dniDirectorPredecesor;
      }
      if (!cleanRemover) {
        throw new Error('El DNI del predecesor a desvincular es requerido');
      }

      const currentList: string[] = Array.isArray(curData?.directoresPredecesores)
        ? curData.directoresPredecesores
        : [];
      const remaining = currentList.filter(d => d !== cleanRemover);

      const updatePayload: any = {
        directoresPredecesores: arrayRemove(cleanRemover),
        ultimaActualizacion: serverTimestamp(),
      };

      if (curData?.dniDirectorPredecesor === cleanRemover) {
        if (remaining.length > 0) {
          updatePayload.dniDirectorPredecesor = remaining[remaining.length - 1];
        } else {
          updatePayload.dniDirectorPredecesor = deleteField();
        }
      }

      await updateDoc(directorDocRef, updatePayload);

      // Si el director es el usuario en sesión activa, actualizar el contexto
      if (currentUserData?.dni === dniDirectorActual) {
        dispatch({
          type: AppAction.CURRENT_USER_DATA,
          payload: {
            ...currentUserData,
            directoresPredecesores: remaining,
            dniDirectorPredecesor:
              currentUserData?.dniDirectorPredecesor === cleanRemover
                ? (remaining.length > 0 ? remaining[remaining.length - 1] : undefined)
                : currentUserData?.dniDirectorPredecesor,
          },
        });
      }

      dispatch({ type: AppAction.LOADER_PAGES, payload: false });
      return {
        success: true,
        message: `Director predecesor (${cleanRemover}) desvinculado correctamente`,
        remainingPredecesores: remaining,
      };
    } catch (err: any) {
      console.error('Error al desvincular director predecesor:', err);
      dispatch({ type: AppAction.LOADER_PAGES, payload: false });
      return {
        success: false,
        message: err?.message || 'Error al desvincular director predecesor',
      };
    }
  };

  const vincularDirectorPredecesor = async (
    dniDirectorActual: string,
    dniPredecesor: string | null,
    dniPredecesorRemover?: string
  ): Promise<{ success: boolean; message: string; directorPredecesorData?: any }> => {
    if (!dniPredecesor || !dniPredecesor.trim()) {
      return await desvincularDirectorPredecesor(
        dniDirectorActual,
        dniPredecesorRemover || ''
      );
    }
    dispatch({ type: AppAction.LOADER_PAGES, payload: true });
    try {
      if (!dniDirectorActual) {
        throw new Error('El DNI del director actual es requerido');
      }

      let predecesorData: any = null;
      const cleanPredecesorDni = dniPredecesor.trim();
      if (cleanPredecesorDni === dniDirectorActual) {
        throw new Error('El director predecesor no puede ser el mismo director actual');
      }

      const predSnap = await getDoc(doc(db, 'usuarios', cleanPredecesorDni));
      if (predSnap.exists()) {
        predecesorData = predSnap.data();
      } else {
        const qPred = query(collection(db, 'usuarios'), where('dni', '==', cleanPredecesorDni), limit(1));
        const snapQ = await getDocs(qPred);
        if (!snapQ.empty) {
          predecesorData = snapQ.docs[0].data();
        } else {
          throw new Error(`No se encontró ningún usuario con DNI ${cleanPredecesorDni}`);
        }
      }

      let directorDocRef = doc(db, 'usuarios', dniDirectorActual);
      const curSnap = await getDoc(directorDocRef);
      if (!curSnap.exists()) {
        const qCur = query(collection(db, 'usuarios'), where('dni', '==', dniDirectorActual), limit(1));
        const snapCur = await getDocs(qCur);
        if (snapCur.empty) {
          throw new Error(`No se encontró el director con DNI ${dniDirectorActual}`);
        }
        directorDocRef = snapCur.docs[0].ref;
      }

      const cleanPred = dniPredecesor.trim();
      await updateDoc(directorDocRef, {
        dniDirectorPredecesor: cleanPred,
        directoresPredecesores: arrayUnion(cleanPred),
        ultimaActualizacion: serverTimestamp(),
      });

      // Si el director es el usuario en sesión activa, actualizar el contexto
      if (currentUserData?.dni === dniDirectorActual) {
        const currentList = Array.isArray(currentUserData?.directoresPredecesores)
          ? currentUserData.directoresPredecesores
          : [];
        const updatedList = Array.from(new Set([...currentList, cleanPred]));
        dispatch({
          type: AppAction.CURRENT_USER_DATA,
          payload: {
            ...currentUserData,
            dniDirectorPredecesor: cleanPred,
            directoresPredecesores: updatedList,
          },
        });
      }

      dispatch({ type: AppAction.LOADER_PAGES, payload: false });
      return {
        success: true,
        message: `Director predecesor (${cleanPred}) vinculado correctamente`,
        directorPredecesorData: predecesorData,
      };
    } catch (err: any) {
      console.error('Error al vincular director predecesor:', err);
      dispatch({ type: AppAction.LOADER_PAGES, payload: false });
      return {
        success: false,
        message: err?.message || 'Error al vincular director predecesor',
      };
    }
  };

  const cambiarEstadoUsuario = async (
    dni: string,
    activo: boolean,
    motivoBaja?: string
  ) => {
    if (checkAuditReadOnly()) {
      throw new Error('Modo de Auditoría: No se permite modificar el estado de cuentas.');
    }
    const { functions } = await import('@/firebase/firebase.config');
    const { httpsCallable } = await import('firebase/functions');
    const cambiarEstadoFn = httpsCallable(functions, 'cambiarEstadoUsuario');
    const result = await cambiarEstadoFn({
      dni,
      activo,
      motivoBaja: motivoBaja || '',
    });
    return result.data as {
      success: boolean;
      dni: string;
      activo: boolean;
      motivoBaja?: string;
      message?: string;
    };
  };

  return {
    getDirectorById,
    signIn,
    getUserData,
    logout,
    createNewDirector,
    crearNuevoDocente,
    getRegiones,
    createNewEspecialista,
    getUsersDirectores,
    updateDirector,
    deleteUsuarioById,
    updateUsuarioById,
    deleteEstudianteById,
    getAllEspecialistas,
    updateEspecialista,
    deleteEvaluacionEstudiante,
    checkCustomClaims,
    createMassiveDirectors,
    createMassiveTeachers,
    updateTipoGestion,
    cambiarRolUsuario,
    cambiarEstadoUsuario,
    vincularDirectorPredecesor,
    desvincularDirectorPredecesor,
  };
};

export default useUsuario;
