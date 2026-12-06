#!/usr/bin/env node

/**
 * scripts/actualizar-docente-41782147.js
 *
 * Sincroniza los datos del usuario 41782147 con los datos del usuario director 41782146,
 * manteniendo su identidad (dni/uid/email = 41782147) y asignándole el rol de docente (rol = 3)
 * vinculado al director 41782146 (dniDirector = '41782146').
 *
 * También actualiza en Firebase Auth el displayName y los customClaims ({ role: 3 }).
 *
 * USO:
 *   # Modo simulación (por defecto - NO modifica nada en Firestore ni Auth):
 *   node scripts/actualizar-docente-41782147.js
 *   node scripts/actualizar-docente-41782147.js --dry-run
 *
 *   # Aplicar cambios reales (crea respaldo previo en backups/ y actualiza Firestore + Auth):
 *   node scripts/actualizar-docente-41782147.js --apply
 *
 *   # Opcional: ejecutar contra emuladores locales (localhost:8080 / 9099):
 *   node scripts/actualizar-docente-41782147.js --emulator [--apply]
 */

const admin = require('firebase-admin');
const path = require('path');
const fs = require('fs');

const SOURCE_DNI = '41782146';
const TARGET_DNI = '41782147';
const TARGET_ROLE = 3;
const TARGET_ROLE_NAME = 'docente';

const args = process.argv.slice(2);
const isApply = args.includes('--apply');
const useEmulator = args.includes('--emulator');
const isDryRun = !isApply || args.includes('--dry-run');

if (useEmulator) {
  process.env.FIRESTORE_EMULATOR_HOST = process.env.FIRESTORE_EMULATOR_HOST || 'localhost:8080';
  process.env.FIREBASE_AUTH_EMULATOR_HOST = process.env.FIREBASE_AUTH_EMULATOR_HOST || 'localhost:9099';
}

function initFirebaseAdmin() {
  if (admin.apps.length) return;

  if (useEmulator) {
    admin.initializeApp({ projectId: 'evaluaciones-ugel' });
    return;
  }

  const candidatePaths = [
    path.resolve(__dirname, '../eva-ugel.json'),
    path.resolve(__dirname, './eva-ugel.json'),
  ];
  const keyPath = candidatePaths.find((p) => fs.existsSync(p));

  if (!keyPath) {
    console.error('❌ Error: No se encontró el archivo de credenciales eva-ugel.json.');
    process.exit(1);
  }

  const serviceAccount = require(keyPath);
  admin.initializeApp({
    credential: admin.credential.cert(serviceAccount),
  });
}

function redactForLog(data) {
  if (!data || typeof data !== 'object') return data;
  const copy = { ...data };
  if (copy.seguridad && typeof copy.seguridad === 'object') {
    copy.seguridad = {
      ...copy.seguridad,
      pin: copy.seguridad.pin ? '****' : undefined,
      respuesta: copy.seguridad.respuesta ? '***' : undefined,
    };
  }
  return copy;
}

function buildTargetPayload(sourceData, targetData, authUser) {
  // Clonar datos del director 41782146 excluyendo campos propios del rol director o timestamps
  const {
    rolDirectivo,
    dniDirectorPredecesor,
    directoresPredecesores,
    fechaActualizacion,
    ultimaActualizacion,
    updatedAt,
    ...clonedFields
  } = sourceData;

  const targetUid = (authUser && authUser.uid) || targetData?.uid || TARGET_DNI;
  const targetEmail =
    (authUser && authUser.email) ||
    targetData?.email ||
    `${TARGET_DNI}@competencelab.com`;

  return {
    ...clonedFields,
    dni: TARGET_DNI,
    uid: targetUid,
    email: targetEmail,
    rol: TARGET_ROLE,
    perfil: {
      rol: TARGET_ROLE,
      nombre: TARGET_ROLE_NAME,
    },
    dniDirector: SOURCE_DNI,
  };
}

