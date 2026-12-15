import React, { useEffect, useState, useRef } from 'react';
import Head from 'next/head';
import PrivateRoute from '@/components/layouts/PrivateRoutesAdmin';
import { useGlobalContext, useGlobalContextDispatch } from '@/features/context/GlolbalContext';
import { AppAction } from '@/features/actions/appAction';
import useUsuario from '@/features/hooks/useUsuario';
import { useInicioConfig } from '@/features/hooks/useInicioConfig';
import { useMiCuentaConfig } from '@/features/hooks/useMiCuentaConfig';
import { MiCuentaView } from '@/components/mi-cuenta/MiCuentaView';
import { ProfileSubtitleEditorModal } from '@/components/mi-cuenta/ProfileSubtitleEditorModal';
import {
  resolveEffectiveProfileSubtitle,
  resolveMiCuentaRoleKey,
} from '@/components/mi-cuenta/miCuentaProfileSubtitles';
import ModalUpdateCliente from '@/modals/ModalUpdateCliente';
import ModalEncuadreFoto from '@/modals/ModalEncuadreFoto';
import { getStorage, ref as storageRef, uploadBytes, getDownloadURL, deleteObject } from 'firebase/storage';
import {
  getFirestore,
  doc,
  setDoc,
  getDoc,
  getDocs,
  collection,
  query,
  where,
  limit,
  serverTimestamp,
  DocumentReference,
} from 'firebase/firestore';
import { getAuth } from 'firebase/auth';
import { toast } from 'react-toastify';
import {
  evictCachedUserPhoto,
  preloadAndCacheUserPhoto,
} from '@/features/utils/userPhotoCache';

