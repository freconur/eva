import React from 'react'
import { act, render, screen, fireEvent, waitFor } from '@testing-library/react'
import { DEFAULT_PROFILE_SUBTITLE } from '@/components/mi-cuenta/miCuentaProfileSubtitles'

const mockDispatch = jest.fn()
const mockGetUserData = jest.fn()

jest.mock('firebase/auth', () => ({
  getAuth: jest.fn(() => ({
    currentUser: { uid: 'auth_uid_12345' },
  })),
  onAuthStateChanged: jest.fn(),
  signInWithEmailAndPassword: jest.fn(),
  signOut: jest.fn(),
  setPersistence: jest.fn(() => Promise.resolve()),
  browserLocalPersistence: {},
}))

const mockSetDoc = jest.fn().mockResolvedValue(undefined)
const mockGetDoc = jest.fn()
const mockGetDocs = jest.fn()
const snapshotCallbacks: Record<string, (snap: any) => void> = {}

jest.mock('firebase/firestore', () => ({
  getFirestore: jest.fn(() => ({})),
  doc: jest.fn((_db, collectionName, id) => ({
    id,
    path: `${collectionName}/${id}`,
  })),
  collection: jest.fn((_db, collectionName) => ({ id: collectionName })),
  query: jest.fn((...args) => ({ queryArgs: args })),
  where: jest.fn((field, op, val) => ({ field, op, val })),
  limit: jest.fn((num) => ({ limit: num })),
  serverTimestamp: jest.fn(() => 'MOCK_SERVER_TIMESTAMP'),
  onSnapshot: jest.fn((ref, onNext) => {
    if (ref?.path) {
      snapshotCallbacks[ref.path] = onNext
    }
    return jest.fn()
  }),
  setDoc: (...args: any[]) => mockSetDoc(...args),
  getDoc: (...args: any[]) => mockGetDoc(...args),
  getDocs: (...args: any[]) => mockGetDocs(...args),
}))

const mockUploadBytes = jest.fn().mockResolvedValue({
  ref: { fullPath: 'usuarios/auth_uid_12345/foto.jpg' },
})
const mockGetDownloadURL = jest.fn().mockResolvedValue('https://storage.mock/foto.jpg')
const mockDeleteObject = jest.fn().mockResolvedValue(undefined)

jest.mock('firebase/storage', () => ({
  getStorage: jest.fn(() => ({})),
  ref: jest.fn((_storage, path) => ({ fullPath: path })),
  uploadBytes: (...args: any[]) => mockUploadBytes(...args),
  getDownloadURL: (...args: any[]) => mockGetDownloadURL(...args),
  deleteObject: (...args: any[]) => mockDeleteObject(...args),
}))

jest.mock('@/features/utils/compressCarnetImage', () => ({
  compressCarnetImage: jest.fn().mockResolvedValue({
    blob: new Blob(['fake_img'], { type: 'image/jpeg' }),
    dataUrl: 'data:image/jpeg;base64,fake',
    sizeInKb: 28,
    width: 300,
    height: 360,
  }),
}))

jest.mock('react-toastify', () => ({
  toast: {
    loading: jest.fn(() => 'toast_id_1'),
    update: jest.fn(),
    success: jest.fn(),
    error: jest.fn(),
    info: jest.fn(),
    warning: jest.fn(),
  },
}))

jest.mock('@/firebase/firebase.config', () => ({
  db: {},
  app: {},
  initAnalytics: jest.fn().mockResolvedValue(null),
}))

jest.mock('@/components/layouts/PrivateRoutesAdmin', () => {
  return function MockPrivateRoute({ children }: { children: React.ReactNode }) {
    return <>{children}</>
  }
})

let mockUserData: any = {
  id: 'doc_id_non_dni_999', // Rol no-docente (ej. Especialista/Admin): el doc ID en Firestore es diferente al DNI
  nombres: 'Carlos',
  apellidos: 'Mamani Flores',
  dni: '70894512',
  email: 'carlos.mamani@ugel.edu.pe',
  celular: '951234567',
  region: 1, // Puno
  institucion: 'I.E. Glorioso San Carlos',
  modular: '0234567',
  perfil: {
    nombre: 'Especialista DREP',
    rol: 4,
  },
  seguridad: {
    configurado: true,
    pin: '1234',
    preguntaId: 'p1',
  },
}

