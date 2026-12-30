import { AppAction } from '../actions/appAction';

export type AppReducerValues = {
  testValue: boolean;
  showSidebar: boolean;
  isSidebarCollapsed: boolean;
  currentUserData: User;
  evaluaciones: Evaluaciones[];
  evaluacion: Evaluaciones;
  preguntasRespuestas: PreguntasRespuestas[];
  sizePreguntas: number;
  preguntasRespuestasEstudiante: PreguntasRespuestas[];
  preguntasRespuestasEstudianteInitialValue: PreguntasRespuestas[];
  directores: User[];
  estudiantes: Estudiante[] | UserEstudiante[];
  docentesDeDirectores: User[];
  dataEstadisticas: DataEstadisticas[];
  reporteDirector: DataEstadisticas[];
  loaderLogin: boolean;
  warningLogin: string;
  loaderPages: boolean;
  loaderReporteDirector: boolean;
  loaderSalvarPregunta: boolean;
  regiones: Region[];
  reporteRegional: DataEstadisticas[];
  loaderReporteRegional: boolean;
  grados: Grades[];
  categorias: Category[];
  evaluacionesGradoYCategoria: Evaluaciones[];
  evaluacionesPsicolinguistica: Psicolinguistica[];
  psicolinguisticaById: Psicolinguistica;
  preguntasPsicolinguistica: PsicolinguiticaExamen[];
  preguntasPsicolinguisticaActualizadas: PsicolinguiticaExamen[];
  usuariosDirectores: User[];
  warningUsuarioExiste: string;
  dataDirector: User;
  warningUsuarioNoEncontrado: string;
  evaluacionesDirector: Evaluaciones[];
  evaluacionDesempeñoDocente: CrearEvaluacionDocente[];
  getPreguntaRespuestaDocentes: PRDocentes[];
  dataDocente: User;
  warningDataDocente: string;
  dataEvaluacionDocente: DataEvaluacion;
  reporteIndividualDocente: ReporteDocenteIndividual;
  loaderModales: boolean;
  evaluacionCurricular: EvaluacionCurricular[];
  paHabilidad: EvaluacionHabilidad[];
  evaluacionCurricularAlternativa: EvaluacionCurricularAlternativa[];
  evaluacionCurricularById: EvaluacionCurricularAlternativa;
  allEvaluacionesCurricularesDocente: EvaluacionCurricularAlternativa[];
  caracteristicaCurricular: CaracteristicaCurricular[];
  allEspecialistas: User[];
  reporteCurricularDirector: DataEstadisticasCurricular[];
  reportePreguntaHabilidad: EvaluacionHabilidad[];
  testReporteDirector: UserEstudiante[];
  allRespuestasEstudiantesDirector: UserEstudiante[];
  dataFiltradaDirectorTabla: UserEstudiante[];
  allEvaluacionesDirectorDocente: ReporteDocenteIndividual[];
  dataFiltradaDirectorDocenteTabla: ReporteDocenteIndividual[];
  reporteCurricularDirectorData: User[];
  curricularDirectorDataFilter: User[];
  allEvaluacionesEspecialistaDirector: ReporteDocenteIndividual[];
  dataFiltradaEspecialistaDirectorTabla: ReporteDocenteIndividual[];
  usuariosByRol: User[];
  resultadoBusquedaUsuario: User;
  lastVisible: any;
  dataEvaluacionMediacionDirector: DataEvaluacion;
  dataDocenteMaster: User;
  warningEvaEstudianteSinRegistro: string | null;
  allEvaluacionesEstudiantes: User[];
  preguntasEstandar: PaHanilidad[];
  estandaresCurriculares: EstandaresCurriculares[];
  tituloCoberturaCurricular: string;
  reporteCCADataEspecialista: ResultadosAcumuladosCC[];
  ccDataFilterEspecialista: ResultadosAcumuladosCC[];
  evaluacionEstudiante: UserEstudiante;
  usuarioPorDni: User;
  estudiantesDeEvaluacion: UserEstudiante[];
  dataGraficoTendencia: DataGraficoTendencia[];
  dataGraficoTendenciaNiveles: GraficoTendenciaNiveles[];
  dataEstadisticaEvaluacion: DataEstadisticas[];
  loaderGraficos: boolean;
  loaderReportePorPregunta: boolean;
  tiposDeEvaluacion: TipoDeEvaluacion[];
  dataGraficoPieChart: GraficoPieChart[];
  loaderDataGraficoPieChart: boolean;
  preguntaEvaluacionLikert: PreguntasEvaluacionLikert[];
  dimensionesEspecialistas: DimensionEspecialista[];
  evaluadosEspecialista: User[];
  dataGraficoUgelStacked: GraficoUgelStacked[];
  loaderDataGraficoUgelStacked: boolean;
};