const MiCuenta = () => {
  const { currentUserData } = useGlobalContext();
  const dispatch = useGlobalContextDispatch();
  const { palette } = useInicioConfig();
  const {
    profileSubtitles,
    isSaving: isSavingSubtitle,
    saveProfileSubtitles,
  } = useMiCuentaConfig();
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isSubtitleEditorOpen, setIsSubtitleEditorOpen] = useState(false);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [isUploadingPhoto, setIsUploadingPhoto] = useState(false);
  const [selectedFileForCrop, setSelectedFileForCrop] = useState<File | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const { getUserData } = useUsuario();

  /**
   * Resuelve todas las referencias a documentos en Firestore asociadas al usuario actual.
   * Maneja tanto usuarios con document ID igual al DNI (ej. docentes) como
   * usuarios con document ID igual al UID de Firebase Auth o ID generado (ej. admins, especialistas, directores).
   */
  const resolveCurrentUserDocRefs = async (): Promise<DocumentReference[]> => {
    const db = getFirestore();
    const auth = getAuth();
    const currentUid = auth.currentUser?.uid;
    const docId = currentUserData?.id;
    const userDni = currentUserData?.dni ? String(currentUserData.dni).trim() : '';

    const candidateIds = Array.from(
      new Set(
        [docId, currentUid, userDni].filter((id): id is string => Boolean(id && String(id).trim()))
      )
    );

    const existingRefs: DocumentReference[] = [];

    for (const cid of candidateIds) {
      try {
        const candidateRef = doc(db, 'usuarios', cid);
        const snap = await getDoc(candidateRef);
        if (snap.exists()) {
          existingRefs.push(candidateRef);
        }
      } catch (err) {
        console.warn(`Error al verificar usuarios/${cid}:`, err);
      }
    }

    if (existingRefs.length === 0 && userDni) {
      try {
        const q = query(collection(db, 'usuarios'), where('dni', '==', userDni), limit(1));
        const qSnap = await getDocs(q);
        if (!qSnap.empty) {
          existingRefs.push(qSnap.docs[0].ref);
        }
      } catch (err) {
        console.warn('Error al buscar usuario por campo dni:', err);
      }
    }

    if (existingRefs.length === 0) {
      const fallbackId = docId || currentUid || userDni;
      if (fallbackId) {
        existingRefs.push(doc(db, 'usuarios', fallbackId));
      }
    }

    return existingRefs;
  };

  const handlePhotoSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    const auth = getAuth();
    const userIdentifier = currentUserData?.dni || currentUserData?.id || auth.currentUser?.uid;
    if (!file || !userIdentifier) return;

    setSelectedFileForCrop(file);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const handleCroppedPhotoUpload = async (
    blob: Blob,
    dataUrl: string,
    sizeInKb: number
  ) => {
    const auth = getAuth();
    const userIdentifier = currentUserData?.dni || currentUserData?.id || auth.currentUser?.uid;
    if (!userIdentifier) return;

    try {
      setIsUploadingPhoto(true);
      const toastId = toast.loading(`Subiendo foto de perfil (${sizeInKb} KB)...`);

      let finalImageUrl = dataUrl || '';
      const storageKey =
        currentUserData?.dni || currentUserData?.id || auth.currentUser?.uid || 'usuario';
      try {
        const storage = getStorage();
        const sRef = storageRef(storage, `usuarios/${storageKey}/foto.jpg`);
        const snapshot = await uploadBytes(sRef, blob, {
          contentType: 'image/jpeg',
          cacheControl: 'public, max-age=31536000',
        });
        finalImageUrl = await getDownloadURL(snapshot.ref);
      } catch (storageErr) {
        console.warn('Advertencia al subir a Storage, guardando en Firestore:', storageErr);
        if (!finalImageUrl) {
          throw storageErr;
        }
      }

      const targetRefs = await resolveCurrentUserDocRefs();
      if (targetRefs.length === 0) {
        throw new Error('No se pudo identificar el documento del usuario en la base de datos.');
      }

      for (const targetRef of targetRefs) {
        await setDoc(
          targetRef,
          {
            foto: finalImageUrl,
            fechaActualizacion: serverTimestamp(),
          },
          { merge: true }
        );
      }

      if (currentUserData?.foto) {
        evictCachedUserPhoto(currentUserData.foto);
      }
      if (finalImageUrl) {
        void preloadAndCacheUserPhoto(finalImageUrl);
      }

      const updatedUserPayload = { ...currentUserData, foto: finalImageUrl };
      if (typeof window !== 'undefined') {
        if (sessionStorage.getItem('audited_user')) {
          try {
            const currentAudited = JSON.parse(sessionStorage.getItem('audited_user') || '{}');
            sessionStorage.setItem(
              'audited_user',
              JSON.stringify({ ...currentAudited, foto: finalImageUrl })
            );
          } catch (e) {
            console.error('Error al actualizar audited_user en sessionStorage:', e);
          }
        } else {
          try {
            localStorage.setItem('eva_cached_user_profile', JSON.stringify(updatedUserPayload));
          } catch {
            // ignore
          }
        }
      }

      dispatch({
        type: AppAction.CURRENT_USER_DATA,
        payload: updatedUserPayload,
      });

      try {
        getUserData();
      } catch {
        // ignore
      }

      setSelectedFileForCrop(null);

      toast.update(toastId, {
        render: `Foto de perfil actualizada exitosamente (${sizeInKb} KB).`,
        type: 'success',
        isLoading: false,
        autoClose: 3500,
      });
    } catch (error: any) {
      console.error('Error al subir foto de perfil:', error);
      toast.error(error?.message || 'Error al actualizar la foto de perfil');
    } finally {
      setIsUploadingPhoto(false);
    }
  };

  const handleRemovePhoto = async () => {
    const auth = getAuth();
    const userIdentifier = currentUserData?.dni || currentUserData?.id || auth.currentUser?.uid;
    if (!userIdentifier || !currentUserData?.foto) return;
    const confirmed = window.confirm('¿Estás seguro de que deseas eliminar tu foto de perfil?');
    if (!confirmed) return;

    try {
      setIsUploadingPhoto(true);
      const toastId = toast.loading('Eliminando foto de perfil...');

      try {
        const storage = getStorage();
        const storageKeys = Array.from(
          new Set(
            [currentUserData?.dni, currentUserData?.id, auth.currentUser?.uid].filter(
              (id): id is string => Boolean(id && String(id).trim())
            )
          )
        );
        for (const sid of storageKeys) {
          try {
            const sRef = storageRef(storage, `usuarios/${sid}/foto.jpg`);
            await deleteObject(sRef);
          } catch {
            // Silencioso si no existe ese archivo específico en Storage
          }
        }
      } catch (errStorage) {
        console.warn('No se pudo borrar el archivo en Storage o ya no existe:', errStorage);
      }

      const targetRefs = await resolveCurrentUserDocRefs();
      if (targetRefs.length === 0) {
        throw new Error('No se pudo identificar el documento del usuario en la base de datos.');
      }

      for (const targetRef of targetRefs) {
        await setDoc(
          targetRef,
          {
            foto: null,
            fechaActualizacion: serverTimestamp(),
          },
          { merge: true }
        );
      }

      if (currentUserData?.foto) {
        evictCachedUserPhoto(currentUserData.foto);
      }

      const updatedUserPayload = { ...currentUserData, foto: undefined };
      if (typeof window !== 'undefined') {
        if (sessionStorage.getItem('audited_user')) {
          try {
            const currentAudited = JSON.parse(sessionStorage.getItem('audited_user') || '{}');
            delete currentAudited.foto;
            sessionStorage.setItem('audited_user', JSON.stringify(currentAudited));
          } catch (e) {
            console.error('Error al actualizar audited_user en sessionStorage:', e);
          }
        } else {
          try {
            localStorage.setItem('eva_cached_user_profile', JSON.stringify(updatedUserPayload));
          } catch {
            // ignore
          }
        }
      }

      dispatch({
        type: AppAction.CURRENT_USER_DATA,
        payload: updatedUserPayload,
      });

      try {
        getUserData();
      } catch {
        // ignore
      }

      toast.update(toastId, {
        render: 'Foto de perfil eliminada correctamente.',
        type: 'info',
        isLoading: false,
        autoClose: 3000,
      });
    } catch (error: any) {
      console.error('Error al eliminar foto de perfil:', error);
      toast.error(error?.message || 'Error al eliminar la foto de perfil');
    } finally {
      setIsUploadingPhoto(false);
    }
  };

  useEffect(() => {
    // Escucha cambios en el DNI de usuario para asegurar datos actualizados
  }, [currentUserData?.dni]);

  const rolRaw =
    currentUserData?.perfil?.rol !== undefined
      ? currentUserData.perfil.rol
      : currentUserData?.rol;
  const rolNum =
    rolRaw !== undefined && rolRaw !== null && !Number.isNaN(Number(rolRaw))
      ? Number(rolRaw)
      : undefined;
  const isDrep = rolNum === 4;
  const roleKey = resolveMiCuentaRoleKey(rolNum);
  const profileSubtitle = resolveEffectiveProfileSubtitle(roleKey, profileSubtitles);
  const isClient = currentUserData?.perfil?.rol === 4;
  const isDocenteOrDirector = rolNum === 2 || rolNum === 3;
  const isAdminOrClient = isClient || rolNum === 4 || rolNum === 5 || rolNum === 0;
  const canEdit = isAdminOrClient || isDocenteOrDirector;

  const handleCopy = (text: string, key: string) => {
    if (!text || text === '—') return;
    if (navigator?.clipboard?.writeText) {
      navigator.clipboard.writeText(text);
      setCopiedKey(key);
      setTimeout(() => {
        setCopiedKey(null);
      }, 2000);
    }
  };

  return (
    <>
      <Head>
        <title>Mi Cuenta | Competence-Lab</title>
        <link rel="preload" as="image" href="/picture-welcome.webp" type="image/webp" />
      </Head>

      <MiCuentaView
        currentUserData={currentUserData}
        palette={palette}
        copiedKey={copiedKey}
        isUploadingPhoto={isUploadingPhoto}
        canEdit={canEdit}
        profileSubtitle={profileSubtitle}
        isDrep={isDrep}
        isSavingSubtitle={isSavingSubtitle}
        fileInputRef={fileInputRef}
        onCopy={handleCopy}
        onOpenEditModal={() => setIsModalOpen(true)}
        onOpenSubtitleEditor={() => setIsSubtitleEditorOpen(true)}
        onPhotoSelect={handlePhotoSelect}
        onRemovePhoto={handleRemovePhoto}
      />

      {/* MODAL DE EDICIÓN DE PERFIL INSTITUCIONAL POR ROL (SOLO DREP) */}
      {isDrep && (
        <ProfileSubtitleEditorModal
          isOpen={isSubtitleEditorOpen}
          initialRoleKey={roleKey}
          savedSubtitles={profileSubtitles}
          palette={palette}
          isSaving={isSavingSubtitle}
          onClose={() => setIsSubtitleEditorOpen(false)}
          onSave={saveProfileSubtitles}
        />
      )}

      {/* MODAL DE EDICIÓN DE DATOS */}
      {isModalOpen && (
        <ModalUpdateCliente
          userData={currentUserData}
          onClose={() => setIsModalOpen(false)}
          onSuccess={() => getUserData()}
        />
      )}

      {/* MODAL DE ENCUADRE INTERACTIVO DE FOTO (CARNET 5:6) */}
      {selectedFileForCrop && (
        <ModalEncuadreFoto
          isOpen={Boolean(selectedFileForCrop)}
          file={selectedFileForCrop}
          onClose={() => setSelectedFileForCrop(null)}
          onConfirm={handleCroppedPhotoUpload}
        />
      )}
    </>
  );
};

export default MiCuenta;
MiCuenta.Auth = PrivateRoute;
