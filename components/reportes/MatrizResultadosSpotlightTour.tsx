import React, { useMemo } from 'react';
import {
  MdAutoAwesome,
  MdCampaign,
  MdAddCircleOutline,
  MdSchool,
  MdAssignment,
  MdSave,
  MdFilterList,
  MdTableChart,
  MdCheckCircle,
  MdEdit,
  MdSearch,
} from 'react-icons/md';
import {
  FeatureTourSpotlight,
  FeatureTourStep,
} from '@/components/onboarding/FeatureTourSpotlight';

export const MATRIZ_ONBOARDING_STORAGE_KEY = 'eva_onboarding_matriz_resultados_v1';

export interface MatrizResultadosSpotlightTourProps {
  isOpen: boolean;
  onClose: () => void;
  isAdminMatriz: boolean;
  mainViewMode: 'configuracion' | 'tabla' | 'graficos';
  setMainViewMode: (mode: 'configuracion' | 'tabla' | 'graficos') => void;
}

const MatrizResultadosSpotlightTour: React.FC<MatrizResultadosSpotlightTourProps> = ({
  isOpen,
  onClose,
  isAdminMatriz,
  mainViewMode,
  setMainViewMode,
}) => {
  const tourSteps: FeatureTourStep[] = useMemo(() => {
    const steps: FeatureTourStep[] = [
      {
        id: 'bienvenida',
        title: 'Bienvenido a Matriz de Resultados',
        badge: 'GUÍA INTERACTIVA',
        badgeColor: '#4f46e5',
        icon: <MdAutoAwesome style={{ color: '#4f46e5' }} />,
        actionHint: 'Recorrido paso a paso con cursor guía',
        instruction:
          'En este módulo comparas el progreso real de tus estudiantes etapa por etapa (EDI, EP1, EP2...) por grado, área y campaña.',
        whatItDoes:
          'El cursor te mostrará exactamente dónde hacer clic en cada herramienta para configurar campañas, buscar resultados y analizar gráficos.',
        actionBefore: () => {
          if (isAdminMatriz && mainViewMode !== 'configuracion') {
            setMainViewMode('configuracion');
          }
        },
      },
      {
        id: 'tabs',
        target: 'tour-matriz-tabs',
        title: 'Pestañas Principales de Vista',
        badge: 'NAVEGACIÓN',
        badgeColor: '#2563eb',
        icon: <MdTableChart style={{ color: '#2563eb' }} />,
        actionHint: 'Alterna entre preparar o analizar resultados',
        pointerText: 'Cambia de vista aquí',
        instruction:
          isAdminMatriz
            ? 'Usa estas pestañas para ir de Configuración a la Tabla Comparativa o a los Gráficos y Visualizaciones (7 vistas).'
            : 'Usa estas pestañas para alternar entre la Tabla Comparativa por ítem y los Gráficos y Visualizaciones.',
        whatItDoes:
          isAdminMatriz
            ? 'En Configuración defines las evaluaciones por etapa; en Tabla y Gráficos consultas y comparas el desempeño.'
            : 'Te permite pasar al instante del detalle por pregunta a los gráficos comparativos.',
        preferredPosition: 'bottom',
      },
    ];

    if (isAdminMatriz) {
      steps.push(
        {
          id: 'titulo-editable',
          target: 'tour-matriz-title',
          title: 'Título Personalizable (DREP)',
          badge: 'PERSONALIZACIÓN',
          badgeColor: '#0284c7',
          icon: <MdEdit style={{ color: '#0284c7' }} />,
          actionHint: 'Haz clic en el lápiz para renombrar',
          pointerText: 'Edita el título aquí',
          instruction:
            'El perfil DREP puede personalizar el título de este módulo con el ícono de lápiz y guardarlo en tiempo real.',
          whatItDoes:
            'Todos los usuarios (administradores y especialistas autorizados) verán el título institucional actualizado.',
          preferredPosition: 'bottom',
          actionBefore: () => {
            if (mainViewMode !== 'configuracion') setMainViewMode('configuracion');
          },
        },
        {
          id: 'campana-select',
          target: 'tour-matriz-campana-select',
          title: 'Dropdown de Campaña Independiente',
          badge: 'CAMPAÑA',
          badgeColor: '#4f46e5',
          icon: <MdCampaign style={{ color: '#4f46e5' }} />,
          actionHint: 'Elige qué campaña estás armando',
          pointerText: 'Selecciona la campaña',
          instruction:
            'Escoge aquí la campaña que vas a configurar (por ejemplo: Campaña Principal o campañas paralelas/piloto).',
          whatItDoes:
            'Cada campaña mantiene su propia asignación de pruebas por grado y área sin mezclar datos entre sí.',
          preferredPosition: 'bottom',
          actionBefore: () => {
            if (mainViewMode !== 'configuracion') setMainViewMode('configuracion');
          },
        },
        {
          id: 'campana-actions',
          target: 'tour-matriz-campana-actions',
          title: 'Botones de Gestión de Campaña',
          badge: 'CREAR / EDITAR',
          badgeColor: '#7c3aed',
          icon: <MdAddCircleOutline style={{ color: '#7c3aed' }} />,
          actionHint: 'Crea, renombra o elimina campañas',
          pointerText: 'Gestiona tus campañas',
          instruction:
            'Pulsa "Nueva Campaña" para abrir un seguimiento paralelo, el lápiz para renombrarla o el tacho para borrar campañas propias.',
          whatItDoes:
            'La Campaña Principal queda protegida contra borrado accidental para resguardar la evaluación oficial.',
          preferredPosition: 'bottom',
          actionBefore: () => {
            if (mainViewMode !== 'configuracion') setMainViewMode('configuracion');
          },
        },
        {
          id: 'grado-categoria',
          target: 'tour-matriz-grado-categoria',
          title: 'Dropdowns de Grado y Área / Categoría',
          badge: 'GRADO Y ÁREA',
          badgeColor: '#0284c7',
          icon: <MdSchool style={{ color: '#0284c7' }} />,
          actionHint: 'Filtra antes de asignar evaluaciones',
          pointerText: 'Elige Grado y Área',
          instruction:
            'Selecciona primero el Grado Escolar y luego el Área Curricular (los que ya tienen configuración muestran el indicador ✓).',
          whatItDoes:
            'Carga debajo únicamente las evaluaciones y etapas correspondientes a ese grado y área específica.',
          preferredPosition: 'bottom',
          actionBefore: () => {
            if (mainViewMode !== 'configuracion') setMainViewMode('configuracion');
          },
        },
        {
          id: 'etapas-grid',
          target: 'tour-matriz-etapas-grid',
          title: 'Asignación de Evaluaciones por Etapa',
          badge: 'ETAPAS (EDI, EP1...)',
          badgeColor: '#0d9488',
          icon: <MdAssignment style={{ color: '#0d9488' }} />,
          actionHint: 'Vincula cada prueba a su etapa',
          pointerText: 'Asigna cada etapa aquí',
          instruction:
            'En cada fila (EDI, EP1, EP2...) selecciona la evaluación correspondiente o pulsa "Agregar otra Etapa" para sumar más fases.',
          whatItDoes:
            'Evita duplicados entre etapas y muestra con insignia verde si una prueba está ACTIVA o en gris si está CERRADA.',
          preferredPosition: 'top',
          actionBefore: () => {
            if (mainViewMode !== 'configuracion') setMainViewMode('configuracion');
          },
        },
        {
          id: 'save-btn',
          target: 'tour-matriz-save-btn',
          title: 'Guardar y Ver Tabla Comparativa',
          badge: 'GUARDAR',
          badgeColor: '#16a34a',
          icon: <MdSave style={{ color: '#16a34a' }} />,
          actionHint: 'Guarda los cambios de la campaña',
          pointerText: 'Guarda tu configuración',
          instruction:
            'Presiona "Guardar Configuración" para aplicar los cambios o "Ver Tabla Comparativa" para pasar directo al análisis.',
          whatItDoes:
            'Actualiza de inmediato la disponibilidad de etapas para Tabla Comparativa, Gráficos y Especialistas.',
          preferredPosition: 'top',
          actionBefore: () => {
            if (mainViewMode !== 'configuracion') setMainViewMode('configuracion');
          },
        }
      );
    }

    steps.push(
      {
        id: 'toolbar-filtros',
        target: 'tour-matriz-toolbar',
        title: 'Filtros de Tabla Comparativa y Gráficos',
        badge: 'FILTROS DE ANÁLISIS',
        badgeColor: '#2563eb',
        icon: <MdFilterList style={{ color: '#2563eb' }} />,
        actionHint: 'Selecciona Campaña, Grado, Área y Año',
        pointerText: 'Elige tus filtros aquí',
        instruction:
          'Antes de consultar los resultados, elige aquí la Campaña, el Grado Escolar, el Área y el Año que deseas comparar.',
        whatItDoes:
          'No descarga datos pesados automáticamente: primero eliges exactamente qué necesitas analizar.',
        preferredPosition: 'bottom',
        actionBefore: () => {
          if (mainViewMode === 'configuracion') setMainViewMode('tabla');
        },
      },
      {
        id: 'boton-buscar',
        target: 'tour-matriz-buscar-btn',
        title: 'Consultar Resultados con el Botón Buscar',
        badge: 'CARGA BAJO DEMANDA',
        badgeColor: '#059669',
        icon: <MdSearch style={{ color: '#059669' }} />,
        actionHint: 'Haz clic para cargar Tabla y Gráficos',
        pointerText: 'Pulsa Buscar para cargar',
        instruction:
          'Cuando tus filtros estén listos, presiona "Buscar" para traer y cruzar los resultados longitudinales desde el servidor.',
        whatItDoes:
          'Ahorra lecturas y tiempo de carga: mientras se procesa verás un skeleton limpio y luego podrás alternar entre Tabla y Gráficos.',
        preferredPosition: 'bottom',
        actionBefore: () => {
          if (mainViewMode === 'configuracion') setMainViewMode('tabla');
        },
      },
      {
        id: 'final',
        target: 'tour-matriz-guia-btn',
        title: '¡Listo! Ya dominas la Matriz',
        badge: 'GUÍA COMPLETADA',
        badgeColor: '#10b981',
        icon: <MdCheckCircle style={{ color: '#10b981' }} />,
        actionHint: 'Disponible siempre en la cabecera',
        pointerText: 'Reabre la guía aquí',
        instruction:
          'Ya conoces cómo configurar campañas, asignar evaluaciones por etapa y consultar la tabla comparativa bajo demanda.',
        whatItDoes:
          'Siempre que necesites repasar algún paso, haz clic en este botón "Guía" para volver a lanzar el cursor interactivo.',
        preferredPosition: 'bottom',
        actionBefore: () => {
          if (isAdminMatriz && mainViewMode !== 'configuracion') {
            setMainViewMode('configuracion');
          }
        },
      }
    );

    return steps;
  }, [isAdminMatriz, mainViewMode, setMainViewMode]);

  return (
    <FeatureTourSpotlight
      isOpen={isOpen}
      onClose={onClose}
      steps={tourSteps}
      storageKey={MATRIZ_ONBOARDING_STORAGE_KEY}
      ariaLabelledBy="matriz-tour-title"
      showCursor={true}
    />
  );
};

export default MatrizResultadosSpotlightTour;