jest.mock('@/features/context/GlolbalContext', () => ({
  useGlobalContext: () => ({
    currentUserData: mockUserData,
  }),
  useGlobalContextDispatch: () => mockDispatch,
}))

jest.mock('@/features/hooks/useUsuario', () => () => ({
  getUserData: mockGetUserData,
  updateUsuarioById: jest.fn().mockResolvedValue(true),
}))

jest.mock('@/modals/ModalUpdateCliente', () => {
  return function MockModalUpdateCliente({ onClose }: { onClose: () => void }) {
    return (
      <div data-testid="modal-update-cliente">
        <span>Modal de Actualización</span>
        <button onClick={onClose}>Cerrar</button>
      </div>
    )
  }
})

jest.mock('@/modals/ModalEncuadreFoto', () => {
  return function MockModalEncuadreFoto({ isOpen, onConfirm, onClose }: any) {
    if (!isOpen) return null
    return (
      <div data-testid="modal-encuadre-foto">
        <button
          onClick={() =>
            onConfirm(
              new Blob(['fake'], { type: 'image/jpeg' }),
              'https://storage.mock/foto.jpg',
              25
            )
          }
        >
          Confirmar Encrope
        </button>
        <button onClick={onClose}>Cancelar</button>
      </div>
    )
  }
})

// Import after mocks
import MiCuenta from '@/pages/mi-cuenta'

