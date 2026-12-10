import React, { useEffect, useMemo, useState } from 'react';
import Head from 'next/head';
import Link from 'next/link';
import {
  collection,
  getCountFromServer,
  query,
  where,
} from 'firebase/firestore';
import { db } from '@/firebase/firebase.config';
import { useGlobalContext } from '@/features/context/GlolbalContext';
import {
  RiCompass3Line,
  RiTeamLine,
  RiUserStarLine,
  RiBuilding4Line,
  RiBookOpenLine,
  RiArrowRightLine,
  RiLineChartLine,
  RiShieldUserLine,
  RiBarChartBoxLine,
  RiCheckDoubleLine,
} from 'react-icons/ri';
import { FaUserGraduate } from 'react-icons/fa';

export type GestionEstrategicaRole = 'admin' | 'especialista' | 'director' | 'docente';

interface Props {
  role: GestionEstrategicaRole;
}

interface MetricCard {
  id: string;
  label: string;
  value: number;
  helper: string;
  icon: React.ReactNode;
  accentClass: string;
}

interface QuickAction {
  title: string;
  description: string;
  href: string;
  icon: React.ReactNode;
}

const ROLE_META: Record<
  GestionEstrategicaRole,
  {
    title: string;
    subtitle: string;
    badge: string;
    badgeClass: string;
  }
> = {
  admin: {
    title: 'Gestión Estratégica Global',
    subtitle:
      'Visión consolidada de todo el ecosistema educativo, cobertura de perfiles y evaluaciones activas.',
    badge: 'Administrador',
    badgeClass: 'bg-violet-50 text-violet-700 border-violet-200',
  },
  especialista: {
    title: 'Gestión Estratégica Territorial',
    subtitle:
      'Panorama de tu ámbito jurisdiccional: directivos, docentes y procesos de evaluación en curso.',
    badge: 'Especialista UGEL',
    badgeClass: 'bg-sky-50 text-sky-700 border-sky-200',
  },
  director: {
    title: 'Gestión Estratégica Institucional',
    subtitle:
      'Indicadores clave de tu institución educativa, plana docente y seguimiento de aprendizajes.',
    badge: 'Director',
    badgeClass: 'bg-amber-50 text-amber-700 border-amber-200',
  },
  docente: {
    title: 'Gestión Estratégica de Aula',
    subtitle:
      'Resumen de tus estudiantes asignados, evaluaciones disponibles y herramientas pedagógicas.',
    badge: 'Docente',
    badgeClass: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  },
};

