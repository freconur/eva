import React, { useState } from 'react'
import { addDoc, collection, doc, getDoc, getDocs, getFirestore, limit, onSnapshot, orderBy, query, setDoc, startAfter, updateDoc, where, QueryDocumentSnapshot, DocumentData, writeBatch, deleteDoc, startAt, endAt, getCountFromServer } from "firebase/firestore";
import { useGlobalContext, useGlobalContextDispatch } from '../context/GlolbalContext';
import { AnexosCurricularType, CaracteristicaCurricular, DataEstadisticas, DataEstadisticasCurricular, EstandaresCurriculares, EvaluacionCurricular, EvaluacionCurricularAlternativa, EvaluacionHabilidad, PaHanilidad, ResultadosAcumuladosCC, User } from '../types/types';
import { AppAction } from '../actions/appAction';
import { currentYear } from '@/fuctions/dates';
import useUsuario from './useUsuario';

const UGEL_DIRECTORES_CACHE_TTL_MS = 10 * 60 * 1000; // 10 minutos
const directoresPorUgelCache = new Map<number, { data: User[]; cachedAt: number }>();

export const invalidateDirectoresUgelCache = (regionId?: number | string) => {
  if (regionId !== undefined && regionId !== null && String(regionId).trim() !== '') {
    directoresPorUgelCache.delete(Number(regionId));
  } else {
    directoresPorUgelCache.clear();
  }
};