export type AppActions =
  | { type: AppAction.TEST_VALUE; payload: boolean }
  | { type: AppAction.SHOW_SIDEBAR; payload: boolean }
  | { type: AppAction.TOGGLE_SIDEBAR_COLLAPSED; payload: boolean }
  | { type: AppAction.CURRENT_USER_DATA; payload: User }
  | { type: AppAction.DATA_DOCENTE; payload: User }
  | { type: AppAction.EVALUACIONES; payload: Evaluaciones[] }
  | { type: AppAction.EVALUACION; payload: Evaluaciones }
  | { type: AppAction.PREGUNTAS_RESPUESTAS; payload: PreguntasRespuestas[] }
  | { type: AppAction.SIZE_PREGUNTAS; payload: number }
  | {
    type: AppAction.PREGUNTAS_RESPUESTAS_ESTUDIANTES;
    payload: PreguntasRespuestas[];
  }
  | {
    type: AppAction.PREGUNTAS_RESPUESTAS_ESTUDIANTES_INITIAL_VALUE;
    payload: PreguntasRespuestas[];
  }
  | { type: AppAction.DIRECTORES; payload: User[] }
  | { type: AppAction.ESTUDIANTES; payload: Estudiante[] | UserEstudiante[] }
  | { type: AppAction.DOCENTES_DIRECTORES; payload: User[] }
  | { type: AppAction.DATA_ESTADISTICAS; payload: DataEstadisticas[] }
  | { type: AppAction.REPORTE_DIRECTOR; payload: DataEstadisticas[] }
  | { type: AppAction.LOADER_LOGIN; payload: boolean }
  | { type: AppAction.WARNING_LOGIN; payload: string }
  | { type: AppAction.LOADER_PAGES; payload: boolean }
  | { type: AppAction.LOADER_REPORTE_DIRECTOR; payload: boolean }
  | { type: AppAction.LOADER_SALVAR_PREGUNTA; payload: boolean }
  | { type: AppAction.REGIONES; payload: Region[] }
  | { type: AppAction.REPORTE_REGIONAL; payload: DataEstadisticas[] }
  | { type: AppAction.LOADER_REPORTE_REGIONAL; payload: boolean }
  | { type: AppAction.GRADOS; payload: Grades[] }
  | { type: AppAction.CATEGORIAS; payload: Category[] }
  | { type: AppAction.EVALUACIONES_GRADO_CATEGORIA; payload: Evaluaciones[] }
  | { type: AppAction.PSICOLINGUISTICA; payload: Psicolinguistica[] }
  | { type: AppAction.PSICOLINGUISTICA_BY_ID; payload: Psicolinguistica }
  | {
    type: AppAction.PSICOLINGUISTICA_PREGUNTAS;
    payload: PsicolinguiticaExamen[];
  }
  | {
    type: AppAction.PSICOLINGUISTICA_PREGUNTAS_ACTUALIZADAS;
    payload: PsicolinguiticaExamen[];
  }
  | { type: AppAction.USUARIOS_DIRECTORES; payload: User[] }
  | { type: AppAction.WARNING_USUARIO_EXISTE; payload: string }
  | { type: AppAction.DATA_DIRECTOR; payload: User }
  | { type: AppAction.WARNING_USUARIO_NO_ENCONTRADO; payload: string }
  | { type: AppAction.EVALUACIONES_DIRECTOR; payload: Evaluaciones[] }
  | { type: AppAction.EVALUACIONES_DOCENTES; payload: CrearEvaluacionDocente[] }
  | { type: AppAction.GET_PREGUNTA_RESPUESTA_DOCENTE; payload: PRDocentes[] }
  | { type: AppAction.WARNING_DATA_DOCENTE; payload: string }
  | { type: AppAction.DATA_EVALUACION_DOCENTE; payload: DataEvaluacion }
  | { type: AppAction.REPORTE_INDIVIDUAL_DOCENTE; payload: ReporteDocenteIndividual }
  | { type: AppAction.LOADER_MODALES; payload: boolean }
  | { type: AppAction.EVALUACION_CURRICULAR; payload: EvaluacionCurricular[] }
  | { type: AppAction.PA_HABILIDAD; payload: EvaluacionHabilidad[] }
  | {
    type: AppAction.EVALUACION_CURRICULAR_ALTERNATIVA;
    payload: EvaluacionCurricularAlternativa[];
  }
  | { type: AppAction.EVALUACION_CURRICULAR_BY_ID; payload: EvaluacionCurricularAlternativa }
  | {
    type: AppAction.ALL_EVALUACIONES_CURRICULARES_DOCENTE;
    payload: EvaluacionCurricularAlternativa[];
  }
  | { type: AppAction.CARACTERISTICA_CURRICULAR; payload: CaracteristicaCurricular[] }
  | { type: AppAction.ALL_ESPECIALISTAS; payload: User[] }
  | { type: AppAction.REPORT_CURRICULAR_DIRECTOR; payload: DataEstadisticasCurricular[] }
  | { type: AppAction.REPORT_PREGUNTA_HABILIDAD; payload: EvaluacionHabilidad[] }
  | { type: AppAction.TEST_REPORTE_DIRECTOR; payload: UserEstudiante[] }
  | { type: AppAction.ALL_RESPUESTAS_ESTUDIANTES_DIRECTOR; payload: UserEstudiante[] }
  | { type: AppAction.DATA_FILTRADA_DIRECTOR_TABLA; payload: UserEstudiante[] }
  | { type: AppAction.ALL_EVALUACIONES_DIRECTOR_DOCENTE; payload: ReporteDocenteIndividual[] }
  | { type: AppAction.DATA_FILTRADA_DIRECTOR_DOCENTE_TABLA; payload: ReporteDocenteIndividual[] }
  | { type: AppAction.REPORT_CURRICULAR_DIRECTOR_DATA; payload: User[] }
  | { type: AppAction.CURRICULAR_DIRECTOR_DATA_FILTER; payload: User[] }
  | { type: AppAction.ALL_EVALUACIONES_ESPECIALISTA_DIRECTOR; payload: ReporteDocenteIndividual[] }
  | {
    type: AppAction.DATA_FILTRADA_ESPECIALISTA_DIRECTOR_TABLA;
    payload: ReporteDocenteIndividual[];
  }
  | { type: AppAction.USUARIOS_BY_ROL; payload: User[] }
  | { type: AppAction.RESULTADO_BUSQUEDA_USUARIO; payload: User }
  | { type: AppAction.LAST_VISIBLE; payload: any }
  | { type: AppAction.DATA_EVALUACION_MEDIACION_DIRECTOR; payload: DataEvaluacion }
  | { type: AppAction.DATA_DOCENTE_MASTER; payload: User }
  | { type: AppAction.WARNING_EVA_ESTUDIANTE_SIN_REGISTRO; payload: string | null }
  | { type: AppAction.ALL_EVALUACIONES_ESTUDIANTES; payload: User[] }
  | { type: AppAction.PREGUNTAS_ESTANDAR; payload: PaHanilidad[] }
  | { type: AppAction.ESTADRES_CURRICULARES; payload: EstandaresCurriculares[] }
  | { type: AppAction.TITULO_COBERTURA_CURRICULAR; payload: string }
  | { type: AppAction.REPORT_CCA_DATA_ESPECIALISTA; payload: ResultadosAcumuladosCC[] }
  | { type: AppAction.CC_DATA_FILTER_ESPECIALISTA; payload: ResultadosAcumuladosCC[] }
  | { type: AppAction.EVALUACION_ESTUDIANTE; payload: UserEstudiante }
  | { type: AppAction.USUARIO_POR_DNI; payload: User }
  | { type: AppAction.ESTUDIANTES_DE_EVALUACION; payload: UserEstudiante[] }
  | { type: AppAction.DATA_GRAFICO_TENDENCIA; payload: DataGraficoTendencia[] }
  | { type: AppAction.DATA_GRAFICO_TENDENCIA_NIVELES; payload: GraficoTendenciaNiveles[] }
  | { type: AppAction.DATA_ESTADISTICA_EVALUACION; payload: DataEstadisticas[] }
  | { type: AppAction.LOADER_GRAFICOS; payload: boolean }
  | { type: AppAction.LOADER_REPORTE_POR_PREGUNTA; payload: boolean }
  | { type: AppAction.TIPOS_DE_EVALUACION; payload: TipoDeEvaluacion[] }
  | { type: AppAction.DATA_GRAFICO_PIE_CHART; payload: GraficoPieChart[] }
  | { type: AppAction.LOADER_DATA_GRAFICO_PIE_CHART; payload: boolean }
  | { type: AppAction.PREGUNTAS_EVALUACION_ESCALA_LIKERT; payload: PreguntasEvaluacionLikert[] }
  | { type: AppAction.DIMENSIONES_ESPECIALISTAS; payload: DimensionEspecialista[] }
  | { type: AppAction.EVALUADOS_ESPECIALISTA; payload: User[] }
  | { type: AppAction.DATA_GRAFICO_UGEL_STACKED; payload: GraficoUgelStacked[] }
  | { type: AppAction.LOADER_DATA_GRAFICO_UGEL_STACKED; payload: boolean };