describe('MiCuenta Component (UI/UX Redesign)', () => {
  beforeEach(() => {
    jest.clearAllMocks()
    window.localStorage.removeItem('eva_mi_cuenta_profile_subtitles')
    Object.keys(snapshotCallbacks).forEach((k) => delete snapshotCallbacks[k])
    mockUserData = {
      id: 'doc_id_non_dni_999',
      nombres: 'Carlos',
      apellidos: 'Mamani Flores',
      dni: '70894512',
      email: 'carlos.mamani@ugel.edu.pe',
      celular: '951234567',
      region: 1,
      institucion: 'I.E. Glorioso San Carlos',
      modular: '0234567',
      perfil: {
        nombre: 'Especialista DREP',
        rol: 4,
      },
      seguridad: {
        configurado: true,
        pin: '1234',
        preguntaId: 'p1',
      },
    }
    Object.assign(navigator, {
      clipboard: {
        writeText: jest.fn().mockImplementation(() => Promise.resolve()),
      },
    })
  })

  it('renderiza correctamente el banner de perfil con nombres, DNI y estado activo', () => {
    render(<MiCuenta />)

    expect(screen.getByText('Carlos Mamani Flores')).toBeInTheDocument()
    expect(screen.getAllByText('70894512').length).toBeGreaterThan(0)
    expect(screen.getByText('Cuenta Activa')).toBeInTheDocument()
    expect(screen.getAllByText('DREP').length).toBeGreaterThan(0)
  })

  it('renderiza la información institucional y canales de contacto correctamente', () => {
    render(<MiCuenta />)

    expect(screen.getByText('I.E. Glorioso San Carlos')).toBeInTheDocument()
    expect(screen.getByText('0234567')).toBeInTheDocument()
    expect(screen.getByText('carlos.mamani@ugel.edu.pe')).toBeInTheDocument()
    expect(screen.getByText('951234567')).toBeInTheDocument()
    expect(screen.getAllByText('Dirección Regional de Educación de Puno').length).toBeGreaterThan(0)
  })

  it('muestra el estado de seguridad como Protegida cuando tiene pregunta configurada', () => {
    render(<MiCuenta />)

    expect(screen.getByText('Protegida')).toBeInTheDocument()
    expect(screen.getByText('Configurada')).toBeInTheDocument()
  })

  it('permite copiar el DNI al portapapeles con microinteracción visual', async () => {
    render(<MiCuenta />)

    const copyButtons = screen.getAllByRole('button', { name: /copiar/i })
    expect(copyButtons.length).toBeGreaterThan(0)

    fireEvent.click(copyButtons[0])

    expect(navigator.clipboard.writeText).toHaveBeenCalledWith('70894512')
  })

  it('abre el modal de edición de datos al hacer clic en Editar mis datos', () => {
    render(<MiCuenta />)

    const editBtn = screen.getByRole('button', { name: /editar mis datos/i })
    expect(editBtn).toBeInTheDocument()

    fireEvent.click(editBtn)

    expect(screen.getByTestId('modal-update-cliente')).toBeInTheDocument()

    // Cierra el modal
    const closeBtn = screen.getByRole('button', { name: /cerrar/i })
    fireEvent.click(closeBtn)

    expect(screen.queryByTestId('modal-update-cliente')).not.toBeInTheDocument()
  })

  it('permite subir foto de perfil para roles donde el ID de documento no es el DNI (resuelve doc y usa setDoc con merge)', async () => {
    // Simulamos que el documento con el ID 'doc_id_non_dni_999' existe en Firestore,
    // pero el documento con el ID DNI '70894512' NO existe (caso típico de roles no-docentes)
    mockGetDoc.mockImplementation(async (docRef: any) => {
      if (docRef.id === 'doc_id_non_dni_999') {
        return { exists: () => true, id: 'doc_id_non_dni_999', data: () => mockUserData }
      }
      return { exists: () => false, id: docRef.id }
    })

    const { container } = render(<MiCuenta />)

    const fileInput = container.querySelector('input[type="file"]') as HTMLInputElement
    expect(fileInput).toBeInTheDocument()

    const fakeFile = new File(['fake content'], 'avatar.jpg', { type: 'image/jpeg' })
    fireEvent.change(fileInput, { target: { files: [fakeFile] } })

    const confirmBtn = await screen.findByText('Confirmar Encrope')
    fireEvent.click(confirmBtn)

    await waitFor(() => {
      // Debe haber invocado setDoc con { merge: true } sobre el documento real existente
      expect(mockSetDoc).toHaveBeenCalledWith(
        expect.objectContaining({ id: 'doc_id_non_dni_999' }),
        expect.objectContaining({
          foto: 'https://storage.mock/foto.jpg',
          fechaActualizacion: 'MOCK_SERVER_TIMESTAMP',
        }),
        { merge: true }
      )
      // Debe haber despachado al contexto global
      expect(mockDispatch).toHaveBeenCalledWith(
        expect.objectContaining({
          payload: expect.objectContaining({ foto: 'https://storage.mock/foto.jpg' }),
        })
      )
    })
  })

  it('permite eliminar foto de perfil exitosamente para roles no-docentes', async () => {
    mockUserData = {
      ...mockUserData,
      foto: 'https://storage.mock/foto.jpg',
    }

    mockGetDoc.mockImplementation(async (docRef: any) => {
      if (docRef.id === 'doc_id_non_dni_999') {
        return { exists: () => true, id: 'doc_id_non_dni_999', data: () => mockUserData }
      }
      return { exists: () => false, id: docRef.id }
    })

    window.confirm = jest.fn(() => true)

    render(<MiCuenta />)

    expect(screen.getByTestId('mi-cuenta-photo-tint')).toBeInTheDocument()

    // Al inicio no debe mostrarse directamente el botón eliminar ni el botón de agregar nueva foto
    expect(screen.queryByRole('button', { name: /eliminar foto de perfil/i })).not.toBeInTheDocument()

    const editPhotoBtn = screen.getByRole('button', { name: /editar foto de perfil/i })
    fireEvent.click(editPhotoBtn)

    expect(screen.getByRole('button', { name: /agregar nueva foto/i })).toBeInTheDocument()
    const removeBtn = screen.getByRole('button', { name: /eliminar foto de perfil/i })
    expect(removeBtn).toBeInTheDocument()

    fireEvent.click(removeBtn)

    await waitFor(() => {
      expect(mockSetDoc).toHaveBeenCalledWith(
        expect.objectContaining({ id: 'doc_id_non_dni_999' }),
        expect.objectContaining({
          foto: null,
          fechaActualizacion: 'MOCK_SERVER_TIMESTAMP',
        }),
        { merge: true }
      )
      expect(mockDispatch).toHaveBeenCalledWith(
        expect.objectContaining({
          payload: expect.objectContaining({ foto: undefined }),
        })
      )
    })
  })

  it('aplica el patrón visual y paleta dinámica de /inicio en el hero de Mi Cuenta sin texto ni botones redundantes', () => {
    window.localStorage.setItem('eva_inicio_palette_id', 'teal-territorial')

    render(<MiCuenta />)

    expect(screen.getByTestId('mi-cuenta-backdrop')).toHaveStyle({
      backgroundColor: '#eefcf9',
    })
    const topBanner = screen.getByTestId('mi-cuenta-top-banner-bg')
    expect(topBanner.querySelector('img')).toHaveAttribute('src', '/picture-welcome.webp')
    expect(screen.getByTestId('mi-cuenta-role-badge')).toHaveStyle({
      backgroundColor: '#0f766e',
    })
    expect(screen.getByTestId('mi-cuenta-ugel-badge')).toHaveTextContent(
      'Dirección Regional de Educación de Puno'
    )
    expect(screen.getByTestId('mi-cuenta-bottom-right-chevrons')).toBeInTheDocument()
    expect(screen.getByTestId('mi-cuenta-bento-rings')).toBeInTheDocument()
    expect(screen.queryByText(/identidad digital y credenciales vinculadas/i)).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /actualizar foto|subir foto/i })).not.toBeInTheDocument()

    window.localStorage.removeItem('eva_inicio_palette_id')
  })

  it('aplica parallax a la imagen de fondo y sube/completa la flecha al hacer scroll hacia abajo y la revierte al subir', () => {
    const origCss = (global as any).CSS
    const origRaf = window.requestAnimationFrame
    ;(global as any).CSS = { supports: jest.fn(() => false) }
    window.requestAnimationFrame = (cb: FrameRequestCallback) => {
      cb(0)
      return 1
    }

    const scrollContainer = document.createElement('div')
    scrollContainer.style.overflowY = 'auto'
    Object.defineProperty(scrollContainer, 'scrollHeight', { value: 1400, configurable: true })
    Object.defineProperty(scrollContainer, 'clientHeight', { value: 600, configurable: true })
    Object.defineProperty(scrollContainer, 'scrollTop', { value: 0, writable: true, configurable: true })
    document.body.appendChild(scrollContainer)

    render(<MiCuenta />, { container: scrollContainer })

    const bannerImg = screen.getByTestId('mi-cuenta-top-banner-bg').querySelector('img') as HTMLImageElement
    const chevrons = screen.getByTestId('mi-cuenta-bottom-right-chevrons') as unknown as SVGSVGElement

    // En scrollTop = 0: la imagen empieza en 0% y la flecha abajo (62%) con scale(0.860)
    expect(bannerImg.style.transform).toContain('translate3d(0, 0%, 0) scale(1.160)')
    expect(chevrons.style.transform).toBe('translate3d(0, 62%, 0) scale(0.860)')

    // Scroll hacia abajo (100% del recorrido): parallax sube -24% y la flecha crece suavemente a scale(1.020)
    scrollContainer.scrollTop = 800
    fireEvent.scroll(scrollContainer)
    expect(bannerImg.style.transform).toContain('translate3d(0, -24%, 0) scale(1.060)')
    expect(chevrons.style.transform).toBe('translate3d(0, 0%, 0) scale(1.020)')

    // Scroll hacia arriba de regreso a 0
    scrollContainer.scrollTop = 0
    fireEvent.scroll(scrollContainer)
    expect(bannerImg.style.transform).toContain('translate3d(0, 0%, 0) scale(1.160)')
    expect(chevrons.style.transform).toBe('translate3d(0, 62%, 0) scale(0.860)')

    document.body.removeChild(scrollContainer)
    ;(global as any).CSS = origCss
    window.requestAnimationFrame = origRaf
  })

  it('permite solo al rol DREP ver el icono de lápiz y editar "Mi perfil institucional" por rol con persistencia en Firestore', async () => {
    for (const nonDrepRol of [1, 2, 3, 5]) {
      mockUserData = {
        ...mockUserData,
        rol: nonDrepRol,
        perfil: { rol: nonDrepRol, nombre: 'Otro rol' },
      }
      const { unmount } = render(<MiCuenta />)
      expect(screen.queryByTestId('mi-cuenta-edit-subtitle-btn')).not.toBeInTheDocument()
      expect(screen.getByTestId('mi-cuenta-profile-subtitle')).toHaveTextContent(
        DEFAULT_PROFILE_SUBTITLE
      )
      unmount()
    }

    // DREP (rol 4) ve el botón de lápiz junto a "Mi perfil institucional"
    mockUserData = {
      ...mockUserData,
      rol: 4,
      perfil: { rol: 4, nombre: 'Especialista DREP' },
    }
    const { unmount: unmountDrep } = render(<MiCuenta />)

    const editBtn = screen.getByTestId('mi-cuenta-edit-subtitle-btn')
    expect(editBtn).toBeInTheDocument()
    fireEvent.click(editBtn)

    // Selecciona pestaña Docente, edita el texto y guarda
    const docenteTab = screen.getByRole('tab', { name: /Docente/i })
    fireEvent.click(docenteTab)

    const input = screen.getByLabelText(/Texto para Docente/i)
    fireEvent.change(input, {
      target: { value: 'Mi perfil docente institucional' },
    })

    const saveBtn = screen.getByRole('button', { name: /Guardar cambios/i })
    fireEvent.click(saveBtn)

    await waitFor(() => {
      expect(mockSetDoc).toHaveBeenCalledWith(
        expect.objectContaining({ path: 'configuraciones/mi_cuenta' }),
        expect.objectContaining({
          profileSubtitles: expect.objectContaining({
            docente: 'Mi perfil docente institucional',
          }),
        }),
        { merge: true }
      )
    })

    expect(
      JSON.parse(window.localStorage.getItem('eva_mi_cuenta_profile_subtitles') || '{}')
    ).toEqual({
      docente: 'Mi perfil docente institucional',
    })
    unmountDrep()

    // Un Docente recibe su subtítulo personalizado desde Firestore sin alterar otros roles
    mockUserData = {
      ...mockUserData,
      rol: 3,
      perfil: { rol: 3, nombre: 'Docente' },
    }
    const { unmount: unmountDocente } = render(<MiCuenta />)

    act(() => {
      snapshotCallbacks['configuraciones/mi_cuenta']?.({
        exists: () => true,
        data: () => ({
          profileSubtitles: {
            docente: 'Mi perfil docente institucional',
          },
        }),
      })
    })

    expect(screen.getByTestId('mi-cuenta-profile-subtitle')).toHaveTextContent(
      'Mi perfil docente institucional'
    )
    unmountDocente()

    // Un Director sin texto personalizado mantiene el texto predeterminado
    mockUserData = {
      ...mockUserData,
      rol: 2,
      perfil: { rol: 2, nombre: 'Director' },
    }
    render(<MiCuenta />)
    expect(screen.getByTestId('mi-cuenta-profile-subtitle')).toHaveTextContent(
      DEFAULT_PROFILE_SUBTITLE
    )
  })

  it('valida campos vacíos y permite restablecer al valor predeterminado en el editor de perfil institucional', async () => {
    render(<MiCuenta />)

    fireEvent.click(screen.getByTestId('mi-cuenta-edit-subtitle-btn'))

    const input = screen.getByLabelText(/Texto para Especialista DREP/i)
    fireEvent.change(input, { target: { value: '   ' } })

    fireEvent.click(screen.getByRole('button', { name: /Guardar cambios/i }))

    expect(await screen.findByRole('alert')).toHaveTextContent(
      /no puede quedar vacío/i
    )
    expect(mockSetDoc).not.toHaveBeenCalled()

    // Restablecer al valor predeterminado
    fireEvent.click(screen.getByRole('button', { name: /Restablecer predeterminado/i }))
    expect(input).toHaveValue(DEFAULT_PROFILE_SUBTITLE)

    fireEvent.click(screen.getByRole('button', { name: /Guardar cambios/i }))
    await waitFor(() => {
      expect(mockSetDoc).toHaveBeenCalledWith(
        expect.objectContaining({ path: 'configuraciones/mi_cuenta' }),
        expect.objectContaining({
          profileSubtitles: expect.objectContaining({
            admin: '',
          }),
        }),
        { merge: true }
      )
    })
  })
})
