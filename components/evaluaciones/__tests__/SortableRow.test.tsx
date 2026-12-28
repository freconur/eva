import React from 'react'
import { render, screen, fireEvent } from '@testing-library/react'
import '@testing-library/jest-dom'

// Mock ConsolidationAction and Firebase
jest.mock('../ConsolidationAction', () => {
  return function MockConsolidationAction() {
    return <div data-testid="mock-consolidation-action" />
  }
})

jest.mock('@/firebase/firebase.config', () => ({
  db: {},
  auth: {},
  storage: {},
}))

import SortableRow from '../SortableRow'
import EvaluacionesTableBodyRows from '../EvaluacionesTableBodyRows'
import { groupEvaluacionesByUgel } from '@/features/utils/ugelOrganization'

// Mock dnd-kit
jest.mock('@dnd-kit/sortable', () => ({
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

describe('SortableRow - Dropdown de Estado', () => {
  const defaultEva = {
    id: 'eva-test-1',
    nombre: 'Evaluación de Prueba',
    active: true,
    cerrada: false,
    grado: 1,
    mesDelExamen: '11',
    añoDelExamen: '2026',
  }

  const defaultProps: any = {
    eva: defaultEva,
    puedeAcceder: true,
    nivelGrado: 'Primaria',
    currentYear: 2026,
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
    currentUserData: { perfil: { rol: 4 } },
    categoriaNombre: 'Matemática',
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
    selectedGrado: 'all',
    handleOpenPuntuacionModal: jest.fn(),
    handleOpenDuplicateModal: jest.fn(),
    isEnMatriz: false,
    isSelected: false,
    onToggleSelect: jest.fn(),
    searchQuery: '',
  }

  it('abre el menú desplegable en el portal y no queda atrapado en la tabla', () => {
    render(
      <table>
        <tbody>
          <SortableRow {...defaultProps} />
        </tbody>
      </table>
    )

    // El botón de estado activa
    const estadoBtn = screen.getByLabelText(/Estado activa/i)
    expect(estadoBtn).toBeInTheDocument()

    // Inicialmente el menú no está abierto
    expect(screen.queryByText('Estado para Docentes')).not.toBeInTheDocument()

    // Clic para abrir el dropdown
    fireEvent.click(estadoBtn)

    // El menú debe estar presente (montado en el portal)
    expect(screen.getByText('Estado para Docentes')).toBeInTheDocument()
    expect(screen.getByText('Activa (Abierta)')).toBeInTheDocument()
    expect(screen.getByText('Cerrada (Solo lectura)')).toBeInTheDocument()
    expect(screen.getByText('Inactiva (Oculta)')).toBeInTheDocument()
  })

  it('llama a onChangeEstado al seleccionar una opción y cierra el menú', async () => {
    const onChangeEstadoMock = jest.fn()

    render(
      <table>
        <tbody>
          <SortableRow {...defaultProps} onChangeEstado={onChangeEstadoMock} />
        </tbody>
      </table>
    )

    const estadoBtn = screen.getByLabelText(/Estado activa/i)
    fireEvent.click(estadoBtn)

    const cerradaOption = screen.getByText('Cerrada (Solo lectura)')
    fireEvent.click(cerradaOption)

    expect(onChangeEstadoMock).toHaveBeenCalledWith(
      expect.objectContaining({ id: 'eva-test-1' }),
      'cerrada'
    )

    // El menú debe haberse cerrado
    expect(screen.queryByText('Estado para Docentes')).not.toBeInTheDocument()
  })

  it('se cierra al pulsar la tecla Escape', () => {
    render(
      <table>
        <tbody>
          <SortableRow {...defaultProps} />
        </tbody>
      </table>
    )

    const estadoBtn = screen.getByLabelText(/Estado activa/i)
    fireEvent.click(estadoBtn)
    expect(screen.getByText('Estado para Docentes')).toBeInTheDocument()

    fireEvent.keyDown(window, { key: 'Escape' })
    expect(screen.queryByText('Estado para Docentes')).not.toBeInTheDocument()
  })

  it('muestra el estado como solo lectura para especialista UGEL (rol 1) aunque tenga acceso', () => {
    const onChangeEstadoMock = jest.fn()

    const { rerender } = render(
      <table>
        <tbody>
          <SortableRow
            {...defaultProps}
            currentUserData={{ perfil: { rol: 1 } }}
            puedeAcceder={true}
            onChangeEstado={onChangeEstadoMock}
          />
        </tbody>
      </table>
    )

    const estadoActiva = screen.getByLabelText(/Estado activa \(solo lectura\)/i)
    expect(estadoActiva.tagName).toBe('SPAN')
    expect(screen.queryByRole('button', { name: /Estado activa/i })).not.toBeInTheDocument()

    fireEvent.click(estadoActiva)
    expect(screen.queryByText('Estado para Docentes')).not.toBeInTheDocument()
    expect(onChangeEstadoMock).not.toHaveBeenCalled()

    rerender(
      <table>
        <tbody>
          <SortableRow
            {...defaultProps}
            eva={{ ...defaultEva, active: true, cerrada: true }}
            currentUserData={{ perfil: { rol: 1 } }}
            puedeAcceder={true}
            onChangeEstado={onChangeEstadoMock}
          />
        </tbody>
      </table>
    )
    expect(screen.getByLabelText(/Estado cerrada \(solo lectura\)/i).tagName).toBe('SPAN')

    rerender(
      <table>
        <tbody>
          <SortableRow
            {...defaultProps}
            eva={{ ...defaultEva, active: false, cerrada: false }}
            currentUserData={{ perfil: { rol: 1 } }}
            puedeAcceder={true}
            onChangeEstado={onChangeEstadoMock}
          />
        </tbody>
      </table>
    )
    expect(screen.getByLabelText(/Estado inactiva \(solo lectura\)/i).tagName).toBe('SPAN')
  })

  it('muestra el estado como solo lectura para especialista regional (rol 5) aunque tenga acceso', () => {
    const onChangeEstadoMock = jest.fn()

    render(
      <table>
        <tbody>
          <SortableRow
            {...defaultProps}
            currentUserData={{ perfil: { rol: 5 } }}
            puedeAcceder={true}
            onChangeEstado={onChangeEstadoMock}
          />
        </tbody>
      </table>
    )

    const estadoActiva = screen.getByLabelText(/Estado activa \(solo lectura\)/i)
    expect(estadoActiva.tagName).toBe('SPAN')
    expect(screen.queryByRole('button', { name: /Estado activa/i })).not.toBeInTheDocument()

    fireEvent.click(estadoActiva)
    expect(screen.queryByText('Estado para Docentes')).not.toBeInTheDocument()
    expect(onChangeEstadoMock).not.toHaveBeenCalled()
  })
})

describe('SortableRow - Categoría, Niveles e Acciones Custom Dropdown', () => {
  const defaultEva = {
    id: 'eva-test-2',
    nombre: 'Evaluación Comunicación',
    active: true,
    cerrada: false,
    grado: 2,
    mesDelExamen: '5',
    añoDelExamen: '2026',
    nivelYPuntaje: undefined,
  }

  const createProps = (overrides: Record<string, any> = {}) => ({
    eva: defaultEva,
    puedeAcceder: true,
    gradoObj: { grado: 2, nombre: '2° Grado de Primaria' },
    nivelGrado: 'Primaria',
    categoriaNombre: 'Comunicación',
    currentYear: '2026',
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
    currentUserData: { perfil: { rol: 4 } },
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
    selectedGrado: 'all',
    handleOpenPuntuacionModal: jest.fn(),
    handleOpenDuplicateModal: jest.fn(),
    isEnMatriz: false,
    isSelected: false,
    onToggleSelect: jest.fn(),
    searchQuery: '',
    ...overrides,
  })

  it('muestra la columna de área/categoría cuando tiene valor o el placeholder "Sin área"', () => {
    const { rerender } = render(
      <table>
        <tbody>
          <SortableRow {...createProps({ categoriaNombre: 'Personal Social' })} />
        </tbody>
      </table>
    )
    expect(screen.getByText('PERSONAL SOCIAL')).toBeInTheDocument()

    rerender(
      <table>
        <tbody>
          <SortableRow {...createProps({ categoriaNombre: '' })} />
        </tbody>
      </table>
    )
    expect(screen.getByText('Sin área')).toBeInTheDocument()
  })

  it('muestra ícono de niveles sin configurar vs configurado y abre el modal al hacer clic', () => {
    const openPuntuacionMock = jest.fn()
    const { rerender } = render(
      <table>
        <tbody>
          <SortableRow
            {...createProps({
              eva: { ...defaultEva, nivelYPuntaje: undefined },
              handleOpenPuntuacionModal: openPuntuacionMock,
            })}
          />
        </tbody>
      </table>
    )

    expect(screen.queryByText(/Undefined/i)).not.toBeInTheDocument()
    const unconfiguredBtn = screen.getByTestId('niveles-status-unconfigured')
    expect(unconfiguredBtn).toBeInTheDocument()
    fireEvent.click(unconfiguredBtn)
    expect(openPuntuacionMock).toHaveBeenCalledTimes(1)

    rerender(
      <table>
        <tbody>
          <SortableRow
            {...createProps({
              eva: { ...defaultEva, nivelYPuntaje: [] },
              handleOpenPuntuacionModal: openPuntuacionMock,
            })}
          />
        </tbody>
      </table>
    )
    expect(screen.queryByText(/Vacío/i)).not.toBeInTheDocument()
    expect(screen.getByTestId('niveles-status-unconfigured')).toBeInTheDocument()

    rerender(
      <table>
        <tbody>
          <SortableRow
            {...createProps({
              eva: { ...defaultEva, nivelYPuntaje: [{ nivel: 'Satisfactorio', min: 15, max: 20 }] },
              handleOpenPuntuacionModal: openPuntuacionMock,
            })}
          />
        </tbody>
      </table>
    )
    expect(screen.queryByText(/Con data/i)).not.toBeInTheDocument()
    expect(screen.getByTestId('niveles-status-configured')).toBeInTheDocument()
  })

  it('agrupa Duplicar, Editar y Eliminar en un dropdown custom y ejecuta cada acción', () => {
    const props = createProps()
    render(
      <table>
        <tbody>
          <SortableRow {...props} />
        </tbody>
      </table>
    )

    const trigger = screen.getByRole('button', { name: /Acciones para Evaluación Comunicación/i })
    expect(trigger).toHaveAttribute('aria-expanded', 'false')
    expect(screen.queryByText('Acciones de Evaluación')).not.toBeInTheDocument()

    fireEvent.click(trigger)
    expect(trigger).toHaveAttribute('aria-expanded', 'true')
    expect(screen.getByText('Acciones de Evaluación')).toBeInTheDocument()
    expect(screen.getByTestId('mock-consolidation-action')).toBeInTheDocument()

    fireEvent.click(screen.getByText('Duplicar'))
    expect(props.handleOpenDuplicateModal).toHaveBeenCalledWith(props.eva)
    expect(screen.queryByText('Acciones de Evaluación')).not.toBeInTheDocument()

    fireEvent.click(trigger)
    fireEvent.click(screen.getByText('Editar'))
    expect(props.setNameEva).toHaveBeenCalledWith('Evaluación Comunicación')
    expect(props.handleShowInputUpdate).toHaveBeenCalledTimes(1)
    expect(props.setIdEva).toHaveBeenCalledWith('eva-test-2')

    fireEvent.click(trigger)
    fireEvent.click(screen.getByText('Eliminar'))
    expect(props.handleShowModalDelete).toHaveBeenCalledTimes(1)
    expect(props.setIdEva).toHaveBeenCalledWith('eva-test-2')
  })

  it('cierra el dropdown custom de acciones con Escape', () => {
    render(
      <table>
        <tbody>
          <SortableRow {...createProps()} />
        </tbody>
      </table>
    )

    const trigger = screen.getByRole('button', { name: /Acciones para Evaluación Comunicación/i })
    fireEvent.click(trigger)
    expect(screen.getByText('Acciones de Evaluación')).toBeInTheDocument()

    fireEvent.keyDown(window, { key: 'Escape' })
    expect(screen.queryByText('Acciones de Evaluación')).not.toBeInTheDocument()
  })

  it('muestra la columna Alcance / UGEL y permite filtrar por una UGEL específica al hacer clic', () => {
    const onSelectUgelMock = jest.fn()
    const { rerender } = render(
      <table>
        <tbody>
          <SortableRow
            {...createProps({
              eva: { ...defaultEva, ugels: [] },
              visibleColumns: { ...createProps().visibleColumns, alcance: true },
              onSelectUgelFilter: onSelectUgelMock,
            })}
          />
        </tbody>
      </table>
    )
    expect(screen.getByText('Todas las UGELs')).toBeInTheDocument()

    rerender(
      <table>
        <tbody>
          <SortableRow
            {...createProps({
              eva: { ...defaultEva, ugels: [2] },
              visibleColumns: { ...createProps().visibleColumns, alcance: true },
              onSelectUgelFilter: onSelectUgelMock,
            })}
          />
        </tbody>
      </table>
    )

    const ugelBtn = screen.getByRole('button', { name: /SAN ROMÁN/i })
    expect(ugelBtn).toBeInTheDocument()
    fireEvent.click(ugelBtn)
    expect(onSelectUgelMock).toHaveBeenCalledWith('2')

    rerender(
      <table>
        <tbody>
          <SortableRow
            {...createProps({
              eva: { ...defaultEva, ugels: [1, 2, 3] },
              visibleColumns: { ...createProps().visibleColumns, alcance: true },
              onSelectUgelFilter: onSelectUgelMock,
            })}
          />
        </tbody>
      </table>
    )
    expect(screen.getByText('3 UGELs')).toBeInTheDocument()
  })

  it('renderiza encabezados de grupo por UGEL cuando groupByUgel está activo', () => {
    const items = [
      { ...defaultEva, id: 'e1', nombre: 'Eval General', ugels: [] },
      { ...defaultEva, id: 'e2', nombre: 'Eval San Román', ugels: [2] },
    ]
    const onFilterByUgel = jest.fn()
    render(
      <table>
        <tbody>
          <EvaluacionesTableBodyRows
            orderedEvaluaciones={items}
            groupByUgel={true}
            groupedEvaluaciones={groupEvaluacionesByUgel(items)}
            colSpan={5}
            selectedUgel="all"
            onFilterByUgel={onFilterByUgel}
            renderRow={(eva) => (
              <tr key={eva.id}>
                <td>{eva.nombre}</td>
              </tr>
            )}
          />
        </tbody>
      </table>
    )

    expect(screen.getByText('TODAS LAS UGELS (GENERALES)')).toBeInTheDocument()
    expect(screen.getByText('SAN ROMÁN')).toBeInTheDocument()
    expect(screen.getByText('Eval General')).toBeInTheDocument()
    expect(screen.getByText('Eval San Román')).toBeInTheDocument()

    const quickFilterBtns = screen.getAllByRole('button', { name: 'Solo este grupo' })
    fireEvent.click(quickFilterBtns[1])
    expect(onFilterByUgel).toHaveBeenCalledWith('2')
  })
})