export type LoginData = {
  usuario: string;
  contrasena: string;
};

export type UserPerfil = {
  rol?: number;
  nombre?: string;
};

export type Alternativas = [
  { a?: string },
  { b?: string },
  { c?: string },
  { d?: string },
  { e?: string }
];

export type Region = {
  codigo?: number;
  region?: string;
};

export type Alternativa = {
  alternativa?: string | undefined;
  descripcion?: string | undefined;
  selected: boolean;
};
export type Psicolinguistica = {
  nombre?: string;
  id?: string;
};

export type PsicolinguiticaExamen = {
  id?: string;
  pregunta?: string;
  order?: number;
  alternativas?: Alternativa[];
};
export type PreguntasRespuestas = {
  id?: string;
  pregunta?: string;
  respuesta?: string;
  alternativas?: Alternativa[];
  order?: number;
  preguntaDocente?: string;
  puntaje?: string;
};
export type CatalogosValoresPorArea = Record<string, Record<string, string[]>>;

export type CategoriaHabilidadAtributo = {
  id: string;
  clave?: string;
  valor: string;
};

export type CategoriaHabilidadRango = {
  id: string;
  nombre: string;
  desde: number;
  hasta: number;
  color: string;
  atributos?: CategoriaHabilidadAtributo[];
};

