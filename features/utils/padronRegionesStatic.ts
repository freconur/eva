export interface PadronRegionStaticItem {
  id: number | null;
  nombre: string;
  estudiantesUnicos: number;
  primaria: number;
  secundaria: number;
  inicial: number;
  otros: number;
  asignaciones: number;
  docentesConEstudiantes: number;
  totalDocentes: number;
}

export interface PadronGlobalStatic {
  fechaCenso: string;
  estudiantesUnicosGlobal: number;
  primariaGlobal: number;
  secundariaGlobal: number;
  inicialGlobal: number;
  otrosGlobal: number;
  totalAsignaciones: number;
  totalDocentesRol3: number;
  regiones: PadronRegionStaticItem[];
}

/**
 * Snapshot estático del censo real de estudiantes en Firestore (evaluaciones-ugel)
 * obtenido en modo solo lectura el 26/11/2026.
 * No realiza lecturas ni consultas dinámicas a la base de datos.
 */
export const PADRON_REGIONES_STATIC: PadronGlobalStatic = {
  fechaCenso: '26/11/2026',
  estudiantesUnicosGlobal: 182719,
  primariaGlobal: 105256,
  secundariaGlobal: 81228,
  inicialGlobal: 0,
  otrosGlobal: 1,
  totalAsignaciones: 481085,
  totalDocentesRol3: 16119,
  regiones: [
    {
      id: 1,
      nombre: 'Puno',
      estudiantesUnicos: 30451,
      primaria: 18743,
      secundaria: 12295,
      inicial: 0,
      otros: 0,
      asignaciones: 71713,
      docentesConEstudiantes: 2244,
      totalDocentes: 2476,
    },
    {
      id: 2,
      nombre: 'San Román',
      estudiantesUnicos: 63066,
      primaria: 33963,
      secundaria: 29200,
      inicial: 0,
      otros: 1,
      asignaciones: 167390,
      docentesConEstudiantes: 2573,
      totalDocentes: 2880,
    },
    {
      id: 3,
      nombre: 'Chucuito-Juli',
      estudiantesUnicos: 11184,
      primaria: 6044,
      secundaria: 5547,
      inicial: 0,
      otros: 0,
      asignaciones: 29368,
      docentesConEstudiantes: 983,
      totalDocentes: 1215,
    },
    {
      id: 4,
      nombre: 'Yunguyo',
      estudiantesUnicos: 4941,
      primaria: 2451,
      secundaria: 2494,
      inicial: 0,
      otros: 0,
      asignaciones: 13908,
      docentesConEstudiantes: 499,
      totalDocentes: 646,
    },
    {
      id: 5,
      nombre: 'El Collao',
      estudiantesUnicos: 7659,
      primaria: 5226,
      secundaria: 2603,
      inicial: 0,
      otros: 0,
      asignaciones: 17401,
      docentesConEstudiantes: 933,
      totalDocentes: 1065,
    },
    {
      id: 6,
      nombre: 'Putina',
      estudiantesUnicos: 5358,
      primaria: 2520,
      secundaria: 2872,
      inicial: 0,
      otros: 0,
      asignaciones: 14530,
      docentesConEstudiantes: 431,
      totalDocentes: 483,
    },
    {
      id: 7,
      nombre: 'Huancané',
      estudiantesUnicos: 7509,
      primaria: 4382,
      secundaria: 3814,
      inicial: 0,
      otros: 0,
      asignaciones: 20682,
      docentesConEstudiantes: 1036,
      totalDocentes: 1191,
    },
    {
      id: 8,
      nombre: 'Sandia',
      estudiantesUnicos: 5783,
      primaria: 3686,
      secundaria: 2115,
      inicial: 0,
      otros: 0,
      asignaciones: 12296,
      docentesConEstudiantes: 679,
      totalDocentes: 832,
    },
    {
      id: 9,
      nombre: 'Crucero',
      estudiantesUnicos: 4053,
      primaria: 2112,
      secundaria: 1941,
      inicial: 0,
      otros: 0,
      asignaciones: 11258,
      docentesConEstudiantes: 425,
      totalDocentes: 501,
    },
    {
      id: 10,
      nombre: 'Carabaya',
      estudiantesUnicos: 8948,
      primaria: 6036,
      secundaria: 3030,
      inicial: 0,
      otros: 0,
      asignaciones: 16639,
      docentesConEstudiantes: 524,
      totalDocentes: 581,
    },
    {
      id: 11,
      nombre: 'Lampa',
      estudiantesUnicos: 5809,
      primaria: 3270,
      secundaria: 2679,
      inicial: 0,
      otros: 0,
      asignaciones: 15425,
      docentesConEstudiantes: 663,
      totalDocentes: 772,
    },
    {
      id: 12,
      nombre: 'Melgar',
      estudiantesUnicos: 10439,
      primaria: 6209,
      secundaria: 4425,
      inicial: 0,
      otros: 0,
      asignaciones: 27244,
      docentesConEstudiantes: 1000,
      totalDocentes: 1174,
    },
    {
      id: 13,
      nombre: 'Azángaro',
      estudiantesUnicos: 17188,
      primaria: 8692,
      secundaria: 8530,
      inicial: 0,
      otros: 0,
      asignaciones: 44399,
      docentesConEstudiantes: 1609,
      totalDocentes: 1885,
    },
    {
      id: 14,
      nombre: 'Moho',
      estudiantesUnicos: 2172,
      primaria: 1078,
      secundaria: 1114,
      inicial: 0,
      otros: 0,
      asignaciones: 5813,
      docentesConEstudiantes: 367,
      totalDocentes: 415,
    },
    {
      id: null,
      nombre: 'Sin región o usuario no rol 3',
      estudiantesUnicos: 12339,
      primaria: 7841,
      secundaria: 4506,
      inicial: 0,
      otros: 0,
      asignaciones: 13019,
      docentesConEstudiantes: 933,
      totalDocentes: 0,
    },
  ],
};