const useEvaluacionCurricular = () => {
  const db = getFirestore()
  const dispatch = useGlobalContextDispatch()
  const { currentUserData } = useGlobalContext()
  const { updateUsuarioById } = useUsuario()

  const [documentSnapshots, setDocumentSnapshots] = useState<QueryDocumentSnapshot<DocumentData>[]>([])
  const [currentPage, setCurrentPage] = useState<number>(0)

  const getEvaluacionCurricular = async () => {
    const pathRef = collection(db, "/evaluacion-curricular")
    const q = query(pathRef, orderBy("order", "asc"));
    onSnapshot(q, (querySnapshot) => {
      const arrayEvaluacionesCurricular: EvaluacionCurricular[] = [];
      querySnapshot.forEach((doc) => {
        arrayEvaluacionesCurricular.push({ ...doc.data(), id: doc.id });
      });
      dispatch({ type: AppAction.EVALUACION_CURRICULAR, payload: arrayEvaluacionesCurricular })
      dispatch({ type: AppAction.LOADER_PAGES, payload: false })
    });
  }
  const createEvaluacionCurricular = async (data: EvaluacionCurricular) => {
    const snap = await getCountFromServer(collection(db, "evaluacion-curricular"));
    const count = snap.data().count;
    if (count === 0) {
      await addDoc(collection(db, "evaluacion-curricular"), { ...data, order: 0 });
    } else {
      await addDoc(collection(db, "evaluacion-curricular"), { ...data, order: count + 1 });
    }
  }

  const addPreguntasAlternativasCurricular = async (data: EvaluacionCurricular) => {
    //el dopcumento tendra atributos de nivel, preguntas, id, tipo
    const path = `evaluacion-curricular-preguntas-alternativas/nivel-${data.nivelCurricular}/preguntas`
    const pathDoc = `evaluacion-curricular-preguntas-alternativas/nivel-${data.nivelCurricular}`
    const pathRef = collection(db, path)
    dispatch({ type: AppAction.LOADER_MODALES, payload: true })


    await setDoc(doc(db, pathDoc), {
      nivel: Number(data.nivelCurricular),
      tipo: "lectura"
    })


    await getDocs(pathRef)
      .then(async (response) => {
        await setDoc(doc(db, path, `${response.size + 1}`), { id: `${response.size + 1}`, habilidad: data.name, order: response.size + 1 })
          .then(rta => {
            dispatch({ type: AppAction.LOADER_MODALES, payload: false })
          })
      })
  }
  const getUsuariosToAdmin = (
    rol: number,
    verTodosEspecialistasUgel = false,
    onLoaded?: () => void
  ) => {
    const pathRef = collection(db, 'usuarios')
    let loadedOnce = false
    const notifyLoaded = () => {
      if (!loadedOnce) {
        loadedOnce = true
        onLoaded?.()
      }
    }

    if (rol === 4 || (rol === 5 && verTodosEspecialistasUgel)) {
      const q = query(pathRef, where("rol", "==", 1));
      return onSnapshot(
        q,
        (querySnapshot) => {
          const arrayUsuarios: User[] = []
          querySnapshot.forEach(docSnap => {
            const data = docSnap.data() as User
            arrayUsuarios.push({ ...data, dni: data.dni || docSnap.id })
          })
          dispatch({ type: AppAction.DOCENTES_DIRECTORES, payload: arrayUsuarios })
          notifyLoaded()
        },
        () => notifyLoaded()
      )
    }
    if (rol === 5) {
      if (!currentUserData?.dni) {
        notifyLoaded()
        return undefined
      }
      const q = query(pathRef, where("dniEspecialistaRegional", "==", currentUserData.dni));
      return onSnapshot(
        q,
        (querySnapshot) => {
          const arrayUsuarios: User[] = []
          querySnapshot.forEach(docSnap => {
            const data = docSnap.data() as User
            arrayUsuarios.push({ ...data, dni: data.dni || docSnap.id })
          })
          dispatch({ type: AppAction.DOCENTES_DIRECTORES, payload: arrayUsuarios })
          notifyLoaded()
        },
        () => notifyLoaded()
      )
    }
    notifyLoaded()
    return undefined
  }
  const getDirectorDnis = (dniDirector?: string) => {
    const dnis = new Set<string>();
    if (dniDirector && dniDirector.trim() !== '') {
      dnis.add(dniDirector.trim());
    }
    if (currentUserData?.dni && currentUserData.dni.trim() !== '') {
      dnis.add(currentUserData.dni.trim());
    }
    if (currentUserData?.dniDirectorPredecesor && currentUserData.dniDirectorPredecesor.trim() !== '') {
      dnis.add(currentUserData.dniDirectorPredecesor.trim());
    }
    if (Array.isArray(currentUserData?.directoresPredecesores)) {
      currentUserData.directoresPredecesores.forEach((d: string) => {
        if (d && d.trim() !== '') dnis.add(d.trim());
      });
    }
    return Array.from(dnis).slice(0, 30);
  };

  const getDocentesToTable = async (dniDirector: string) => {
    console.log('dniDirector', dniDirector)
    const arrayUsuarios: User[] = []
    const pathRef = collection(db, 'usuarios')
    const dnis = getDirectorDnis(dniDirector);
    const q = dnis.length > 1
      ? query(pathRef, where("dniDirector", "in", dnis), limit(5))
      : query(pathRef, where("dniDirector", "==", dniDirector), limit(5));
    const documentSnapshots = await getDocs(q);
    documentSnapshots.forEach(doc => {
      arrayUsuarios.push({ ...doc.data() })
    });
    dispatch({ type: AppAction.DOCENTES_DIRECTORES, payload: arrayUsuarios })

    const lastVisible = documentSnapshots.docs[documentSnapshots.docs.length - 1]
    dispatch({ type: AppAction.LAST_VISIBLE, payload: lastVisible })

    // Guardar el primer snapshot
    setDocumentSnapshots([lastVisible])
    setCurrentPage(0)
  }
  const getNextUsuariosDocentes = async (lastVisible: any) => {
    console.log('next usuarios')
    const arrayUsuarios: User[] = []
    const pathRef = collection(db, 'usuarios')
    const dnis = getDirectorDnis();
    const nextUsuarios = dnis.length > 1
      ? query(pathRef, where("dniDirector", "in", dnis), limit(5), startAfter(lastVisible))
      : query(pathRef, where("dniDirector", "==", currentUserData.dni), limit(5), startAfter(lastVisible));
    const documentSnapshots = await getDocs(nextUsuarios);

    if (documentSnapshots.empty) {
      return false
    }

    documentSnapshots.forEach(doc => {
      arrayUsuarios.push({ ...doc.data() })
    });

    const newLastVisible = documentSnapshots.docs[documentSnapshots.docs.length - 1]
    dispatch({ type: AppAction.DOCENTES_DIRECTORES, payload: arrayUsuarios })
    dispatch({ type: AppAction.LAST_VISIBLE, payload: newLastVisible })

    // Guardar el nuevo snapshot
    setDocumentSnapshots(prev => [...prev, newLastVisible])
    setCurrentPage(prev => prev + 1)
    /* return true */
  }
  const getNextUsuariosEspecialista = async (lastVisible: any, rol: number) => {
    const arrayUsuarios: User[] = []
    const pathRef = collection(db, 'usuarios')
    const nextUsuarios = query(
      pathRef,
      where("rol", "==", rol),
      where("region", "==", currentUserData.region),
      limit(5),
      startAfter(lastVisible)
    )

    const unsubscribe = onSnapshot(nextUsuarios, (querySnapshot) => {
      const usuarios: User[] = []
      querySnapshot.forEach(doc => {
        usuarios.push({ ...doc.data() })
      })

      if (usuarios.length > 0) {
        const newLastVisible = querySnapshot.docs[querySnapshot.docs.length - 1]
        dispatch({ type: AppAction.DOCENTES_DIRECTORES, payload: usuarios })
        dispatch({ type: AppAction.LAST_VISIBLE, payload: newLastVisible })
        setDocumentSnapshots(prev => [...prev, newLastVisible])
        setCurrentPage(prev => prev + 1)
      }
    })

    return unsubscribe
  }
  const getPreviousUsuariosDocentes = async (lastVisible: any, rol: number) => {
    console.log('previous usuarios')
    if (currentPage <= 0) {
      return false
    }

    const arrayUsuarios: User[] = []
    const pathRef = collection(db, 'usuarios')

    // Obtenemos el snapshot anterior del array de snapshots
    const previousSnapshot = documentSnapshots[currentPage - 1]

    // Construimos la consulta para obtener los registros anteriores
    const dnis = getDirectorDnis();
    const previousUsuarios = dnis.length > 1
      ? query(
          pathRef,
          where("dniDirector", "in", dnis),
          limit(5),
          startAfter(previousSnapshot)
        )
      : query(
          pathRef,
          where("dniDirector", "==", currentUserData.dni),
          limit(5),
          startAfter(previousSnapshot)
        );

    const newDocumentSnapshots = await getDocs(previousUsuarios)
    newDocumentSnapshots.forEach(doc => {
      arrayUsuarios.push({ ...doc.data() })
    })

    dispatch({ type: AppAction.DOCENTES_DIRECTORES, payload: arrayUsuarios })
    dispatch({ type: AppAction.LAST_VISIBLE, payload: previousSnapshot })

    setCurrentPage(prev => prev - 1)
    return true
  }
  const getPreviousUsuariosEspecialista = async (lastVisible: any, rol: number) => {
    if (currentPage <= 0) {
      return false
    }

    const pathRef = collection(db, 'usuarios')
    const previousSnapshot = documentSnapshots[currentPage - 1]

    const previousUsuarios = query(
      pathRef,
      where("rol", "==", rol),
      where("region", "==", currentUserData.region),
      limit(5),
      startAfter(previousSnapshot)
    )

    const unsubscribe = onSnapshot(previousUsuarios, (querySnapshot) => {
      const usuarios: User[] = []
      querySnapshot.forEach(doc => {
        usuarios.push({ ...doc.data() })
      })

      if (usuarios.length > 0) {
        dispatch({ type: AppAction.DOCENTES_DIRECTORES, payload: usuarios })
        dispatch({ type: AppAction.LAST_VISIBLE, payload: previousSnapshot })
        setCurrentPage(prev => prev - 1)
      }
    })

    return unsubscribe
  }

  const getDirectoresTabla = async (
    usuario: User,
    regionId?: number,
    onFirstLoad?: () => void
  ): Promise<(() => void) | undefined> => {
    const pathRef = collection(db, 'usuarios')

    // Si es Administrador (rol 4) o Especialista Regional (rol 5)
    if (usuario.rol === 4 || usuario.rol === 5) {
      // Si selecciona una UGEL específica, usar caché en memoria por UGEL (evita re-lecturas al cambiar entre UGELs)
      if (regionId) {
        const cacheKey = Number(regionId);
        const cached = directoresPorUgelCache.get(cacheKey);
        if (cached && Date.now() - cached.cachedAt < UGEL_DIRECTORES_CACHE_TTL_MS) {
          dispatch({ type: AppAction.LAST_VISIBLE, payload: undefined });
          setDocumentSnapshots([]);
          setCurrentPage(0);
          dispatch({ type: AppAction.DOCENTES_DIRECTORES, payload: cached.data });
          onFirstLoad?.();
          return undefined;
        }
      }

      let q = query(pathRef, where("rol", "==", 2), orderBy("apellidos"), limit(50));
      
      if (regionId) {
        q = query(pathRef, where("rol", "==", 2), where("region", "==", regionId), orderBy("apellidos"));
      }

      const querySnapshot = await getDocs(q);
      const usuarios: User[] = [];
      querySnapshot.forEach(docSnap => {
        const data = docSnap.data() as User;
        usuarios.push({ ...data, dni: data.dni || docSnap.id });
      });

      if (regionId) {
        directoresPorUgelCache.set(Number(regionId), {
          data: usuarios,
          cachedAt: Date.now(),
        });
      }

      const lastVisible = querySnapshot.docs[querySnapshot.docs.length - 1]
      dispatch({ type: AppAction.LAST_VISIBLE, payload: lastVisible })
      setDocumentSnapshots([lastVisible])
      setCurrentPage(0)

      dispatch({ type: AppAction.DOCENTES_DIRECTORES, payload: usuarios });
      onFirstLoad?.();
      return undefined;
    }

    // Lógica para Especialistas (rol 1) y otros
    const nivelesEspecialista = usuario.nivelDeInstitucion || [];
    
    // Si se pasa un regionId, lo usamos; de lo contrario usamos la región del usuario
    const targetRegion = regionId || usuario.region;

    let q = query(pathRef, where("region", "==", targetRegion), where("rol", "==", 2));

    if (nivelesEspecialista.length > 0) {
      q = query(pathRef, where("region", "==", targetRegion), where("rol", "==", 2), where("nivelDeInstitucion", "array-contains-any", nivelesEspecialista));
    }

    let firstLoaded = false;
    const unsubscribe = onSnapshot(
      q,
      (querySnapshot) => {
        const usuarios: User[] = [];
        querySnapshot.forEach(docSnap => {
          const data = docSnap.data() as User;
          usuarios.push({ ...data, dni: data.dni || docSnap.id });
        });

        dispatch({ type: AppAction.DOCENTES_DIRECTORES, payload: usuarios });
        if (!firstLoaded) {
          firstLoaded = true;
          onFirstLoad?.();
        }
      },
      () => {
        if (!firstLoaded) {
          firstLoaded = true;
          onFirstLoad?.();
        }
      }
    );
    return unsubscribe;
  }
  const getDocentesFromDirectores = async (region: number, dniDirector: string) => {
    //esta funcion tiene que ser dinamica para que pueda recibir datos del director como del espcialista

    //si es especialista
    if (currentUserData.rol === 1) {// el rol 1 es el especialista
      const arrayUsuarios: User[] = []
      const pathRef = collection(db, 'usuarios')
      const q = query(pathRef, where("region", "==", region), where("rol", "==", 2), limit(5));

      const documentSnapshots = await getDocs(q);
      documentSnapshots.forEach(doc => {
        arrayUsuarios.push({ ...doc.data() })
      });
      dispatch({ type: AppAction.DOCENTES_DIRECTORES, payload: arrayUsuarios })

      const lastVisible = documentSnapshots.docs[documentSnapshots.docs.length - 1]
      dispatch({ type: AppAction.LAST_VISIBLE, payload: lastVisible })

      // Guardar el primer snapshot
      setDocumentSnapshots([lastVisible])
      setCurrentPage(0)
    }
    //si es director
    if (currentUserData.rol === 2) {
      console.log('dniDirector', dniDirector)
      console.log('entre a directores')
      const arrayUsuarios: User[] = []
      const pathRef = collection(db, 'usuarios')
      const dnis = getDirectorDnis(dniDirector);
      const q = dnis.length > 1
        ? query(pathRef, where("dniDirector", "in", dnis), limit(50))
        : query(pathRef, where("dniDirector", "==", dniDirector), limit(1));
      await getDocs(q)
        .then(async (response) => {
          console.log(response.size)
          response.forEach(doc => {
            arrayUsuarios.push({ ...doc.data() })
          })
          dispatch({ type: AppAction.DOCENTES_DIRECTORES, payload: arrayUsuarios })
        })
    }

    //si el usuario es admin

    if (currentUserData.rol === 4) {
      const arrayUsuarios: User[] = []
      const pathRef = collection(db, 'usuarios')
      const q = query(pathRef, where("rol", "==", 1), limit(5));

      const documentSnapshots = await getDocs(q);
      documentSnapshots.forEach(doc => {
        arrayUsuarios.push({ ...doc.data() })
      });
      dispatch({ type: AppAction.DOCENTES_DIRECTORES, payload: arrayUsuarios })

      const lastVisible = documentSnapshots.docs[documentSnapshots.docs.length - 1]
      dispatch({ type: AppAction.LAST_VISIBLE, payload: lastVisible })

      // Guardar el primer snapshot
      setDocumentSnapshots([lastVisible])
      setCurrentPage(0)
    }
  }

  const getNextUsuarios = async (lastVisible: any, region: number) => {
    console.log('next usuarios')
    const arrayUsuarios: User[] = []
    const pathRef = collection(db, 'usuarios')
    const nextUsuarios = query(pathRef, where("region", "==", region), limit(5), startAfter(lastVisible))
    const documentSnapshots = await getDocs(nextUsuarios);

    if (documentSnapshots.empty) {
      return false
    }

    documentSnapshots.forEach(doc => {
      arrayUsuarios.push({ ...doc.data() })
    });

    const newLastVisible = documentSnapshots.docs[documentSnapshots.docs.length - 1]
    dispatch({ type: AppAction.DOCENTES_DIRECTORES, payload: arrayUsuarios })
    dispatch({ type: AppAction.LAST_VISIBLE, payload: newLastVisible })

    // Guardar el nuevo snapshot
    setDocumentSnapshots(prev => [...prev, newLastVisible])
    setCurrentPage(prev => prev + 1)
    return true
  }

  const getPreviousUsuarios = async (lastVisible: any, region: number) => {
    console.log('previous usuarios')
    if (currentPage <= 0) {
      return false
    }

    const arrayUsuarios: User[] = []
    const pathRef = collection(db, 'usuarios')

    // Obtenemos el snapshot anterior
    const previousSnapshot = documentSnapshots[currentPage - 1]

    // Construimos la consulta para obtener los registros anteriores
    const previousUsuarios = query(
      pathRef,
      where("region", "==", region),
      limit(5),
      startAfter(previousSnapshot)
    )

    const newDocumentSnapshots = await getDocs(previousUsuarios)
    newDocumentSnapshots.forEach(doc => {
      arrayUsuarios.push({ ...doc.data() })
    })

    dispatch({ type: AppAction.DOCENTES_DIRECTORES, payload: arrayUsuarios })
    dispatch({ type: AppAction.LAST_VISIBLE, payload: previousSnapshot })

    setCurrentPage(prev => prev - 1)
    return true
  }

  const getNextDirectoresAdmin = async (lastVisible: any) => {
    const arrayUsuarios: User[] = []
    const pathRef = collection(db, 'usuarios')
    const nextUsuarios = query(pathRef, where("rol", "==", 2), orderBy("apellidos"), limit(50), startAfter(lastVisible))
    const documentSnapshots = await getDocs(nextUsuarios);

    if (documentSnapshots.empty) {
      return false
    }

    documentSnapshots.forEach(doc => {
      arrayUsuarios.push({ ...doc.data() })
    });

    const newLastVisible = documentSnapshots.docs[documentSnapshots.docs.length - 1]
    dispatch({ type: AppAction.DOCENTES_DIRECTORES, payload: arrayUsuarios })
    dispatch({ type: AppAction.LAST_VISIBLE, payload: newLastVisible })

    setDocumentSnapshots(prev => [...prev, newLastVisible])
    setCurrentPage(prev => prev + 1)
    return true
  }

  const getPreviousDirectoresAdmin = async () => {
    if (currentPage <= 0) {
      return false
    }

    const arrayUsuarios: User[] = []
    const pathRef = collection(db, 'usuarios')
    const previousSnapshot = documentSnapshots[currentPage - 1]

    let previousUsuarios;

    if (currentPage === 1) {
      previousUsuarios = query(pathRef, where("rol", "==", 2), orderBy("apellidos"), limit(50))
    } else {
      const beforeSnapshot = documentSnapshots[currentPage - 2]
      previousUsuarios = query(pathRef, where("rol", "==", 2), orderBy("apellidos"), limit(50), startAfter(beforeSnapshot))
    }

    const newDocumentSnapshots = await getDocs(previousUsuarios)
    newDocumentSnapshots.forEach(doc => {
      arrayUsuarios.push({ ...doc.data() })
    })

    dispatch({ type: AppAction.DOCENTES_DIRECTORES, payload: arrayUsuarios })

    // For previous, we set the last visible to the one BEFORE the current page's end, 
    // but actually we just need to adhere to the stack logic. 
    // The stack logic in `documentSnapshots` stores the END of each page.
    // So for page `i`, `documentSnapshots[i]` is the last doc of that page.
    // When going back from page `i` to `i-1`, we need the end of page `i-1`.

    const newLastVisible = newDocumentSnapshots.docs[newDocumentSnapshots.docs.length - 1]
    dispatch({ type: AppAction.LAST_VISIBLE, payload: newLastVisible }) // This might not be strictly needed for next step but enables consistency

    setCurrentPage(prev => prev - 1)

    // We should probably pop the last element from documentSnapshots to keep state clean, 
    // OR just use index. The existing logic doesn't seem to pop, it just uses index.
    // But wait, `getPreviousUsuarios` implementation in this file uses `startAfter(previousSnapshot)`.
    // Let's look at `getPreviousUsuarios` implementation again.
    // It mocks "pagination" by using the snapshot of page `currentPage - 1`.
    // Wait, `documentSnapshots[0]` is the end of Page 0.
    // If I am on Page 1 (index 1), `documentSnapshots` has [EndPage0, EndPage1].
    // To go back to Page 0, I need queries startAfter(????).
    // Actually, to get Page 0, I just query from start.
    // To get Page 1, I query startAfter(EndPage0).

    // Correct logic for Previous in this specific app pattern:
    // If going back to Page 0 -> simple query.
    // If going back to Page K (where K > 0) -> query startAfter(EndPage(K-1)).
    // EndPage(K-1) is at `documentSnapshots[K-1]`.


    // Let's refine based on the discovered pattern in `getPreviousUsuarios` (lines 348-378).
    // In `getPreviousUsuarios`: 
    // `previousSnapshot = documentSnapshots[currentPage - 1]`
    // Query uses `startAfter(previousSnapshot)`.
    // This seems WRONG if `previousSnapshot` is the end of the current page's predecessor? 
    // No, `documentSnapshots` accumulates `lastVisible` of each page.
    // Index 0 = End of Page 0.
    // Index 1 = End of Page 1.
    // Current Page = 1. `documentSnapshots` has 2 elements.
    // `previousSnapshot` = `documentSnapshots[0]` = End of Page 0.
    // Query `startAfter(EndPage0)` returns Page 1! 
    // It seems `getPreviousUsuarios` re-fetches the CURRENT page? Or does it fetch the previous one?
    // If I am at Page 2. `documentSnapshots` has [EndPage0, EndPage1, EndPage2].
    // `currentPage` should be 2.
    // I want to go to Page 1.
    // Page 1 is defined as `startAfter(EndPage0)`.
    // `EndPage0` is `documentSnapshots[0]`.
    // So I need to use `documentSnapshots[currentPage - 2]`.

    // Let's align with the pattern I see in `getPreviousUsuarios` which uses `currentPage - 1`.
    // If `currentPage` is the index of the page I am viewing...
    // If I am viewing Page 0. `currentPage` = 0.
    // If I am viewing Page 1. `currentPage` = 1.
    // `getNext` increments `currentPage`.
    // `getPrevious` decrements `currentPage`.

    // If I am at Page 1 (viewing 2nd page). I want to go to Page 0.
    // Page 0 query is just `limit(50)`.
    // If I am at Page 2 (viewing 3rd page). I want to go to Page 1.
    // Page 1 query is `startAfter(EndPage0)`.

  }

  const getDirectoresBySearch = async (usuario: User, term: string, regionId?: number) => {
    const pathRef = collection(db, 'usuarios');
    
    if (!term.trim()) {
      getDirectoresTabla(usuario, regionId);
      return;
    }

    const cleanTerm = term.trim();
    const isNumericDni = /^\d+$/.test(cleanTerm);
    const searchTerm = cleanTerm.toUpperCase();
    const targetRegion = regionId || usuario.region;

    // Función interna para evitar repetir la lógica de filtros de región
    const createSearchQuery = (field: string, value: string) => {
      if ((usuario.rol === 4 || usuario.rol === 5) && !regionId) {
        return query(
          pathRef,
          where("rol", "==", 2),
          orderBy(field),
          startAt(value),
          endAt(value + '\uf8ff')
        );
      } else {
        return query(
          pathRef,
          where("rol", "==", 2),
          where("region", "==", targetRegion),
          orderBy(field),
          startAt(value),
          endAt(value + '\uf8ff')
        );
      }
    };

    try {
      let querySnapshot;
      if (isNumericDni) {
        // Búsqueda directa por DNI (exacto o prefijo)
        querySnapshot = await getDocs(createSearchQuery("dni", cleanTerm));
      } else {
        // Intentar búsqueda por NOMBRES primero
        querySnapshot = await getDocs(createSearchQuery("nombres", searchTerm));

        // Si no hay resultados, intentar por APELLIDOS
        if (querySnapshot.empty) {
          querySnapshot = await getDocs(createSearchQuery("apellidos", searchTerm));
        }
      }

      const usuarios: User[] = [];
      querySnapshot.forEach(docSnap => {
        const data = docSnap.data() as User;
        usuarios.push({ ...data, dni: data.dni || docSnap.id });
      });
      dispatch({ type: AppAction.DOCENTES_DIRECTORES, payload: usuarios });
    } catch (error) {
      console.error("Error en búsqueda secuencial por Firestore:", error);
    }
  }

  const getDirectorFromEspecialistaCurricular = async (rol: number, dniDirector: string) => {
    const pathRef = collection(db, 'usuarios')
    let q;

    // Si es Administrador (rol 4), busca el director por DNI globalmente (sin restricción de región)
    if (currentUserData.rol === 4 || currentUserData.rol === 5) {
      q = query(pathRef, where("rol", "==", rol), where("dni", "==", dniDirector));
    } else {
      // Lógica existente para Especialistas: restringe por región
      const nivelesEspecialista = currentUserData.nivelDeInstitucion || [];

      if (nivelesEspecialista.length > 0) {
        q = query(pathRef, where("rol", "==", rol), where("region", "==", currentUserData.region), where("dni", "==", dniDirector), where("nivelDeInstitucion", "array-contains-any", nivelesEspecialista));
      } else {
        q = query(pathRef, where("rol", "==", rol), where("region", "==", currentUserData.region), where("dni", "==", dniDirector));
      }
    }

    onSnapshot(q, (querySnapshot) => {
      if (querySnapshot.size > 0) {
        dispatch({ type: AppAction.RESULTADO_BUSQUEDA_USUARIO, payload: querySnapshot.docs[0]?.data() })
      } else {
        dispatch({ type: AppAction.RESULTADO_BUSQUEDA_USUARIO, payload: {} })
        dispatch({ type: AppAction.WARNING_DATA_DOCENTE, payload: 'No se encontró ningún resultado' })
      }
    })
  }

  const getEspecialistaToAdmin = async (rol: number, dniDirector: string) => {
    console.log('rol', rol)
    console.log('dniDirector', dniDirector)
    const pathRef = collection(db, 'usuarios')
    let q;

    if (currentUserData.rol === 4) {
      q = query(pathRef, where("rol", "==", 1), where("dni", "==", dniDirector));
    } else if (currentUserData.rol === 5) {
      q = query(pathRef, where("dniEspecialistaRegional", "==", currentUserData.dni), where("dni", "==", dniDirector));
    } else {
      q = query(pathRef, where("rol", "==", rol), where("dni", "==", dniDirector));
    }

    onSnapshot(q, (querySnapshot) => {
      console.log('querySnapshot', querySnapshot.size)
      if (querySnapshot.size > 0) {
        console.log('querySnapshot.docs[0]?.data()', querySnapshot.docs[0]?.data())
        dispatch({ type: AppAction.RESULTADO_BUSQUEDA_USUARIO, payload: querySnapshot.docs[0]?.data() })
      } else {
        dispatch({ type: AppAction.WARNING_DATA_DOCENTE, payload: 'No se encontró ningún resultado' })
      }
    })
  }
  const getUsuarioMaster = (dni: string) => {
    const pathRef = doc(db, 'usuarios', dni)
    onSnapshot(pathRef, (querySnapshot) => {
      if (querySnapshot.exists()) {
        dispatch({ type: AppAction.DATA_DOCENTE_MASTER, payload: querySnapshot.data() })
      }
    })
  }
  const getUsuarioTablasLimit = async (region: number) => {
    const first = query(collection(db, "usuarios"), where("region", "==", region), limit(10));
    const documentSnapshots = await getDocs(first);
    documentSnapshots.forEach(doc => {
      console.log(doc.data())
    })
  }
  const getDocente = async (dni: string) => {
    const docRef = doc(db, 'usuarios', dni)
    /* const docSnap = await getDoc(docRef); */


    onSnapshot(docRef, (querySnapshot) => {
      querySnapshot.exists() &&
        dispatch({ type: AppAction.DATA_DOCENTE, payload: querySnapshot.data() })

    });
  }


  const getPreguntaAlternativaCurricular = async (dataDocente: User) => {
    // Este código obtiene las preguntas alternativas curriculares basadas en el grado del docente
    if (Array.isArray(dataDocente?.grados)) {
      // Define los niveles y los grados correspondientes
      const niveles = {
        1: [1, 2],
        2: [3, 4],
        3: [5, 6]
      };
      const grado = dataDocente.grados[0]; // Toma el primer grado del docente
      let nivel;
      // Determina el nivel basado en el grado
      for (const [key, value] of Object.entries(niveles)) {
        if (value.includes(grado)) {
          nivel = key;
          break;
        }
      }
      console.log('nivel', nivel)
      if (nivel) {
        const pathRef = collection(db, `evaluacion-curricular-preguntas-alternativas/nivel-${nivel}/preguntas`);
        const q = query(pathRef, orderBy("order", "asc"));
        const arrayEvaluacionHabilidad: EvaluacionHabilidad[] = [];

        // Obtiene las preguntas y las almacena en un array
        const querySnapshot = await getDocs(q);
        querySnapshot.forEach(doc => {
          arrayEvaluacionHabilidad.push({ ...doc.data() });
        });

        // Actualiza el estado global con las preguntas obtenidas
        dispatch({ type: AppAction.PA_HABILIDAD, payload: arrayEvaluacionHabilidad });
        // Construye la referencia a la colección de preguntas para el nivel determinado

      }
    }
  }

  const getEvaluacionCurricularAlternativa = async () => {
    const path = collection(db, '/evaluacion-curricular-alternativas')
    const q = query(path, orderBy('order', 'asc'))
    const arrayEvaluacionCurricularAlternativa: EvaluacionCurricularAlternativa[] = []
    await getDocs(q)
      .then(response => {
        response.forEach(doc => {
          arrayEvaluacionCurricularAlternativa.push({ ...doc.data() })
        })
        dispatch({ type: AppAction.EVALUACION_CURRICULAR_ALTERNATIVA, payload: arrayEvaluacionCurricularAlternativa })
      })
  }

  const generateEvaluacionCurricular = async (alternativas: EvaluacionCurricularAlternativa[], paHabilidad: EvaluacionHabilidad[], idCurricular: string) => {
    console.log('idCurricular', idCurricular)
    const pathRef = doc(db, '/evaluacion-curricular', idCurricular)

    const array: PaHanilidad[] = []
    paHabilidad.forEach(habilidad => {
      array.push({ alternativas, habilidad: habilidad.habilidad, id: habilidad.id, order: habilidad.order })
    })
    if (array.length === paHabilidad.length) {
      console.log('array', array)
      dispatch({ type: AppAction.PA_HABILIDAD, payload: array });
      /* await updateDoc(pathRef, {
        preguntasAlternativas: array
      })
        .then(response => {
          getEvaluacionByIdCurricular(idCurricular)
        }) */
    }
  }

  const tituloCoberturaCurricular = (estandar: EstandaresCurriculares) => {
    console.log('estandar', estandar)
    if (estandar.nivel && estandar.name) {
      dispatch({ type: AppAction.TITULO_COBERTURA_CURRICULAR, payload: estandar.name })
    }
  }
  const getEvaluacionByIdCurricular = async (idCurricular: string) => {
    const docRef = doc(db, "/evaluacion-curricular", idCurricular);
    const docSnap = await getDoc(docRef);

    if (docSnap.exists()) {
      console.log("Document data:", docSnap.data());
      dispatch({ type: AppAction.EVALUACION_CURRICULAR_BY_ID, payload: docSnap.data() })
    } else {
      // docSnap.data() will be undefined in this case
      console.log("No such document!");
    }
  }
  const getEvaluacionCurricularDocente = async (dataDocente: string, nivel: string) => {
    console.log(`/usuarios/${dataDocente}/evaluacion-curricular`)
    dispatch({ type: AppAction.LOADER_PAGES, payload: true })
    onSnapshot(collection(db, `/usuarios/${dataDocente}/evaluacion-curricular/${currentYear}-cobertura-curricular/${nivel}`), (querySnapshot) => {
      /* onSnapshot(collection(db, `/usuarios/${dataDocente}/evaluacion-curricular`), (querySnapshot) => { */
      const arrayEvaluaciones: EvaluacionCurricularAlternativa[] = [];
      querySnapshot.forEach((doc) => {
        console.log(doc.data())
        arrayEvaluaciones.push({ ...doc.data(), id: doc.id });
      });
      console.log('arrayEvaluaciones', arrayEvaluaciones)
      dispatch({ type: AppAction.ALL_EVALUACIONES_CURRICULARES_DOCENTE, payload: arrayEvaluaciones })
      dispatch({ type: AppAction.LOADER_PAGES, payload: false })
    });
  }
  const salvarEvaluacionCurricular = async (idCurricular: string, dataDocente: User, data: PaHanilidad[], nivel: string) => {
    console.log('id', idCurricular, 'nivel', nivel)
    /* console.log(`/usuarios/${dataDocente}/evaluacion-curricular/${idCurricular}`) */
    //tengo que traerme todas las evaluaciones curriculares de un docente por lo que usare collection

    /* console.log('dataDocente', dataDocente.grados?.find(grado => grado === 1 || grado === 2) ? 1 : dataDocente.grados?.find(grado => grado === 3 || grado === 4) ? 2 : 3) */

    //esto es para guardar la evaluacion curricular de un docente o director
    await setDoc(doc(db, `/usuarios/${dataDocente.dni}/evaluacion-curricular/${currentYear}-cobertura-curricular/${nivel}`, `${idCurricular}`), {
      dataDocente,
      preguntasAlternativas: data,
      nivel: nivel
    });

    //esto es para guardar la evaluacion curricular de un docente o director pero para los datos estadísticos

    //si es un usuario de director
    if (currentUserData.rol === 2) {
      /* const path = `usuarios/${dniDirector}/evaluacion-curricular/${currentYear}-cobertura-curricular/${nivel}/${idCurricular}` */
      await setDoc(doc(db, `/usuarios/${currentUserData.dni}/${currentYear}-cobertura-curricular/${nivel}/${idCurricular}`, `${dataDocente.dni}`), {
        ...dataDocente,
        preguntasAlternativas: data,
        nivel: nivel
      });
    } else if (currentUserData.rol === 1 || currentUserData.rol === 4) {//si el usuario es especialista
      if (dataDocente.rol === 2) {
        await setDoc(doc(db, `/usuarios/${dataDocente.dni}/${currentYear}-cobertura-curricular/${nivel}/${idCurricular}`, `${dataDocente.dni}`), {
          ...dataDocente,
          preguntasAlternativas: data,
          nivel: nivel
        });
      } else if (dataDocente.rol === 3) {
        await setDoc(doc(db, `/usuarios/${dataDocente.dniDirector}/${currentYear}-cobertura-curricular/${nivel}/${idCurricular}`, `${dataDocente.dni}`), {
          ...dataDocente,
          preguntasAlternativas: data,
          /* nivel: dataDocente.grados?.find(grado => grado === 1 || grado === 2) ? 1 : dataDocente.grados?.find(grado => grado === 3 || grado === 4) ? 2 : 3 */
          nivel: nivel
        });
      }
    }
  }


  const getCaracteristicasCurricular = async () => {
    const pathRef = collection(db, '/caracteristica-curricular')
    const q = query(pathRef, orderBy('name', 'asc'))
    const arrayCaracteristicas: CaracteristicaCurricular[] = []
    await getDocs(q)
      .then(response => {
        response.forEach(doc => {
          arrayCaracteristicas.push({ ...doc.data() })
        })
        dispatch({ type: AppAction.CARACTERISTICA_CURRICULAR, payload: arrayCaracteristicas })
      })
  }

  const updateEvaluacionCurricular = async (idCurricular: string, data: Partial<EvaluacionCurricular>) => {
    try {
      const docRef = doc(db, "/evaluacion-curricular", idCurricular);
      await updateDoc(docRef, data);

      // Actualizar la lista de evaluaciones después de la actualización
      getEvaluacionCurricular();

      return true;
    } catch (error) {
      console.error("Error al actualizar la evaluación curricular:", error);
      return false;
    }
  }
  const updateDocenteParaCoberturaCurricular = async (dataDocente: string, data: User, docente: User) => {
    console.log('data', data);
    const updatePayload: any = {
      nombres: data.nombres,
      apellidos: data.apellidos,
      dni: data.dni,
      institucion: data.institucion || '',
      region: data.region,
      area: data.area,
      grados: data.grados || [],
      secciones: data.secciones || [],
      asignaciones: data.asignaciones || [],
      caracteristicaCurricular: data.caracteristicaCurricular || '',
      distrito: data.distrito || '',
      celular: data.celular || '',
      dniDirector: docente.dniDirector || '',
      rol: Number(docente.rol || docente.perfil?.rol || 3),
      perfil: docente.perfil || { rol: 3, nombre: "docente" },
      genero: data.genero || '',
      nivelDeInstitucion: data.nivelDeInstitucion || [],
      dniEspecialistaRegional: currentUserData.dni || '',
    };

    if (data.tipoEspecialista !== undefined) {
      updatePayload.tipoEspecialista = Number(data.tipoEspecialista);
    }

    if (Number(docente.rol || docente.perfil?.rol) === 3 && data.nivel !== undefined) {
      updatePayload.nivel = data.nivel;
    }

    await updateUsuarioById(dataDocente, updatePayload);
  }

  const guardarAnexosCurricular = async (dataDocente: User, data: AnexosCurricularType) => {
    /*  if (dataDocente.caracteristicaCurricular) { */
    await setDoc(doc(db, 'usuarios', `${dataDocente.dni}`), {
      ...dataDocente,
      observacionCurricular: data
    })
    /* } */
  }

  const guardarAnexosSeguimientoRetroalimentacion = async (dataDocente: User, data: AnexosCurricularType, idEvaluacion: string) => {
    await setDoc(doc(db, 'usuarios', `${dataDocente.dni}`), {
      ...dataDocente,
      observacionSeguimientoRetroalimentacion: {
        ...dataDocente.observacionSeguimientoRetroalimentacion,
        [idEvaluacion]: data
      }
    })
  }
  const resetValuesEvaluarCurricular = () => {
    dispatch({ type: AppAction.PA_HABILIDAD, payload: [] })
    dispatch({ type: AppAction.EVALUACION_CURRICULAR, payload: [] })
    dispatch({ type: AppAction.EVALUACION_CURRICULAR_ALTERNATIVA, payload: [] })
  }

  const reporteCurricularDirectorFilter = (data: User[], { grado, seccion, genero, orden }: { grado: string, seccion: string, genero: string, orden: string }) => {
    const filteredData = data.reduce((acc: User[], docente) => {
      // Verificar si el docente tiene los grados y secciones necesarios
      const hasGrado = grado ? Array.isArray(docente.grados) && docente.grados.includes(Number(grado)) : true;
      const hasSeccion = seccion ? Array.isArray(docente.secciones) && docente.secciones.includes(Number(seccion)) : true;
      const hasGenero = genero ? docente.genero === genero : true;

      // Si el docente cumple con los filtros, lo agregamos al acumulador
      if (hasGrado && hasSeccion && hasGenero) {
        acc.push(docente);
      }

      return acc;
    }, []);

    dispatch({ type: AppAction.CURRICULAR_DIRECTOR_DATA_FILTER, payload: filteredData });
  }
  const reporteCCDirectorFilterEspecialista = (data: ResultadosAcumuladosCC[], { area, distrito, genero, caracteristicaCurricular }: { area: string, distrito: string, genero: string, caracteristicaCurricular: string }) => {
    // Si no hay datos, retornar
    if (!data || data.length === 0) {
      console.log('no hay datos')
      dispatch({ type: AppAction.REPORT_CURRICULAR_DIRECTOR, payload: [] });
      return;
    }

    // Filtrar los datos según los criterios
    const filteredData = data.filter(director => {
      // Verificar si el director tiene la información necesaria
      if (!director.info) return false;

      // Aplicar filtros solo si están definidos
      const matchesArea = !area || String(director.info.area) === String(area);
      const matchesDistrito = !distrito || director.info.distrito === distrito;
      const matchesGenero = !genero || director.info.genero === genero;
      const matchesCaracteristica = !caracteristicaCurricular || director.info.caracteristicaCurricular === caracteristicaCurricular;

      return matchesArea && matchesDistrito && matchesGenero && matchesCaracteristica;
    });

    console.log('filteredData', filteredData)
    dispatch({ type: AppAction.CC_DATA_FILTER_ESPECIALISTA, payload: filteredData })
    // Si hay datos filtrados, calcular las estadísticas acumuladas
    if (filteredData.length > 0) {
      const resultadosAcumulados = filteredData.reduce((acumulador, director) => {
        if (!director?.acumuladoDirector?.length) {
          return acumulador;
        }

        director.acumuladoDirector.forEach((estadistica, index) => {
          if (!acumulador[index]) {
            acumulador[index] = {
              id: estadistica?.id || '',
              n: 0,
              cn: 0,
              av: 0,
              f: 0,
              s: 0,
              total: 0
            };
          }

          const acumuladorActual = acumulador[index];
          if (acumuladorActual) {
            acumuladorActual.n = Math.max(0, (acumuladorActual.n ?? 0) + (estadistica?.n ?? 0));
            acumuladorActual.cn = Math.max(0, (acumuladorActual.cn ?? 0) + (estadistica?.cn ?? 0));
            acumuladorActual.av = Math.max(0, (acumuladorActual.av ?? 0) + (estadistica?.av ?? 0));
            acumuladorActual.f = Math.max(0, (acumuladorActual.f ?? 0) + (estadistica?.f ?? 0));
            acumuladorActual.s = Math.max(0, (acumuladorActual.s ?? 0) + (estadistica?.s ?? 0));
            acumuladorActual.total = Math.max(0, (acumuladorActual.total ?? 0) + (estadistica?.total ?? 0));
          }
        });
        return acumulador;
      }, [] as DataEstadisticasCurricular[]);

      // Ordenar los resultados por id
      const resultadosOrdenados = resultadosAcumulados.sort((a, b) => {
        const idA = parseInt(a.id || '0');
        const idB = parseInt(b.id || '0');
        return idA - idB;
      });

      dispatch({ type: AppAction.REPORT_CURRICULAR_DIRECTOR, payload: resultadosOrdenados });
    }
    /* else {
      dispatch({ type: AppAction.REPORT_CURRICULAR_DIRECTOR, payload: [] });
    } */
  }
  const resetReporteCurricularDirector = () => {
    console.log('haciendo reset')
    dispatch({ type: AppAction.REPORT_CURRICULAR_DIRECTOR_DATA, payload: [] })
    dispatch({ type: AppAction.REPORT_CURRICULAR_DIRECTOR, payload: [] })
    dispatch({ type: AppAction.CURRICULAR_DIRECTOR_DATA_FILTER, payload: [] })
  }

  const getDirectoresDeLaRegionEvaluadosCC = async (usuario: User, nivel: string, idCurricular: string) => {
    const pathRef = collection(db, `/evaluacion-curricular/${idCurricular}/${currentYear}-cobertura-curricular/${nivel}/${nivel}`)
    const q = query(pathRef, where('info.region', '==', usuario.region))

    const directores = await getDocs(q)
    const arrayResultadosDirectore: ResultadosAcumuladosCC[] = []
    directores.forEach(doc => {
      arrayResultadosDirectore.push(doc.data())
    })
    return arrayResultadosDirectore
  }
  const reporteEspecialistaCCDocentes = async (usuario: User, nivel: string, idCurricular: string) => {

    const pathRefHabilidad = collection(db, `/evaluacion-curricular-preguntas-alternativas/nivel-${nivel}/preguntas`)
    const arrayEvaluacionHabilidad: EvaluacionHabilidad[] = []
    await getDocs(pathRefHabilidad)
      .then(response => {
        response.forEach(doc => {
          arrayEvaluacionHabilidad.push(doc.data())
        })
        dispatch({ type: AppAction.REPORT_PREGUNTA_HABILIDAD, payload: arrayEvaluacionHabilidad.sort((a: any, b: any) => a.order - b.order) })
      })
    const allDirectores = await getDirectoresDeLaRegionEvaluadosCC(usuario, nivel, idCurricular)
    console.log('allDirectores', allDirectores)
    dispatch({ type: AppAction.REPORT_CCA_DATA_ESPECIALISTA, payload: allDirectores })
    // Validar que existan datos
    if (!allDirectores || allDirectores.length === 0) {
      console.log('No hay directores para procesar');
      //si no hay directores, se limpia  el payload y se envia mensaje de no hay registros.
      dispatch({ type: AppAction.REPORT_CURRICULAR_DIRECTOR, payload: [] })
      return [];
    }

    // Sumar los valores de acumuladoDirector
    const resultadosAcumulados = allDirectores.reduce((acumulador, director) => {
      // Validar que el director tenga acumuladoDirector
      if (!director?.acumuladoDirector?.length) {
        return acumulador;
      }

      director.acumuladoDirector.forEach((estadistica, index) => {
        // Asegurarnos de que el objeto exista en el acumulador
        if (!acumulador[index]) {
          acumulador[index] = {
            id: estadistica?.id || '',
            n: 0,
            cn: 0,
            av: 0,
            f: 0,
            s: 0,
            total: 0
          };
        }

        const acumuladorActual = acumulador[index];
        if (acumuladorActual) {
          // Usar Math.max para evitar números negativos
          acumuladorActual.n = Math.max(0, (acumuladorActual.n ?? 0) + (estadistica?.n ?? 0));
          acumuladorActual.cn = Math.max(0, (acumuladorActual.cn ?? 0) + (estadistica?.cn ?? 0));
          acumuladorActual.av = Math.max(0, (acumuladorActual.av ?? 0) + (estadistica?.av ?? 0));
          acumuladorActual.f = Math.max(0, (acumuladorActual.f ?? 0) + (estadistica?.f ?? 0));
          acumuladorActual.s = Math.max(0, (acumuladorActual.s ?? 0) + (estadistica?.s ?? 0));
          acumuladorActual.total = Math.max(0, (acumuladorActual.total ?? 0) + (estadistica?.total ?? 0));
        }
      });
      return acumulador;
    }, [] as DataEstadisticasCurricular[]);

    // Ordenar los resultados por id
    const resultadosOrdenados = resultadosAcumulados.sort((a, b) => {
      const idA = parseInt(a.id || '0');
      const idB = parseInt(b.id || '0');
      return idA - idB;
    });
    dispatch({ type: AppAction.REPORT_CURRICULAR_DIRECTOR, payload: resultadosAcumulados })
    return resultadosOrdenados;
  }
  const reporteCD = async (idCurricular: string, dniDirector: string, nivel: string, filter: { grado: string, seccion: string, genero: string } = { grado: "", seccion: "", genero: "" }) => {
    dispatch({ type: AppAction.LOADER_PAGES, payload: true }) // Activar loader
    dispatch({ type: AppAction.REPORT_CURRICULAR_DIRECTOR, payload: [] })//limpiar el reporte
    const path = `usuarios/${dniDirector}/${currentYear}-cobertura-curricular/${nivel}/${idCurricular}`// es la ruta de los usuarios evaluados del director
    const pathRef = collection(db, path)
    const docentesEvaluados: User[] = []
    const dataDirector = await getDoc(doc(db, 'usuarios', dniDirector))
    const pathRefHabilidad = collection(db, `/evaluacion-curricular-preguntas-alternativas/nivel-${nivel}/preguntas`)
    const arrayEvaluacionHabilidad: EvaluacionHabilidad[] = []
    await getDocs(pathRefHabilidad)
      .then(response => {
        response.forEach(doc => {
          arrayEvaluacionHabilidad.push(doc.data())
        })
        dispatch({ type: AppAction.REPORT_PREGUNTA_HABILIDAD, payload: arrayEvaluacionHabilidad.sort((a: any, b: any) => a.order - b.order) })
      })
    const querySnapshot = await getDocs(pathRef);
    const promises = querySnapshot.docs.map(doc => Promise.resolve(doc.data()));
    await Promise.all(promises).then(rta => {
      docentesEvaluados.push(...rta)
      dispatch({ type: AppAction.REPORT_CURRICULAR_DIRECTOR_DATA, payload: docentesEvaluados })
    })

    // Aplicar filtros a los datos antes de generar las estadísticas
    const filteredDocentes = docentesEvaluados.filter(docente => {
      const { grado, seccion, genero } = filter;
      const hasGrado = grado ? Array.isArray(docente.grados) && docente.grados.includes(Number(grado)) : true;
      const hasSeccion = seccion ? Array.isArray(docente.secciones) && docente.secciones.includes(Number(seccion)) : true;
      const hasGenero = genero ? docente.genero === genero : true;
      return hasGrado && hasSeccion && hasGenero;
    });

    const rta = filteredDocentes.reduce((acc, docente) => {
      docente.preguntasAlternativas?.forEach(respuesta => {
        if (respuesta.order === undefined) return;

        const orderId = respuesta.order.toString();
        let estadistica = acc.find(stat => stat.id === orderId);

        if (!estadistica) {
          estadistica = {
            id: orderId,
            n: 0,
            cn: 0,
            av: 0,
            f: 0,
            s: 0,
            total: 0
          };
          acc.push(estadistica);
        }

        respuesta.alternativas?.forEach(alternativa => {
          if (!alternativa.selected) return;

          switch (alternativa.acronimo) {
            case 'n': estadistica!.n = (estadistica!.n || 0) + 1; break;
            case 'cn': estadistica!.cn = (estadistica!.cn || 0) + 1; break;
            case 'av': estadistica!.av = (estadistica!.av || 0) + 1; break;
            case 'f': estadistica!.f = (estadistica!.f || 0) + 1; break;
            case 's': estadistica!.s = (estadistica!.s || 0) + 1; break;
          }
        });

        if (estadistica) {
          estadistica.total = (estadistica.n || 0) +
            (estadistica.cn || 0) +
            (estadistica.av || 0) +
            (estadistica.f || 0) +
            (estadistica.s || 0);
        }
      });
      //colocar el add de la data
      /* `/evaluacion-curricular/${idCurricular}/${currentYear}-cobertura-curricular/${nivel}/${nivel}` */
      dispatch({ type: AppAction.REPORT_CURRICULAR_DIRECTOR, payload: acc.sort((a: any, b: any) => a.id - b.id) })
      return acc;
    }, [] as DataEstadisticasCurricular[]);
    console.log('rutita', `/evaluacion-curricular/${idCurricular}/${currentYear}-cobertura-curricular/${nivel}/${nivel}`)
    await setDoc(doc(db, `/evaluacion-curricular/${idCurricular}/${currentYear}-cobertura-curricular/${nivel}/${nivel}`, `${dniDirector}`), { acumuladoDirector: rta, info: dataDirector.data() })
    dispatch({ type: AppAction.LOADER_PAGES, payload: false }) // Desactivar loader
  }

  const getEstandaresCurriculares = async (nivel: string) => {
    `/evaluacion-curricular-preguntas-alternativas`
    const pathRef = collection(db, `/evaluacion-curricular-preguntas-alternativas/nivel-${nivel}/preguntas`)
    const q = query(pathRef, orderBy('order', 'asc'))
    onSnapshot(q, (querySnapshot) => {
      const arrayPreguntaEstandar: PaHanilidad[] = []
      querySnapshot.forEach(doc => {
        /* arrayPreguntaEstandar.push(doc.data()) */
        arrayPreguntaEstandar.push({ ...doc.data(), id: doc.id })
      })
      dispatch({ type: AppAction.PREGUNTAS_ESTANDAR, payload: arrayPreguntaEstandar })
    })
  }

  const updatePreguntaEstandar = async (nivel: string, id: string, data: { habilidad: string }) => {
    try {
      const docRef = doc(db, `/evaluacion-curricular-preguntas-alternativas/nivel-${nivel}/preguntas`, id)
      await updateDoc(docRef, data)
      // Actualizar la lista después de actualizar
      /* getEstandaresCurriculares(nivel) */
    } catch (error) {
      console.error('Error al actualizar la pregunta:', error)
    }
  }

  const createPreguntaEstandar = async (nivel: string, habilidad: string) => {
    try {
      const pathRef = collection(db, `/evaluacion-curricular-preguntas-alternativas/nivel-${nivel}/preguntas`)
      const q = query(pathRef)
      const querySnapshot = await getDocs(q)
      const newOrder = querySnapshot.size + 1
      await setDoc(doc(db, `/evaluacion-curricular-preguntas-alternativas/nivel-${nivel}/preguntas`, `${newOrder}`), {
        habilidad,
        order: newOrder,
        id: `${newOrder}`
      });

      // Actualizar la lista después de crear
      getEstandaresCurriculares(nivel)
    } catch (error) {
      console.error('Error al crear la pregunta:', error)
    }
  }

  const reorderPreguntaEstandar = async (nivel: string, preguntaId: string, newOrder: number) => {
    try {
      const pathRef = collection(db, `/evaluacion-curricular-preguntas-alternativas/nivel-${nivel}/preguntas`)
      const q = query(pathRef, orderBy('order', 'asc'))
      const querySnapshot = await getDocs(q)
      const preguntas: Array<{ id: string, order: number, habilidad: string }> = querySnapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      } as { id: string, order: number, habilidad: string }))

      console.log('preguntas', preguntas)
      // Encontrar la pregunta que se está moviendo
      const preguntaActual = preguntas.find(p => p.id === preguntaId)
      if (!preguntaActual) return

      const oldOrder = preguntaActual.order
      if (oldOrder === newOrder) return

      // Actualizar el orden de todas las preguntas afectadas
      const batch = writeBatch(db)

      if (oldOrder < newOrder) {
        // Mover hacia abajo: decrementar el orden de las preguntas entre oldOrder y newOrder
        preguntas.forEach((pregunta: { id: string, order: number, habilidad: string }) => {
          if (pregunta.order > oldOrder && pregunta.order <= newOrder) {
            const docRef = doc(db, `/evaluacion-curricular-preguntas-alternativas/nivel-${nivel}/preguntas`, pregunta.id)
            batch.update(docRef, { order: pregunta.order - 1 })
          }
        })
      } else {
        // Mover hacia arriba: incrementar el orden de las preguntas entre newOrder y oldOrder
        preguntas.forEach((pregunta: { id: string, order: number, habilidad: string }) => {
          if (pregunta.order >= newOrder && pregunta.order < oldOrder) {
            const docRef = doc(db, `/evaluacion-curricular-preguntas-alternativas/nivel-${nivel}/preguntas`, pregunta.id)
            batch.update(docRef, { order: pregunta.order + 1 })
          }
        })
      }

      // Actualizar el orden de la pregunta que se está moviendo
      const docRef = doc(db, `/evaluacion-curricular-preguntas-alternativas/nivel-${nivel}/preguntas`, preguntaId)
      batch.update(docRef, { order: newOrder })

      // Ejecutar todas las actualizaciones
      await batch.commit()

      // Actualizar la lista después de reordenar
      getEstandaresCurriculares(nivel)
    } catch (error) {
      console.error('Error al reordenar la pregunta:', error)
    }
  }

  const deleteEvaluacionCurricular = async (idCurricular: string) => {
    try {
      // Eliminar la evaluación curricular principal
      await deleteDoc(doc(db, "/evaluacion-curricular", idCurricular));

      // Obtener todos los usuarios que tienen esta evaluación
      const usuariosRef = collection(db, "usuarios");
      const usuariosSnapshot = await getDocs(usuariosRef);

      // Eliminar la evaluación de cada usuario que la tenga
      const batch = writeBatch(db);
      usuariosSnapshot.forEach((usuarioDoc) => {
        const evaluacionRef = doc(db, `usuarios/${usuarioDoc.id}/evaluacion-curricular/${idCurricular}`);
        batch.delete(evaluacionRef);
      });

      await batch.commit();

      // Actualizar la lista de evaluaciones
      getEvaluacionCurricular();

      return true;
    } catch (error) {
      console.error("Error al eliminar la evaluación curricular:", error);
      return false;
    }
  };

  const deletePreguntaEstandar = async (nivel: string, preguntaId: string) => {
    try {
      // Eliminar la pregunta
      await deleteDoc(doc(db, `/evaluacion-curricular-preguntas-alternativas/nivel-${nivel}/preguntas`, preguntaId));

      // Reordenar las preguntas restantes
      const pathRef = collection(db, `/evaluacion-curricular-preguntas-alternativas/nivel-${nivel}/preguntas`);
      const q = query(pathRef, orderBy('order', 'asc'));
      const querySnapshot = await getDocs(q);

      const batch = writeBatch(db);
      let newOrder = 1;

      querySnapshot.forEach((doc) => {
        const data = doc.data();
        if (data.order > parseInt(preguntaId)) {
          batch.update(doc.ref, { order: newOrder });
          newOrder++;
        }
      });

      await batch.commit();

      // Actualizar la lista de preguntas
      getEstandaresCurriculares(nivel);

      return true;
    } catch (error) {
      console.error("Error al eliminar la pregunta estándar:", error);
      return false;
    }
  };

  const crearNuevoInstrumento = async (instrumento: string) => {
    const pathRef = collection(db, `/evaluacion-curricular-preguntas-alternativas`)
    const querySnapshot = await getDocs(pathRef)
    await setDoc(doc(db, `/evaluacion-curricular-preguntas-alternativas`, `${querySnapshot.size + 1}`), {
      name: instrumento,
      nivel: querySnapshot.size + 1
    })
  }
  const getInstrumentos = async () => {
    const pathRef = collection(db, `/evaluacion-curricular-preguntas-alternativas`)
    const querySnapshot = await getDocs(pathRef)
    onSnapshot(pathRef, (querySnapshot) => {
      const arrayPreguntaEstandar: EstandaresCurriculares[] = []
      querySnapshot.forEach(doc => {
        arrayPreguntaEstandar.push({ ...doc.data(), id: doc.id })
      })
      dispatch({ type: AppAction.ESTADRES_CURRICULARES, payload: arrayPreguntaEstandar })
    })

  }
  const getTotalDirectoresCount = async (regionId?: number) => {
    const pathRef = collection(db, 'usuarios')
    let q;
    if (regionId) {
      q = query(pathRef, where("rol", "==", 2), where("region", "==", regionId));
    } else {
      q = query(pathRef, where("rol", "==", 2));
    }
    const snapshot = await getCountFromServer(q);
    return snapshot.data().count;
  }

  return {
    createEvaluacionCurricular,
    getEvaluacionCurricular,
    addPreguntasAlternativasCurricular,
    getDocentesFromDirectores,
    getDocente,
    getPreguntaAlternativaCurricular,
    generateEvaluacionCurricular,
    getEvaluacionCurricularAlternativa,
    getEvaluacionByIdCurricular,
    salvarEvaluacionCurricular,
    getEvaluacionCurricularDocente,
    getCaracteristicasCurricular,
    updateDocenteParaCoberturaCurricular,
    guardarAnexosCurricular,
    resetValuesEvaluarCurricular,
    reporteCD,
    updateEvaluacionCurricular,
    reporteCurricularDirectorFilter,
    getDirectorFromEspecialistaCurricular,
    getNextUsuarios,
    getPreviousUsuarios,
    resetReporteCurricularDirector,
    guardarAnexosSeguimientoRetroalimentacion,
    getUsuariosToAdmin,
    getNextUsuariosEspecialista,
    getPreviousUsuariosEspecialista,
    getNextUsuariosDocentes,
    getPreviousUsuariosDocentes,
    getDocentesToTable,
    getDirectoresTabla,
    getDirectoresBySearch,
    getUsuarioMaster,
    getEspecialistaToAdmin,
    getEstandaresCurriculares,
    updatePreguntaEstandar,
    createPreguntaEstandar,
    reorderPreguntaEstandar,
    deleteEvaluacionCurricular,
    deletePreguntaEstandar,
    crearNuevoInstrumento,
    getInstrumentos,
    tituloCoberturaCurricular,
    reporteEspecialistaCCDocentes,
    reporteCCDirectorFilterEspecialista,
    getPreviousDirectoresAdmin,
    getNextDirectoresAdmin,
    getTotalDirectoresCount
  }
}
export default useEvaluacionCurricular