export type EsquemaCategoriasHabilidades = {
  id: string;
  nombre: string;
  grado?: number;
  categoriaAreaId?: number;
  totalPreguntas?: number;
  categorias: CategoriaHabilidadRango[];
  updatedAt?: string;
  updatedBy?: string;
};

export type Evaluaciones = {
  id?: string;
  idDocente?: string;
  nombre?: string;
  preguntasRespuestas?: PreguntasRespuestas;
  grado?: number;
  categoria?: number;
  rol?: number;
  active?: boolean;
  cerrada?: boolean;
  timestamp?: Date;
  mesDelExamen?: string;
  añoDelExamen?: string;
  tipoEvaluacion?: string;
  tipoDeEvaluacion?: string;
  nivelYPuntaje?: NivelYPuntaje[];
  usuariosConPermisos?: string[];
  usuariosConPermisosUgel?: string[];
  nivel?: number[];
  activarEvidencias?: boolean;
  metaSatisfactorio?: number;
  realtimeEnabled?: boolean;
  labelActuacion?: string;
  categoriaHabilidadesId?: string | null;
  ugels?: number[];
  accionesEspecialista?: {
    exportarEstudiantes?: boolean;
    exportarExcel?: boolean;
  };
};
export type Evaluacion = {
  id?: string;
  nombre?: string;
  grado?: number;
  rol?: number;
  categoria?: number;
  active?: boolean;
  cerrada?: boolean;
  timestamp?: Date;
  mesDelExamen?: string;
  tipoSDeEvaluacion?: TipoDeEvaluacion[];
  tipoEvaluacion?: string;
  tipoDeEvaluacion?: string;
  nivelYPuntaje?: NivelYPuntaje[];
  idDocente?: string;
  añoDelExamen?: string;
  usuariosConPermisos?: string[];
  usuariosConPermisosUgel?: string[];
  activarEvidencias?: boolean;
  metaSatisfactorio?: number;
  realtimeEnabled?: boolean;
  categoriaHabilidadesId?: string | null;
  ugels?: number[];
};
export type UserEstudiante = {
  id?: string;
  nombres?: string;
  apellidos?: string;
  nombresApellidos?: string;
  dni?: string;
  dniDocente?: string;
  docenteNombre?: string;
  institucion?: string;
  respuestasCorrectas?: number;
  totalPreguntas?: number;
  grado?: number | string;
  seccion?: string;
  genero?: string;
  nivel?: string;
  nivelData?: NivelYPuntaje;
  puntaje?: number;
  respuestas?: PreguntasRespuestas[];
  respuestasIncorrectas?: number;
  dniDirector?: string;
  fotoUrl?: string;
  foto?: string;
};