export const GestionEstrategicaView: React.FC<Props> = ({ role }) => {
  const { currentUserData } = useGlobalContext();
  const [loading, setLoading] = useState(true);
  const [counts, setCounts] = useState<Record<string, number>>({});

  const meta = ROLE_META[role];

  useEffect(() => {
    let isMounted = true;

    const loadRoleMetrics = async () => {
      setLoading(true);
      try {
        const nextCounts: Record<string, number> = {};

        if (role === 'admin') {
          const [evalSnap, espSnap, dirSnap, docSnap] = await Promise.all([
            getCountFromServer(collection(db, 'evaluaciones')),
            getCountFromServer(query(collection(db, 'usuarios'), where('perfil.rol', '==', 1))),
            getCountFromServer(query(collection(db, 'usuarios'), where('perfil.rol', '==', 2))),
            getCountFromServer(query(collection(db, 'usuarios'), where('perfil.rol', '==', 3))),
          ]);
          nextCounts.evaluaciones = evalSnap.data().count;
          nextCounts.especialistas = espSnap.data().count;
          nextCounts.directores = dirSnap.data().count;
          nextCounts.docentes = docSnap.data().count;
        } else if (role === 'especialista') {
          const dirQuery = currentUserData?.region
            ? query(
                collection(db, 'usuarios'),
                where('perfil.rol', '==', 2),
                where('region', '==', currentUserData.region)
              )
            : query(collection(db, 'usuarios'), where('perfil.rol', '==', 2));

          const docQuery = currentUserData?.region
            ? query(
                collection(db, 'usuarios'),
                where('perfil.rol', '==', 3),
                where('region', '==', currentUserData.region)
              )
            : query(collection(db, 'usuarios'), where('perfil.rol', '==', 3));

          const [evalSnap, dirSnap, docSnap] = await Promise.all([
            getCountFromServer(collection(db, 'evaluaciones')),
            getCountFromServer(dirQuery),
            getCountFromServer(docQuery),
          ]);
          nextCounts.evaluaciones = evalSnap.data().count;
          nextCounts.directores = dirSnap.data().count;
          nextCounts.docentes = docSnap.data().count;
        } else if (role === 'director') {
          const docQuery = currentUserData?.dni
            ? query(
                collection(db, 'usuarios'),
                where('perfil.rol', '==', 3),
                where('dniDirector', '==', currentUserData.dni)
              )
            : query(collection(db, 'usuarios'), where('perfil.rol', '==', 3));

          const [evalSnap, docSnap] = await Promise.all([
            getCountFromServer(collection(db, 'evaluaciones')),
            getCountFromServer(docQuery),
          ]);
          nextCounts.evaluaciones = evalSnap.data().count;
          nextCounts.docentes = docSnap.data().count;
        } else if (role === 'docente') {
          const evalPromise = getCountFromServer(collection(db, 'evaluaciones'));
          const estPromise = currentUserData?.dni
            ? getCountFromServer(
                collection(db, `usuarios/${currentUserData.dni}/estudiantes-docentes`)
              )
            : Promise.resolve(null);

          const [evalSnap, estSnap] = await Promise.all([evalPromise, estPromise]);
          nextCounts.evaluaciones = evalSnap.data().count;
          nextCounts.estudiantes = estSnap ? estSnap.data().count : 0;
        }

        if (isMounted) {
          setCounts(nextCounts);
        }
      } catch (error) {
        console.error('Error al cargar métricas de gestión estratégica:', error);
      } finally {
        if (isMounted) {
          setLoading(false);
        }
      }
    };

    loadRoleMetrics();
    return () => {
      isMounted = false;
    };
  }, [role, currentUserData?.dni, currentUserData?.region]);

  const metricCards = useMemo<MetricCard[]>(() => {
    if (role === 'admin') {
      return [
        {
          id: 'evaluaciones',
          label: 'Evaluaciones Registradas',
          value: counts.evaluaciones ?? 0,
          helper: 'Instrumentos en la plataforma',
          icon: <RiBookOpenLine className="text-xl" />,
          accentClass: 'bg-blue-50 text-blue-600',
        },
        {
          id: 'especialistas',
          label: 'Especialistas UGEL',
          value: counts.especialistas ?? 0,
          helper: 'Usuarios con rol Especialista',
          icon: <RiTeamLine className="text-xl" />,
          accentClass: 'bg-sky-50 text-sky-600',
        },
        {
          id: 'directores',
          label: 'Directores',
          value: counts.directores ?? 0,
          helper: 'Directivos registrados',
          icon: <RiBuilding4Line className="text-xl" />,
          accentClass: 'bg-amber-50 text-amber-600',
        },
        {
          id: 'docentes',
          label: 'Docentes',
          value: counts.docentes ?? 0,
          helper: 'Plana docente activa',
          icon: <RiUserStarLine className="text-xl" />,
          accentClass: 'bg-emerald-50 text-emerald-600',
        },
      ];
    }

    if (role === 'especialista') {
      return [
        {
          id: 'directores',
          label: 'Directores en tu Ámbito',
          value: counts.directores ?? 0,
          helper: currentUserData?.region ? `Región / UGEL: ${currentUserData.region}` : 'Instituciones asignadas',
          icon: <RiBuilding4Line className="text-xl" />,
          accentClass: 'bg-amber-50 text-amber-600',
        },
        {
          id: 'docentes',
          label: 'Docentes en tu Ámbito',
          value: counts.docentes ?? 0,
          helper: 'Docentes bajo seguimiento',
          icon: <RiUserStarLine className="text-xl" />,
          accentClass: 'bg-emerald-50 text-emerald-600',
        },
        {
          id: 'evaluaciones',
          label: 'Evaluaciones Disponibles',
          value: counts.evaluaciones ?? 0,
          helper: 'Procesos de seguimiento',
          icon: <RiBookOpenLine className="text-xl" />,
          accentClass: 'bg-blue-50 text-blue-600',
        },
      ];
    }

    if (role === 'director') {
      return [
        {
          id: 'docentes',
          label: 'Docentes de tu IE',
          value: counts.docentes ?? 0,
          helper: currentUserData?.institucion || 'Plana docente vinculada',
          icon: <RiUserStarLine className="text-xl" />,
          accentClass: 'bg-emerald-50 text-emerald-600',
        },
        {
          id: 'evaluaciones',
          label: 'Evaluaciones Activas',
          value: counts.evaluaciones ?? 0,
          helper: 'Seguimiento de aprendizajes',
          icon: <RiBookOpenLine className="text-xl" />,
          accentClass: 'bg-blue-50 text-blue-600',
        },
      ];
    }

    return [
      {
        id: 'estudiantes',
        label: 'Mis Estudiantes',
        value: counts.estudiantes ?? 0,
        helper: 'Estudiantes registrados a tu cargo',
        icon: <FaUserGraduate className="text-lg" />,
        accentClass: 'bg-indigo-50 text-indigo-600',
      },
      {
        id: 'evaluaciones',
        label: 'Evaluaciones Disponibles',
        value: counts.evaluaciones ?? 0,
        helper: 'Instrumentos de evaluación',
        icon: <RiBookOpenLine className="text-xl" />,
        accentClass: 'bg-emerald-50 text-emerald-600',
      },
    ];
  }, [role, counts, currentUserData?.institucion, currentUserData?.region]);

  const quickActions = useMemo<QuickAction[]>(() => {
    if (role === 'admin') {
      return [
        {
          title: 'Seguimiento de Aprendizaje',
          description: 'Gestiona evaluaciones globales de estudiantes.',
          href: '/admin/evaluaciones',
          icon: <RiLineChartLine className="text-xl" />,
        },
        {
          title: 'Matriz de Resultados',
          description: 'Analiza el consolidado general de logros.',
          href: '/admin/matriz-resultados',
          icon: <RiBarChartBoxLine className="text-xl" />,
        },
        {
          title: 'Cobertura Curricular',
          description: 'Revisa el avance curricular por áreas y niveles.',
          href: '/admin/cobertura-curricular',
          icon: <RiCheckDoubleLine className="text-xl" />,
        },
        {
          title: 'Configuración del Sistema',
          description: 'Administra marca, menús y permisos por rol.',
          href: '/admin/configuracion',
          icon: <RiShieldUserLine className="text-xl" />,
        },
      ];
    }

    if (role === 'especialista') {
      return [
        {
          title: 'Seguimiento a Directivos',
          description: 'Supervisa y retroalimenta a los directores de tu UGEL.',
          href: '/especialistas/evaluaciones-director',
          icon: <RiBuilding4Line className="text-xl" />,
        },
        {
          title: 'Cobertura Curricular',
          description: 'Monitorea el avance curricular de las instituciones.',
          href: '/especialistas/cobertura-curricular',
          icon: <RiCheckDoubleLine className="text-xl" />,
        },
        {
          title: 'Seguimiento de Aprendizaje',
          description: 'Consulta las evaluaciones de estudiantes de tu ámbito.',
          href: '/especialistas/evaluaciones',
          icon: <RiLineChartLine className="text-xl" />,
        },
        {
          title: 'Autorreporte',
          description: 'Accede a tus registros de autorreporte.',
          href: '/especialistas/autoreporte',
          icon: <RiBookOpenLine className="text-xl" />,
        },
      ];
    }

    if (role === 'director') {
      return [
        {
          title: 'Padrón de Estudiantes',
          description: 'Consulta la nómina de estudiantes de tu institución.',
          href: '/directores/estudiantes',
          icon: <FaUserGraduate className="text-lg" />,
        },
        {
          title: 'Seguimiento de Aprendizaje',
          description: 'Revisa los resultados de evaluaciones escolares.',
          href: '/directores/evaluaciones',
          icon: <RiLineChartLine className="text-xl" />,
        },
        {
          title: 'Mediación Didáctica',
          description: 'Evalúa y acompaña el desempeño de tus docentes.',
          href: '/directores/evaluaciones-docentes',
          icon: <RiUserStarLine className="text-xl" />,
        },
        {
          title: 'Reportes de Gestión',
          description: 'Accede a los reportes consolidados de tu escuela.',
          href: '/directores/reporte',
          icon: <RiBarChartBoxLine className="text-xl" />,
        },
      ];
    }

    return [
      {
        title: 'Mis Estudiantes',
        description: 'Gestiona tu padrón de estudiantes asignados.',
        href: '/docentes/estudiantes',
        icon: <FaUserGraduate className="text-lg" />,
      },
      {
        title: 'Seguimiento de Aprendizajes',
        description: 'Registra y revisa las evaluaciones de tus aulas.',
        href: '/docentes/evaluaciones',
        icon: <RiLineChartLine className="text-xl" />,
      },
      {
        title: 'Mi Desempeño',
        description: 'Revisa el historial de tus evaluaciones y observaciones.',
        href: '/docentes/mi-desempeno',
        icon: <RiCheckDoubleLine className="text-xl" />,
      },
      {
        title: 'Autorreporte Pedagógico',
        description: 'Completa y consulta tu autorreporte docente.',
        href: '/admin/conocimientos-pedagogicos?rol=3',
        icon: <RiBookOpenLine className="text-xl" />,
      },
    ];
  }, [role]);

  const userName = [currentUserData?.nombres, currentUserData?.apellidos]
    .filter(Boolean)
    .join(' ')
    .trim();

  return (
    <>
      <Head>
        <title>Gestión Estratégica | EVA</title>
      </Head>

      <div className="p-4 sm:p-6 max-w-7xl mx-auto space-y-8">
        {/* Cabecera */}
        <header className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pb-6 border-b border-slate-200">
          <div className="flex items-start gap-3.5">
            <div className="w-12 h-12 rounded-2xl bg-indigo-50 text-indigo-600 flex items-center justify-center shrink-0">
              <RiCompass3Line className="text-2xl" />
            </div>
            <div>
              <div className="flex items-center gap-2.5 flex-wrap">
                <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
                  {meta.title}
                </h1>
                <span
                  className={`px-2.5 py-0.5 rounded-full text-xs font-semibold border ${meta.badgeClass}`}
                >
                  {meta.badge}
                </span>
              </div>
              <p className="text-slate-500 text-sm mt-1">{meta.subtitle}</p>
            </div>
          </div>

          {(userName || currentUserData?.institucion || currentUserData?.region) && (
            <div className="bg-white px-4 py-2.5 rounded-2xl border border-slate-200/80 shadow-xs text-xs text-slate-600 shrink-0">
              {userName && (
                <div className="font-bold text-slate-800">{userName}</div>
              )}
              {(currentUserData?.institucion || currentUserData?.region) && (
                <div className="text-slate-500 mt-0.5">
                  {currentUserData?.institucion || currentUserData?.region}
                </div>
              )}
            </div>
          )}
        </header>

        {/* Indicadores Estratégicos del Rol */}
        <section aria-label="Indicadores estratégicos">
          <h2 className="text-sm font-bold uppercase tracking-wider text-slate-500 mb-4">
            Indicadores de tu alcance
          </h2>

          {loading ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {[1, 2, 3].map((idx) => (
                <div
                  key={idx}
                  className="bg-white p-5 rounded-2xl border border-slate-100 shadow-xs animate-pulse space-y-3"
                >
                  <div className="w-10 h-10 rounded-xl bg-slate-200" />
                  <div className="h-7 w-16 bg-slate-200 rounded" />
                  <div className="h-4 w-32 bg-slate-100 rounded" />
                </div>
              ))}
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {metricCards.map((card) => (
                <div
                  key={card.id}
                  className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-xs hover:shadow-md transition-all"
                >
                  <div className="flex items-center justify-between mb-3">
                    <div
                      className={`w-10 h-10 rounded-xl flex items-center justify-center ${card.accentClass}`}
                    >
                      {card.icon}
                    </div>
                  </div>
                  <div className="text-2xl sm:text-3xl font-extrabold text-slate-900">
                    {card.value}
                  </div>
                  <div className="text-sm font-bold text-slate-700 mt-1">
                    {card.label}
                  </div>
                  <p className="text-xs text-slate-500 mt-0.5">{card.helper}</p>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Accesos Estratégicos por Rol */}
        <section aria-label="Accesos rápidos del rol">
          <h2 className="text-sm font-bold uppercase tracking-wider text-slate-500 mb-4">
            Módulos disponibles para tu rol
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {quickActions.map((action) => (
              <Link
                key={action.href}
                prefetch={false}
                href={action.href}
                className="group bg-white p-5 rounded-2xl border border-slate-200/80 shadow-xs hover:shadow-md hover:border-indigo-200 transition-all flex items-center justify-between gap-4"
              >
                <div className="flex items-start gap-3.5 min-w-0">
                  <div className="w-11 h-11 rounded-xl bg-slate-100 text-slate-600 group-hover:bg-indigo-600 group-hover:text-white transition-colors flex items-center justify-center shrink-0">
                    {action.icon}
                  </div>
                  <div className="min-w-0">
                    <h3 className="text-base font-bold text-slate-800 group-hover:text-indigo-700 transition-colors">
                      {action.title}
                    </h3>
                    <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
                      {action.description}
                    </p>
                  </div>
                </div>
                <RiArrowRightLine className="text-lg text-slate-400 group-hover:text-indigo-600 group-hover:translate-x-1 transition-all shrink-0" />
              </Link>
            ))}
          </div>
        </section>
      </div>
    </>
  );
};
