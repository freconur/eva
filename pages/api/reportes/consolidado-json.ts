import type { NextApiRequest, NextApiResponse } from 'next';
import * as admin from 'firebase-admin';
import path from 'path';
import fs from 'fs';

function getAdminFirestore(): admin.firestore.Firestore | null {
  if (!admin.apps.length) {
    const serviceAccountPath = path.resolve(process.cwd(), 'eva-ugel.json');
    let initialized = false;

    if (fs.existsSync(serviceAccountPath)) {
      try {
        const serviceAccount = JSON.parse(fs.readFileSync(serviceAccountPath, 'utf8'));
        admin.initializeApp({
          credential: admin.credential.cert(serviceAccount),
        });
        initialized = true;
      } catch (err) {
        console.warn('No se pudo inicializar Firebase Admin desde eva-ugel.json:', err);
      }
    }

    if (!initialized) {
      const serviceAccountJson =
        process.env.FIREBASE_SERVICE_ACCOUNT_KEY ||
        process.env.FIREBASE_SERVICE_ACCOUNT ||
        process.env.GOOGLE_APPLICATION_CREDENTIALS_JSON;

      if (serviceAccountJson) {
        try {
          const raw = serviceAccountJson.trim();
          const parsed = raw.startsWith('{')
            ? JSON.parse(raw)
            : JSON.parse(Buffer.from(raw, 'base64').toString('utf8'));

          admin.initializeApp({
            credential: admin.credential.cert(parsed),
          });
          initialized = true;
        } catch (err) {
          console.warn('Error al parsear credenciales de Firebase Admin:', err);
        }
      }
    }

    if (!initialized) {
      const clientEmail =
        process.env.FIREBASE_CLIENT_EMAIL ||
        process.env.FIREBASE_ADMIN_CLIENT_EMAIL ||
        process.env.GA_CLIENT_EMAIL;

      const rawPrivateKey =
        process.env.FIREBASE_PRIVATE_KEY ||
        process.env.FIREBASE_ADMIN_PRIVATE_KEY ||
        process.env.GA_PRIVATE_KEY;

      const projectId =
        process.env.FIREBASE_PROJECT_ID ||
        process.env.FIREBASE_ADMIN_PROJECT_ID ||
        process.env.GA_PROJECT_ID ||
        'evaluaciones-ugel';

      if (clientEmail && rawPrivateKey) {
        try {
          admin.initializeApp({
            credential: admin.credential.cert({
              projectId,
              clientEmail,
              privateKey: rawPrivateKey.replace(/\\n/g, '\n'),
            }),
          });
          initialized = true;
        } catch (err) {
          console.warn('Error al inicializar Firebase Admin con variables:', err);
        }
      }
    }

    if (!initialized) {
      try {
        admin.initializeApp({
          projectId:
            process.env.FIREBASE_PROJECT_ID ||
            process.env.FIREBASE_ADMIN_PROJECT_ID ||
            process.env.GA_PROJECT_ID ||
            'evaluaciones-ugel',
        });
        initialized = true;
      } catch (err) {
        console.warn('Error al inicializar Firebase Admin con ADC:', err);
      }
    }

    if (!initialized) {
      return null;
    }
  }

  return admin.firestore();
}

const VALID_ID_REGEX = /^[a-zA-Z0-9_-]+$/;
const ALLOWED_STORAGE_PREFIXES = [
  'https://storage.googleapis.com/',
  'https://firebasestorage.googleapis.com/',
];

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== 'GET') {
    res.setHeader('Allow', ['GET']);
    return res.status(405).json({ success: false, error: 'Método no permitido' });
  }

  const evalId = typeof req.query.evalId === 'string' ? req.query.evalId.trim() : '';
  const docId = typeof req.query.docId === 'string' ? req.query.docId.trim() : '';

  if (!evalId || !docId || !VALID_ID_REGEX.test(evalId) || !VALID_ID_REGEX.test(docId)) {
    return res.status(400).json({ success: false, error: 'Parámetros evalId o docId inválidos' });
  }

  const db = getAdminFirestore();
  if (!db) {
    return res.status(503).json({
      success: false,
      error: 'Firebase Admin no está configurado en el servidor',
    });
  }

  try {
    const snap = await db
      .collection('evaluaciones')
      .doc(evalId)
      .collection('consolidados')
      .doc(docId)
      .get();

    if (!snap.exists) {
      return res.status(404).json({ success: false, error: 'Consolidado no encontrado' });
    }

    const url = String(snap.data()?.url || '').trim();
    const isAllowedUrl = ALLOWED_STORAGE_PREFIXES.some((prefix) => url.startsWith(prefix));
    if (!url || !isAllowedUrl) {
      return res.status(404).json({ success: false, error: 'URL de consolidado inválida o ausente' });
    }

    const separator = url.includes('?') ? '&' : '?';
    const upstream = await fetch(`${url}${separator}t=${Date.now()}`);
    if (!upstream.ok) {
      return res.status(upstream.status).json({
        success: false,
        error: `Error al descargar consolidado desde Storage (${upstream.status})`,
      });
    }

    const payload = await upstream.json();
    res.setHeader('Cache-Control', 'no-store');
    return res.status(200).json(payload);
  } catch (error) {
    console.error('Error en proxy consolidado-json:', error);
    return res.status(500).json({ success: false, error: 'Error interno al obtener consolidado' });
  }
}