export type Estudiante = {
  id?: string;
  nombres?: string;
  apellidos?: string;
  respuestas?: PreguntasRespuestas[];
  dni?: string;
  nombresApellidos?: string;
  dniDocente?: string;
  institucion?: string;
  respuestasCorrectas?: number;
  totalPreguntas?: number;
  respuestasIncorrectas?: number;
  puntaje?: number;
  nivel?: string;
  nivelData?: NivelYPuntaje;
  grado?: number | string;
  seccion?: string;
  genero?: string;
  dniDirector?: string;
  distrito?: string;
  region?: string;
  area?: number | string;
  caracteristicaCurricular?: string;
  tipoGestion?: string;
  nivelDeInstitucion?: number[];
  fotoUrl?: string;
  foto?: string;
};

export type AsignacionGradoSeccion = {
  gradoId: number;
  secciones: number[];
};

export type User = {
  seguridad?: {
    preguntaId?: string;
    respuesta?: string;
    pin?: string;
    configurado?: boolean;
  };
  debeCambiarContrasena?: boolean;
  nivelesInstitucion?: number[];
  calificacion?: number;
  nombres?: string;
  apellidos?: string;
  nombresApellidos?: string;
  dni?: string;
  institucion?: string;
  perfil?: UserPerfil;
  modular?: string;
  dniDirector?: string;
  dniDirectorTitular?: string;
  dniDirectorAnterior?: string;
  dniDirectorPredecesor?: string;
  directoresPredecesores?: string[];
  fechaActualizacion?: any;
  rolDirector?: number;
  rol?: number;
  foto?: string;
  region?: number;
  grado?: number[];
  caracteristicaCurricular?: string;
  grados?: number[];
  anosExperiencia?: string;
  /* grado?: number[]; */
  secciones?: number[];
  area?: number;
  distrito?: string;
  genero?: string;
  sexo?: { id?: number, name?: string };
  celular?: string;
  nivel?: number;
  edad?: { id?: number, name?: string };
  observacionCurricular?: AnexosCurricularType;
  observacionSeguimientoRetroalimentacion?: {
    [key: string]: AnexosCurricularType;
  };
  preguntasAlternativas?: PaHanilidad[];
  rolDirectivo?: number;
  permisoEvolucionEstudiantes?: boolean;
  permisoVerTodosEspecialistasUgel?: boolean;
  permisoEditarTodosEspecialistasUgel?: boolean;
  activo?: boolean;
  motivoBaja?: string;
  fechaBaja?: any;
  dadoDeBajaPor?: string;
  tipoEspecialista?: number;
  reporteEstudiantes?: DataEstadisticas[];
  resultados?: DataEstadisticas[];
  fechaEvaluacion?: Date;
  docentesDelDirector?: User[];
  estudiantesDelDocente?: UserEstudiante[];
  conocimientoPedagogico?: ConocimientoPedagogico;
  resultadosSeguimientoRetroalimentacion?: PRDocentes[];
  observacionesSeguimientoRetroalimentacion?: string;
  avancesRetroalimentacion?: string;
  dificultadesRetroalimentacion?: string;
  compromisosRetroalimentacion?: string;
  linkDocumentos?: string;
  nivelDeInstitucion?: number[];
  dniEspecialistaRegional?: string;
  asignaciones?: AsignacionGradoSeccion[];
  email?: string;
  cargo?: string;
  ugel?: string;
  fechaMonitoreo?: string;
  horaInicio?: string;
  horaFinal?: string;
  datosMonitor?: any;
  tituloReporte?: string;
  retroalimentacionDinamica?: RetroalimentacionDinamica[];
  fechaCreacion?: any;
  id?: string;
  idFase?: string;
  faseActualID?: string;
  faseNombre?: string;
  especialistaDni?: string;
  numeroEvaluacion?: number;
  tipoGestion?: 'publico' | 'privado';
  totalEstudiantes?: number;
  estudiantesPorGrado?: Record<string, number>;
  sumaPuntajes?: number;
};

