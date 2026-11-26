import React, { useState, useEffect, useMemo, useRef } from 'react';
import {
  LayoutDashboard,
  Users,
  Package,
  Wrench,
  Camera,
  BookOpen,
  MessageSquare,
  CheckSquare,
  Plus,
  Pencil,
  Trash2,
  Eye,
  CheckCircle2,
  Clock,
  AlertTriangle,
  Shield,
  RotateCcw,
  Search,
  Send,
  ArrowLeft,
  X,
  Upload,
  Link as LinkIcon,
  MapPin,
  Calendar,
  UserCheck,
  Check,
  AlertCircle,
  Download,
  FileUp,
  ChevronRight,
  History,
  ArrowUpRight,
  ArrowDownLeft,
} from 'lucide-react';

// Clave de persistencia local (inicia 100% vacía la primera vez)
const STORAGE_KEY = 'orden_andinas_spa_v1';

const EMPTY_STATE = {
  usuarios: [],
  insumos: [],
  movimientosBodega: [],
  maquinas: [],
  evidencias: [],
  bitacora: [],
  tareas: [],
  chats: [],
};

// Configuración de Rutas de la Single Page Application (SPA)
const SPA_ROUTES = [
  {
    id: 'dashboard',
    path: '#/dashboard',
    label: 'Inicio',
    shortLabel: 'Inicio',
    icon: LayoutDashboard,
  },
  {
    id: 'bodega',
    path: '#/bodega',
    label: 'Bodega',
    shortLabel: 'Bodega',
    icon: Package,
  },
  {
    id: 'mantenimiento',
    path: '#/mantenimiento',
    label: 'Mantenimiento',
    shortLabel: 'Mantenc.',
    icon: Wrench,
  },
  {
    id: 'evidencias',
    path: '#/evidencias',
    label: 'Evidencias',
    shortLabel: 'Evidencia',
    icon: Camera,
  },
  {
    id: 'bitacora',
    path: '#/bitacora',
    label: 'Bitácora',
    shortLabel: 'Bitácora',
    icon: BookOpen,
  },
  {
    id: 'chat',
    path: '#/chat',
    label: 'Tareas & Chat',
    shortLabel: 'Tareas/Chat',
    icon: MessageSquare,
  },
  {
    id: 'usuarios',
    path: '#/usuarios',
    label: 'Usuarios',
    shortLabel: 'Usuarios',
    icon: Users,
  },
];

// Configuración de Roles y Matriz de Permisos (RBAC)
const ROLES_CONFIG = {
  Supervisor: {
    id: 'Supervisor',
    label: 'Supervisor / Jefatura',
    shortLabel: 'Supervisor',
    badgeText: 'Acceso Total • CRUD Completo y Verificación',
    badgeStyle: 'bg-[#8c9cf5]/20 text-[#a4b2f6] border-[#8c9cf5]/40',
    routes: [
      'dashboard',
      'bodega',
      'mantenimiento',
      'evidencias',
      'bitacora',
      'chat',
      'usuarios',
    ],
    permissions: {
      usuarios: { create: true, edit: true, delete: true },
      bodega: { create: true, edit: true, delete: true, stockMove: true },
      mantenimiento: { create: true, edit: true, delete: true },
      evidencias: { create: true, edit: true, delete: true, verify: true },
      bitacora: { create: true, edit: true, delete: true },
      tareas: { create: true, edit: true, delete: true, status: true },
      chat: {
        createChat: true,
        deleteChat: true,
        send: true,
        editMsg: true,
        deleteMsg: true,
      },
    },
  },
  Mantenimiento: {
    id: 'Mantenimiento',
    label: 'Encargado de Mantenimiento',
    shortLabel: 'Mantenimiento',
    badgeText: 'Perfil Técnico • Equipos, Evidencias y Bitácora',
    badgeStyle: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30',
    routes: ['dashboard', 'mantenimiento', 'evidencias', 'bitacora', 'chat'],
    permissions: {
      usuarios: { create: false, edit: false, delete: false },
      bodega: { create: false, edit: false, delete: false, stockMove: false },
      mantenimiento: { create: true, edit: true, delete: true },
      evidencias: { create: true, edit: true, delete: true, verify: false },
      bitacora: { create: true, edit: true, delete: false },
      tareas: { create: false, edit: false, delete: false, status: true },
      chat: {
        createChat: true,
        deleteChat: false,
        send: true,
        editMsg: true,
        deleteMsg: true,
      },
    },
  },
  Bodega: {
    id: 'Bodega',
    label: 'Encargado de Bodega',
    shortLabel: 'Bodega',
    badgeText: 'Perfil Logística • Control Total de Inventario',
    badgeStyle: 'bg-amber-500/15 text-amber-300 border-amber-500/30',
    routes: ['dashboard', 'bodega', 'bitacora', 'chat'],
    permissions: {
      usuarios: { create: false, edit: false, delete: false },
      bodega: { create: true, edit: true, delete: true, stockMove: true },
      mantenimiento: { create: false, edit: false, delete: false },
      evidencias: { create: false, edit: false, delete: false, verify: false },
      bitacora: { create: true, edit: false, delete: false },
      tareas: { create: false, edit: false, delete: false, status: true },
      chat: {
        createChat: true,
        deleteChat: false,
        send: true,
        editMsg: true,
        deleteMsg: true,
      },
    },
  },
  Operador: {
    id: 'Operador',
    label: 'Operador de Turno',
    shortLabel: 'Operador',
    badgeText: 'Vista Operativa Simplificada • Registro y Ejecución',
    badgeStyle: 'bg-sky-500/15 text-sky-300 border-sky-500/30',
    routes: ['dashboard', 'bitacora', 'evidencias', 'chat'],
    permissions: {
      usuarios: { create: false, edit: false, delete: false },
      bodega: { create: false, edit: false, delete: false, stockMove: false },
      mantenimiento: { create: false, edit: false, delete: false },
      evidencias: { create: true, edit: false, delete: false, verify: false },
      bitacora: { create: true, edit: false, delete: false },
      tareas: { create: false, edit: false, delete: false, status: true },
      chat: {
        createChat: true,
        deleteChat: false,
        send: true,
        editMsg: false,
        deleteMsg: false,
      },
    },
  },
};

// Cargar estado inicial desde localStorage o vacío
function loadInitialState() {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved) {
      const parsed = JSON.parse(saved);
      return {
        usuarios: Array.isArray(parsed.usuarios) ? parsed.usuarios : [],
        insumos: Array.isArray(parsed.insumos) ? parsed.insumos : [],
        movimientosBodega: Array.isArray(parsed.movimientosBodega)
          ? parsed.movimientosBodega
          : [],
        maquinas: Array.isArray(parsed.maquinas) ? parsed.maquinas : [],
        evidencias: Array.isArray(parsed.evidencias) ? parsed.evidencias : [],
        bitacora: Array.isArray(parsed.bitacora) ? parsed.bitacora : [],
        tareas: Array.isArray(parsed.tareas) ? parsed.tareas : [],
        chats: Array.isArray(parsed.chats) ? parsed.chats : [],
      };
    }
  } catch (err) {
    console.error('Error leyendo localStorage:', err);
  }
  return EMPTY_STATE;
}