async function main() {
  initFirebaseAdmin();
  const db = admin.firestore();
  const auth = admin.auth();

  console.log('====================================================================');
  console.log(`🔄 Sincronización de usuario ${TARGET_DNI} desde ${SOURCE_DNI} (rol ${TARGET_ROLE}: ${TARGET_ROLE_NAME})`);
  console.log(`📌 Entorno: ${useEmulator ? 'EMULADOR LOCAL' : 'PRODUCCIÓN'}`);
  console.log(`📌 Modo:    ${isDryRun ? 'SIMULACIÓN (--dry-run) - NO se escribirán cambios' : 'APLICACIÓN REAL (--apply)'}`);
  console.log('====================================================================\n');

  const sourceRef = db.collection('usuarios').doc(SOURCE_DNI);
  const targetRef = db.collection('usuarios').doc(TARGET_DNI);

  const [sourceSnap, targetSnap] = await Promise.all([sourceRef.get(), targetRef.get()]);

  if (!sourceSnap.exists) {
    console.error(`❌ No existe el documento origen usuarios/${SOURCE_DNI}. Abortando.`);
    process.exit(1);
  }

  const sourceData = sourceSnap.data();
  const targetData = targetSnap.exists ? targetSnap.data() : null;

  let authUser = null;
  try {
    authUser = await auth.getUser(TARGET_DNI);
  } catch (err) {
    if (err.code === 'auth/user-not-found') {
      console.warn(`⚠️ No se encontró usuario en Firebase Auth con UID ${TARGET_DNI}.`);
    } else {
      throw err;
    }
  }

  const nextPayload = buildTargetPayload(sourceData, targetData, authUser);
  const nextDisplayName = `${sourceData.nombres || ''} ${sourceData.apellidos || ''}`.trim();

  console.log(`📄 Estado actual de usuarios/${TARGET_DNI}:`);
  console.log(JSON.stringify(redactForLog(targetData), null, 2));
  console.log('\n📄 Nuevo documento propuesto para usuarios/' + TARGET_DNI + ' (+ serverTimestamp en fechas):');
  console.log(JSON.stringify(redactForLog(nextPayload), null, 2));

  console.log('\n🔐 Estado Auth actual vs propuesto:');
  console.log('  Actual:   ', authUser ? {
    uid: authUser.uid,
    email: authUser.email,
    displayName: authUser.displayName || null,
    customClaims: authUser.customClaims || null,
  } : 'No existe en Auth');
  console.log('  Propuesto:', {
    uid: nextPayload.uid,
    email: nextPayload.email,
    displayName: nextDisplayName,
    customClaims: { role: TARGET_ROLE },
  });

  if (isDryRun) {
    console.log('\n✅ [DRY RUN] Simulación completada. No se modificó ningún dato.');
    console.log('   Para aplicar estos cambios realmente, ejecuta:');
    console.log('   node scripts/actualizar-docente-41782147.js --apply');
    process.exit(0);
  }

  // Crear respaldo previo antes de sobrescribir
  const backupDir = path.resolve(__dirname, '../backups');
  if (!fs.existsSync(backupDir)) {
    fs.mkdirSync(backupDir, { recursive: true });
  }
  const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
  const backupPath = path.join(backupDir, `usuario-${TARGET_DNI}-backup-${timestamp}.json`);
  fs.writeFileSync(
    backupPath,
    JSON.stringify(
      {
        backedUpAt: new Date().toISOString(),
        firestoreDocExists: targetSnap.exists,
        firestoreData: targetData,
        authUser: authUser
          ? {
              uid: authUser.uid,
              email: authUser.email,
              displayName: authUser.displayName || null,
              customClaims: authUser.customClaims || null,
            }
          : null,
      },
      null,
      2
    ),
    'utf8'
  );
  console.log(`\n💾 Respaldo guardado en: ${backupPath}`);

  // 1. Reemplazar documento en Firestore (limpia campos contaminados de la creación accidental)
  await targetRef.set({
    ...nextPayload,
    ultimaActualizacion: admin.firestore.FieldValue.serverTimestamp(),
    fechaActualizacion: admin.firestore.FieldValue.serverTimestamp(),
  });
  console.log(`✅ Firestore: usuarios/${TARGET_DNI} actualizado correctamente.`);

  // 2. Actualizar Firebase Auth (displayName y customClaims)
  if (authUser) {
    await auth.updateUser(authUser.uid, {
      displayName: nextDisplayName,
    });
    await auth.setCustomUserClaims(authUser.uid, { role: TARGET_ROLE });
    console.log(`✅ Firebase Auth: displayName y customClaims ({ role: ${TARGET_ROLE} }) actualizados para UID ${authUser.uid}.`);
  } else {
    console.warn(`⚠️ Se omitió Firebase Auth porque no existe UID ${TARGET_DNI}.`);
  }

  console.log('\n🎉 Proceso finalizado con éxito.');
  process.exit(0);
}

main().catch((err) => {
  console.error('❌ Error inesperado:', err);
  process.exit(1);
});