export type ConocimientoPedagogico = {
  nombres?: string;
  apellidos?: string;
  dni?: string;
  grado?: string[];
  edad?: { id?: number; name?: string };
  sexo?: { id?: number; name?: string };
  institucion?: string;
  dniDirector?: string;
  rol?: number;
  region?: number;
  anosExperiencia?: string;
  distrito?: string;
  linkDocumentos?: string;
};
export type DataEstadisticas = {
  id?: string;
  a?: number;
  b?: number;
  c?: number;
  d?: number;
  total?: number;
  order?: number;
  alternativas?: any[];
  [key: string]: any;
};
export type ResultadosAcumuladosCC = {
  acumuladoDirector?: DataEstadisticasCurricular[];
  info?: User;
};
export type DataEstadisticasCurricular = {
  id?: string;
  n?: number;
  cn?: number;
  av?: number;
  f?: number;
  s?: number;
  total?: number;
};
export type DataEstadisticasDocente = {
  id: string;
  a: number;
  b: number;
  c: number;
  d: number;
  total?: number;
};
export type Regiones = {
  codigo?: number;
  region?: string;
};

export type Grades = {
  id?: string;
  nombre?: string;
  grado?: number;
  nivel?: number;
};

export type Category = {
  id: number;
  categoria: string;
  activo?: boolean;
  docId?: string;
  niveles?: number[];
};

export type CreaEvaluacion = {
  id?: string;
  grado?: number;
  categoria?: string;
  nombreEvaluacion?: string;
  tipoEvaluacion?: string;
  tipoDeEvaluacion?: string;
  nivel?: number;
  mesDelExamen?: string;
  añoDelExamen?: string;
  ugels?: number[];
};

export type respuestaPsicolinguistica = {
  nombreApellidos?: string;
  dni?: string;
  grado?: string;
  seccion?: string;
};