// Obtener ruta inicial desde window.location.hash
function getRouteFromHash() {
  if (typeof window === 'undefined') return 'dashboard';
  const rawHash = window.location.hash
    .replace(/^#\/?/, '')
    .split('?')[0]
    .toLowerCase();
  const matched = SPA_ROUTES.find((r) => r.id === rawHash);
  return matched ? matched.id : 'dashboard';
}

export default function App() {
  // Estado persistente de datos (inicia 100% vacío)
  const [data, setData] = useState(loadInitialState);

  // Estado SPA, Rol Activo y Notificaciones
  const [activeRole, setActiveRole] = useState('Supervisor');
  const [activeRoute, setActiveRoute] = useState(getRouteFromHash);
  const [toast, setToast] = useState(null);
  const [confirmReset, setConfirmReset] = useState(false);

  // Búsqueda Global SPA (Ctrl + K)
  const [isGlobalSearchOpen, setIsGlobalSearchOpen] = useState(false);
  const [globalSearchQuery, setGlobalSearchQuery] = useState('');
  const importFileInputRef = useRef(null);

  // Sub-navegación y filtros
  const [tareasChatSubTab, setTareasChatSubTab] = useState('tareas'); // 'tareas' | 'chat'
  const [bodegaSubView, setBodegaSubView] = useState('inventario'); // 'inventario' | 'historial'
  const [bodegaFilter, setBodegaFilter] = useState('todos'); // 'todos' | 'critico' | 'sin_stock'
  const [bodegaSearch, setBodegaSearch] = useState('');
  const [mantFilter, setMantFilter] = useState('todos'); // 'todos' | 'Pendiente' | 'En Proceso' | 'Completado'
  const [bitacoraPrioFilter, setBitacoraPrioFilter] = useState('Todas');
  const [bitacoraTurnoFilter, setBitacoraTurnoFilter] = useState('Todos');

  // Estados de Modales CRUD
  const [activeModal, setActiveModal] = useState(null); // 'usuario' | 'insumo' | 'maquina' | 'evidencia' | 'bitacora' | 'tarea' | 'nuevo_chat'
  const [editingItem, setEditingItem] = useState(null);
  const [detailEvidenciaId, setDetailEvidenciaId] = useState(null);

  // Estados de Chat Activo
  const [selectedChatId, setSelectedChatId] = useState(null);
  const [messageInput, setMessageInput] = useState('');
  const [messageSender, setMessageSender] = useState('');
  const [editingMsgId, setEditingMsgId] = useState(null);
  const [editingMsgText, setEditingMsgText] = useState('');

  // Estados de Formularios
  const [usuarioForm, setUsuarioForm] = useState({
    nombre: '',
    rolCargo: 'Operador de Turno',
    areaTurno: 'Planta • Turno Mañana',
    activo: true,
  });

  const [insumoForm, setInsumoForm] = useState({
    nombre: '',
    sku: '',
    categoria: 'Mecánica',
    ubicacion: '',
    stock: 0,
    stockMinimo: 5,
  });

  const [maquinaForm, setMaquinaForm] = useState({
    maquina: '',
    codigoActivo: '',
    tipo: 'Preventivo',
    fecha: '',
    tecnico: '',
    estado: 'Pendiente',
    descripcion: '',
  });

  const [evidenciaForm, setEvidenciaForm] = useState({
    maquina: '',
    responsable: '',
    fecha: new Date().toISOString().split('T')[0],
    imagenMode: 'file',
    imagen: '',
    observaciones: '',
    verificada: false,
  });

  const [bitacoraForm, setBitacoraForm] = useState({
    titulo: '',
    prioridad: 'Media',
    turno: 'Mañana',
    autor: '',
    detalle: '',
  });

  const [tareaForm, setTareaForm] = useState({
    titulo: '',
    descripcion: '',
    responsable: '',
    prioridad: 'Media',
    estado: 'Pendiente',
  });

  const [chatForm, setChatForm] = useState({
    tipo: 'individual',
    nombreCanal: '',
    selectedUserIds: [],
  });

  const roleConfig = ROLES_CONFIG[activeRole];
  const perms = roleConfig.permissions;

  // Sincronización de enrutamiento SPA con window.location.hash (soporte atrás/adelante navegador)
  useEffect(() => {
    const syncHashWithRole = () => {
      const targetRoute = getRouteFromHash();
      if (roleConfig.routes.includes(targetRoute)) {
        setActiveRoute(targetRoute);
      } else {
        setActiveRoute('dashboard');
        window.history.replaceState(null, '', '#/dashboard');
      }
    };

    syncHashWithRole();
    window.addEventListener('hashchange', syncHashWithRole);
    return () => window.removeEventListener('hashchange', syncHashWithRole);
  }, [roleConfig]);

  // Atajo de teclado Ctrl+K / Cmd+K para Búsqueda Global SPA
  useEffect(() => {
    const handleKeyDown = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setIsGlobalSearchOpen((prev) => !prev);
      }
      if (e.key === 'Escape') {
        setIsGlobalSearchOpen(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  // Persistencia automática en localStorage
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    } catch (err) {
      console.error('Error guardando en localStorage:', err);
    }
  }, [data]);

  // Navegador SPA oficial
  const navigateTo = (routeId, options = {}) => {
    if (!roleConfig.routes.includes(routeId)) {
      triggerToast('Tu rol activo no tiene acceso a esa ruta', 'error');
      return;
    }
    setActiveRoute(routeId);
    if (window.location.hash !== `#/${routeId}`) {
      window.location.hash = `#/${routeId}`;
    }
    if (options.subTab && routeId === 'chat') {
      setTareasChatSubTab(options.subTab);
    }
    if (routeId !== 'chat') {
      setSelectedChatId(null);
    }
    setIsGlobalSearchOpen(false);
    setGlobalSearchQuery('');
  };

  // Notificación Toast
  const triggerToast = (message, type = 'success') => {
    setToast({ id: Date.now(), message, type });
    setTimeout(() => {
      setToast((prev) => (prev && prev.message === message ? null : prev));
    }, 3000);
  };

  // Cambio de Rol con ajuste automático de ruta SPA
  const handleRoleChange = (newRole) => {
    setActiveRole(newRole);
    const nextConfig = ROLES_CONFIG[newRole];
    if (!nextConfig.routes.includes(activeRoute)) {
      setActiveRoute('dashboard');
      window.location.hash = '#/dashboard';
    }
    setSelectedChatId(null);
    triggerToast(`Rol activo: ${nextConfig.label}`);
  };

  // Reiniciar todos los datos al estado 100% vacío
  const handleResetAllData = () => {
    if (!confirmReset) {
      setConfirmReset(true);
      setTimeout(() => setConfirmReset(false), 4000);
      return;
    }
    localStorage.removeItem(STORAGE_KEY);
    setData(EMPTY_STATE);
    setSelectedChatId(null);
    setDetailEvidenciaId(null);
    setConfirmReset(false);
    triggerToast('Todos los datos fueron reiniciados', 'info');
  };

  // Exportar Respaldo JSON
  const handleExportJSON = () => {
    try {
      const payload = {
        app: 'Orden Andinas SPA',
        empresa: 'Manufacturas Andinas S.A.',
        exportadoEn: new Date().toISOString(),
        data,
      };
      const blob = new Blob([JSON.stringify(payload, null, 2)], {
        type: 'application/json',
      });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `orden-andinas-respaldo-${
        new Date().toISOString().split('T')[0]
      }.json`;
      a.click();
      URL.revokeObjectURL(url);
      triggerToast('Respaldo JSON descargado');
    } catch (err) {
      triggerToast('Error al exportar respaldo', 'error');
    }
  };

  // Importar Respaldo JSON
  const handleImportJSON = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const parsed = JSON.parse(event.target.result);
        const importedData = parsed.data ? parsed.data : parsed;
        setData({
          usuarios: Array.isArray(importedData.usuarios)
            ? importedData.usuarios
            : [],
          insumos: Array.isArray(importedData.insumos)
            ? importedData.insumos
            : [],
          movimientosBodega: Array.isArray(importedData.movimientosBodega)
            ? importedData.movimientosBodega
            : [],
          maquinas: Array.isArray(importedData.maquinas)
            ? importedData.maquinas
            : [],
          evidencias: Array.isArray(importedData.evidencias)
            ? importedData.evidencias
            : [],
          bitacora: Array.isArray(importedData.bitacora)
            ? importedData.bitacora
            : [],
          tareas: Array.isArray(importedData.tareas) ? importedData.tareas : [],
          chats: Array.isArray(importedData.chats) ? importedData.chats : [],
        });
        triggerToast('Respaldo restaurado correctamente');
      } catch (err) {
        triggerToast('Archivo JSON inválido', 'error');
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  // Cerrar y limpiar modales
  const closeModals = () => {
    setActiveModal(null);
    setEditingItem(null);
    setUsuarioForm({
      nombre: '',
      rolCargo: 'Operador de Turno',
      areaTurno: 'Planta • Turno Mañana',
      activo: true,
    });
    setInsumoForm({
      nombre: '',
      sku: '',
      categoria: 'Mecánica',
      ubicacion: '',
      stock: 0,
      stockMinimo: 5,
    });
    setMaquinaForm({
      maquina: '',
      codigoActivo: '',
      tipo: 'Preventivo',
      fecha: '',
      tecnico: '',
      estado: 'Pendiente',
      descripcion: '',
    });
    setEvidenciaForm({
      maquina: '',
      responsable: '',
      fecha: new Date().toISOString().split('T')[0],
      imagenMode: 'file',
      imagen: '',
      observaciones: '',
      verificada: false,
    });
    setBitacoraForm({
      titulo: '',
      prioridad: 'Media',
      turno: 'Mañana',
      autor: '',
      detalle: '',
    });
    setTareaForm({
      titulo: '',
      descripcion: '',
      responsable: '',
      prioridad: 'Media',
      estado: 'Pendiente',
    });
    setChatForm({ tipo: 'individual', nombreCanal: '', selectedUserIds: [] });
  };

  // ==========================================
  // 1. CRUD GESTIÓN DE USUARIOS
  // ==========================================
  const openUsuarioModal = (item = null) => {
    setEditingItem(item);
    if (item) {
      setUsuarioForm({
        nombre: item.nombre,
        rolCargo: item.rolCargo,
        areaTurno: item.areaTurno,
        activo: item.activo,
      });
    }
    setActiveModal('usuario');
  };

  const handleSaveUsuario = (e) => {
    e.preventDefault();
    if (!usuarioForm.nombre.trim()) return;

    if (editingItem) {
      setData((prev) => ({
        ...prev,
        usuarios: prev.usuarios.map((u) =>
          u.id === editingItem.id ? { ...u, ...usuarioForm } : u
        ),
      }));
      triggerToast('Usuario actualizado correctamente');
    } else {
      const nuevoUsuario = {
        id: `USR-${Date.now()}`,
        ...usuarioForm,
      };
      setData((prev) => ({
        ...prev,
        usuarios: [nuevoUsuario, ...prev.usuarios],
      }));
      triggerToast('Integrante agregado al equipo');
    }
    closeModals();
  };

  const handleDeleteUsuario = (id) => {
    setData((prev) => ({
      ...prev,
      usuarios: prev.usuarios.filter((u) => u.id !== id),
    }));
    triggerToast('Usuario eliminado', 'info');
  };

  const handleToggleUsuarioEstado = (id) => {
    setData((prev) => ({
      ...prev,
      usuarios: prev.usuarios.map((u) =>
        u.id === id ? { ...u, activo: !u.activo } : u
      ),
    }));
    triggerToast('Estado del usuario actualizado');
  };

  // ==========================================
  // 2. CRUD BODEGA + HISTORIAL DE MOVIMIENTOS
  // ==========================================
  const openInsumoModal = (item = null) => {
    setEditingItem(item);
    if (item) {
      setInsumoForm({
        nombre: item.nombre,
        sku: item.sku,
        categoria: item.categoria,
        ubicacion: item.ubicacion,
        stock: item.stock,
        stockMinimo: item.stockMinimo,
      });
    }
    setActiveModal('insumo');
  };

  const handleSaveInsumo = (e) => {
    e.preventDefault();
    if (!insumoForm.nombre.trim()) return;

    const cleanInsumo = {
      ...insumoForm,
      sku:
        insumoForm.sku.trim() ||
        `SKU-${Math.floor(1000 + Math.random() * 9000)}`,
      ubicacion: insumoForm.ubicacion.trim() || 'Bodega General',
      stock: Math.max(0, Number(insumoForm.stock) || 0),
      stockMinimo: Math.max(0, Number(insumoForm.stockMinimo) || 0),
    };

    if (editingItem) {
      setData((prev) => ({
        ...prev,
        insumos: prev.insumos.map((ins) =>
          ins.id === editingItem.id ? { ...ins, ...cleanInsumo } : ins
        ),
      }));
      triggerToast('Insumo actualizado en bodega');
    } else {
      const newId = `INS-${Date.now()}`;
      const movInicial = {
        id: `MOV-${Date.now()}`,
        insumoId: newId,
        insumoNombre: cleanInsumo.nombre,
        sku: cleanInsumo.sku,
        tipo: 'Entrada',
        cantidad: cleanInsumo.stock,
        stockResultante: cleanInsumo.stock,
        responsable: roleConfig.label,
        fecha: new Date().toLocaleString([], {
          dateStyle: 'short',
          timeStyle: 'short',
        }),
      };
      setData((prev) => ({
        ...prev,
        insumos: [{ id: newId, ...cleanInsumo }, ...prev.insumos],
        movimientosBodega:
          cleanInsumo.stock > 0
            ? [movInicial, ...prev.movimientosBodega]
            : prev.movimientosBodega,
      }));
      triggerToast('Insumo registrado en bodega');
    }
    closeModals();
  };

  const handleStockMovement = (id, delta) => {
    setData((prev) => {
      const target = prev.insumos.find((i) => i.id === id);
      if (!target) return prev;
      const nextStock = Math.max(0, target.stock + delta);
      if (nextStock === target.stock) return prev;

      const mov = {
        id: `MOV-${Date.now()}`,
        insumoId: target.id,
        insumoNombre: target.nombre,
        sku: target.sku,
        tipo: delta > 0 ? 'Entrada' : 'Salida',
        cantidad: Math.abs(delta),
        stockResultante: nextStock,
        responsable: roleConfig.label,
        fecha: new Date().toLocaleString([], {
          dateStyle: 'short',
          timeStyle: 'short',
        }),
      };

      return {
        ...prev,
        insumos: prev.insumos.map((ins) =>
          ins.id === id ? { ...ins, stock: nextStock } : ins
        ),
        movimientosBodega: [mov, ...prev.movimientosBodega],
      };
    });
    triggerToast(delta > 0 ? '+1 Entrada registrada' : '-1 Salida registrada');
  };

  const handleDeleteInsumo = (id) => {
    setData((prev) => ({
      ...prev,
      insumos: prev.insumos.filter((ins) => ins.id !== id),
    }));
    triggerToast('Insumo eliminado de bodega', 'info');
  };

  // ==========================================
  // 3. CRUD MANTENIMIENTO
  // ==========================================
  const openMaquinaModal = (item = null) => {
    setEditingItem(item);
    if (item) {
      setMaquinaForm({
        maquina: item.maquina,
        codigoActivo: item.codigoActivo,
        tipo: item.tipo,
        fecha: item.fecha,
        tecnico: item.tecnico,
        estado: item.estado,
        descripcion: item.descripcion,
      });
    }
    setActiveModal('maquina');
  };

  const handleSaveMaquina = (e) => {
    e.preventDefault();
    if (!maquinaForm.maquina.trim()) return;

    const cleanMaq = {
      ...maquinaForm,
      codigoActivo:
        maquinaForm.codigoActivo.trim() ||
        `ACT-${Math.floor(100 + Math.random() * 900)}`,
      tecnico: maquinaForm.tecnico.trim() || 'Por asignar',
    };

    if (editingItem) {
      setData((prev) => ({
        ...prev,
        maquinas: prev.maquinas.map((m) =>
          m.id === editingItem.id ? { ...m, ...cleanMaq } : m
        ),
      }));
      triggerToast('Registro de mantenimiento actualizado');
    } else {
      setData((prev) => ({
        ...prev,
        maquinas: [{ id: `MNT-${Date.now()}`, ...cleanMaq }, ...prev.maquinas],
      }));
      triggerToast('Mantenimiento registrado');
    }
    closeModals();
  };

  const handleDeleteMaquina = (id) => {
    setData((prev) => ({
      ...prev,
      maquinas: prev.maquinas.filter((m) => m.id !== id),
    }));
    triggerToast('Registro de mantenimiento eliminado', 'info');
  };

  // ==========================================
  // 4. CRUD EVIDENCIAS FOTOGRÁFICAS
  // ==========================================
  const openEvidenciaModal = (item = null) => {
    setEditingItem(item);
    if (item) {
      setEvidenciaForm({
        maquina: item.maquina,
        responsable: item.responsable,
        fecha: item.fecha,
        imagenMode: item.imagen?.startsWith('data:') ? 'file' : 'url',
        imagen: item.imagen,
        observaciones: item.observaciones,
        verificada: item.verificada,
      });
    }
    setActiveModal('evidencia');
  };

  const handleEvidenciaFileChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onloadend = () => {
      setEvidenciaForm((prev) => ({ ...prev, imagen: reader.result }));
    };
    reader.readAsDataURL(file);
  };

  const handleSaveEvidencia = (e) => {
    e.preventDefault();
    if (!evidenciaForm.maquina.trim() || !evidenciaForm.imagen.trim()) {
      triggerToast('Ingresa el equipo y una fotografía o URL válida', 'error');
      return;
    }

    const cleanEv = {
      maquina: evidenciaForm.maquina.trim(),
      responsable: evidenciaForm.responsable.trim() || roleConfig.label,
      fecha: evidenciaForm.fecha || new Date().toISOString().split('T')[0],
      imagen: evidenciaForm.imagen.trim(),
      observaciones:
        evidenciaForm.observaciones.trim() || 'Sin observaciones adicionales.',
      verificada: Boolean(evidenciaForm.verificada),
    };

    if (editingItem) {
      setData((prev) => ({
        ...prev,
        evidencias: prev.evidencias.map((ev) =>
          ev.id === editingItem.id ? { ...ev, ...cleanEv } : ev
        ),
      }));
      triggerToast('Evidencia fotográfica actualizada');
    } else {
      setData((prev) => ({
        ...prev,
        evidencias: [
          { id: `EVI-${Date.now()}`, ...cleanEv },
          ...prev.evidencias,
        ],
      }));
      triggerToast('Evidencia fotográfica guardada');
    }
    closeModals();
  };

  const handleToggleVerifyEvidencia = (id) => {
    if (!perms.evidencias.verify) return;
    setData((prev) => ({
      ...prev,
      evidencias: prev.evidencias.map((ev) => {
        if (ev.id !== id) return ev;
        const nextState = !ev.verificada;
        triggerToast(
          nextState
            ? 'Evidencia aprobada y verificada'
            : 'Marcada como pendiente de revisión'
        );
        return { ...ev, verificada: nextState };
      }),
    }));
  };

  const handleDeleteEvidencia = (id) => {
    setData((prev) => ({
      ...prev,
      evidencias: prev.evidencias.filter((ev) => ev.id !== id),
    }));
    if (detailEvidenciaId === id) setDetailEvidenciaId(null);
    triggerToast('Evidencia eliminada', 'info');
  };

  // ==========================================
  // 5. CRUD BITÁCORA DIGITAL DE TRASPASO DE TURNO
  // ==========================================
  const openBitacoraModal = (item = null) => {
    setEditingItem(item);
    if (item) {
      setBitacoraForm({
        titulo: item.titulo,
        prioridad: item.prioridad,
        turno: item.turno,
        autor: item.autor,
        detalle: item.detalle,
      });
    }
    setActiveModal('bitacora');
  };

  const handleSaveBitacora = (e) => {
    e.preventDefault();
    if (!bitacoraForm.titulo.trim() || !bitacoraForm.detalle.trim()) return;

    const cleanBit = {
      titulo: bitacoraForm.titulo.trim(),
      prioridad: bitacoraForm.prioridad,
      turno: bitacoraForm.turno,
      autor: bitacoraForm.autor.trim() || roleConfig.label,
      detalle: bitacoraForm.detalle.trim(),
      hora: new Date().toLocaleTimeString([], {
        hour: '2-digit',
        minute: '2-digit',
      }),
      fecha: new Date().toLocaleDateString(),
    };

    if (editingItem) {
      setData((prev) => ({
        ...prev,
        bitacora: prev.bitacora.map((b) =>
          b.id === editingItem.id
            ? { ...b, ...cleanBit, fecha: b.fecha, hora: b.hora }
            : b
        ),
      }));
      triggerToast('Nota de bitácora actualizada');
    } else {
      setData((prev) => ({
        ...prev,
        bitacora: [{ id: `BIT-${Date.now()}`, ...cleanBit }, ...prev.bitacora],
      }));
      triggerToast('Novedad registrada en bitácora');
    }
    closeModals();
  };

  const handleDeleteBitacora = (id) => {
    setData((prev) => ({
      ...prev,
      bitacora: prev.bitacora.filter((b) => b.id !== id),
    }));
    triggerToast('Registro de bitácora eliminado', 'info');
  };

  // ==========================================
  // 6A. CRUD TAREAS
  // ==========================================
  const openTareaModal = (item = null) => {
    setEditingItem(item);
    if (item) {
      setTareaForm({
        titulo: item.titulo,
        descripcion: item.descripcion || '',
        responsable: item.responsable,
        prioridad: item.prioridad,
        estado: item.estado,
      });
    }
    setActiveModal('tarea');
  };

  const handleSaveTarea = (e) => {
    e.preventDefault();
    if (!tareaForm.titulo.trim()) return;

    const cleanTarea = {
      titulo: tareaForm.titulo.trim(),
      descripcion: tareaForm.descripcion.trim(),
      responsable: tareaForm.responsable.trim() || 'Sin asignar',
      prioridad: tareaForm.prioridad,
      estado: tareaForm.estado,
    };

    if (editingItem) {
      setData((prev) => ({
        ...prev,
        tareas: prev.tareas.map((t) =>
          t.id === editingItem.id ? { ...t, ...cleanTarea } : t
        ),
      }));
      triggerToast('Tarea actualizada');
    } else {
      setData((prev) => ({
        ...prev,
        tareas: [{ id: `TAR-${Date.now()}`, ...cleanTarea }, ...prev.tareas],
      }));
      triggerToast('Tarea creada y asignada');
    }
    closeModals();
  };

  const handleChangeTareaEstado = (id, nuevoEstado) => {
    setData((prev) => ({
      ...prev,
      tareas: prev.tareas.map((t) =>
        t.id === id ? { ...t, estado: nuevoEstado } : t
      ),
    }));
    triggerToast(`Estado: ${nuevoEstado}`);
  };

  const handleDeleteTarea = (id) => {
    setData((prev) => ({
      ...prev,
      tareas: prev.tareas.filter((t) => t.id !== id),
    }));
    triggerToast('Tarea eliminada', 'info');
  };

  // ==========================================
  // 6B. CRUD CHAT INTERNO
  // ==========================================
  const toggleChatUserSelection = (userId) => {
    setChatForm((prev) => {
      const exists = prev.selectedUserIds.includes(userId);
      if (prev.tipo === 'individual') {
        return { ...prev, selectedUserIds: exists ? [] : [userId] };
      }
      return {
        ...prev,
        selectedUserIds: exists
          ? prev.selectedUserIds.filter((id) => id !== userId)
          : [...prev.selectedUserIds, userId],
      };
    });
  };

  const handleCreateChat = (e) => {
    e.preventDefault();
    const selectedUsers = data.usuarios.filter((u) =>
      chatForm.selectedUserIds.includes(u.id)
    );
    let finalTitle = chatForm.nombreCanal.trim();

    if (!finalTitle && selectedUsers.length > 0) {
      finalTitle = selectedUsers.map((u) => u.nombre).join(', ');
    }

    if (!finalTitle) {
      triggerToast('Ingresa un nombre o selecciona integrantes', 'error');
      return;
    }

    const nuevoChat = {
      id: `CHT-${Date.now()}`,
      titulo: finalTitle,
      tipo: chatForm.tipo,
      participantes: selectedUsers.map((u) => u.nombre),
      mensajes: [],
    };

    setData((prev) => ({
      ...prev,
      chats: [nuevoChat, ...prev.chats],
    }));
    setSelectedChatId(nuevoChat.id);
    closeModals();
    triggerToast('Conversación iniciada');
  };

  const handleDeleteChat = (chatId) => {
    setData((prev) => ({
      ...prev,
      chats: prev.chats.filter((c) => c.id !== chatId),
    }));
    if (selectedChatId === chatId) setSelectedChatId(null);
    triggerToast('Conversación eliminada', 'info');
  };

  const handleSendMessage = (e) => {
    e.preventDefault();
    if (!messageInput.trim() || !selectedChatId) return;

    const senderName = messageSender.trim() || roleConfig.label;
    const newMsg = {
      id: `MSG-${Date.now()}`,
      autor: senderName,
      rol: roleConfig.shortLabel,
      texto: messageInput.trim(),
      hora: new Date().toLocaleTimeString([], {
        hour: '2-digit',
        minute: '2-digit',
      }),
      editado: false,
    };

    setData((prev) => ({
      ...prev,
      chats: prev.chats.map((c) =>
        c.id === selectedChatId
          ? { ...c, mensajes: [...c.mensajes, newMsg] }
          : c
      ),
    }));
    setMessageInput('');
  };

  const handleStartEditMessage = (msg) => {
    setEditingMsgId(msg.id);
    setEditingMsgText(msg.texto);
  };

  const handleSaveEditMessage = (msgId) => {
    if (!editingMsgText.trim() || !selectedChatId) return;
    setData((prev) => ({
      ...prev,
      chats: prev.chats.map((c) =>
        c.id === selectedChatId
          ? {
              ...c,
              mensajes: c.mensajes.map((m) =>
                m.id === msgId
                  ? { ...m, texto: editingMsgText.trim(), editado: true }
                  : m
              ),
            }
          : c
      ),
    }));
    setEditingMsgId(null);
    setEditingMsgText('');
    triggerToast('Mensaje editado');
  };

  const handleDeleteMessage = (msgId) => {
    if (!selectedChatId) return;
    setData((prev) => ({
      ...prev,
      chats: prev.chats.map((c) =>
        c.id === selectedChatId
          ? { ...c, mensajes: c.mensajes.filter((m) => m.id !== msgId) }
          : c
      ),
    }));
    triggerToast('Mensaje eliminado', 'info');
  };

  // ==========================================
  // SELECTORES Y DATOS FILTRADOS
  // ==========================================
  const filteredInsumos = useMemo(() => {
    return data.insumos.filter((item) => {
      const matchesSearch =
        item.nombre.toLowerCase().includes(bodegaSearch.toLowerCase()) ||
        item.sku.toLowerCase().includes(bodegaSearch.toLowerCase()) ||
        item.categoria.toLowerCase().includes(bodegaSearch.toLowerCase());
      if (!matchesSearch) return false;
      if (bodegaFilter === 'sin_stock') return item.stock === 0;
      if (bodegaFilter === 'critico') return item.stock <= item.stockMinimo;
      return true;
    });
  }, [data.insumos, bodegaSearch, bodegaFilter]);

  const criticalInsumos = useMemo(
    () => data.insumos.filter((i) => i.stock <= i.stockMinimo),
    [data.insumos]
  );

  const filteredMaquinas = useMemo(() => {
    if (mantFilter === 'todos') return data.maquinas;
    return data.maquinas.filter((m) => m.estado === mantFilter);
  }, [data.maquinas, mantFilter]);

  const filteredBitacora = useMemo(() => {
    return data.bitacora.filter((b) => {
      const passPrio =
        bitacoraPrioFilter === 'Todas' || b.prioridad === bitacoraPrioFilter;
      const passTurno =
        bitacoraTurnoFilter === 'Todos' || b.turno === bitacoraTurnoFilter;
      return passPrio && passTurno;
    });
  }, [data.bitacora, bitacoraPrioFilter, bitacoraTurnoFilter]);

  const activeChat = useMemo(
    () => data.chats.find((c) => c.id === selectedChatId) || null,
    [data.chats, selectedChatId]
  );

  const detailEvidencia = useMemo(
    () => data.evidencias.find((ev) => ev.id === detailEvidenciaId) || null,
    [data.evidencias, detailEvidenciaId]
  );

  const visibleRoutes = useMemo(
    () => SPA_ROUTES.filter((r) => roleConfig.routes.includes(r.id)),
    [roleConfig]
  );

  const currentRouteMeta = useMemo(
    () => SPA_ROUTES.find((r) => r.id === activeRoute) || SPA_ROUTES[0],
    [activeRoute]
  );

  // Resultados de Búsqueda Global SPA
  const globalSearchResults = useMemo(() => {
    const q = globalSearchQuery.trim().toLowerCase();
    if (!q) return [];
    const results = [];

    if (roleConfig.routes.includes('bodega')) {
      data.insumos.forEach((ins) => {
        if (
          ins.nombre.toLowerCase().includes(q) ||
          ins.sku.toLowerCase().includes(q)
        ) {
          results.push({
            id: ins.id,
            modulo: 'Bodega',
            titulo: ins.nombre,
            subtitulo: `${ins.sku} • Stock: ${ins.stock} unid.`,
            routeId: 'bodega',
          });
        }
      });
    }

    if (roleConfig.routes.includes('mantenimiento')) {
      data.maquinas.forEach((m) => {
        if (
          m.maquina.toLowerCase().includes(q) ||
          m.codigoActivo.toLowerCase().includes(q)
        ) {
          results.push({
            id: m.id,
            modulo: 'Mantenimiento',
            titulo: m.maquina,
            subtitulo: `${m.codigoActivo} • ${m.estado}`,
            routeId: 'mantenimiento',
          });
        }
      });
    }

    if (roleConfig.routes.includes('bitacora')) {
      data.bitacora.forEach((b) => {
        if (
          b.titulo.toLowerCase().includes(q) ||
          b.detalle.toLowerCase().includes(q)
        ) {
          results.push({
            id: b.id,
            modulo: 'Bitácora',
            titulo: b.titulo,
            subtitulo: `Turno ${b.turno} • Prioridad ${b.prioridad}`,
            routeId: 'bitacora',
          });
        }
      });
    }

    data.tareas.forEach((t) => {
      if (
        t.titulo.toLowerCase().includes(q) ||
        t.responsable.toLowerCase().includes(q)
      ) {
        results.push({
          id: t.id,
          modulo: 'Tareas',
          titulo: t.titulo,
          subtitulo: `${t.responsable} • ${t.estado}`,
          routeId: 'chat',
          subTab: 'tareas',
        });
      }
    });

    if (roleConfig.routes.includes('usuarios')) {
      data.usuarios.forEach((u) => {
        if (
          u.nombre.toLowerCase().includes(q) ||
          u.rolCargo.toLowerCase().includes(q)
        ) {
          results.push({
            id: u.id,
            modulo: 'Usuarios',
            titulo: u.nombre,
            subtitulo: u.rolCargo,
            routeId: 'usuarios',
          });
        }
      });
    }

    return results;
  }, [globalSearchQuery, data, roleConfig]);

  const getPriorityBadge = (prio) => {
    switch (prio) {
      case 'Urgente':
        return 'bg-red-500/20 text-red-400 border border-red-500/40';
      case 'Alta':
        return 'bg-amber-500/20 text-amber-300 border border-amber-500/40';
      case 'Media':
        return 'bg-sky-500/20 text-sky-300 border border-sky-500/40';
      default:
        return 'bg-slate-500/20 text-slate-300 border border-slate-500/30';
    }
  };

  return (
    <div className="min-h-screen w-full bg-[#0f111a] text-slate-100 flex flex-col lg:flex-row font-sans selection:bg-[#8c9cf5] selection:text-[#0f111a] overflow-x-hidden">
      {/* Notificación Toast en tiempo real */}
      {toast && (
        <div
          className={`fixed top-4 left-1/2 -translate-x-1/2 z-50 px-4 py-2.5 rounded-2xl text-xs font-bold flex items-center gap-2 border backdrop-blur-md transition-all duration-300 ${
            toast.type === 'error'
              ? 'bg-red-500/90 text-white border-red-400 shadow-[0_0_25px_rgba(239,68,68,0.4)]'
              : toast.type === 'info'
              ? 'bg-[#202436]/95 text-[#a4b2f6] border-[#8c9cf5]/40 shadow-[0_0_20px_rgba(140,156,245,0.25)]'
              : 'bg-[#8c9cf5] text-[#0f111a] border-[#a4b2f6] shadow-[0_0_25px_rgba(140,156,245,0.45)]'
          }`}
        >
          {toast.type === 'error' ? (
            <AlertCircle className="w-4 h-4 shrink-0" />
          ) : (
            <CheckCircle2 className="w-4 h-4 shrink-0" />
          )}
          <span>{toast.message}</span>
        </div>
      )}

      {/* Input oculto para importar respaldo JSON */}
      <input
        ref={importFileInputRef}
        type="file"
        accept="application/json"
        onChange={handleImportJSON}
        className="hidden"
      />

      {/* Barra Lateral Fija SPA (Pantallas de escritorio lg y superiores) */}
      <aside className="hidden lg:flex w-72 bg-[#121520] border-r border-[#2d334d] flex-col justify-between p-5 shrink-0 sticky top-0 h-screen">
        <div className="space-y-5 overflow-y-auto pr-1">
          {/* Logo Empresa */}
          <div className="flex items-center gap-3 px-2 pt-1">
            <div className="w-10 h-10 rounded-2xl bg-gradient-to-br from-[#8c9cf5] to-[#a4b2f6] flex items-center justify-center text-[#0f111a] font-black text-sm shadow-[0_0_20px_rgba(140,156,245,0.35)]">
              OA
            </div>
            <div>
              <h1 className="text-sm font-extrabold text-white tracking-tight">
                Orden Andinas
              </h1>
              <p className="text-[10px] text-slate-400">
                Manufacturas Andinas S.A.
              </p>
            </div>
          </div>

          {/* Tarjeta de Rol Activo en Sidebar */}
          <div className="bg-[#161926] p-3 rounded-2xl border border-[#2d334d] space-y-1.5">
            <div className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-slate-400">
              <Shield className="w-3.5 h-3.5 text-[#8c9cf5]" />
              <span>Perfil Activo</span>
            </div>
            <p className="text-xs font-extrabold text-white">
              {roleConfig.label}
            </p>
            <span
              className={`inline-block px-2 py-0.5 rounded-lg text-[10px] font-bold border ${roleConfig.badgeStyle}`}
            >
              {roleConfig.shortLabel}
            </span>
          </div>

          {/* Botón Búsqueda Global Rápida */}
          <button
            onClick={() => setIsGlobalSearchOpen(true)}
            className="w-full px-3 py-2.5 rounded-2xl bg-[#202436] hover:bg-[#272c42] border border-[#2d334d] text-xs text-slate-400 flex items-center justify-between transition"
          >
            <span className="flex items-center gap-2">
              <Search className="w-3.5 h-3.5 text-[#8c9cf5]" />
              <span>Búsqueda rápida...</span>
            </span>
            <kbd className="px-1.5 py-0.5 text-[9px] font-mono bg-[#161926] text-[#a4b2f6] rounded border border-[#2d334d]">
              Ctrl K
            </kbd>
          </button>

          {/* Navegación SPA */}
          <nav className="space-y-1">
            <span className="px-3 text-[10px] font-bold uppercase tracking-wider text-slate-500">
              Módulos SPA
            </span>
            {visibleRoutes.map((route) => {
              const Icon = route.icon;
              const isActive = activeRoute === route.id;
              return (
                <button
                  key={route.id}
                  onClick={() => navigateTo(route.id)}
                  className={`w-full flex items-center justify-between px-3 py-2.5 rounded-2xl text-xs font-bold transition ${
                    isActive
                      ? 'bg-[#8c9cf5] text-[#0f111a] shadow-[0_0_20px_rgba(140,156,245,0.35)]'
                      : 'text-slate-300 hover:bg-[#202436] hover:text-white'
                  }`}
                >
                  <span className="flex items-center gap-2.5">
                    <Icon className="w-4 h-4" />
                    <span>{route.label}</span>
                  </span>
                  {route.id === 'bodega' && criticalInsumos.length > 0 && (
                    <span
                      className={`px-1.5 py-0.5 rounded-full text-[10px] font-black ${
                        isActive
                          ? 'bg-[#0f111a] text-white'
                          : 'bg-red-500/20 text-red-400'
                      }`}
                    >
                      {criticalInsumos.length}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>
        </div>

        {/* Respaldo JSON y Estado SPA */}
        <div className="space-y-2 pt-4 border-t border-[#2d334d]">
          <div className="grid grid-cols-2 gap-1.5">
            <button
              onClick={handleExportJSON}
              className="px-2.5 py-2 rounded-xl bg-[#202436] hover:bg-[#282d44] text-slate-300 border border-[#2d334d] text-[10px] font-bold flex items-center justify-center gap-1 transition"
              title="Exportar respaldo JSON"
            >
              <Download className="w-3 h-3 text-[#8c9cf5]" />
              <span>Exportar</span>
            </button>
            <button
              onClick={() => importFileInputRef.current?.click()}
              className="px-2.5 py-2 rounded-xl bg-[#202436] hover:bg-[#282d44] text-slate-300 border border-[#2d334d] text-[10px] font-bold flex items-center justify-center gap-1 transition"
              title="Importar respaldo JSON"
            >
              <FileUp className="w-3 h-3 text-[#8c9cf5]" />
              <span>Importar</span>
            </button>
          </div>
          <p className="text-[10px] text-center text-slate-500 font-mono">
            Ruta: {currentRouteMeta.path}
          </p>
        </div>
      </aside>

      {/* COLUMNA PRINCIPAL FLUÍDA (100% Viewport Nativo) */}
      <div className="flex-1 flex flex-col min-w-0 min-h-screen bg-[#161926]">
        {/* ENCABEZADO SUPERIOR DINÁMICO */}
        <header className="sticky top-0 px-4 sm:px-6 pt-3.5 pb-3.5 bg-[#161926]/95 backdrop-blur-md border-b border-[#2d334d] z-20 space-y-2.5">
          <div className="max-w-7xl mx-auto w-full space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              {/* Breadcrumb / Título Dinámico SPA */}
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="flex lg:hidden w-9 h-9 rounded-2xl bg-gradient-to-br from-[#8c9cf5] to-[#a4b2f6] items-center justify-center text-[#0f111a] font-black text-sm shrink-0 shadow-[0_0_18px_rgba(140,156,245,0.3)]">
                  OA
                </div>
                <div className="min-w-0">
                  <div className="flex items-center gap-1 text-[10px] text-slate-400 font-medium">
                    <span>Orden Andinas</span>
                    <ChevronRight className="w-3 h-3 text-slate-600" />
                    <span className="text-[#a4b2f6] font-bold truncate">
                      {currentRouteMeta.label}
                    </span>
                  </div>
                  <h2 className="text-sm sm:text-base font-extrabold text-white tracking-tight truncate">
                    {currentRouteMeta.label}
                  </h2>
                </div>
              </div>

              {/* Controles de Búsqueda, Respaldo y Reinicio */}
              <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
                <button
                  onClick={() => setIsGlobalSearchOpen(true)}
                  className="p-2 sm:px-3 sm:py-2 rounded-xl bg-[#202436] hover:bg-[#282d44] text-[#a4b2f6] border border-[#2d334d] text-[11px] font-bold flex items-center gap-1.5 transition"
                  title="Búsqueda Global (Ctrl+K)"
                >
                  <Search className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">Buscar</span>
                </button>

                <button
                  onClick={handleExportJSON}
                  className="flex lg:hidden p-2 rounded-xl bg-[#202436] hover:bg-[#282d44] text-slate-300 border border-[#2d334d] transition"
                  title="Exportar respaldo JSON"
                >
                  <Download className="w-3.5 h-3.5" />
                </button>
                <button
                  onClick={() => importFileInputRef.current?.click()}
                  className="flex lg:hidden p-2 rounded-xl bg-[#202436] hover:bg-[#282d44] text-slate-300 border border-[#2d334d] transition"
                  title="Importar respaldo JSON"
                >
                  <FileUp className="w-3.5 h-3.5" />
                </button>

                <button
                  onClick={handleResetAllData}
                  className={`px-2.5 sm:px-3 py-2 rounded-xl text-[10px] sm:text-[11px] font-bold border transition flex items-center gap-1.5 ${
                    confirmReset
                      ? 'bg-red-500/20 text-red-300 border-red-500/50 animate-pulse'
                      : 'bg-[#202436] text-slate-400 border-[#2d334d] hover:text-slate-200'
                  }`}
                  title="Reiniciar todos los datos a vacío"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>{confirmReset ? '¿Confirmar?' : 'Reiniciar'}</span>
                </button>
              </div>
            </div>

            {/* Selector Dinámico de Rol (RBAC) */}
            <div className="bg-[#202436] p-2.5 rounded-2xl border border-[#2d334d] flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Shield className="w-3.5 h-3.5 text-[#8c9cf5] shrink-0" />
                <span className="text-[11px] font-bold text-slate-300">
                  Rol Activo:
                </span>
                <select
                  value={activeRole}
                  onChange={(e) => handleRoleChange(e.target.value)}
                  className="bg-[#161926] text-white text-xs font-bold px-2.5 py-1.5 rounded-xl border border-[#2d334d] focus:outline-none focus:border-[#8c9cf5] cursor-pointer"
                >
                  <option value="Supervisor">Supervisor / Jefatura</option>
                  <option value="Mantenimiento">
                    Encargado de Mantenimiento
                  </option>
                  <option value="Bodega">Encargado de Bodega</option>
                  <option value="Operador">Operador de Turno</option>
                </select>
              </div>

              <span
                className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[10px] font-bold border self-start sm:self-auto ${roleConfig.badgeStyle}`}
              >
                {roleConfig.badgeText}
              </span>
            </div>
          </div>
        </header>

        {/* ÁREA DE VISTAS SPA */}
        <main className="flex-1 w-full max-w-7xl mx-auto px-4 sm:px-6 pt-5 pb-24 lg:pb-8 space-y-5">
          {/* =========================================================
              VISTA SPA 1: DASHBOARD OPERATIVO (#/dashboard)
             ========================================================= */}
          {activeRoute === 'dashboard' && (
            <section className="space-y-4">
              {/* Banner Hero SPA */}
              <div className="bg-gradient-to-br from-[#8c9cf5] to-[#a4b2f6] p-5 sm:p-6 rounded-3xl text-[#0f111a] shadow-[0_0_25px_rgba(140,156,245,0.25)] relative overflow-hidden">
                <LayoutDashboard className="w-28 h-28 absolute -right-4 -bottom-4 opacity-15 pointer-events-none" />
                <div className="relative z-10 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <span className="text-[10px] font-black uppercase tracking-wider opacity-75">
                      Centro de Control en Tiempo Real • {currentRouteMeta.path}
                    </span>
                    <h3 className="text-lg sm:text-xl font-black mt-0.5">
                      Resumen Operativo de Planta
                    </h3>
                    <p className="text-xs font-semibold opacity-85 mt-0.5">
                      Manufacturas Andinas S.A. • Monitoreo integral de activos
                      e insumos
                    </p>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {roleConfig.routes.includes('bodega') && (
                      <button
                        onClick={() => navigateTo('bodega')}
                        className="px-3.5 py-2 rounded-xl bg-[#0f111a] text-white text-[11px] font-extrabold hover:bg-slate-900 transition"
                      >
                        Ir a Bodega
                      </button>
                    )}
                    {roleConfig.routes.includes('mantenimiento') && (
                      <button
                        onClick={() => navigateTo('mantenimiento')}
                        className="px-3.5 py-2 rounded-xl bg-[#0f111a]/15 text-[#0f111a] text-[11px] font-extrabold hover:bg-[#0f111a]/25 transition"
                      >
                        Ver Equipos
                      </button>
                    )}
                  </div>
                </div>
              </div>

              {/* Tarjetas KPI Clicables con Navegación SPA */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                <button
                  onClick={() =>
                    roleConfig.routes.includes('bodega')
                      ? navigateTo('bodega')
                      : null
                  }
                  className="bg-[#202436] p-4 rounded-3xl border border-[#2d334d] hover:border-[#8c9cf5]/50 text-left transition space-y-2"
                >
                  <div className="flex items-center justify-between">
                    <div className="w-9 h-9 rounded-2xl bg-[#8c9cf5]/15 text-[#8c9cf5] flex items-center justify-center">
                      <Package className="w-4 h-4" />
                    </div>
                    {criticalInsumos.length > 0 && (
                      <span className="px-2 py-0.5 rounded-full bg-red-500/20 text-red-400 text-[10px] font-extrabold">
                        {criticalInsumos.length} críticos
                      </span>
                    )}
                  </div>
                  <div>
                    <p className="text-2xl font-black text-white">
                      {data.insumos.length}
                    </p>
                    <p className="text-[11px] font-semibold text-slate-400">
                      Insumos en Bodega
                    </p>
                  </div>
                </button>

                <button
                  onClick={() =>
                    roleConfig.routes.includes('mantenimiento')
                      ? navigateTo('mantenimiento')
                      : null
                  }
                  className="bg-[#202436] p-4 rounded-3xl border border-[#2d334d] hover:border-[#8c9cf5]/50 text-left transition space-y-2"
                >
                  <div className="flex items-center justify-between">
                    <div className="w-9 h-9 rounded-2xl bg-emerald-500/15 text-emerald-400 flex items-center justify-center">
                      <Wrench className="w-4 h-4" />
                    </div>
                    <span className="text-[10px] font-bold text-slate-400">
                      {
                        data.maquinas.filter((m) => m.estado !== 'Completado')
                          .length
                      }{' '}
                      activos
                    </span>
                  </div>
                  <div>
                    <p className="text-2xl font-black text-white">
                      {data.maquinas.length}
                    </p>
                    <p className="text-[11px] font-semibold text-slate-400">
                      Mantenciones
                    </p>
                  </div>
                </button>

                <button
                  onClick={() =>
                    roleConfig.routes.includes('evidencias')
                      ? navigateTo('evidencias')
                      : null
                  }
                  className="bg-[#202436] p-4 rounded-3xl border border-[#2d334d] hover:border-[#8c9cf5]/50 text-left transition space-y-2"
                >
                  <div className="flex items-center justify-between">
                    <div className="w-9 h-9 rounded-2xl bg-amber-500/15 text-amber-400 flex items-center justify-center">
                      <Camera className="w-4 h-4" />
                    </div>
                    <span className="text-[10px] font-bold text-emerald-400">
                      {data.evidencias.filter((e) => e.verificada).length}{' '}
                      aprobadas
                    </span>
                  </div>
                  <div>
                    <p className="text-2xl font-black text-white">
                      {data.evidencias.length}
                    </p>
                    <p className="text-[11px] font-semibold text-slate-400">
                      Evidencias Visuales
                    </p>
                  </div>
                </button>

                <button
                  onClick={() => navigateTo('chat', { subTab: 'tareas' })}
                  className="bg-[#202436] p-4 rounded-3xl border border-[#2d334d] hover:border-[#8c9cf5]/50 text-left transition space-y-2"
                >
                  <div className="flex items-center justify-between">
                    <div className="w-9 h-9 rounded-2xl bg-sky-500/15 text-sky-400 flex items-center justify-center">
                      <CheckSquare className="w-4 h-4" />
                    </div>
                    <span className="text-[10px] font-bold text-slate-400">
                      {
                        data.tareas.filter((t) => t.estado === 'Completada')
                          .length
                      }
                      /{data.tareas.length}
                    </span>
                  </div>
                  <div>
                    <p className="text-2xl font-black text-white">
                      {data.tareas.length}
                    </p>
                    <p className="text-[11px] font-semibold text-slate-400">
                      Tareas Operativas
                    </p>
                  </div>
                </button>
              </div>

              {/* Accesos Directos Rápidos SPA */}
              <div className="bg-[#202436] p-4 rounded-3xl border border-[#2d334d] space-y-3">
                <h4 className="text-xs font-extrabold text-white">
                  Acciones Rápidas de Operación
                </h4>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                  {perms.bodega.create && (
                    <button
                      onClick={() => {
                        navigateTo('bodega');
                        openInsumoModal();
                      }}
                      className="p-3 rounded-2xl bg-[#161926] hover:bg-[#1c2032] border border-[#2d334d] text-left space-y-1 transition"
                    >
                      <Plus className="w-4 h-4 text-[#8c9cf5]" />
                      <p className="text-xs font-bold text-white">
                        Nuevo Insumo
                      </p>
                      <p className="text-[10px] text-slate-400">
                        Agregar a bodega
                      </p>
                    </button>
                  )}
                  {perms.mantenimiento.create && (
                    <button
                      onClick={() => {
                        navigateTo('mantenimiento');
                        openMaquinaModal();
                      }}
                      className="p-3 rounded-2xl bg-[#161926] hover:bg-[#1c2032] border border-[#2d334d] text-left space-y-1 transition"
                    >
                      <Wrench className="w-4 h-4 text-emerald-400" />
                      <p className="text-xs font-bold text-white">Mantención</p>
                      <p className="text-[10px] text-slate-400">
                        Programar equipo
                      </p>
                    </button>
                  )}
                  {perms.evidencias.create && (
                    <button
                      onClick={() => {
                        navigateTo('evidencias');
                        openEvidenciaModal();
                      }}
                      className="p-3 rounded-2xl bg-[#161926] hover:bg-[#1c2032] border border-[#2d334d] text-left space-y-1 transition"
                    >
                      <Camera className="w-4 h-4 text-amber-400" />
                      <p className="text-xs font-bold text-white">Subir Foto</p>
                      <p className="text-[10px] text-slate-400">
                        Evidencia de trabajo
                      </p>
                    </button>
                  )}
                  {perms.bitacora.create && (
                    <button
                      onClick={() => {
                        navigateTo('bitacora');
                        openBitacoraModal();
                      }}
                      className="p-3 rounded-2xl bg-[#161926] hover:bg-[#1c2032] border border-[#2d334d] text-left space-y-1 transition"
                    >
                      <BookOpen className="w-4 h-4 text-sky-400" />
                      <p className="text-xs font-bold text-white">Nota Turno</p>
                      <p className="text-[10px] text-slate-400">
                        Registrar bitácora
                      </p>
                    </button>
                  )}
                </div>
              </div>

              {/* Actividad Reciente o Estado Limpio */}
              {data.insumos.length === 0 &&
              data.maquinas.length === 0 &&
              data.bitacora.length === 0 &&
              data.tareas.length === 0 ? (
                <div className="bg-[#202436] rounded-3xl border border-[#2d334d] p-7 text-center space-y-2">
                  <p className="text-sm font-extrabold text-white">
                    Sistema Orden Andinas listo para operar
                  </p>
                  <p className="text-xs text-slate-400 max-w-md mx-auto">
                    Todos los módulos comienzan limpios. Utiliza los accesos
                    rápidos superiores o la barra de navegación para comenzar a
                    registrar información de planta.
                  </p>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {/* Últimas notas de bitácora */}
                  <div className="bg-[#202436] p-4 rounded-3xl border border-[#2d334d] space-y-2.5">
                    <div className="flex items-center justify-between">
                      <h4 className="text-xs font-extrabold text-white">
                        Últimas Notas de Turno
                      </h4>
                      <button
                        onClick={() => navigateTo('bitacora')}
                        className="text-[10px] font-bold text-[#a4b2f6] hover:underline"
                      >
                        Ver todas
                      </button>
                    </div>
                    {data.bitacora.length === 0 ? (
                      <p className="text-[11px] text-slate-400">
                        Sin novedades registradas.
                      </p>
                    ) : (
                      data.bitacora.slice(0, 3).map((b) => (
                        <div
                          key={b.id}
                          className="bg-[#161926] p-2.5 rounded-2xl border border-[#2d334d] flex items-center justify-between gap-2"
                        >
                          <div className="min-w-0">
                            <p className="text-xs font-bold text-white truncate">
                              {b.titulo}
                            </p>
                            <p className="text-[10px] text-slate-400">
                              Turno {b.turno} • {b.autor}
                            </p>
                          </div>
                          <span
                            className={`px-2 py-0.5 rounded-full text-[9px] font-extrabold shrink-0 ${getPriorityBadge(
                              b.prioridad
                            )}`}
                          >
                            {b.prioridad}
                          </span>
                        </div>
                      ))
                    )}
                  </div>

                  {/* Alertas de Stock Crítico */}
                  <div className="bg-[#202436] p-4 rounded-3xl border border-[#2d334d] space-y-2.5">
                    <div className="flex items-center justify-between">
                      <h4 className="text-xs font-extrabold text-white">
                        Alertas de Stock en Bodega
                      </h4>
                      {roleConfig.routes.includes('bodega') && (
                        <button
                          onClick={() => navigateTo('bodega')}
                          className="text-[10px] font-bold text-[#a4b2f6] hover:underline"
                        >
                          Gestionar
                        </button>
                      )}
                    </div>
                    {criticalInsumos.length === 0 ? (
                      <p className="text-[11px] text-slate-400">
                        Sin alertas críticas de inventario.
                      </p>
                    ) : (
                      criticalInsumos.slice(0, 3).map((ins) => (
                        <div
                          key={ins.id}
                          className="bg-[#161926] p-2.5 rounded-2xl border border-red-500/30 flex items-center justify-between gap-2"
                        >
                          <div className="min-w-0">
                            <p className="text-xs font-bold text-white truncate">
                              {ins.nombre}
                            </p>
                            <p className="text-[10px] text-slate-400">
                              {ins.ubicacion}
                            </p>
                          </div>
                          <span className="px-2 py-0.5 rounded-full bg-red-500/20 text-red-400 text-[10px] font-extrabold shrink-0">
                            {ins.stock} / {ins.stockMinimo}
                          </span>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              )}
            </section>
          )}

          {/* =========================================================
              VISTA SPA 2: BODEGA E HISTORIAL (#/bodega)
             ========================================================= */}
          {activeRoute === 'bodega' && roleConfig.routes.includes('bodega') && (
            <section className="space-y-4">
              {/* Hero Bodega */}
              <div className="bg-gradient-to-br from-[#8c9cf5] to-[#a4b2f6] p-5 rounded-3xl text-[#0f111a] shadow-[0_0_25px_rgba(140,156,245,0.25)] relative overflow-hidden">
                <Package className="w-28 h-28 absolute -right-4 -bottom-4 opacity-15 pointer-events-none" />
                <div className="relative z-10 flex items-start justify-between gap-3">
                  <div>
                    <span className="text-[10px] font-black uppercase tracking-wider opacity-75">
                      Control de Stock en Tiempo Real
                    </span>
                    <h3 className="text-lg font-black mt-0.5">
                      Bodega de Repuestos
                    </h3>
                    <div className="flex flex-wrap items-center gap-2 mt-3">
                      <span className="px-3 py-1 rounded-xl bg-[#0f111a]/15 font-extrabold text-[11px]">
                        {data.insumos.length} Ítems
                      </span>
                      {criticalInsumos.length > 0 && (
                        <span className="px-3 py-1 rounded-xl bg-red-600 text-white font-extrabold text-[11px] flex items-center gap-1 shadow">
                          <AlertTriangle className="w-3.5 h-3.5" />
                          {criticalInsumos.length} Alerta Stock
                        </span>
                      )}
                    </div>
                  </div>

                  {perms.bodega.create && (
                    <button
                      onClick={() => openInsumoModal()}
                      className="px-3.5 py-2.5 rounded-2xl bg-[#0f111a] hover:bg-slate-900 text-white font-extrabold text-xs flex items-center gap-1.5 shadow-lg transition shrink-0"
                    >
                      <Plus className="w-4 h-4 text-[#8c9cf5]" />
                      <span>Nuevo Insumo</span>
                    </button>
                  )}
                </div>
              </div>

              {/* Sub-pestañas Bodega: Inventario vs Historial de Movimientos */}
              <div className="bg-[#202436] p-1 rounded-2xl border border-[#2d334d] flex gap-1 text-xs font-extrabold">
                <button
                  onClick={() => setBodegaSubView('inventario')}
                  className={`flex-1 py-2 rounded-xl transition flex items-center justify-center gap-1.5 ${
                    bodegaSubView === 'inventario'
                      ? 'bg-[#8c9cf5] text-[#0f111a]'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  <Package className="w-3.5 h-3.5" />
                  <span>Inventario ({data.insumos.length})</span>
                </button>
                <button
                  onClick={() => setBodegaSubView('historial')}
                  className={`flex-1 py-2 rounded-xl transition flex items-center justify-center gap-1.5 ${
                    bodegaSubView === 'historial'
                      ? 'bg-[#8c9cf5] text-[#0f111a]'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  <History className="w-3.5 h-3.5" />
                  <span>Movimientos ({data.movimientosBodega.length})</span>
                </button>
              </div>

              {bodegaSubView === 'inventario' ? (
                data.insumos.length === 0 ? (
                  <div className="bg-[#202436] rounded-3xl border border-[#2d334d] p-8 text-center space-y-3">
                    <div className="w-14 h-14 rounded-2xl bg-[#8c9cf5]/15 text-[#8c9cf5] flex items-center justify-center mx-auto border border-[#8c9cf5]/25">
                      <Package className="w-7 h-7" />
                    </div>
                    <div className="space-y-1">
                      <h4 className="text-sm font-bold text-white">
                        Bodega completamente vacía
                      </h4>
                      <p className="text-xs text-slate-400 max-w-xs mx-auto">
                        Registra repuestos e insumos para controlar entradas,
                        salidas y alertas de stock crítico.
                      </p>
                    </div>
                    {perms.bodega.create && (
                      <button
                        onClick={() => openInsumoModal()}
                        className="px-4 py-2.5 rounded-2xl bg-[#8c9cf5] hover:bg-[#a4b2f6] text-[#0f111a] font-extrabold text-xs inline-flex items-center gap-1.5 transition"
                      >
                        <Plus className="w-4 h-4" />
                        Agregar Primer Insumo
                      </button>
                    )}
                  </div>
                ) : (
                  <>
                    <div className="space-y-2.5">
                      <div className="relative">
                        <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                        <input
                          type="text"
                          value={bodegaSearch}
                          onChange={(e) => setBodegaSearch(e.target.value)}
                          placeholder="Buscar por nombre, SKU o categoría..."
                          className="w-full bg-[#202436] border border-[#2d334d] rounded-2xl pl-10 pr-4 py-2.5 text-xs text-white placeholder-slate-400 focus:outline-none focus:border-[#8c9cf5]"
                        />
                      </div>

                      <div className="bg-[#202436] p-1 rounded-2xl border border-[#2d334d] flex gap-1 text-[11px] font-bold">
                        {[
                          {
                            id: 'todos',
                            label: `Todos (${data.insumos.length})`,
                          },
                          {
                            id: 'critico',
                            label: `Stock Crítico (${criticalInsumos.length})`,
                          },
                          {
                            id: 'sin_stock',
                            label: `Sin Stock (${
                              data.insumos.filter((i) => i.stock === 0).length
                            })`,
                          },
                        ].map((f) => (
                          <button
                            key={f.id}
                            onClick={() => setBodegaFilter(f.id)}
                            className={`flex-1 py-1.5 px-2 rounded-xl transition ${
                              bodegaFilter === f.id
                                ? 'bg-[#8c9cf5] text-[#0f111a]'
                                : 'text-slate-400 hover:text-white'
                            }`}
                          >
                            {f.label}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3">
                      {filteredInsumos.map((ins) => {
                        const isOut = ins.stock === 0;
                        const isLow =
                          ins.stock > 0 && ins.stock <= ins.stockMinimo;
                        return (
                          <div
                            key={ins.id}
                            className={`bg-[#202436] p-4 rounded-2xl border transition space-y-3 ${
                              isOut
                                ? 'border-red-500/50 shadow-[0_0_20px_rgba(239,68,68,0.12)]'
                                : isLow
                                ? 'border-amber-500/50'
                                : 'border-[#2d334d] hover:border-[#8c9cf5]/40'
                            }`}
                          >
                            <div className="flex items-start justify-between gap-2">
                              <div className="min-w-0">
                                <div className="flex items-center gap-1.5 flex-wrap">
                                  <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded-lg bg-[#161926] text-[#a4b2f6] border border-[#2d334d]">
                                    {ins.sku}
                                  </span>
                                  <span className="text-[10px] font-semibold text-slate-400">
                                    {ins.categoria}
                                  </span>
                                </div>
                                <h4 className="text-sm font-extrabold text-white mt-1 truncate">
                                  {ins.nombre}
                                </h4>
                                <p className="text-[11px] text-slate-400 flex items-center gap-1 mt-0.5">
                                  <MapPin className="w-3 h-3 text-[#8c9cf5]" />
                                  {ins.ubicacion}
                                </p>
                              </div>

                              {isOut ? (
                                <span className="px-2.5 py-1 rounded-full bg-red-500/20 text-red-400 border border-red-500/40 text-[10px] font-extrabold flex items-center gap-1 shrink-0">
                                  <AlertTriangle className="w-3 h-3" />
                                  Sin Stock
                                </span>
                              ) : isLow ? (
                                <span className="px-2.5 py-1 rounded-full bg-amber-500/20 text-amber-300 border border-amber-500/40 text-[10px] font-extrabold flex items-center gap-1 shrink-0">
                                  <AlertTriangle className="w-3 h-3" />
                                  Stock Crítico
                                </span>
                              ) : (
                                <span className="px-2.5 py-1 rounded-full bg-emerald-500/15 text-emerald-300 border border-emerald-500/30 text-[10px] font-bold shrink-0">
                                  Óptimo
                                </span>
                              )}
                            </div>

                            <div className="bg-[#161926] p-2.5 rounded-2xl border border-[#2d334d] flex items-center justify-between gap-2">
                              <div>
                                <span className="text-[10px] text-slate-400 block">
                                  Disponible / Mínimo
                                </span>
                                <span className="text-sm font-black text-white">
                                  {ins.stock}{' '}
                                  <span className="text-xs font-normal text-slate-400">
                                    / {ins.stockMinimo} unid.
                                  </span>
                                </span>
                              </div>

                              {perms.bodega.stockMove && (
                                <div className="flex items-center gap-1.5">
                                  <button
                                    onClick={() =>
                                      handleStockMovement(ins.id, -1)
                                    }
                                    disabled={ins.stock === 0}
                                    className="px-2.5 py-1.5 rounded-xl bg-red-500/15 hover:bg-red-500/25 disabled:opacity-40 text-red-300 border border-red-500/30 text-[11px] font-extrabold transition"
                                  >
                                    - Salida
                                  </button>
                                  <button
                                    onClick={() =>
                                      handleStockMovement(ins.id, 1)
                                    }
                                    className="px-2.5 py-1.5 rounded-xl bg-emerald-500/15 hover:bg-emerald-500/25 text-emerald-300 border border-emerald-500/30 text-[11px] font-extrabold transition"
                                  >
                                    + Entrada
                                  </button>
                                </div>
                              )}
                            </div>

                            {(perms.bodega.edit || perms.bodega.delete) && (
                              <div className="flex justify-end gap-1.5 pt-0.5">
                                {perms.bodega.edit && (
                                  <button
                                    onClick={() => openInsumoModal(ins)}
                                    className="px-2.5 py-1 rounded-xl bg-[#161926] text-slate-300 hover:text-[#8c9cf5] border border-[#2d334d] text-[11px] font-semibold flex items-center gap-1 transition"
                                  >
                                    <Pencil className="w-3 h-3" />
                                    Editar
                                  </button>
                                )}
                                {perms.bodega.delete && (
                                  <button
                                    onClick={() => handleDeleteInsumo(ins.id)}
                                    className="px-2.5 py-1 rounded-xl bg-[#161926] text-slate-300 hover:text-red-400 border border-[#2d334d] text-[11px] font-semibold flex items-center gap-1 transition"
                                  >
                                    <Trash2 className="w-3 h-3" />
                                    Eliminar
                                  </button>
                                )}
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </>
                )
              ) : data.movimientosBodega.length === 0 ? (
                <div className="bg-[#202436] rounded-3xl border border-[#2d334d] p-8 text-center space-y-2">
                  <History className="w-8 h-8 text-[#8c9cf5]/60 mx-auto" />
                  <h4 className="text-sm font-bold text-white">
                    Sin movimientos registrados
                  </h4>
                  <p className="text-xs text-slate-400">
                    Aquí aparecerá la trazabilidad de entradas y salidas
                    realizadas en bodega.
                  </p>
                </div>
              ) : (
                <div className="space-y-2">
                  {data.movimientosBodega.map((mov) => (
                    <div
                      key={mov.id}
                      className="bg-[#202436] p-3.5 rounded-2xl border border-[#2d334d] flex items-center justify-between gap-3"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <div
                          className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
                            mov.tipo === 'Entrada'
                              ? 'bg-emerald-500/15 text-emerald-400'
                              : 'bg-red-500/15 text-red-400'
                          }`}
                        >
                          {mov.tipo === 'Entrada' ? (
                            <ArrowDownLeft className="w-4 h-4" />
                          ) : (
                            <ArrowUpRight className="w-4 h-4" />
                          )}
                        </div>
                        <div className="min-w-0">
                          <p className="text-xs font-extrabold text-white truncate">
                            {mov.insumoNombre}{' '}
                            <span className="text-[10px] font-mono text-[#a4b2f6]">
                              ({mov.sku})
                            </span>
                          </p>
                          <p className="text-[10px] text-slate-400">
                            {mov.tipo} de {mov.cantidad} unid. • Por{' '}
                            {mov.responsable}
                          </p>
                        </div>
                      </div>
                      <div className="text-right shrink-0">
                        <span className="text-xs font-black text-white block">
                          Saldo: {mov.stockResultante}
                        </span>
                        <span className="text-[10px] text-slate-500">
                          {mov.fecha}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </section>
          )}

          {/* =========================================================
              VISTA SPA 3: MANTENIMIENTO (#/mantenimiento)
             ========================================================= */}
          {activeRoute === 'mantenimiento' &&
            roleConfig.routes.includes('mantenimiento') && (
              <section className="space-y-4">
                <div className="bg-[#202436] p-4 rounded-3xl border border-[#2d334d] flex items-center justify-between gap-3">
                  <div>
                    <h3 className="text-sm font-extrabold text-white flex items-center gap-2">
                      <Wrench className="w-4 h-4 text-[#8c9cf5]" />
                      Plan de Mantenimiento
                    </h3>
                    <p className="text-[11px] text-slate-400">
                      Preventivo y correctivo por activo industrial
                    </p>
                  </div>
                  {perms.mantenimiento.create && (
                    <button
                      onClick={() => openMaquinaModal()}
                      className="px-3.5 py-2 rounded-2xl bg-[#8c9cf5] hover:bg-[#a4b2f6] text-[#0f111a] font-extrabold text-xs flex items-center gap-1.5 transition"
                    >
                      <Plus className="w-4 h-4" />
                      <span>Registrar</span>
                    </button>
                  )}
                </div>

                {data.maquinas.length === 0 ? (
                  <div className="bg-[#202436] rounded-3xl border border-[#2d334d] p-8 text-center space-y-3">
                    <div className="w-14 h-14 rounded-2xl bg-[#8c9cf5]/15 text-[#8c9cf5] flex items-center justify-center mx-auto border border-[#8c9cf5]/25">
                      <Wrench className="w-7 h-7" />
                    </div>
                    <div className="space-y-1">
                      <h4 className="text-sm font-bold text-white">
                        Sin mantenimientos programados
                      </h4>
                      <p className="text-xs text-slate-400 max-w-xs mx-auto">
                        Agrega máquinas e intervenciones preventivas o
                        correctivas para llevar su historial.
                      </p>
                    </div>
                    {perms.mantenimiento.create && (
                      <button
                        onClick={() => openMaquinaModal()}
                        className="px-4 py-2.5 rounded-2xl bg-[#8c9cf5] hover:bg-[#a4b2f6] text-[#0f111a] font-extrabold text-xs inline-flex items-center gap-1.5 transition"
                      >
                        <Plus className="w-4 h-4" />
                        Programar Primer Mantenimiento
                      </button>
                    )}
                  </div>
                ) : (
                  <>
                    <div className="bg-[#202436] p-1 rounded-2xl border border-[#2d334d] flex gap-1 text-[11px] font-bold overflow-x-auto">
                      {['todos', 'Pendiente', 'En Proceso', 'Completado'].map(
                        (st) => (
                          <button
                            key={st}
                            onClick={() => setMantFilter(st)}
                            className={`flex-1 py-1.5 px-2.5 rounded-xl capitalize whitespace-nowrap transition ${
                              mantFilter === st
                                ? 'bg-[#8c9cf5] text-[#0f111a]'
                                : 'text-slate-400 hover:text-white'
                            }`}
                          >
                            {st === 'todos'
                              ? `Todos (${data.maquinas.length})`
                              : st}
                          </button>
                        )
                      )}
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3">
                      {filteredMaquinas.map((m) => (
                        <div
                          key={m.id}
                          className="bg-[#202436] p-4 rounded-2xl border border-[#2d334d] space-y-3 hover:border-[#8c9cf5]/40 transition"
                        >
                          <div className="flex items-start justify-between gap-2">
                            <div>
                              <div className="flex items-center gap-1.5 flex-wrap">
                                <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded-lg bg-[#161926] text-[#a4b2f6] border border-[#2d334d]">
                                  {m.codigoActivo}
                                </span>
                                <span
                                  className={`text-[10px] font-bold px-2 py-0.5 rounded-lg ${
                                    m.tipo === 'Preventivo'
                                      ? 'bg-sky-500/15 text-sky-300'
                                      : 'bg-amber-500/15 text-amber-300'
                                  }`}
                                >
                                  {m.tipo}
                                </span>
                              </div>
                              <h4 className="text-sm font-extrabold text-white mt-1">
                                {m.maquina}
                              </h4>
                            </div>

                            <span
                              className={`px-2.5 py-1 rounded-full text-[10px] font-extrabold shrink-0 ${
                                m.estado === 'Completado'
                                  ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
                                  : m.estado === 'En Proceso'
                                  ? 'bg-[#8c9cf5]/20 text-[#a4b2f6] border border-[#8c9cf5]/40'
                                  : 'bg-amber-500/20 text-amber-300 border border-amber-500/30'
                              }`}
                            >
                              {m.estado}
                            </span>
                          </div>

                          {m.descripcion && (
                            <p className="text-xs text-slate-300 bg-[#161926] p-2.5 rounded-xl border border-[#2d334d]">
                              {m.descripcion}
                            </p>
                          )}

                          <div className="flex items-center justify-between text-[11px] text-slate-400 pt-1 border-t border-[#2d334d]">
                            <span className="flex items-center gap-1">
                              <UserCheck className="w-3.5 h-3.5 text-[#8c9cf5]" />
                              <strong className="text-slate-200">
                                {m.tecnico}
                              </strong>
                            </span>
                            <span className="flex items-center gap-1">
                              <Calendar className="w-3.5 h-3.5 text-[#8c9cf5]" />
                              {m.fecha || 'Sin fecha'}
                            </span>
                          </div>

                          {(perms.mantenimiento.edit ||
                            perms.mantenimiento.delete) && (
                            <div className="flex justify-end gap-1.5">
                              {perms.mantenimiento.edit && (
                                <button
                                  onClick={() => openMaquinaModal(m)}
                                  className="px-2.5 py-1 rounded-xl bg-[#161926] text-slate-300 hover:text-[#8c9cf5] border border-[#2d334d] text-[11px] font-semibold flex items-center gap-1 transition"
                                >
                                  <Pencil className="w-3 h-3" />
                                  Editar
                                </button>
                              )}
                              {perms.mantenimiento.delete && (
                                <button
                                  onClick={() => handleDeleteMaquina(m.id)}
                                  className="px-2.5 py-1 rounded-xl bg-[#161926] text-slate-300 hover:text-red-400 border border-[#2d334d] text-[11px] font-semibold flex items-center gap-1 transition"
                                >
                                  <Trash2 className="w-3 h-3" />
                                  Eliminar
                                </button>
                              )}
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  </>
                )}
              </section>
            )}

          {/* =========================================================
              VISTA SPA 4: EVIDENCIAS FOTOGRÁFICAS (#/evidencias)
             ========================================================= */}
          {activeRoute === 'evidencias' &&
            roleConfig.routes.includes('evidencias') && (
              <section className="space-y-4">
                <div className="bg-[#202436] p-4 rounded-3xl border border-[#2d334d] flex items-center justify-between gap-3">
                  <div>
                    <h3 className="text-sm font-extrabold text-white flex items-center gap-2">
                      <Camera className="w-4 h-4 text-[#8c9cf5]" />
                      Evidencias Fotográficas
                    </h3>
                    <p className="text-[11px] text-slate-400">
                      Respaldo visual y verificación de calidad
                    </p>
                  </div>
                  {perms.evidencias.create && (
                    <button
                      onClick={() => openEvidenciaModal()}
                      className="px-3.5 py-2 rounded-2xl bg-[#8c9cf5] hover:bg-[#a4b2f6] text-[#0f111a] font-extrabold text-xs flex items-center gap-1.5 transition"
                    >
                      <Plus className="w-4 h-4" />
                      <span>Subir Foto</span>
                    </button>
                  )}
                </div>

                {data.evidencias.length === 0 ? (
                  <div className="bg-[#202436] rounded-3xl border border-[#2d334d] p-8 text-center space-y-3">
                    <div className="w-14 h-14 rounded-2xl bg-[#8c9cf5]/15 text-[#8c9cf5] flex items-center justify-center mx-auto border border-[#8c9cf5]/25">
                      <Camera className="w-7 h-7" />
                    </div>
                    <div className="space-y-1">
                      <h4 className="text-sm font-bold text-white">
                        Sin evidencias cargadas
                      </h4>
                      <p className="text-xs text-slate-400 max-w-xs mx-auto">
                        Sube fotografías desde tu dispositivo o enlace para
                        respaldar los trabajos realizados en planta.
                      </p>
                    </div>
                    {perms.evidencias.create && (
                      <button
                        onClick={() => openEvidenciaModal()}
                        className="px-4 py-2.5 rounded-2xl bg-[#8c9cf5] hover:bg-[#a4b2f6] text-[#0f111a] font-extrabold text-xs inline-flex items-center gap-1.5 transition"
                      >
                        <Camera className="w-4 h-4" />
                        Subir Primera Evidencia
                      </button>
                    )}
                  </div>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3.5">
                    {data.evidencias.map((ev) => (
                      <div
                        key={ev.id}
                        className="bg-[#202436] rounded-2xl border border-[#2d334d] overflow-hidden flex flex-col hover:border-[#8c9cf5]/50 transition group"
                      >
                        <div
                          onClick={() => setDetailEvidenciaId(ev.id)}
                          className="relative h-44 bg-[#0f111a] cursor-pointer overflow-hidden"
                        >
                          <img
                            src={ev.imagen}
                            alt={ev.maquina}
                            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                          />
                          <div className="absolute inset-0 bg-gradient-to-t from-[#0f111a]/90 via-transparent to-transparent" />

                          <span
                            className={`absolute top-2.5 left-2.5 px-2.5 py-1 rounded-full text-[10px] font-extrabold backdrop-blur-md border ${
                              ev.verificada
                                ? 'bg-emerald-500/25 text-emerald-300 border-emerald-400/40'
                                : 'bg-amber-500/25 text-amber-200 border-amber-400/40'
                            }`}
                          >
                            {ev.verificada
                              ? '✓ Verificada'
                              : 'Pendiente de Revisión'}
                          </span>

                          <span className="absolute bottom-2.5 right-2.5 px-2.5 py-1 rounded-xl bg-[#161926]/90 text-[#a4b2f6] text-[10px] font-bold flex items-center gap-1 border border-[#2d334d]">
                            <Eye className="w-3 h-3" />
                            Ver detalle
                          </span>
                        </div>

                        <div className="p-3.5 flex-1 flex flex-col justify-between space-y-2.5">
                          <div
                            onClick={() => setDetailEvidenciaId(ev.id)}
                            className="cursor-pointer"
                          >
                            <h4 className="text-xs font-extrabold text-white truncate">
                              {ev.maquina}
                            </h4>
                            <p className="text-[11px] text-slate-400 line-clamp-2 mt-0.5">
                              {ev.observaciones}
                            </p>
                          </div>

                          <div className="flex items-center justify-between text-[10px] text-slate-400 pt-2 border-t border-[#2d334d]">
                            <span className="truncate">{ev.responsable}</span>
                            <span className="shrink-0">{ev.fecha}</span>
                          </div>

                          {(perms.evidencias.edit ||
                            perms.evidencias.delete) && (
                            <div className="flex justify-end gap-1.5 pt-1">
                              {perms.evidencias.edit && (
                                <button
                                  onClick={() => openEvidenciaModal(ev)}
                                  className="px-2.5 py-1 rounded-xl bg-[#161926] text-slate-300 hover:text-[#8c9cf5] border border-[#2d334d] text-[11px] font-semibold flex items-center gap-1 transition"
                                >
                                  <Pencil className="w-3 h-3" />
                                  Editar
                                </button>
                              )}
                              {perms.evidencias.delete && (
                                <button
                                  onClick={() => handleDeleteEvidencia(ev.id)}
                                  className="px-2.5 py-1 rounded-xl bg-[#161926] text-slate-300 hover:text-red-400 border border-[#2d334d] text-[11px] font-semibold flex items-center gap-1 transition"
                                >
                                  <Trash2 className="w-3 h-3" />
                                  Eliminar
                                </button>
                              )}
                            </div>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </section>
            )}

          {/* =========================================================
              VISTA SPA 5: BITÁCORA DIGITAL (#/bitacora)
             ========================================================= */}
          {activeRoute === 'bitacora' &&
            roleConfig.routes.includes('bitacora') && (
              <section className="space-y-4">
                <div className="bg-[#202436] p-4 rounded-3xl border border-[#2d334d] flex items-center justify-between gap-3">
                  <div>
                    <h3 className="text-sm font-extrabold text-white flex items-center gap-2">
                      <BookOpen className="w-4 h-4 text-[#8c9cf5]" />
                      Bitácora de Traspaso de Turno
                    </h3>
                    <p className="text-[11px] text-slate-400">
                      Continuidad operativa y alertas entre jornadas
                    </p>
                  </div>
                  {perms.bitacora.create && (
                    <button
                      onClick={() => openBitacoraModal()}
                      className="px-3.5 py-2 rounded-2xl bg-[#8c9cf5] hover:bg-[#a4b2f6] text-[#0f111a] font-extrabold text-xs flex items-center gap-1.5 transition"
                    >
                      <Plus className="w-4 h-4" />
                      <span>Nueva Nota</span>
                    </button>
                  )}
                </div>

                {data.bitacora.length === 0 ? (
                  <div className="bg-[#202436] rounded-3xl border border-[#2d334d] p-8 text-center space-y-3">
                    <div className="w-14 h-14 rounded-2xl bg-[#8c9cf5]/15 text-[#8c9cf5] flex items-center justify-center mx-auto border border-[#8c9cf5]/25">
                      <BookOpen className="w-7 h-7" />
                    </div>
                    <div className="space-y-1">
                      <h4 className="text-sm font-bold text-white">
                        Sin novedades en bitácora
                      </h4>
                      <p className="text-xs text-slate-400 max-w-xs mx-auto">
                        Registra las novedades y prioridades para coordinar el
                        traspaso con el siguiente turno.
                      </p>
                    </div>
                    {perms.bitacora.create && (
                      <button
                        onClick={() => openBitacoraModal()}
                        className="px-4 py-2.5 rounded-2xl bg-[#8c9cf5] hover:bg-[#a4b2f6] text-[#0f111a] font-extrabold text-xs inline-flex items-center gap-1.5 transition"
                      >
                        <Plus className="w-4 h-4" />
                        Registrar Primera Novedad
                      </button>
                    )}
                  </div>
                ) : (
                  <>
                    <div className="grid grid-cols-2 gap-2">
                      <div className="bg-[#202436] px-3 py-2 rounded-2xl border border-[#2d334d] flex items-center justify-between gap-1">
                        <span className="text-[10px] font-bold text-slate-400">
                          Prioridad:
                        </span>
                        <select
                          value={bitacoraPrioFilter}
                          onChange={(e) =>
                            setBitacoraPrioFilter(e.target.value)
                          }
                          className="bg-transparent text-xs font-bold text-white focus:outline-none cursor-pointer"
                        >
                          <option value="Todas" className="bg-[#161926]">
                            Todas
                          </option>
                          <option value="Baja" className="bg-[#161926]">
                            Baja
                          </option>
                          <option value="Media" className="bg-[#161926]">
                            Media
                          </option>
                          <option value="Alta" className="bg-[#161926]">
                            Alta
                          </option>
                          <option value="Urgente" className="bg-[#161926]">
                            Urgente
                          </option>
                        </select>
                      </div>

                      <div className="bg-[#202436] px-3 py-2 rounded-2xl border border-[#2d334d] flex items-center justify-between gap-1">
                        <span className="text-[10px] font-bold text-slate-400">
                          Turno:
                        </span>
                        <select
                          value={bitacoraTurnoFilter}
                          onChange={(e) =>
                            setBitacoraTurnoFilter(e.target.value)
                          }
                          className="bg-transparent text-xs font-bold text-white focus:outline-none cursor-pointer"
                        >
                          <option value="Todos" className="bg-[#161926]">
                            Todos
                          </option>
                          <option value="Mañana" className="bg-[#161926]">
                            Mañana
                          </option>
                          <option value="Tarde" className="bg-[#161926]">
                            Tarde
                          </option>
                          <option value="Noche" className="bg-[#161926]">
                            Noche
                          </option>
                        </select>
                      </div>
                    </div>

                    <div className="space-y-3">
                      {filteredBitacora.map((nota) => (
                        <article
                          key={nota.id}
                          className="bg-[#202436] p-4 rounded-2xl border border-[#2d334d] space-y-2.5 hover:border-[#8c9cf5]/40 transition"
                        >
                          <div className="flex items-center justify-between gap-2 flex-wrap">
                            <div className="flex items-center gap-1.5">
                              <span className="px-2.5 py-0.5 rounded-full bg-[#8c9cf5]/15 text-[#a4b2f6] border border-[#8c9cf5]/30 text-[10px] font-bold">
                                Turno {nota.turno}
                              </span>
                              <span
                                className={`px-2.5 py-0.5 rounded-full text-[10px] font-extrabold ${getPriorityBadge(
                                  nota.prioridad
                                )}`}
                              >
                                {nota.prioridad}
                              </span>
                            </div>

                            {(perms.bitacora.edit || perms.bitacora.delete) && (
                              <div className="flex items-center gap-1">
                                {perms.bitacora.edit && (
                                  <button
                                    onClick={() => openBitacoraModal(nota)}
                                    className="p-1.5 rounded-xl bg-[#161926] text-slate-300 hover:text-[#8c9cf5] border border-[#2d334d] transition"
                                    title="Editar nota"
                                  >
                                    <Pencil className="w-3 h-3" />
                                  </button>
                                )}
                                {perms.bitacora.delete && (
                                  <button
                                    onClick={() =>
                                      handleDeleteBitacora(nota.id)
                                    }
                                    className="p-1.5 rounded-xl bg-[#161926] text-slate-300 hover:text-red-400 border border-[#2d334d] transition"
                                    title="Eliminar nota"
                                  >
                                    <Trash2 className="w-3 h-3" />
                                  </button>
                                )}
                              </div>
                            )}
                          </div>

                          <div>
                            <h4 className="text-sm font-extrabold text-white">
                              {nota.titulo}
                            </h4>
                            <p className="text-xs text-slate-300 mt-1 leading-relaxed">
                              {nota.detalle}
                            </p>
                          </div>

                          <div className="flex items-center justify-between text-[10px] text-slate-400 pt-2 border-t border-[#2d334d]">
                            <span>
                              Registrado por{' '}
                              <strong className="text-slate-200">
                                {nota.autor}
                              </strong>
                            </span>
                            <span>
                              {nota.fecha} • {nota.hora}
                            </span>
                          </div>
                        </article>
                      ))}
                    </div>
                  </>
                )}
              </section>
            )}

          {/* =========================================================
              VISTA SPA 6: TAREAS & CHAT INTERNO (#/chat)
             ========================================================= */}
          {activeRoute === 'chat' && roleConfig.routes.includes('chat') && (
            <section className="space-y-4">
              <div className="bg-[#202436] p-1.5 rounded-2xl border border-[#2d334d] flex gap-1.5">
                <button
                  onClick={() => {
                    setTareasChatSubTab('tareas');
                    setSelectedChatId(null);
                  }}
                  className={`flex-1 py-2.5 px-3 rounded-xl text-xs font-extrabold flex items-center justify-center gap-2 transition ${
                    tareasChatSubTab === 'tareas'
                      ? 'bg-[#8c9cf5] text-[#0f111a]'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  <CheckSquare className="w-4 h-4" />
                  <span>Tareas ({data.tareas.length})</span>
                </button>
                <button
                  onClick={() => setTareasChatSubTab('chat')}
                  className={`flex-1 py-2.5 px-3 rounded-xl text-xs font-extrabold flex items-center justify-center gap-2 transition ${
                    tareasChatSubTab === 'chat'
                      ? 'bg-[#8c9cf5] text-[#0f111a]'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  <MessageSquare className="w-4 h-4" />
                  <span>Chat Interno ({data.chats.length})</span>
                </button>
              </div>

              {tareasChatSubTab === 'tareas' && (
                <div className="space-y-4">
                  <div className="bg-[#202436] p-4 rounded-3xl border border-[#2d334d] flex items-center justify-between gap-3">
                    <div>
                      <h3 className="text-sm font-extrabold text-white">
                        Órdenes y Tareas
                      </h3>
                      <p className="text-[11px] text-slate-400">
                        {
                          data.tareas.filter((t) => t.estado === 'Completada')
                            .length
                        }{' '}
                        de {data.tareas.length} completadas
                      </p>
                    </div>
                    {perms.tareas.create && (
                      <button
                        onClick={() => openTareaModal()}
                        className="px-3.5 py-2 rounded-2xl bg-[#8c9cf5] hover:bg-[#a4b2f6] text-[#0f111a] font-extrabold text-xs flex items-center gap-1.5 transition"
                      >
                        <Plus className="w-4 h-4" />
                        <span>Nueva Tarea</span>
                      </button>
                    )}
                  </div>

                  {data.tareas.length === 0 ? (
                    <div className="bg-[#202436] rounded-3xl border border-[#2d334d] p-8 text-center space-y-3">
                      <div className="w-14 h-14 rounded-2xl bg-[#8c9cf5]/15 text-[#8c9cf5] flex items-center justify-center mx-auto border border-[#8c9cf5]/25">
                        <CheckSquare className="w-7 h-7" />
                      </div>
                      <div className="space-y-1">
                        <h4 className="text-sm font-bold text-white">
                          Sin tareas asignadas
                        </h4>
                        <p className="text-xs text-slate-400 max-w-xs mx-auto">
                          {perms.tareas.create
                            ? 'Crea tareas operativas y asígnalas a los integrantes del equipo.'
                            : 'No hay tareas registradas en este momento.'}
                        </p>
                      </div>
                      {perms.tareas.create && (
                        <button
                          onClick={() => openTareaModal()}
                          className="px-4 py-2.5 rounded-2xl bg-[#8c9cf5] hover:bg-[#a4b2f6] text-[#0f111a] font-extrabold text-xs inline-flex items-center gap-1.5 transition"
                        >
                          <Plus className="w-4 h-4" />
                          Crear Primera Tarea
                        </button>
                      )}
                    </div>
                  ) : (
                    <div className="space-y-2.5">
                      {data.tareas.map((t) => {
                        const isDone = t.estado === 'Completada';
                        return (
                          <div
                            key={t.id}
                            className="bg-[#202436] p-4 rounded-2xl border border-[#2d334d] space-y-3 hover:border-[#8c9cf5]/40 transition"
                          >
                            <div className="flex items-start justify-between gap-2">
                              <div className="flex items-start gap-2.5 min-w-0">
                                <button
                                  onClick={() =>
                                    handleChangeTareaEstado(
                                      t.id,
                                      isDone ? 'Pendiente' : 'Completada'
                                    )
                                  }
                                  className={`mt-0.5 w-5 h-5 rounded-lg flex items-center justify-center border transition shrink-0 ${
                                    isDone
                                      ? 'bg-emerald-500 border-emerald-400 text-[#0f111a]'
                                      : 'bg-[#161926] border-[#2d334d] text-transparent hover:border-[#8c9cf5]'
                                  }`}
                                  title="Marcar completada / pendiente"
                                >
                                  <Check className="w-3.5 h-3.5 stroke-[3]" />
                                </button>
                                <div className="min-w-0">
                                  <h4
                                    className={`text-xs font-extrabold ${
                                      isDone
                                        ? 'line-through text-slate-500'
                                        : 'text-white'
                                    }`}
                                  >
                                    {t.titulo}
                                  </h4>
                                  {t.descripcion && (
                                    <p className="text-[11px] text-slate-400 mt-0.5">
                                      {t.descripcion}
                                    </p>
                                  )}
                                </div>
                              </div>

                              <span
                                className={`px-2 py-0.5 rounded-full text-[9px] font-extrabold shrink-0 ${getPriorityBadge(
                                  t.prioridad
                                )}`}
                              >
                                {t.prioridad}
                              </span>
                            </div>

                            <div className="flex items-center justify-between gap-2 pt-2 border-t border-[#2d334d] flex-wrap">
                              <span className="text-[10px] text-slate-400">
                                Responsable:{' '}
                                <strong className="text-slate-200">
                                  {t.responsable}
                                </strong>
                              </span>

                              <div className="flex items-center gap-1.5">
                                {perms.tareas.status && (
                                  <select
                                    value={t.estado}
                                    onChange={(e) =>
                                      handleChangeTareaEstado(
                                        t.id,
                                        e.target.value
                                      )
                                    }
                                    className={`text-[10px] font-extrabold px-2.5 py-1 rounded-xl border focus:outline-none cursor-pointer ${
                                      t.estado === 'Completada'
                                        ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30'
                                        : t.estado === 'En Progreso'
                                        ? 'bg-[#8c9cf5]/20 text-[#a4b2f6] border-[#8c9cf5]/40'
                                        : 'bg-[#161926] text-amber-300 border-[#2d334d]'
                                    }`}
                                  >
                                    <option
                                      value="Pendiente"
                                      className="bg-[#161926]"
                                    >
                                      Pendiente
                                    </option>
                                    <option
                                      value="En Progreso"
                                      className="bg-[#161926]"
                                    >
                                      En Progreso
                                    </option>
                                    <option
                                      value="Completada"
                                      className="bg-[#161926]"
                                    >
                                      Completada
                                    </option>
                                  </select>
                                )}

                                {perms.tareas.edit && (
                                  <button
                                    onClick={() => openTareaModal(t)}
                                    className="p-1.5 rounded-xl bg-[#161926] text-slate-300 hover:text-[#8c9cf5] border border-[#2d334d] transition"
                                    title="Editar tarea"
                                  >
                                    <Pencil className="w-3 h-3" />
                                  </button>
                                )}
                                {perms.tareas.delete && (
                                  <button
                                    onClick={() => handleDeleteTarea(t.id)}
                                    className="p-1.5 rounded-xl bg-[#161926] text-slate-300 hover:text-red-400 border border-[#2d334d] transition"
                                    title="Eliminar tarea"
                                  >
                                    <Trash2 className="w-3 h-3" />
                                  </button>
                                )}
                              </div>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              )}

              {tareasChatSubTab === 'chat' && (
                <div className="space-y-4">
                  {!activeChat ? (
                    <>
                      <div className="bg-[#202436] p-4 rounded-3xl border border-[#2d334d] flex items-center justify-between gap-3">
                        <div>
                          <h3 className="text-sm font-extrabold text-white">
                            Chat Interno
                          </h3>
                          <p className="text-[11px] text-slate-400">
                            Coordinación directa entre turnos y áreas
                          </p>
                        </div>
                        {perms.chat.createChat && (
                          <button
                            onClick={() => setActiveModal('nuevo_chat')}
                            className="px-3.5 py-2 rounded-2xl bg-[#8c9cf5] hover:bg-[#a4b2f6] text-[#0f111a] font-extrabold text-xs flex items-center gap-1.5 transition"
                          >
                            <Plus className="w-4 h-4" />
                            <span>Nuevo Chat</span>
                          </button>
                        )}
                      </div>

                      {data.chats.length === 0 ? (
                        <div className="bg-[#202436] rounded-3xl border border-[#2d334d] p-8 text-center space-y-3">
                          <div className="w-14 h-14 rounded-2xl bg-[#8c9cf5]/15 text-[#8c9cf5] flex items-center justify-center mx-auto border border-[#8c9cf5]/25">
                            <MessageSquare className="w-7 h-7" />
                          </div>
                          <div className="space-y-1">
                            <h4 className="text-sm font-bold text-white">
                              Sin conversaciones activas
                            </h4>
                            <p className="text-xs text-slate-400 max-w-xs mx-auto">
                              Crea un chat individual o grupal seleccionando
                              integrantes del equipo o escribiendo un canal.
                            </p>
                          </div>
                          {perms.chat.createChat && (
                            <button
                              onClick={() => setActiveModal('nuevo_chat')}
                              className="px-4 py-2.5 rounded-2xl bg-[#8c9cf5] hover:bg-[#a4b2f6] text-[#0f111a] font-extrabold text-xs inline-flex items-center gap-1.5 transition"
                            >
                              <Plus className="w-4 h-4" />
                              Nuevo Chat
                            </button>
                          )}
                        </div>
                      ) : (
                        <div className="space-y-2.5">
                          {data.chats.map((c) => {
                            const lastMsg = c.mensajes[c.mensajes.length - 1];
                            return (
                              <div
                                key={c.id}
                                className="bg-[#202436] p-3.5 rounded-2xl border border-[#2d334d] flex items-center justify-between gap-3 hover:border-[#8c9cf5]/50 transition"
                              >
                                <div
                                  onClick={() => setSelectedChatId(c.id)}
                                  className="flex items-center gap-3 min-w-0 flex-1 cursor-pointer"
                                >
                                  <div className="w-11 h-11 rounded-2xl bg-[#8c9cf5]/15 text-[#a4b2f6] border border-[#8c9cf5]/30 flex items-center justify-center font-black text-sm shrink-0">
                                    {c.titulo.charAt(0).toUpperCase()}
                                  </div>
                                  <div className="min-w-0">
                                    <div className="flex items-center gap-1.5">
                                      <h4 className="text-xs font-extrabold text-white truncate">
                                        {c.titulo}
                                      </h4>
                                      <span className="px-1.5 py-0.5 rounded bg-[#161926] text-[9px] text-[#a4b2f6] font-bold uppercase">
                                        {c.tipo}
                                      </span>
                                    </div>
                                    <p className="text-[11px] text-slate-400 truncate mt-0.5">
                                      {lastMsg
                                        ? `${lastMsg.autor}: ${lastMsg.texto}`
                                        : c.participantes.length > 0
                                        ? `Participantes: ${c.participantes.join(
                                            ', '
                                          )}`
                                        : 'Sin mensajes aún'}
                                    </p>
                                  </div>
                                </div>

                                <div className="flex items-center gap-1.5 shrink-0">
                                  <span className="px-2 py-0.5 rounded-full bg-[#161926] text-[10px] font-bold text-slate-300 border border-[#2d334d]">
                                    {c.mensajes.length}
                                  </span>
                                  {perms.chat.deleteChat && (
                                    <button
                                      onClick={() => handleDeleteChat(c.id)}
                                      className="p-2 rounded-xl bg-[#161926] text-slate-400 hover:text-red-400 border border-[#2d334d] transition"
                                      title="Eliminar conversación"
                                    >
                                      <Trash2 className="w-3.5 h-3.5" />
                                    </button>
                                  )}
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </>
                  ) : (
                    <div className="bg-[#202436] rounded-3xl border border-[#2d334d] flex flex-col h-[520px] overflow-hidden shadow-xl">
                      <div className="p-3.5 bg-[#161926] border-b border-[#2d334d] flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2.5 min-w-0">
                          <button
                            onClick={() => {
                              setSelectedChatId(null);
                              setEditingMsgId(null);
                            }}
                            className="p-2 rounded-xl bg-[#202436] text-slate-300 hover:text-white border border-[#2d334d] transition"
                          >
                            <ArrowLeft className="w-4 h-4" />
                          </button>
                          <div className="min-w-0">
                            <h4 className="text-xs font-extrabold text-white truncate">
                              {activeChat.titulo}
                            </h4>
                            <p className="text-[10px] text-[#a4b2f6] truncate">
                              {activeChat.participantes.length > 0
                                ? activeChat.participantes.join(', ')
                                : `Canal ${activeChat.tipo}`}
                            </p>
                          </div>
                        </div>

                        {perms.chat.deleteChat && (
                          <button
                            onClick={() => handleDeleteChat(activeChat.id)}
                            className="p-2 rounded-xl bg-[#202436] text-slate-400 hover:text-red-400 border border-[#2d334d] transition"
                            title="Eliminar chat"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>

                      <div className="flex-1 overflow-y-auto p-3.5 space-y-3">
                        {activeChat.mensajes.length === 0 ? (
                          <div className="h-full flex flex-col items-center justify-center text-center p-4 space-y-1">
                            <MessageSquare className="w-7 h-7 text-[#8c9cf5]/50" />
                            <p className="text-xs font-semibold text-slate-400">
                              Envía el primer mensaje en esta conversación
                            </p>
                          </div>
                        ) : (
                          activeChat.mensajes.map((m) => (
                            <div
                              key={m.id}
                              className="bg-[#161926] border border-[#2d334d] rounded-2xl p-3 space-y-1.5"
                            >
                              <div className="flex items-center justify-between gap-2">
                                <div className="flex items-center gap-1.5 min-w-0">
                                  <span className="text-[11px] font-extrabold text-[#a4b2f6] truncate">
                                    {m.autor}
                                  </span>
                                  <span className="text-[9px] px-1.5 py-0.5 rounded bg-[#202436] text-slate-400">
                                    {m.rol}
                                  </span>
                                </div>
                                <div className="flex items-center gap-1 shrink-0">
                                  <span className="text-[10px] text-slate-500">
                                    {m.hora} {m.editado && '(editado)'}
                                  </span>
                                  {perms.chat.editMsg && (
                                    <button
                                      onClick={() => handleStartEditMessage(m)}
                                      className="p-1 text-slate-400 hover:text-[#8c9cf5] transition"
                                      title="Editar mensaje"
                                    >
                                      <Pencil className="w-3 h-3" />
                                    </button>
                                  )}
                                  {perms.chat.deleteMsg && (
                                    <button
                                      onClick={() => handleDeleteMessage(m.id)}
                                      className="p-1 text-slate-400 hover:text-red-400 transition"
                                      title="Eliminar mensaje"
                                    >
                                      <Trash2 className="w-3 h-3" />
                                    </button>
                                  )}
                                </div>
                              </div>

                              {editingMsgId === m.id ? (
                                <div className="flex items-center gap-1.5 pt-1">
                                  <input
                                    type="text"
                                    value={editingMsgText}
                                    onChange={(e) =>
                                      setEditingMsgText(e.target.value)
                                    }
                                    className="flex-1 bg-[#202436] border border-[#8c9cf5] rounded-xl px-2.5 py-1.5 text-xs text-white focus:outline-none"
                                  />
                                  <button
                                    onClick={() => handleSaveEditMessage(m.id)}
                                    className="px-2.5 py-1.5 rounded-xl bg-[#8c9cf5] text-[#0f111a] text-[10px] font-extrabold"
                                  >
                                    Guardar
                                  </button>
                                  <button
                                    onClick={() => setEditingMsgId(null)}
                                    className="p-1.5 text-slate-400 hover:text-white"
                                  >
                                    <X className="w-3.5 h-3.5" />
                                  </button>
                                </div>
                              ) : (
                                <p className="text-xs text-slate-200 leading-relaxed break-words">
                                  {m.texto}
                                </p>
                              )}
                            </div>
                          ))
                        )}
                      </div>

                      <form
                        onSubmit={handleSendMessage}
                        className="p-2.5 bg-[#161926] border-t border-[#2d334d] space-y-2"
                      >
                        {data.usuarios.length > 0 && (
                          <div className="flex items-center justify-between px-1 text-[10px] text-slate-400">
                            <span>Remitente:</span>
                            <select
                              value={messageSender}
                              onChange={(e) => setMessageSender(e.target.value)}
                              className="bg-[#202436] text-slate-200 font-bold px-2 py-0.5 rounded-lg border border-[#2d334d] focus:outline-none"
                            >
                              <option value="">
                                {roleConfig.label} (Rol actual)
                              </option>
                              {data.usuarios.map((u) => (
                                <option key={u.id} value={u.nombre}>
                                  {u.nombre}
                                </option>
                              ))}
                            </select>
                          </div>
                        )}
                        <div className="flex items-center gap-2">
                          <input
                            type="text"
                            value={messageInput}
                            onChange={(e) => setMessageInput(e.target.value)}
                            placeholder="Escribe un mensaje al equipo..."
                            className="flex-1 bg-[#202436] border border-[#2d334d] rounded-2xl px-3.5 py-2 text-xs text-white placeholder-slate-400 focus:outline-none focus:border-[#8c9cf5]"
                          />
                          <button
                            type="submit"
                            className="p-2.5 rounded-2xl bg-[#8c9cf5] hover:bg-[#a4b2f6] text-[#0f111a] font-bold transition"
                          >
                            <Send className="w-4 h-4" />
                          </button>
                        </div>
                      </form>
                    </div>
                  )}
                </div>
              )}
            </section>
          )}

          {/* =========================================================
              VISTA SPA 7: GESTIÓN DE USUARIOS (#/usuarios)
             ========================================================= */}
          {activeRoute === 'usuarios' &&
            roleConfig.routes.includes('usuarios') && (
              <section className="space-y-4">
                <div className="bg-[#202436] p-4 rounded-3xl border border-[#2d334d] flex items-center justify-between gap-3">
                  <div>
                    <h3 className="text-sm font-extrabold text-white flex items-center gap-2">
                      <Users className="w-4 h-4 text-[#8c9cf5]" />
                      Equipo de Trabajo
                    </h3>
                    <p className="text-[11px] text-slate-400">
                      {data.usuarios.length}{' '}
                      {data.usuarios.length === 1
                        ? 'integrante registrado'
                        : 'integrantes registrados'}
                    </p>
                  </div>
                  {perms.usuarios.create && (
                    <button
                      onClick={() => openUsuarioModal()}
                      className="px-3.5 py-2 rounded-2xl bg-[#8c9cf5] hover:bg-[#a4b2f6] text-[#0f111a] font-extrabold text-xs flex items-center gap-1.5 transition"
                    >
                      <Plus className="w-4 h-4" />
                      <span>Agregar</span>
                    </button>
                  )}
                </div>

                {data.usuarios.length === 0 ? (
                  <div className="bg-[#202436] rounded-3xl border border-[#2d334d] p-8 text-center space-y-3">
                    <div className="w-14 h-14 rounded-2xl bg-[#8c9cf5]/15 text-[#8c9cf5] flex items-center justify-center mx-auto border border-[#8c9cf5]/25">
                      <Users className="w-7 h-7" />
                    </div>
                    <div className="space-y-1">
                      <h4 className="text-sm font-bold text-white">
                        Sin integrantes registrados
                      </h4>
                      <p className="text-xs text-slate-400 max-w-xs mx-auto">
                        Crea los miembros de tu equipo para asignarlos luego en
                        tareas, mantenimientos y chats.
                      </p>
                    </div>
                    {perms.usuarios.create && (
                      <button
                        onClick={() => openUsuarioModal()}
                        className="px-4 py-2.5 rounded-2xl bg-[#8c9cf5] hover:bg-[#a4b2f6] text-[#0f111a] font-extrabold text-xs inline-flex items-center gap-1.5 transition"
                      >
                        <Plus className="w-4 h-4" />
                        Agregar Primer Integrante
                      </button>
                    )}
                  </div>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3">
                    {data.usuarios.map((u) => (
                      <div
                        key={u.id}
                        className="bg-[#202436] p-4 rounded-2xl border border-[#2d334d] flex items-center justify-between gap-3 hover:border-[#8c9cf5]/40 transition"
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <div className="w-11 h-11 rounded-2xl bg-[#8c9cf5]/15 text-[#a4b2f6] border border-[#8c9cf5]/30 flex items-center justify-center font-black text-sm shrink-0">
                            {u.nombre.charAt(0).toUpperCase()}
                          </div>
                          <div className="min-w-0">
                            <div className="flex items-center gap-2">
                              <h4 className="text-xs font-extrabold text-white truncate">
                                {u.nombre}
                              </h4>
                              <button
                                onClick={() => handleToggleUsuarioEstado(u.id)}
                                className={`px-2 py-0.5 rounded-full text-[9px] font-bold border transition ${
                                  u.activo
                                    ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30'
                                    : 'bg-slate-600/20 text-slate-400 border-slate-600/30'
                                }`}
                              >
                                {u.activo ? 'Activo' : 'Inactivo'}
                              </button>
                            </div>
                            <p className="text-[11px] text-[#a4b2f6] font-semibold truncate">
                              {u.rolCargo}
                            </p>
                            <p className="text-[10px] text-slate-400 truncate">
                              {u.areaTurno}
                            </p>
                          </div>
                        </div>

                        <div className="flex items-center gap-1 shrink-0">
                          {perms.usuarios.edit && (
                            <button
                              onClick={() => openUsuarioModal(u)}
                              className="p-2 rounded-xl bg-[#161926] text-slate-300 hover:text-[#8c9cf5] border border-[#2d334d] transition"
                              title="Editar usuario"
                            >
                              <Pencil className="w-3.5 h-3.5" />
                            </button>
                          )}
                          {perms.usuarios.delete && (
                            <button
                              onClick={() => handleDeleteUsuario(u.id)}
                              className="p-2 rounded-xl bg-[#161926] text-slate-300 hover:text-red-400 border border-[#2d334d] transition"
                              title="Eliminar usuario"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </section>
            )}
        </main>

        {/* BARRA INFERIOR FLOTANTE TIPO PÍLDORA (Móvil y Tablet < lg) */}
        <nav className="flex lg:hidden fixed bottom-4 inset-x-4 z-40 pointer-events-none justify-center">
          <div className="pointer-events-auto w-full max-w-xl bg-[#202436]/95 backdrop-blur-md border border-[#2d334d] rounded-full px-1.5 py-1.5 flex items-center justify-around shadow-[0_12px_35px_rgba(0,0,0,0.65)]">
            {visibleRoutes.map((route) => {
              const Icon = route.icon;
              const isActive = activeRoute === route.id;
              return (
                <button
                  key={route.id}
                  onClick={() => navigateTo(route.id)}
                  className="flex flex-col items-center justify-center py-0.5 px-1 rounded-full transition-all duration-200 group min-w-[44px]"
                >
                  <div
                    className={`w-8 h-8 rounded-full flex items-center justify-center transition-all duration-200 ${
                      isActive
                        ? 'bg-[#8c9cf5] text-[#0f111a] shadow-[0_0_20px_rgba(140,156,245,0.5)] scale-105'
                        : 'text-slate-400 group-hover:text-white group-hover:bg-[#2a3048]'
                    }`}
                  >
                    <Icon className="w-4 h-4" />
                  </div>
                  <span
                    className={`text-[9px] mt-0.5 font-bold tracking-tight ${
                      isActive ? 'text-[#a4b2f6]' : 'text-slate-400'
                    }`}
                  >
                    {route.shortLabel}
                  </span>
                </button>
              );
            })}
          </div>
        </nav>
      </div>

      {/* =================================================================
          MODAL DE BÚSQUEDA GLOBAL RÁPIDA SPA (CTRL + K)
         ================================================================= */}
      {isGlobalSearchOpen && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-md z-50 flex items-start justify-center pt-16 p-4">
          <div className="bg-[#202436] border border-[#2d334d] rounded-3xl max-w-lg w-full overflow-hidden shadow-2xl">
            <div className="p-3.5 border-b border-[#2d334d] flex items-center gap-2.5">
              <Search className="w-4 h-4 text-[#8c9cf5] shrink-0" />
              <input
                type="text"
                autoFocus
                value={globalSearchQuery}
                onChange={(e) => setGlobalSearchQuery(e.target.value)}
                placeholder="Buscar insumos, máquinas, notas, tareas o usuarios..."
                className="flex-1 bg-transparent text-xs text-white placeholder-slate-400 focus:outline-none"
              />
              <button
                onClick={() => setIsGlobalSearchOpen(false)}
                className="p-1.5 rounded-xl bg-[#161926] text-slate-400 hover:text-white"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>

            <div className="max-h-80 overflow-y-auto p-3 space-y-1.5">
              {!globalSearchQuery.trim() ? (
                <p className="text-center text-xs text-slate-400 py-8">
                  Escribe para buscar instantáneamente en todos los módulos
                  permitidos para tu rol.
                </p>
              ) : globalSearchResults.length === 0 ? (
                <p className="text-center text-xs text-slate-400 py-8">
                  No se encontraron coincidencias para "{globalSearchQuery}".
                </p>
              ) : (
                globalSearchResults.map((res) => (
                  <button
                    key={`${res.modulo}-${res.id}`}
                    onClick={() =>
                      navigateTo(res.routeId, { subTab: res.subTab })
                    }
                    className="w-full p-3 rounded-2xl bg-[#161926] hover:bg-[#1c2032] border border-[#2d334d] flex items-center justify-between gap-2 text-left transition"
                  >
                    <div className="min-w-0">
                      <p className="text-xs font-extrabold text-white truncate">
                        {res.titulo}
                      </p>
                      <p className="text-[10px] text-slate-400 truncate">
                        {res.subtitulo}
                      </p>
                    </div>
                    <span className="px-2 py-0.5 rounded-lg bg-[#8c9cf5]/15 text-[#a4b2f6] text-[10px] font-bold shrink-0">
                      {res.modulo}
                    </span>
                  </button>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      {/* =================================================================
          MODAL DE DETALLE COMPLETO DE EVIDENCIA FOTOGRÁFICA
         ================================================================= */}
      {detailEvidencia && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-md z-50 flex items-center justify-center p-4">
          <div className="bg-[#202436] border border-[#2d334d] rounded-3xl max-w-lg w-full max-h-[90vh] overflow-y-auto p-5 space-y-4 shadow-2xl">
            <div className="flex items-center justify-between gap-2 border-b border-[#2d334d] pb-3">
              <div>
                <span className="text-[10px] font-bold uppercase tracking-wider text-[#a4b2f6]">
                  Inspección Visual de Mantenimiento
                </span>
                <h3 className="text-base font-extrabold text-white">
                  {detailEvidencia.maquina}
                </h3>
              </div>
              <button
                onClick={() => setDetailEvidenciaId(null)}
                className="p-2 rounded-full bg-[#161926] text-slate-400 hover:text-white border border-[#2d334d]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="rounded-2xl overflow-hidden bg-[#0f111a] border border-[#2d334d]">
              <img
                src={detailEvidencia.imagen}
                alt={detailEvidencia.maquina}
                className="w-full max-h-[52vh] object-contain mx-auto"
              />
            </div>

            <div className="bg-[#161926] p-3.5 rounded-2xl border border-[#2d334d] flex items-center justify-between gap-3 flex-wrap">
              <div>
                <span className="text-[10px] text-slate-400 block">
                  Estado de Verificación:
                </span>
                <span
                  className={`inline-flex items-center gap-1 mt-0.5 text-xs font-extrabold ${
                    detailEvidencia.verificada
                      ? 'text-emerald-400'
                      : 'text-amber-300'
                  }`}
                >
                  {detailEvidencia.verificada ? (
                    <>
                      <CheckCircle2 className="w-4 h-4" /> Verificada y Aprobada
                    </>
                  ) : (
                    <>
                      <Clock className="w-4 h-4" /> Pendiente de Revisión
                    </>
                  )}
                </span>
              </div>

              {perms.evidencias.verify && (
                <button
                  onClick={() =>
                    handleToggleVerifyEvidencia(detailEvidencia.id)
                  }
                  className={`px-3.5 py-2 rounded-xl text-xs font-extrabold transition ${
                    detailEvidencia.verificada
                      ? 'bg-amber-500/20 text-amber-300 border border-amber-500/40 hover:bg-amber-500/30'
                      : 'bg-[#8c9cf5] text-[#0f111a] hover:bg-[#a4b2f6]'
                  }`}
                >
                  {detailEvidencia.verificada
                    ? 'Marcar Pendiente'
                    : 'Aprobar Evidencia'}
                </button>
              )}
            </div>

            <div className="grid grid-cols-2 gap-2.5 text-xs">
              <div className="bg-[#161926] p-3 rounded-2xl border border-[#2d334d]">
                <span className="text-[10px] text-slate-400 block">
                  Responsable Técnico
                </span>
                <strong className="text-white">
                  {detailEvidencia.responsable}
                </strong>
              </div>
              <div className="bg-[#161926] p-3 rounded-2xl border border-[#2d334d]">
                <span className="text-[10px] text-slate-400 block">
                  Fecha de Registro
                </span>
                <strong className="text-white">{detailEvidencia.fecha}</strong>
              </div>
            </div>

            <div className="bg-[#161926] p-3.5 rounded-2xl border border-[#2d334d] space-y-1">
              <span className="text-[10px] font-bold uppercase text-[#a4b2f6]">
                Observaciones Técnicas
              </span>
              <p className="text-xs text-slate-200 leading-relaxed">
                {detailEvidencia.observaciones}
              </p>
            </div>
          </div>
        </div>
      )}

      {/* =================================================================
          MODALES DE CREACIÓN Y EDICIÓN (CRUD)
         ================================================================= */}
      {activeModal && (
        <div className="fixed inset-0 bg-black/75 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-[#202436] border border-[#2d334d] rounded-3xl max-w-sm w-full max-h-[90vh] overflow-y-auto p-5 space-y-4 shadow-2xl">
            <div className="flex items-center justify-between border-b border-[#2d334d] pb-2.5">
              <h3 className="text-sm font-extrabold text-white">
                {activeModal === 'usuario' &&
                  (editingItem ? 'Editar Integrante' : 'Nuevo Integrante')}
                {activeModal === 'insumo' &&
                  (editingItem ? 'Editar Insumo' : 'Registrar Insumo')}
                {activeModal === 'maquina' &&
                  (editingItem
                    ? 'Editar Mantenimiento'
                    : 'Programar Mantenimiento')}
                {activeModal === 'evidencia' &&
                  (editingItem
                    ? 'Editar Evidencia'
                    : 'Subir Evidencia Fotográfica')}
                {activeModal === 'bitacora' &&
                  (editingItem
                    ? 'Editar Nota de Turno'
                    : 'Nueva Nota de Traspaso')}
                {activeModal === 'tarea' &&
                  (editingItem ? 'Editar Tarea' : 'Crear Nueva Tarea')}
                {activeModal === 'nuevo_chat' && 'Iniciar Conversación'}
              </h3>
              <button
                onClick={closeModals}
                className="p-1.5 rounded-full bg-[#161926] text-slate-400 hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* FORMULARIO USUARIO */}
            {activeModal === 'usuario' && (
              <form onSubmit={handleSaveUsuario} className="space-y-3">
                <div>
                  <label className="text-[11px] font-bold text-slate-300 block mb-1">
                    Nombre completo *
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="Ej: Benjamín Sepúlveda"
                    value={usuarioForm.nombre}
                    onChange={(e) =>
                      setUsuarioForm({ ...usuarioForm, nombre: e.target.value })
                    }
                    className="w-full bg-[#161926] border border-[#2d334d] rounded-xl p-2.5 text-xs text-white focus:outline-none focus:border-[#8c9cf5]"
                  />
                </div>
                <div>
                  <label className="text-[11px] font-bold text-slate-300 block mb-1">
                    Rol / Cargo
                  </label>
                  <select
                    value={usuarioForm.rolCargo}
                    onChange={(e) =>
                      setUsuarioForm({
                        ...usuarioForm,
                        rolCargo: e.target.value,
                      })
                    }
                    className="w-full bg-[#161926] border border-[#2d334d] rounded-xl p-2.5 text-xs text-white focus:outline-none focus:border-[#8c9cf5]"
                  >
                    <option value="Supervisor / Jefatura">
                      Supervisor / Jefatura
                    </option>
                    <option value="Encargado de Mantenimiento">
                      Encargado de Mantenimiento
                    </option>
                    <option value="Encargado de Bodega">
                      Encargado de Bodega
                    </option>
                    <option value="Operador de Turno">Operador de Turno</option>
                  </select>
                </div>
                <div>
                  <label className="text-[11px] font-bold text-slate-300 block mb-1">
                    Área o Turno
                  </label>
                  <input
                    type="text"
                    placeholder="Ej: Planta Línea 1 • Turno Mañana"
                    value={usuarioForm.areaTurno}
                    onChange={(e) =>
                      setUsuarioForm({
                        ...usuarioForm,
                        areaTurno: e.target.value,
                      })
                    }
                    className="w-full bg-[#161926] border border-[#2d334d] rounded-xl p-2.5 text-xs text-white focus:outline-none focus:border-[#8c9cf5]"
                  />
                </div>
                <label className="flex items-center gap-2 text-xs text-slate-200 cursor-pointer pt-1">
                  <input
                    type="checkbox"
                    checked={usuarioForm.activo}
                    onChange={(e) =>
                      setUsuarioForm({
                        ...usuarioForm,
                        activo: e.target.checked,
                      })
                    }
                    className="rounded accent-[#8c9cf5]"
                  />
                  <span>Usuario Activo en Planta</span>
                </label>
                <button
                  type="submit"
                  className="w-full py-2.5 rounded-2xl bg-[#8c9cf5] hover:bg-[#a4b2f6] text-[#0f111a] font-extrabold text-xs transition"
                >
                  Guardar Integrante
                </button>
              </form>
            )}

            {/* FORMULARIO INSUMO BODEGA */}
            {activeModal === 'insumo' && (
              <form onSubmit={handleSaveInsumo} className="space-y-3">
                <div>
                  <label className="text-[11px] font-bold text-slate-300 block mb-1">
                    Nombre del Insumo / Repuesto *
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="Ej: Rodamiento SKF 6205"
                    value={insumoForm.nombre}
                    onChange={(e) =>
                      setInsumoForm({ ...insumoForm, nombre: e.target.value })
                    }
                    className="w-full bg-[#161926] border border-[#2d334d] rounded-xl p-2.5 text-xs text-white focus:outline-none focus:border-[#8c9cf5]"
                  />
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="text-[11px] font-bold text-slate-300 block mb-1">
                      Código / SKU
                    </label>
                    <input
                      type="text"
                      placeholder="Ej: REP-014"
                      value={insumoForm.sku}
                      onChange={(e) =>
                        setInsumoForm({ ...insumoForm, sku: e.target.value })
                      }
                      className="w-full bg-[#161926] border border-[#2d334d] rounded-xl p-2.5 text-xs text-white focus:outline-none focus:border-[#8c9cf5]"
                    />
                  </div>
                  <div>
                    <label className="text-[11px] font-bold text-slate-300 block mb-1">
                      Categoría
                    </label>
                    <select
                      value={insumoForm.categoria}
                      onChange={(e) =>
                        setInsumoForm({
                          ...insumoForm,
                          categoria: e.target.value,
                        })
                      }
                      className="w-full bg-[#161926] border border-[#2d334d] rounded-xl p-2.5 text-xs text-white focus:outline-none focus:border-[#8c9cf5]"
                    >
                      <option value="Mecánica">Mecánica</option>
                      <option value="Eléctrica">Eléctrica</option>
                      <option value="Neumática">Neumática</option>
                      <option value="Lubricantes">Lubricantes</option>
                      <option value="Seguridad / EPP">Seguridad / EPP</option>
                    </select>
                  </div>
                </div>
                <div>
                  <label className="text-[11px] font-bold text-slate-300 block mb-1">
                    Ubicación en Bodega
                  </label>
                  <input
                    type="text"
                    placeholder="Ej: Pasillo B • Estante 3"
                    value={insumoForm.ubicacion}
                    onChange={(e) =>
                      setInsumoForm({
                        ...insumoForm,
                        ubicacion: e.target.value,
                      })
                    }
                    className="w-full bg-[#161926] border border-[#2d334d] rounded-xl p-2.5 text-xs text-white focus:outline-none focus:border-[#8c9cf5]"
                  />
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="text-[11px] font-bold text-slate-300 block mb-1">
                      Stock Actual *
                    </label>
                    <input
                      type="number"
                      min="0"
                      required
                      value={insumoForm.stock}
                      onChange={(e) =>
                        setInsumoForm({ ...insumoForm, stock: e.target.value })
                      }
                      className="w-full bg-[#161926] border border-[#2d334d] rounded-xl p-2.5 text-xs text-white focus:outline-none focus:border-[#8c9cf5]"
                    />
                  </div>
                  <div>
                    <label className="text-[11px] font-bold text-slate-300 block mb-1">
                      Stock Mínimo Crítico *
                    </label>
                    <input
                      type="number"
                      min="0"
                      required
                      value={insumoForm.stockMinimo}
                      onChange={(e) =>
                        setInsumoForm({
                          ...insumoForm,
                          stockMinimo: e.target.value,
                        })
                      }
                      className="w-full bg-[#161926] border border-[#2d334d] rounded-xl p-2.5 text-xs text-white focus:outline-none focus:border-[#8c9cf5]"
                    />
                  </div>
                </div>
                <button
                  type="submit"
                  className="w-full py-2.5 rounded-2xl bg-[#8c9cf5] hover:bg-[#a4b2f6] text-[#0f111a] font-extrabold text-xs transition"
                >
                  Guardar Insumo
                </button>
              </form>
            )}

            {/* FORMULARIO MANTENIMIENTO */}
            {activeModal === 'maquina' && (
              <form onSubmit={handleSaveMaquina} className="space-y-3">
                <div>
                  <label className="text-[11px] font-bold text-slate-300 block mb-1">
                    Nombre de Máquina *
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="Ej: Envasadora Rotativa Línea 1"
                    value={maquinaForm.maquina}
                    onChange={(e) =>
                      setMaquinaForm({
                        ...maquinaForm,
                        maquina: e.target.value,
                      })
                    }
                    className="w-full bg-[#161926] border border-[#2d334d] rounded-xl p-2.5 text-xs text-white focus:outline-none focus:border-[#8c9cf5]"
                  />
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="text-[11px] font-bold text-slate-300 block mb-1">
                      Código Activo
                    </label>
                    <input
                      type="text"
                      placeholder="Ej: MAQ-101"
                      value={maquinaForm.codigoActivo}
                      onChange={(e) =>
                        setMaquinaForm({
                          ...maquinaForm,
                          codigoActivo: e.target.value,
                        })
                      }
                      className="w-full bg-[#161926] border border-[#2d334d] rounded-xl p-2.5 text-xs text-white focus:outline-none focus:border-[#8c9cf5]"
                    />
                  </div>
                  <div>
                    <label className="text-[11px] font-bold text-slate-300 block mb-1">
                      Tipo
                    </label>
                    <select
                      value={maquinaForm.tipo}
                      onChange={(e) =>
                        setMaquinaForm({ ...maquinaForm, tipo: e.target.value })
                      }
                      className="w-full bg-[#161926] border border-[#2d334d] rounded-xl p-2.5 text-xs text-white focus:outline-none focus:border-[#8c9cf5]"
                    >
                      <option value="Preventivo">Preventivo</option>
                      <option value="Correctivo">Correctivo</option>
                    </select>
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="text-[11px] font-bold text-slate-300 block mb-1">
                      Fecha Programada
                    </label>
                    <input
                      type="date"
                      value={maquinaForm.fecha}
                      onChange={(e) =>
                        setMaquinaForm({
                          ...maquinaForm,
                          fecha: e.target.value,
                        })
                      }
                      className="w-full bg-[#161926] border border-[#2d334d] rounded-xl p-2.5 text-xs text-white focus:outline-none focus:border-[#8c9cf5]"
                    />
                  </div>
                  <div>
                    <label className="text-[11px] font-bold text-slate-300 block mb-1">
                      Estado
                    </label>
                    <select
                      value={maquinaForm.estado}
                      onChange={(e) =>
                        setMaquinaForm({
                          ...maquinaForm,
                          estado: e.target.value,
                        })
                      }
                      className="w-full bg-[#161926] border border-[#2d334d] rounded-xl p-2.5 text-xs text-white focus:outline-none focus:border-[#8c9cf5]"
                    >
                      <option value="Pendiente">Pendiente</option>
                      <option value="En Proceso">En Proceso</option>
                      <option value="Completado">Completado</option>
                    </select>
                  </div>
                </div>
                <div>
                  <label className="text-[11px] font-bold text-slate-300 block mb-1">
                    Técnico Asignado
                  </label>
                  {data.usuarios.length > 0 ? (
                    <select
                      value={maquinaForm.tecnico}
                      onChange={(e) =>
                        setMaquinaForm({
                          ...maquinaForm,
                          tecnico: e.target.value,
                        })
                      }
                      className="w-full bg-[#161926] border border-[#2d334d] rounded-xl p-2.5 text-xs text-white focus:outline-none focus:border-[#8c9cf5]"
                    >
                      <option value="">-- Seleccionar del equipo --</option>
                      {data.usuarios.map((u) => (
                        <option key={u.id} value={u.nombre}>
                          {u.nombre} ({u.rolCargo})
                        </option>
                      ))}
                    </select>
                  ) : (
                    <input
                      type="text"
                      placeholder="Nombre del técnico responsable..."
                      value={maquinaForm.tecnico}
                      onChange={(e) =>
                        setMaquinaForm({
                          ...maquinaForm,
                          tecnico: e.target.value,
                        })
                      }
                      className="w-full bg-[#161926] border border-[#2d334d] rounded-xl p-2.5 text-xs text-white focus:outline-none focus:border-[#8c9cf5]"
                    />
                  )}
                </div>
                <div>
                  <label className="text-[11px] font-bold text-slate-300 block mb-1">
                    Descripción Técnica
                  </label>
                  <textarea
                    rows="2"
                    placeholder="Detalle de la intervención o falla..."
                    value={maquinaForm.descripcion}
                    onChange={(e) =>
                      setMaquinaForm({
                        ...maquinaForm,
                        descripcion: e.target.value,
                      })
                    }
                    className="w-full bg-[#161926] border border-[#2d334d] rounded-xl p-2.5 text-xs text-white focus:outline-none focus:border-[#8c9cf5]"
                  />
                </div>
                <button
                  type="submit"
                  className="w-full py-2.5 rounded-2xl bg-[#8c9cf5] hover:bg-[#a4b2f6] text-[#0f111a] font-extrabold text-xs transition"
                >
                  Guardar Mantenimiento
                </button>
              </form>
            )}

            {/* FORMULARIO EVIDENCIA FOTOGRÁFICA */}
            {activeModal === 'evidencia' && (
              <form onSubmit={handleSaveEvidencia} className="space-y-3">
                <div>
                  <label className="text-[11px] font-bold text-slate-300 block mb-1">
                    Máquina / Trabajo Realizado *
                  </label>
                  <input
                    type="text"
                    required
                    list="maquinas-suggestions"
                    placeholder="Ej: Cambio de sellos Mezcladora B"
                    value={evidenciaForm.maquina}
                    onChange={(e) =>
                      setEvidenciaForm({
                        ...evidenciaForm,
                        maquina: e.target.value,
                      })
                    }
                    className="w-full bg-[#161926] border border-[#2d334d] rounded-xl p-2.5 text-xs text-white focus:outline-none focus:border-[#8c9cf5]"
                  />
                  <datalist id="maquinas-suggestions">
                    {data.maquinas.map((m) => (
                      <option
                        key={m.id}
                        value={`${m.maquina} (${m.codigoActivo})`}
                      />
                    ))}
                  </datalist>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="text-[11px] font-bold text-slate-300 block mb-1">
                      Responsable
                    </label>
                    {data.usuarios.length > 0 ? (
                      <select
                        value={evidenciaForm.responsable}
                        onChange={(e) =>
                          setEvidenciaForm({
                            ...evidenciaForm,
                            responsable: e.target.value,
                          })
                        }
                        className="w-full bg-[#161926] border border-[#2d334d] rounded-xl p-2.5 text-xs text-white focus:outline-none focus:border-[#8c9cf5]"
                      >
                        <option value="">{roleConfig.label}</option>
                        {data.usuarios.map((u) => (
                          <option key={u.id} value={u.nombre}>
                            {u.nombre}
                          </option>
                        ))}
                      </select>
                    ) : (
                      <input
                        type="text"
                        placeholder={roleConfig.label}
                        value={evidenciaForm.responsable}
                        onChange={(e) =>
                          setEvidenciaForm({
                            ...evidenciaForm,
                            responsable: e.target.value,
                          })
                        }
                        className="w-full bg-[#161926] border border-[#2d334d] rounded-xl p-2.5 text-xs text-white focus:outline-none focus:border-[#8c9cf5]"
                      />
                    )}
                  </div>
                  <div>
                    <label className="text-[11px] font-bold text-slate-300 block mb-1">
                      Fecha
                    </label>
                    <input
                      type="date"
                      value={evidenciaForm.fecha}
                      onChange={(e) =>
                        setEvidenciaForm({
                          ...evidenciaForm,
                          fecha: e.target.value,
                        })
                      }
                      className="w-full bg-[#161926] border border-[#2d334d] rounded-xl p-2.5 text-xs text-white focus:outline-none focus:border-[#8c9cf5]"
                    />
                  </div>
                </div>

                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <label className="text-[11px] font-bold text-slate-300">
                      Fotografía *
                    </label>
                    <div className="flex bg-[#161926] p-0.5 rounded-lg border border-[#2d334d] text-[10px] font-bold">
                      <button
                        type="button"
                        onClick={() =>
                          setEvidenciaForm({
                            ...evidenciaForm,
                            imagenMode: 'file',
                          })
                        }
                        className={`px-2 py-0.5 rounded-md transition ${
                          evidenciaForm.imagenMode === 'file'
                            ? 'bg-[#8c9cf5] text-[#0f111a]'
                            : 'text-slate-400'
                        }`}
                      >
                        Archivo
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          setEvidenciaForm({
                            ...evidenciaForm,
                            imagenMode: 'url',
                          })
                        }
                        className={`px-2 py-0.5 rounded-md transition ${
                          evidenciaForm.imagenMode === 'url'
                            ? 'bg-[#8c9cf5] text-[#0f111a]'
                            : 'text-slate-400'
                        }`}
                      >
                        URL
                      </button>
                    </div>
                  </div>

                  {evidenciaForm.imagenMode === 'file' ? (
                    <label className="block border-2 border-dashed border-[#2d334d] hover:border-[#8c9cf5] rounded-2xl p-3.5 text-center bg-[#161926] cursor-pointer transition">
                      <Upload className="w-5 h-5 text-[#8c9cf5] mx-auto mb-1" />
                      <span className="text-[11px] font-bold text-slate-200 block">
                        Seleccionar imagen desde dispositivo
                      </span>
                      <span className="text-[10px] text-slate-400">
                        JPG, PNG, WEBP
                      </span>
                      <input
                        type="file"
                        accept="image/*"
                        onChange={handleEvidenciaFileChange}
                        className="hidden"
                      />
                    </label>
                  ) : (
                    <div className="relative">
                      <LinkIcon className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                      <input
                        type="url"
                        placeholder="https://ejemplo.com/foto-maquina.jpg"
                        value={evidenciaForm.imagen}
                        onChange={(e) =>
                          setEvidenciaForm({
                            ...evidenciaForm,
                            imagen: e.target.value,
                          })
                        }
                        className="w-full bg-[#161926] border border-[#2d334d] rounded-xl pl-8 pr-3 py-2 text-xs text-white focus:outline-none focus:border-[#8c9cf5]"
                      />
                    </div>
                  )}

                  {evidenciaForm.imagen && (
                    <div className="relative rounded-2xl overflow-hidden border border-[#2d334d] bg-[#0f111a]">
                      <img
                        src={evidenciaForm.imagen}
                        alt="Vista previa"
                        className="w-full h-32 object-cover"
                      />
                      <button
                        type="button"
                        onClick={() =>
                          setEvidenciaForm({ ...evidenciaForm, imagen: '' })
                        }
                        className="absolute top-2 right-2 p-1 rounded-full bg-black/70 text-white hover:bg-red-500 transition"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  )}
                </div>

                <div>
                  <label className="text-[11px] font-bold text-slate-300 block mb-1">
                    Observaciones Técnicas
                  </label>
                  <textarea
                    rows="2"
                    placeholder="Describe el estado del equipo tras la intervención..."
                    value={evidenciaForm.observaciones}
                    onChange={(e) =>
                      setEvidenciaForm({
                        ...evidenciaForm,
                        observaciones: e.target.value,
                      })
                    }
                    className="w-full bg-[#161926] border border-[#2d334d] rounded-xl p-2.5 text-xs text-white focus:outline-none focus:border-[#8c9cf5]"
                  />
                </div>

                <button
                  type="submit"
                  className="w-full py-2.5 rounded-2xl bg-[#8c9cf5] hover:bg-[#a4b2f6] text-[#0f111a] font-extrabold text-xs transition"
                >
                  Guardar Evidencia
                </button>
              </form>
            )}

            {/* FORMULARIO BITÁCORA DE TRASPASO DE TURNO */}
            {activeModal === 'bitacora' && (
              <form onSubmit={handleSaveBitacora} className="space-y-3">
                <div>
                  <label className="text-[11px] font-bold text-slate-300 block mb-1">
                    Asunto / Título *
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="Ej: Calibración pendiente en Línea 2"
                    value={bitacoraForm.titulo}
                    onChange={(e) =>
                      setBitacoraForm({
                        ...bitacoraForm,
                        titulo: e.target.value,
                      })
                    }
                    className="w-full bg-[#161926] border border-[#2d334d] rounded-xl p-2.5 text-xs text-white focus:outline-none focus:border-[#8c9cf5]"
                  />
                </div>

                <div>
                  <label className="text-[11px] font-bold text-slate-300 block mb-1">
                    Nivel de Prioridad *
                  </label>
                  <div className="grid grid-cols-4 gap-1.5">
                    {['Baja', 'Media', 'Alta', 'Urgente'].map((prio) => (
                      <button
                        type="button"
                        key={prio}
                        onClick={() =>
                          setBitacoraForm({ ...bitacoraForm, prioridad: prio })
                        }
                        className={`py-2 rounded-xl text-[11px] font-extrabold border transition ${
                          bitacoraForm.prioridad === prio
                            ? getPriorityBadge(prio) + ' scale-[1.03]'
                            : 'bg-[#161926] text-slate-400 border-[#2d334d]'
                        }`}
                      >
                        {prio}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="text-[11px] font-bold text-slate-300 block mb-1">
                      Turno
                    </label>
                    <select
                      value={bitacoraForm.turno}
                      onChange={(e) =>
                        setBitacoraForm({
                          ...bitacoraForm,
                          turno: e.target.value,
                        })
                      }
                      className="w-full bg-[#161926] border border-[#2d334d] rounded-xl p-2.5 text-xs text-white focus:outline-none focus:border-[#8c9cf5]"
                    >
                      <option value="Mañana">Mañana</option>
                      <option value="Tarde">Tarde</option>
                      <option value="Noche">Noche</option>
                    </select>
                  </div>
                  <div>
                    <label className="text-[11px] font-bold text-slate-300 block mb-1">
                      Autor
                    </label>
                    {data.usuarios.length > 0 ? (
                      <select
                        value={bitacoraForm.autor}
                        onChange={(e) =>
                          setBitacoraForm({
                            ...bitacoraForm,
                            autor: e.target.value,
                          })
                        }
                        className="w-full bg-[#161926] border border-[#2d334d] rounded-xl p-2.5 text-xs text-white focus:outline-none focus:border-[#8c9cf5]"
                      >
                        <option value="">{roleConfig.label}</option>
                        {data.usuarios.map((u) => (
                          <option key={u.id} value={u.nombre}>
                            {u.nombre}
                          </option>
                        ))}
                      </select>
                    ) : (
                      <input
                        type="text"
                        placeholder={roleConfig.label}
                        value={bitacoraForm.autor}
                        onChange={(e) =>
                          setBitacoraForm({
                            ...bitacoraForm,
                            autor: e.target.value,
                          })
                        }
                        className="w-full bg-[#161926] border border-[#2d334d] rounded-xl p-2.5 text-xs text-white focus:outline-none focus:border-[#8c9cf5]"
                      />
                    )}
                  </div>
                </div>

                <div>
                  <label className="text-[11px] font-bold text-slate-300 block mb-1">
                    Detalle del Traspaso *
                  </label>
                  <textarea
                    rows="3"
                    required
                    placeholder="Indica novedades, estado de máquinas y pendientes para el siguiente turno..."
                    value={bitacoraForm.detalle}
                    onChange={(e) =>
                      setBitacoraForm({
                        ...bitacoraForm,
                        detalle: e.target.value,
                      })
                    }
                    className="w-full bg-[#161926] border border-[#2d334d] rounded-xl p-2.5 text-xs text-white focus:outline-none focus:border-[#8c9cf5]"
                  />
                </div>

                <button
                  type="submit"
                  className="w-full py-2.5 rounded-2xl bg-[#8c9cf5] hover:bg-[#a4b2f6] text-[#0f111a] font-extrabold text-xs transition"
                >
                  Guardar en Bitácora
                </button>
              </form>
            )}

            {/* FORMULARIO TAREA */}
            {activeModal === 'tarea' && (
              <form onSubmit={handleSaveTarea} className="space-y-3">
                <div>
                  <label className="text-[11px] font-bold text-slate-300 block mb-1">
                    Título de la Tarea *
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="Ej: Revisar presión de compresor"
                    value={tareaForm.titulo}
                    onChange={(e) =>
                      setTareaForm({ ...tareaForm, titulo: e.target.value })
                    }
                    className="w-full bg-[#161926] border border-[#2d334d] rounded-xl p-2.5 text-xs text-white focus:outline-none focus:border-[#8c9cf5]"
                  />
                </div>
                <div>
                  <label className="text-[11px] font-bold text-slate-300 block mb-1">
                    Descripción / Instrucciones
                  </label>
                  <textarea
                    rows="2"
                    placeholder="Detalles operativos..."
                    value={tareaForm.descripcion}
                    onChange={(e) =>
                      setTareaForm({
                        ...tareaForm,
                        descripcion: e.target.value,
                      })
                    }
                    className="w-full bg-[#161926] border border-[#2d334d] rounded-xl p-2.5 text-xs text-white focus:outline-none focus:border-[#8c9cf5]"
                  />
                </div>
                <div>
                  <label className="text-[11px] font-bold text-slate-300 block mb-1">
                    Responsable Asignado
                  </label>
                  {data.usuarios.length > 0 ? (
                    <select
                      value={tareaForm.responsable}
                      onChange={(e) =>
                        setTareaForm({
                          ...tareaForm,
                          responsable: e.target.value,
                        })
                      }
                      className="w-full bg-[#161926] border border-[#2d334d] rounded-xl p-2.5 text-xs text-white focus:outline-none focus:border-[#8c9cf5]"
                    >
                      <option value="">-- Seleccionar integrante --</option>
                      {data.usuarios.map((u) => (
                        <option key={u.id} value={u.nombre}>
                          {u.nombre} ({u.rolCargo})
                        </option>
                      ))}
                    </select>
                  ) : (
                    <input
                      type="text"
                      placeholder="Nombre del responsable..."
                      value={tareaForm.responsable}
                      onChange={(e) =>
                        setTareaForm({
                          ...tareaForm,
                          responsable: e.target.value,
                        })
                      }
                      className="w-full bg-[#161926] border border-[#2d334d] rounded-xl p-2.5 text-xs text-white focus:outline-none focus:border-[#8c9cf5]"
                    />
                  )}
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="text-[11px] font-bold text-slate-300 block mb-1">
                      Prioridad
                    </label>
                    <select
                      value={tareaForm.prioridad}
                      onChange={(e) =>
                        setTareaForm({
                          ...tareaForm,
                          prioridad: e.target.value,
                        })
                      }
                      className="w-full bg-[#161926] border border-[#2d334d] rounded-xl p-2.5 text-xs text-white focus:outline-none focus:border-[#8c9cf5]"
                    >
                      <option value="Baja">Baja</option>
                      <option value="Media">Media</option>
                      <option value="Alta">Alta</option>
                      <option value="Urgente">Urgente</option>
                    </select>
                  </div>
                  <div>
                    <label className="text-[11px] font-bold text-slate-300 block mb-1">
                      Estado Inicial
                    </label>
                    <select
                      value={tareaForm.estado}
                      onChange={(e) =>
                        setTareaForm({ ...tareaForm, estado: e.target.value })
                      }
                      className="w-full bg-[#161926] border border-[#2d334d] rounded-xl p-2.5 text-xs text-white focus:outline-none focus:border-[#8c9cf5]"
                    >
                      <option value="Pendiente">Pendiente</option>
                      <option value="En Progreso">En Progreso</option>
                      <option value="Completada">Completada</option>
                    </select>
                  </div>
                </div>
                <button
                  type="submit"
                  className="w-full py-2.5 rounded-2xl bg-[#8c9cf5] hover:bg-[#a4b2f6] text-[#0f111a] font-extrabold text-xs transition"
                >
                  Guardar Tarea
                </button>
              </form>
            )}

            {/* FORMULARIO NUEVO CHAT */}
            {activeModal === 'nuevo_chat' && (
              <form onSubmit={handleCreateChat} className="space-y-3">
                <div className="bg-[#161926] p-1 rounded-xl border border-[#2d334d] flex gap-1 text-xs font-bold">
                  <button
                    type="button"
                    onClick={() =>
                      setChatForm({
                        ...chatForm,
                        tipo: 'individual',
                        selectedUserIds: [],
                      })
                    }
                    className={`flex-1 py-1.5 rounded-lg transition ${
                      chatForm.tipo === 'individual'
                        ? 'bg-[#8c9cf5] text-[#0f111a]'
                        : 'text-slate-400'
                    }`}
                  >
                    Chat Individual
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      setChatForm({
                        ...chatForm,
                        tipo: 'grupal',
                        selectedUserIds: [],
                      })
                    }
                    className={`flex-1 py-1.5 rounded-lg transition ${
                      chatForm.tipo === 'grupal'
                        ? 'bg-[#8c9cf5] text-[#0f111a]'
                        : 'text-slate-400'
                    }`}
                  >
                    Canal Grupal
                  </button>
                </div>

                {data.usuarios.length > 0 && (
                  <div className="space-y-1.5">
                    <label className="text-[11px] font-bold text-slate-300 block">
                      Seleccionar Integrantes (
                      {chatForm.tipo === 'individual'
                        ? '1 usuario'
                        : 'múltiples'}
                      ):
                    </label>
                    <div className="max-h-32 overflow-y-auto space-y-1 bg-[#161926] p-2 rounded-2xl border border-[#2d334d]">
                      {data.usuarios.map((u) => {
                        const selected = chatForm.selectedUserIds.includes(
                          u.id
                        );
                        return (
                          <button
                            type="button"
                            key={u.id}
                            onClick={() => toggleChatUserSelection(u.id)}
                            className={`w-full flex items-center justify-between px-2.5 py-1.5 rounded-xl text-left text-xs transition ${
                              selected
                                ? 'bg-[#8c9cf5]/20 text-[#a4b2f6] border border-[#8c9cf5]/40 font-bold'
                                : 'text-slate-300 hover:bg-[#202436]'
                            }`}
                          >
                            <span className="truncate">{u.nombre}</span>
                            <span className="text-[9px] text-slate-400 shrink-0">
                              {u.rolCargo}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}

                <div>
                  <label className="text-[11px] font-bold text-slate-300 block mb-1">
                    {data.usuarios.length > 0
                      ? 'Nombre del Canal o Contacto (opcional si elegiste usuario)'
                      : 'Nombre del Contacto o Canal *'}
                  </label>
                  <input
                    type="text"
                    placeholder={
                      chatForm.tipo === 'individual'
                        ? 'Ej: Johan Escobedo'
                        : 'Ej: Coordinación Mantenimiento Planta'
                    }
                    value={chatForm.nombreCanal}
                    onChange={(e) =>
                      setChatForm({ ...chatForm, nombreCanal: e.target.value })
                    }
                    className="w-full bg-[#161926] border border-[#2d334d] rounded-xl p-2.5 text-xs text-white focus:outline-none focus:border-[#8c9cf5]"
                  />
                </div>

                <button
                  type="submit"
                  className="w-full py-2.5 rounded-2xl bg-[#8c9cf5] hover:bg-[#a4b2f6] text-[#0f111a] font-extrabold text-xs transition"
                >
                  Iniciar Conversación
                </button>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
