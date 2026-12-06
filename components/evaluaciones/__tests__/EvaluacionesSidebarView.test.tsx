import React from 'react'
import { render, screen, fireEvent, within } from '@testing-library/react'
import '@testing-library/jest-dom'

jest.mock('@/firebase/firebase.config', () => ({
  db: {},
  auth: {},
  storage: {},
}))

jest.mock('../ConsolidationAction', () => {
  return function MockConsolidationAction() {
    return <div data-testid="mock-consolidation-action" />
  }
})

jest.mock('@dnd-kit/core', () => ({
  DndContext: ({ children }: { children: React.ReactNode }) => <>{children}</>,
  closestCenter: jest.fn(),
}))

jest.mock('@dnd-kit/sortable', () => ({
  SortableContext: ({ children }: { children: React.ReactNode }) => <>{children}</>,
  verticalListSortingStrategy: jest.fn(),
  useSortable: () => ({
    attributes: {},
    listeners: {},
    setNodeRef: jest.fn(),
    transform: null,
    transition: null,
    isDragging: false,
  }),
}))

jest.mock('@dnd-kit/utilities', () => ({
  CSS: {
    Transform: {
      toString: () => '',
    },
  },
}))

import EvaluacionesSidebarView from '../EvaluacionesSidebarView'

describe('EvaluacionesSidebarView - Panel colapsado de grados', () => {
  const gradosMock = [
    { grado: 12, name: 'Inicial 3, 4 y 5 años', nivel: 0 },
    { grado: 1, name: '1° Grado Primaria', nivel: 1 },
    { grado: 2, name: '2° Grado Primaria', nivel: 1 },
    { grado: 7, name: '1° Grado Secundaria', nivel: 2 },
  ]

  const baseProps: any = {
    evaluaciones: [],
    orderedEvaluaciones: [],
    categorias: [],
    selectedYear: '2026',
    currentYear: '2026',
    selectedGrado: '1',
    setSelectedGrado: jest.fn(),
    selectedMonth: '',
    selectedCategoria: 'all',
    searchQuery: '',
    setSearchQuery: jest.fn(),
    updateQueryParams: jest.fn(),
    grados: gradosMock,
    gradosFiltrados: gradosMock,
    tieneAccesoAEvaluacion: () => true,
    sensors: [],
    handleDragEnd: jest.fn(),
    editingMonth: false,
    editingMonthId: '',
    dataEvaluacion: {},
    setDataEvaluacion: jest.fn(),
    updatingMonth: false,
    handleSaveMonth: jest.fn(),
    handleCancelEditMonth: jest.fn(),
    handleEditMonth: jest.fn(),
    handleCopyId: jest.fn(),
    toggleActiveStatus: jest.fn(),
    onChangeEstado: jest.fn(),
    handleShowInputUpdate: jest.fn(),
    setNameEva: jest.fn(),
    setIdEva: jest.fn(),
    handleShowModalDelete: jest.fn(),
    currentUserData: { perfil: { rol: 4 }, dni: '12345678' },
    visibleColumns: {
      id: true,
      niveles: true,
      nombre: true,
      grado: true,
      categoria: true,
      fecha: true,
      estado: true,
      reporte: true,
      acciones: true,
    },
    handleOpenPuntuacionModal: jest.fn(),
    handleOpenDuplicateModal: jest.fn(),
    selectedEvaIds: [],
    setSelectedEvaIds: jest.fn(),
    handleToggleSelect: jest.fn(),
    handleToggleSelectAll: jest.fn(),
    isAllSelected: false,
    isSomeSelected: false,
    handleOpenBulkDuplicateModal: jest.fn(),
    handleShowCreateModal: jest.fn(),
  }

  beforeEach(() => {
    jest.clearAllMocks()
  })

  it('muestra los grados abreviados cuando el panel está plegado y permite seleccionarlos', () => {
    render(<EvaluacionesSidebarView {...baseProps} />)

    const collapseBtn = screen.getByRole('button', { name: /Colapsar panel lateral/i })
    fireEvent.click(collapseBtn)

    const quickNav = screen.getByRole('navigation', { name: /Selector rápido de grados/i })
    expect(quickNav).toBeInTheDocument()

    const iniBtn = within(quickNav).getByRole('button', { name: /Inicial 3, 4 y 5 años/i })
    const g1PrimBtn = within(quickNav).getByRole('button', { name: /1° Primaria/i })
    const g2PrimBtn = within(quickNav).getByRole('button', { name: /2° Primaria/i })
    const g1SecBtn = within(quickNav).getByRole('button', { name: /1° Secundaria/i })

    expect(iniBtn).toHaveTextContent('INI')
    expect(g1PrimBtn).toHaveTextContent('1°P')
    expect(g1PrimBtn).toHaveAttribute('aria-pressed', 'true')
    expect(g2PrimBtn).toHaveTextContent('2°P')
    expect(g1SecBtn).toHaveTextContent('1°S')

    fireEvent.click(g1SecBtn)
    expect(baseProps.setSelectedGrado).toHaveBeenCalledWith('7')
    expect(baseProps.updateQueryParams).toHaveBeenCalledWith('2026', '7', '', 'all', '')
    // Sigue colapsado tras cambiar de grado
    expect(screen.getByRole('navigation', { name: /Selector rápido de grados/i })).toBeInTheDocument()
  })

  it('oculta la columna de grado / nivel en la tabla cuando se está en vista panel', () => {
    const evalMock = {
      id: 'eva-panel-1',
      nombre: 'Evaluación Matemática Panel',
      grado: 1,
      categoria: 1,
      mesDelExamen: '3',
      añoDelExamen: '2026',
      active: true,
      cerrada: false,
    }

    render(
      <EvaluacionesSidebarView
        {...baseProps}
        evaluaciones={[evalMock]}
        orderedEvaluaciones={[evalMock]}
        visibleColumns={{
          ...baseProps.visibleColumns,
          grado: true,
          alcance: true,
        }}
      />
    )

    expect(screen.getByText(/Evaluación Matemática Panel/i)).toBeInTheDocument()
    expect(screen.queryByRole('columnheader', { name: /grado \/ nivel/i })).not.toBeInTheDocument()
    expect(screen.queryByText('1° Grado Primaria')).not.toBeInTheDocument()
  })
})