export type CrearEvaluacionDocente = {
  name?: string;
  categoria?: string;
  id?: string;
  tipoDeEvaluacion?: string;
  escala?: AlternativasDocente[];
  camposRetroalimentacion?: string[];
  active?: boolean;
  faseNombre?: string;
  faseActualID?: string;
  fases?: any[];
  niveles?: NivelYPuntaje[];
  nivelYPuntaje?: NivelYPuntaje[];
  descripcion?: string;
  activarEvidencias?: boolean;
  fechaCreacion?: any;
};

export type PreviewPRDocentes = {
  criterio?: string;
  a?: string;
  b?: string;
  c?: string;
  d?: string;
  id?: string;
};
export type PRDocentes = {
  criterio?: string;
  alternativas?: AlternativasDocente[];
  order?: number;
  id?: string;
  calificacion?: number;
  subOrden?: string;
  dimensionId?: string;
  requiereEvidencia?: boolean;
  descripcionEvidencia?: string;
  evidencias?: Evidencia[];
};

export type Evidencia = {
  nombre: string;
  url: string;
  tipo: string;
  fechaSubida: string;
};


export interface AlternativasDocente {
  value?: number;
  descripcion?: string;
  alternativa?: string;
  selected?: boolean;
  id?: string;
}

export type RetroalimentacionDinamica = {
  id?: string;
  etiqueta: string;
  descripcion?: string;
  contenido: string;
};

export type CampoRetroalimentacionConfig = {
  etiqueta: string;
  descripcion: string;
};

export type DataEvaluacion = {
  id?: string;
  active?: boolean;
  name?: string;
  categoria?: string;
  escala?: AlternativasDocente[];
  niveles?: NivelYPuntaje[];
  activarEvidencias?: boolean;
  camposRetroalimentacion?: Array<string | CampoRetroalimentacionConfig>;
  faseActualID?: string;
  faseNombre?: string;
  fases?: Array<{ id: string; nombre: string }>;
  descripcion?: string;
  backgroundImage?: string | null;
  backgroundImageOpacity?: number;
  nombresPestanas?: {
    monitoreos?: string;
    padron?: string;
    rubrica?: string;
  };
};

export type NivelYPuntaje = {
  nivel?: string;
  max?: number;
  min?: number;
  color?: string;
  id?: number;
  value?: number;
};

export const DEFAULT_ESCALA_DIRECTOR: AlternativasDocente[] = [
  { value: 0, descripcion: 'En inicio', alternativa: '0' },
  { value: 1, descripcion: 'En Desarrollo', alternativa: '1' },
  { value: 2, descripcion: 'Logro Esperado', alternativa: '2' },
  { value: 4, descripcion: 'Logro destacado', alternativa: '4' },
];

export const DEFAULT_NIVELES_DIRECTOR: NivelYPuntaje[] = [
  { id: 1, nivel: 'En Inicio', min: 0, max: 5, color: '#94A3B8' },
  { id: 2, nivel: 'En Proceso', min: 6, max: 10, color: '#60A5FA' },
  { id: 3, nivel: 'Logro Esperado', min: 11, max: 15, color: '#34D399' },
  { id: 4, nivel: 'Logro Destacado', min: 16, max: 20, color: '#818CF8' },
];
export type TipoDeEvaluacion = {
  name?: string;
  value?: string;
};
export type ReporteDocenteIndividual = {
  calificacion?: number;
  dni?: string;
  dniDirector?: string;
  info?: User;
  observacionesMonitoreo?: ObservacionMonitoreoDocente;
  resultados?: PRDocentes[];
};
export type ReporteEspecialistaIndividual = {
  calificacion?: number;
  dni?: string;
  dniDirector?: string;
  info?: User;
  observacionesMonitoreo?: ObservacionMonitoreoDocente;
  resultados?: PRDocentes[];
};
export type ObservacionMonitoreoDocente = {
  fortalezasObservadas?: string;
  oportunidadesDeMejora?: string;
  acuerdosYCompomisos?: string;
};
export type EvaluacionCurricular = {
  id?: string;
  name?: string;
  order?: number;
  nivelCurricular?: number;
};

export type EvaluacionHabilidad = {
  id?: string;
  habilidad?: string;
  order?: number;
};
export type AlternativaCurricular = {
  id?: string;
  name?: string;
  order?: number;
  acronimo?: string;
  selected?: boolean;
};
export type EvaluacionCurricularAlternativa = {
  id?: string;
  name?: string;
  preguntasAlternativas?: PaHanilidad[];
};

export type PaHanilidad = {
  alternativas?: AlternativaCurricular[];
  habilidad?: string;
  id?: string;
  order?: number;
};

export type CaracteristicaCurricular = {
  id?: string;
  name?: string;
};
export type AnexosCurricularType = {
  fortalezasObservadas?: string;
  oportunidadesDeMejora?: string;
  acuerdosYCompomisos?: string;
  nivelCobertura?: NivelCobertura;
};

export type NivelCobertura = {
  /* cobertura?:string, */
  alternativas?: AlternativasCobertura[];
  id?: string;
  order?: number;
};
export type AlternativasCobertura = {
  alternativa?: string;
  descripcion?: string;
  selected?: boolean;
  cobertura?: string;
};
export type ReporteCurricularDirector = {
  n?: number;
  cn?: number;
  av?: number;
  f?: number;
  s?: number;
};
export type ReporteDataEstadisticasCD = {
  order?: number;
  id?: string;
  data?: ReporteCurricularDirector;
  total?: number;
};

export type EstandaresCurriculares = {
  id?: string;
  nivel?: string;
  name?: string;
};

export type DataGraficoTendencia = {
  mes: number;
  puntajeMedia: number;
};

export type GraficoTendenciaNiveles = {
  mes: number;
  niveles: {
    id?: number;
    nivel: string;
    color?: string;
    cantidadDeEstudiantes: number;
  }[];
};

export type GraficoPieChart = {
  mes: number;
  niveles: {
    color?: string;
    id?: number;
    nivel: string;
    cantidadDeEstudiantes: number;
  }[];
};

export type GraficoUgelStacked = {
  ugel: string;
  ugelId: number;
  niveles: {
    nivel: string;
    cantidadDeEstudiantes: number;
    color?: string;
  }[];
};

export type EscalaLikert = {
  name?: string;
  value?: number;
  total?: number;
};

export type PieChartData = {
  id?: number;
  nivel?: string;
  color?: string;
  min?: number;
  max?: number;
  count?: number;
};

export type PreguntasEvaluacionLikert = {
  pregunta?: string;
  orden?: number;
  id?: string;
  respuesta?: number;
};

export type PreguntasEvaluacionLikertConResultado = {
  pregunta?: string;
  orden?: number;
  id?: string;
  respuesta?: number;
  resultado?: EscalaLikert[];
};
export type EvaluacionLikert = {
  name?: string;
  puntaje?: EscalaLikert[];
  id?: string;
  mesDelExamen?: string;
  tipoDeEvaluacion?: string;
  active?: boolean;
  rol?: number;
  descripcionLink?: string;
  niveles?: NivelYPuntaje[];
};
export type EvaluacionesEscalaLikertUsario = {
  id?: string;
  datosDocente: User;
  evaluacion?: {
    preguntas?: PreguntasEvaluacionLikert[];
    respuestasCompletas?: boolean;
    totalPreguntas?: number;
  };
  linkDocumentos?: string[];
  puntaje?: number;
};
export type DataUsuarioEvaluacionLikert = {
  datosUsuario?: User;
  evaluacion?: {
    preguntas?: PreguntasEvaluacionLikert[];
  };
};

export type PromedioGlobalPorGradoEvaluacionPRogresiva = {
  totalEstudiantes: number;
  promedioGlobal: number;
};

export type PromedioGlobalPorMes = {
  mes: number;
  totalEstudiantes: number;
  promedioGlobal: number;
};

export type DimensionEspecialista = {
  id?: string;
  nombre?: string;
  order?: number;
  color?: string;
  niveles?: NivelYPuntaje[];
};
