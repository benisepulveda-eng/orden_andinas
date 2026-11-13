import React, { useState, useEffect, useMemo } from 'react';
import {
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
  Smartphone,
  Monitor,
  RotateCcw,
  Search,
  Send,
  ArrowLeft,
  X,
  Upload,
  Link as LinkIcon,
  MapPin,
  Hash,
  Calendar,
  UserCheck,
  Check,
  AlertCircle,
  Layers
} from 'lucide-react';

// Clave de persistencia local (inicia 100% vacía la primera vez)
const STORAGE_KEY = 'orden_andinas_clean_state';

const EMPTY_STATE = {
  usuarios: [],
  insumos: [],
  maquinas: [],
  evidencias: [],
  bitacora: [],
  tareas: [],
  chats: []
};

// Configuración de Roles y Matriz de Permisos (RBAC)
const ROLES_CONFIG = {
  Supervisor: {
    id: 'Supervisor',
    label: 'Supervisor / Jefatura',
    shortLabel: 'Supervisor',
    badgeText: 'Acceso Total • CRUD Completo y Verificación',
    badgeStyle: 'bg-[#8c9cf5]/20 text-[#a4b2f6] border-[#8c9cf5]/40',
    tabs: ['usuarios', 'bodega', 'mantenimiento', 'evidencias', 'bitacora', 'tareas_chat'],
    permissions: {
      usuarios: { create: true, edit: true, delete: true },
      bodega: { create: true, edit: true, delete: true, stockMove: true },
      mantenimiento: { create: true, edit: true, delete: true },
      evidencias: { create: true, edit: true, delete: true, verify: true },
      bitacora: { create: true, edit: true, delete: true },
      tareas: { create: true, edit: true, delete: true, status: true },
      chat: { createChat: true, deleteChat: true, send: true, editMsg: true, deleteMsg: true }
    }
  },
  Mantenimiento: {
    id: 'Mantenimiento',
    label: 'Encargado de Mantenimiento',
    shortLabel: 'Mantenimiento',
    badgeText: 'Perfil Técnico • Equipos, Evidencias y Bitácora',
    badgeStyle: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30',
    tabs: ['mantenimiento', 'evidencias', 'bitacora', 'tareas_chat'],
    permissions: {
      usuarios: { create: false, edit: false, delete: false },
      bodega: { create: false, edit: false, delete: false, stockMove: false },
      mantenimiento: { create: true, edit: true, delete: true },
      evidencias: { create: true, edit: true, delete: true, verify: false },
      bitacora: { create: true, edit: true, delete: false },
      tareas: { create: false, edit: false, delete: false, status: true },
      chat: { createChat: true, deleteChat: false, send: true, editMsg: true, deleteMsg: true }
    }
  },
  Bodega: {
    id: 'Bodega',
    label: 'Encargado de Bodega',
    shortLabel: 'Bodega',
    badgeText: 'Perfil Logística • Control Total de Inventario',
    badgeStyle: 'bg-amber-500/15 text-amber-300 border-amber-500/30',
    tabs: ['bodega', 'bitacora', 'tareas_chat'],
    permissions: {
      usuarios: { create: false, edit: false, delete: false },
      bodega: { create: true, edit: true, delete: true, stockMove: true },
      mantenimiento: { create: false, edit: false, delete: false },
      evidencias: { create: false, edit: false, delete: false, verify: false },
      bitacora: { create: true, edit: false, delete: false },
      tareas: { create: false, edit: false, delete: false, status: true },
      chat: { createChat: true, deleteChat: false, send: true, editMsg: true, deleteMsg: true }
    }
  },
  Operador: {
    id: 'Operador',
    label: 'Operador de Turno',
    shortLabel: 'Operador',
    badgeText: 'Vista Operativa Simplificada • Solo Registro y Ejecución',
    badgeStyle: 'bg-sky-500/15 text-sky-300 border-sky-500/30',
    tabs: ['bitacora', 'evidencias', 'tareas_chat'],
    permissions: {
      usuarios: { create: false, edit: false, delete: false },
      bodega: { create: false, edit: false, delete: false, stockMove: false },
      mantenimiento: { create: false, edit: false, delete: false },
      evidencias: { create: true, edit: false, delete: false, verify: false },
      bitacora: { create: true, edit: false, delete: false },
      tareas: { create: false, edit: false, delete: false, status: true },
      chat: { createChat: true, deleteChat: false, send: true, editMsg: false, deleteMsg: false }
    }
  }
};

// Definición de pestañas para la barra flotante inferior
const ALL_TABS = [
  { id: 'usuarios', label: 'Usuarios', shortLabel: 'Usuarios', icon: Users },
  { id: 'bodega', label: 'Bodega', shortLabel: 'Bodega', icon: Package },
  { id: 'mantenimiento', label: 'Mantenimiento', shortLabel: 'Mantenc.', icon: Wrench },
  { id: 'evidencias', label: 'Evidencias', shortLabel: 'Evidencia', icon: Camera },
  { id: 'bitacora', label: 'Bitácora', shortLabel: 'Bitácora', icon: BookOpen },
  { id: 'tareas_chat', label: 'Tareas & Chat', shortLabel: 'Tareas/Chat', icon: MessageSquare }
];

// Cargar estado inicial desde localStorage o vacío
function loadInitialState() {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved) {
      const parsed = JSON.parse(saved);
      return {
        usuarios: Array.isArray(parsed.usuarios) ? parsed.usuarios : [],
        insumos: Array.isArray(parsed.insumos) ? parsed.insumos : [],
        maquinas: Array.isArray(parsed.maquinas) ? parsed.maquinas : [],
        evidencias: Array.isArray(parsed.evidencias) ? parsed.evidencias : [],
        bitacora: Array.isArray(parsed.bitacora) ? parsed.bitacora : [],
        tareas: Array.isArray(parsed.tareas) ? parsed.tareas : [],
        chats: Array.isArray(parsed.chats) ? parsed.chats : []
      };
    }
  } catch (err) {
    console.error('Error leyendo localStorage:', err);
  }
  return EMPTY_STATE;
}

export default function App() {
  // Estado persistente de datos (inicia 100% vacío)
  const [data, setData] = useState(loadInitialState);

  // Estado de interfaz, rol y navegación
  const [activeRole, setActiveRole] = useState('Supervisor');
  const [activeTab, setActiveTab] = useState('bodega');
  const [isMobileView, setIsMobileView] = useState(true);
  const [toast, setToast] = useState(null);
  const [confirmReset, setConfirmReset] = useState(false);

  // Sub-navegación y filtros
  const [tareasChatSubTab, setTareasChatSubTab] = useState('tareas'); // 'tareas' | 'chat'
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
    activo: true
  });

  const [insumoForm, setInsumoForm] = useState({
    nombre: '',
    sku: '',
    categoria: 'Mecánica',
    ubicacion: '',
    stock: 0,
    stockMinimo: 5
  });

  const [maquinaForm, setMaquinaForm] = useState({
    maquina: '',
    codigoActivo: '',
    tipo: 'Preventivo',
    fecha: '',
    tecnico: '',
    estado: 'Pendiente',
    descripcion: ''
  });

  const [evidenciaForm, setEvidenciaForm] = useState({
    maquina: '',
    responsable: '',
    fecha: new Date().toISOString().split('T')[0],
    imagenMode: 'file', // 'file' | 'url'
    imagen: '',
    observaciones: '',
    verificada: false
  });

  const [bitacoraForm, setBitacoraForm] = useState({
    titulo: '',
    prioridad: 'Media',
    turno: 'Mañana',
    autor: '',
    detalle: ''
  });

  const [tareaForm, setTareaForm] = useState({
    titulo: '',
    descripcion: '',
    responsable: '',
    prioridad: 'Media',
    estado: 'Pendiente'
  });

  const [chatForm, setChatForm] = useState({
    tipo: 'individual', // 'individual' | 'grupal'
    nombreCanal: '',
    selectedUserIds: []
  });

  // Guardar automáticamente en localStorage cuando cambie data
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    } catch (err) {
      console.error('Error guardando en localStorage:', err);
    }
  }, [data]);

  const roleConfig = ROLES_CONFIG[activeRole];
  const perms = roleConfig.permissions;

  // Función auxiliar para notificaciones Toast
  const triggerToast = (message, type = 'success') => {
    setToast({ id: Date.now(), message, type });
    setTimeout(() => {
      setToast((prev) => (prev && prev.message === message ? null : prev));
    }, 3000);
  };

  // Cambio de Rol con ajuste automático de pestaña permitida
  const handleRoleChange = (newRole) => {
    setActiveRole(newRole);
    const nextConfig = ROLES_CONFIG[newRole];
    if (!nextConfig.tabs.includes(activeTab)) {
      setActiveTab(nextConfig.tabs[0]);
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

  // Cerrar y limpiar todos los modales
  const closeModals = () => {
    setActiveModal(null);
    setEditingItem(null);
    setUsuarioForm({ nombre: '', rolCargo: 'Operador de Turno', areaTurno: 'Planta • Turno Mañana', activo: true });
    setInsumoForm({ nombre: '', sku: '', categoria: 'Mecánica', ubicacion: '', stock: 0, stockMinimo: 5 });
    setMaquinaForm({ maquina: '', codigoActivo: '', tipo: 'Preventivo', fecha: '', tecnico: '', estado: 'Pendiente', descripcion: '' });
    setEvidenciaForm({
      maquina: '',
      responsable: '',
      fecha: new Date().toISOString().split('T')[0],
      imagenMode: 'file',
      imagen: '',
      observaciones: '',
      verificada: false
    });
    setBitacoraForm({ titulo: '', prioridad: 'Media', turno: 'Mañana', autor: '', detalle: '' });
    setTareaForm({ titulo: '', descripcion: '', responsable: '', prioridad: 'Media', estado: 'Pendiente' });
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
        activo: item.activo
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
        usuarios: prev.usuarios.map((u) => (u.id === editingItem.id ? { ...u, ...usuarioForm } : u))
      }));
      triggerToast('Usuario actualizado correctamente');
    } else {
      const nuevoUsuario = {
        id: `USR-${Date.now()}`,
        ...usuarioForm
      };
      setData((prev) => ({
        ...prev,
        usuarios: [nuevoUsuario, ...prev.usuarios]
      }));
      triggerToast('Integrante agregado al equipo');
    }
    closeModals();
  };

  const handleDeleteUsuario = (id) => {
    setData((prev) => ({
      ...prev,
      usuarios: prev.usuarios.filter((u) => u.id !== id)
    }));
    triggerToast('Usuario eliminado', 'info');
  };

  const handleToggleUsuarioEstado = (id) => {
    setData((prev) => ({
      ...prev,
      usuarios: prev.usuarios.map((u) => (u.id === id ? { ...u, activo: !u.activo } : u))
    }));
    triggerToast('Estado del usuario actualizado');
  };

  // ==========================================
  // 2. CRUD BODEGA (INVENTARIO)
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
        stockMinimo: item.stockMinimo
      });
    }
    setActiveModal('insumo');
  };

  const handleSaveInsumo = (e) => {
    e.preventDefault();
    if (!insumoForm.nombre.trim()) return;

    const cleanInsumo = {
      ...insumoForm,
      sku: insumoForm.sku.trim() || `SKU-${Math.floor(1000 + Math.random() * 9000)}`,
      ubicacion: insumoForm.ubicacion.trim() || 'Bodega General',
      stock: Math.max(0, Number(insumoForm.stock) || 0),
      stockMinimo: Math.max(0, Number(insumoForm.stockMinimo) || 0)
    };

    if (editingItem) {
      setData((prev) => ({
        ...prev,
        insumos: prev.insumos.map((ins) => (ins.id === editingItem.id ? { ...ins, ...cleanInsumo } : ins))
      }));
      triggerToast('Insumo actualizado en bodega');
    } else {
      setData((prev) => ({
        ...prev,
        insumos: [{ id: `INS-${Date.now()}`, ...cleanInsumo }, ...prev.insumos]
      }));
      triggerToast('Insumo registrado en bodega');
    }
    closeModals();
  };

  const handleStockMovement = (id, delta) => {
    setData((prev) => ({
      ...prev,
      insumos: prev.insumos.map((ins) => {
        if (ins.id !== id) return ins;
        const nextStock = Math.max(0, ins.stock + delta);
        return { ...ins, stock: nextStock };
      })
    }));
    triggerToast(delta > 0 ? '+1 Entrada registrada' : '-1 Salida registrada');
  };

  const handleDeleteInsumo = (id) => {
    setData((prev) => ({
      ...prev,
      insumos: prev.insumos.filter((ins) => ins.id !== id)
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
        descripcion: item.descripcion
      });
    }
    setActiveModal('maquina');
  };

  const handleSaveMaquina = (e) => {
    e.preventDefault();
    if (!maquinaForm.maquina.trim()) return;

    const cleanMaq = {
      ...maquinaForm,
      codigoActivo: maquinaForm.codigoActivo.trim() || `ACT-${Math.floor(100 + Math.random() * 900)}`,
      tecnico: maquinaForm.tecnico.trim() || 'Por asignar'
    };

    if (editingItem) {
      setData((prev) => ({
        ...prev,
        maquinas: prev.maquinas.map((m) => (m.id === editingItem.id ? { ...m, ...cleanMaq } : m))
      }));
      triggerToast('Registro de mantenimiento actualizado');
    } else {
      setData((prev) => ({
        ...prev,
        maquinas: [{ id: `MNT-${Date.now()}`, ...cleanMaq }, ...prev.maquinas]
      }));
      triggerToast('Mantenimiento registrado');
    }
    closeModals();
  };

  const handleDeleteMaquina = (id) => {
    setData((prev) => ({
      ...prev,
      maquinas: prev.maquinas.filter((m) => m.id !== id)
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
        verificada: item.verificada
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
      observaciones: evidenciaForm.observaciones.trim() || 'Sin observaciones adicionales.',
      verificada: Boolean(evidenciaForm.verificada)
    };

    if (editingItem) {
      setData((prev) => ({
        ...prev,
        evidencias: prev.evidencias.map((ev) => (ev.id === editingItem.id ? { ...ev, ...cleanEv } : ev))
      }));
      triggerToast('Evidencia fotográfica actualizada');
    } else {
      setData((prev) => ({
        ...prev,
        evidencias: [{ id: `EVI-${Date.now()}`, ...cleanEv }, ...prev.evidencias]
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
        triggerToast(nextState ? 'Evidencia aprobada y verificada' : 'Marcada como pendiente de revisión');
        return { ...ev, verificada: nextState };
      })
    }));
  };

  const handleDeleteEvidencia = (id) => {
    setData((prev) => ({
      ...prev,
      evidencias: prev.evidencias.filter((ev) => ev.id !== id)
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
        detalle: item.detalle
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
      hora: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      fecha: new Date().toLocaleDateString()
    };

    if (editingItem) {
      setData((prev) => ({
        ...prev,
        bitacora: prev.bitacora.map((b) =>
          b.id === editingItem.id ? { ...b, ...cleanBit, fecha: b.fecha, hora: b.hora } : b
        )
      }));
      triggerToast('Nota de bitácora actualizada');
    } else {
      setData((prev) => ({
        ...prev,
        bitacora: [{ id: `BIT-${Date.now()}`, ...cleanBit }, ...prev.bitacora]
      }));
      triggerToast('Novedad registrada en bitácora');
    }
    closeModals();
  };

  const handleDeleteBitacora = (id) => {
    setData((prev) => ({
      ...prev,
      bitacora: prev.bitacora.filter((b) => b.id !== id)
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
        estado: item.estado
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
      estado: tareaForm.estado
    };

    if (editingItem) {
      setData((prev) => ({
        ...prev,
        tareas: prev.tareas.map((t) => (t.id === editingItem.id ? { ...t, ...cleanTarea } : t))
      }));
      triggerToast('Tarea actualizada');
    } else {
      setData((prev) => ({
        ...prev,
        tareas: [{ id: `TAR-${Date.now()}`, ...cleanTarea }, ...prev.tareas]
      }));
      triggerToast('Tarea creada y asignada');
    }
    closeModals();
  };

  const handleChangeTareaEstado = (id, nuevoEstado) => {
    setData((prev) => ({
      ...prev,
      tareas: prev.tareas.map((t) => (t.id === id ? { ...t, estado: nuevoEstado } : t))
    }));
    triggerToast(`Estado: ${nuevoEstado}`);
  };

  const handleDeleteTarea = (id) => {
    setData((prev) => ({
      ...prev,
      tareas: prev.tareas.filter((t) => t.id !== id)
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
          : [...prev.selectedUserIds, userId]
      };
    });
  };

  const handleCreateChat = (e) => {
    e.preventDefault();
    const selectedUsers = data.usuarios.filter((u) => chatForm.selectedUserIds.includes(u.id));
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
      mensajes: []
    };

    setData((prev) => ({
      ...prev,
      chats: [nuevoChat, ...prev.chats]
    }));
    setSelectedChatId(nuevoChat.id);
    closeModals();
    triggerToast('Conversación iniciada');
  };

  const handleDeleteChat = (chatId) => {
    setData((prev) => ({
      ...prev,
      chats: prev.chats.filter((c) => c.id !== chatId)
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
      hora: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      editado: false
    };

    setData((prev) => ({
      ...prev,
      chats: prev.chats.map((c) =>
        c.id === selectedChatId ? { ...c, mensajes: [...c.mensajes, newMsg] } : c
      )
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
                m.id === msgId ? { ...m, texto: editingMsgText.trim(), editado: true } : m
              )
            }
          : c
      )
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
      )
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

  const criticalInsumosCount = useMemo(
    () => data.insumos.filter((i) => i.stock <= i.stockMinimo).length,
    [data.insumos]
  );

  const filteredMaquinas = useMemo(() => {
    if (mantFilter === 'todos') return data.maquinas;
    return data.maquinas.filter((m) => m.estado === mantFilter);
  }, [data.maquinas, mantFilter]);

  const filteredBitacora = useMemo(() => {
    return data.bitacora.filter((b) => {
      const passPrio = bitacoraPrioFilter === 'Todas' || b.prioridad === bitacoraPrioFilter;
      const passTurno = bitacoraTurnoFilter === 'Todos' || b.turno === bitacoraTurnoFilter;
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

  const visibleTabs = useMemo(
    () => ALL_TABS.filter((t) => roleConfig.tabs.includes(t.id)),
    [roleConfig]
  );

  // Estilos de prioridad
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
    <div className="min-h-screen bg-[#0f111a] text-slate-100 flex items-center justify-center p-0 sm:p-4 md:p-6 font-sans selection:bg-[#8c9cf5] selection:text-[#0f111a]">
      {/* Notificación Toast Flotante */}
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

      {/* Contenedor Principal (Alterna entre Vista Móvil y Vista Escritorio/PC) */}
      <div
        className={`w-full bg-[#161926] flex flex-col transition-all duration-300 relative overflow-hidden ${
          isMobileView
            ? 'max-w-[430px] h-screen sm:h-[850px] sm:rounded-[44px] sm:border-[8px] sm:border-[#202436] shadow-[0_25px_70px_rgba(0,0,0,0.85)]'
            : 'max-w-6xl min-h-screen sm:min-h-[800px] sm:rounded-3xl border border-[#2d334d] shadow-2xl'
        }`}
      >
        {/* Barra de estado decorativa en Vista Móvil */}
        {isMobileView && (
          <div className="hidden sm:flex items-center justify-between px-7 pt-3 pb-1 text-[11px] font-semibold text-slate-400 select-none">
            <span>09:41</span>
            <div className="w-24 h-4 bg-[#0f111a] rounded-full border border-[#2d334d]" />
            <span className="text-[#a4b2f6] font-bold">OrdenOS</span>
          </div>
        )}

        {/* ENCABEZADO SUPERIOR */}
        <header className="px-4 pt-3 pb-3 bg-[#161926]/95 backdrop-blur-md border-b border-[#2d334d] z-20 space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            {/* Identidad de la App */}
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-9 h-9 rounded-2xl bg-gradient-to-br from-[#8c9cf5] to-[#a4b2f6] flex items-center justify-center text-[#0f111a] font-black text-sm shrink-0 shadow-[0_0_20px_rgba(140,156,245,0.3)]">
                OA
              </div>
              <div className="min-w-0">
                <h1 className="text-sm font-extrabold text-white tracking-tight truncate">
                  Orden Andinas
                </h1>
                <p className="text-[10px] text-slate-400 truncate">
                  Manufacturas Andinas S.A.
                </p>
              </div>
            </div>

            {/* Botones de Acción del Encabezado */}
            <div className="flex items-center gap-1.5 shrink-0">
              {/* Botón discreto Reiniciar Datos */}
              <button
                onClick={handleResetAllData}
                className={`px-2.5 py-1.5 rounded-xl text-[10px] font-bold border transition flex items-center gap-1 ${
                  confirmReset
                    ? 'bg-red-500/20 text-red-300 border-red-500/50 animate-pulse'
                    : 'bg-[#202436] text-slate-400 border-[#2d334d] hover:text-slate-200 hover:border-slate-500'
                }`}
                title="Reiniciar todos los registros a vacío"
              >
                <RotateCcw className="w-3 h-3" />
                <span>{confirmReset ? '¿Confirmar?' : 'Reiniciar'}</span>
              </button>

              {/* Alternador Vista Móvil / Vista Escritorio */}
              <button
                onClick={() => setIsMobileView(!isMobileView)}
                className="px-2.5 py-1.5 rounded-xl bg-[#202436] hover:bg-[#282d44] text-[#a4b2f6] border border-[#2d334d] text-[10px] font-bold flex items-center gap-1.5 transition shadow-[0_0_15px_rgba(140,156,245,0.12)]"
                title={isMobileView ? 'Cambiar a Vista Escritorio / PC' : 'Cambiar a Vista Móvil'}
              >
                {isMobileView ? (
                  <>
                    <Monitor className="w-3.5 h-3.5 text-[#8c9cf5]" />
                    <span className="hidden xs:inline">PC</span>
                  </>
                ) : (
                  <>
                    <Smartphone className="w-3.5 h-3.5 text-[#8c9cf5]" />
                    <span>Móvil</span>
                  </>
                )}
              </button>
            </div>
          </div>

          {/* Selector Dinámico de Rol (RBAC) */}
          <div className="bg-[#202436] p-2.5 rounded-2xl border border-[#2d334d] space-y-1.5">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5 text-[11px] font-bold text-slate-300 shrink-0">
                <Shield className="w-3.5 h-3.5 text-[#8c9cf5]" />
                <span>Rol Activo:</span>
              </div>
              <select
                value={activeRole}
                onChange={(e) => handleRoleChange(e.target.value)}
                className="bg-[#161926] text-white text-xs font-bold px-2.5 py-1.5 rounded-xl border border-[#2d334d] focus:outline-none focus:border-[#8c9cf5] cursor-pointer max-w-[230px]"
              >
                <option value="Supervisor">Supervisor / Jefatura</option>
                <option value="Mantenimiento">Encargado de Mantenimiento</option>
                <option value="Bodega">Encargado de Bodega</option>
                <option value="Operador">Operador de Turno</option>
              </select>
            </div>

            {/* Insignia informativa del nivel de permisos */}
            <div className="flex items-center justify-between gap-2 pt-0.5">
              <span
                className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold border ${roleConfig.badgeStyle}`}
              >
                {roleConfig.badgeText}
              </span>
              <span className="text-[10px] text-slate-400 font-medium shrink-0">
                {visibleTabs.length} módulos
              </span>
            </div>
          </div>
        </header>

        {/* CONTENIDO PRINCIPAL SCROLLEABLE */}
        <main className="flex-1 overflow-y-auto px-4 pt-4 pb-28 space-y-4">
          {/* Banner de bienvenida simplificado exclusivo para Operador de Turno */}
          {activeRole === 'Operador' && (
            <div className="bg-[#202436] border border-[#2d334d] rounded-2xl p-3 flex items-center justify-between gap-3">
              <div>
                <p className="text-xs font-bold text-white">Panel Operativo Rápido</p>
                <p className="text-[11px] text-slate-400">
                  Registra novedades de turno, sube fotos o marca tus tareas listas.
                </p>
              </div>
              <span className="px-2.5 py-1 rounded-xl bg-sky-500/15 text-sky-300 text-[10px] font-bold shrink-0">
                Modo Turno
              </span>
            </div>
          )}

          {/* =========================================================
              MÓDULO 1: GESTIÓN DE USUARIOS (Solo Supervisor)
             ========================================================= */}
          {activeTab === 'usuarios' && roleConfig.tabs.includes('usuarios') && (
            <section className="space-y-4">
              <div className="bg-[#202436] p-4 rounded-3xl border border-[#2d334d] flex items-center justify-between gap-3 shadow-[0_0_20px_rgba(140,156,245,0.08)]">
                <div>
                  <h2 className="text-sm font-extrabold text-white flex items-center gap-2">
                    <Users className="w-4 h-4 text-[#8c9cf5]" />
                    Equipo de Trabajo
                  </h2>
                  <p className="text-[11px] text-slate-400">
                    {data.usuarios.length}{' '}
                    {data.usuarios.length === 1 ? 'integrante registrado' : 'integrantes registrados'}
                  </p>
                </div>
                {perms.usuarios.create && (
                  <button
                    onClick={() => openUsuarioModal()}
                    className="px-3.5 py-2 rounded-2xl bg-[#8c9cf5] hover:bg-[#a4b2f6] text-[#0f111a] font-extrabold text-xs flex items-center gap-1.5 transition shadow-[0_0_20px_rgba(140,156,245,0.3)]"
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
                    <h3 className="text-sm font-bold text-white">Sin integrantes registrados</h3>
                    <p className="text-xs text-slate-400 max-w-xs mx-auto">
                      Crea los miembros de tu equipo para asignarlos luego en tareas, mantenimientos y chats.
                    </p>
                  </div>
                  {perms.usuarios.create && (
                    <button
                      onClick={() => openUsuarioModal()}
                      className="px-4 py-2.5 rounded-2xl bg-[#8c9cf5] hover:bg-[#a4b2f6] text-[#0f111a] font-extrabold text-xs inline-flex items-center gap-1.5 transition shadow-[0_0_20px_rgba(140,156,245,0.25)]"
                    >
                      <Plus className="w-4 h-4" />
                      Agregar Primer Integrante
                    </button>
                  )}
                </div>
              ) : (
                <div className={`grid gap-3 ${isMobileView ? 'grid-cols-1' : 'grid-cols-1 md:grid-cols-2'}`}>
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
                            <h3 className="text-xs font-extrabold text-white truncate">{u.nombre}</h3>
                            <button
                              onClick={() => handleToggleUsuarioEstado(u.id)}
                              className={`px-2 py-0.5 rounded-full text-[9px] font-bold border transition ${
                                u.activo
                                  ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30'
                                  : 'bg-slate-600/20 text-slate-400 border-slate-600/30'
                              }`}
                              title="Cambiar estado Activo/Inactivo"
                            >
                              {u.activo ? 'Activo' : 'Inactivo'}
                            </button>
                          </div>
                          <p className="text-[11px] text-[#a4b2f6] font-semibold truncate">{u.rolCargo}</p>
                          <p className="text-[10px] text-slate-400 truncate">{u.areaTurno}</p>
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

          {/* =========================================================
              MÓDULO 2: BODEGA (CONTROL DE INVENTARIO)
             ========================================================= */}
          {activeTab === 'bodega' && roleConfig.tabs.includes('bodega') && (
            <section className="space-y-4">
              {/* Tarjeta Hero de Bodega */}
              <div className="bg-gradient-to-br from-[#8c9cf5] to-[#a4b2f6] p-5 rounded-3xl text-[#0f111a] shadow-[0_0_25px_rgba(140,156,245,0.25)] relative overflow-hidden">
                <Package className="w-28 h-28 absolute -right-4 -bottom-4 opacity-15 pointer-events-none" />
                <div className="relative z-10 flex items-start justify-between gap-3">
                  <div>
                    <span className="text-[10px] font-black uppercase tracking-wider opacity-75">
                      Control de Stock en Tiempo Real
                    </span>
                    <h2 className="text-lg font-black mt-0.5">Bodega de Repuestos</h2>
                    <div className="flex flex-wrap items-center gap-2 mt-3">
                      <span className="px-3 py-1 rounded-xl bg-[#0f111a]/15 font-extrabold text-[11px]">
                        {data.insumos.length} Ítems
                      </span>
                      {criticalInsumosCount > 0 && (
                        <span className="px-3 py-1 rounded-xl bg-red-600 text-white font-extrabold text-[11px] flex items-center gap-1 shadow">
                          <AlertTriangle className="w-3.5 h-3.5" />
                          {criticalInsumosCount} Alerta Stock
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

              {data.insumos.length === 0 ? (
                <div className="bg-[#202436] rounded-3xl border border-[#2d334d] p-8 text-center space-y-3">
                  <div className="w-14 h-14 rounded-2xl bg-[#8c9cf5]/15 text-[#8c9cf5] flex items-center justify-center mx-auto border border-[#8c9cf5]/25">
                    <Package className="w-7 h-7" />
                  </div>
                  <div className="space-y-1">
                    <h3 className="text-sm font-bold text-white">Bodega completamente vacía</h3>
                    <p className="text-xs text-slate-400 max-w-xs mx-auto">
                      Registra repuestos e insumos para controlar entradas, salidas y alertas de stock crítico.
                    </p>
                  </div>
                  {perms.bodega.create && (
                    <button
                      onClick={() => openInsumoModal()}
                      className="px-4 py-2.5 rounded-2xl bg-[#8c9cf5] hover:bg-[#a4b2f6] text-[#0f111a] font-extrabold text-xs inline-flex items-center gap-1.5 transition shadow-[0_0_20px_rgba(140,156,245,0.25)]"
                    >
                      <Plus className="w-4 h-4" />
                      Agregar Primer Insumo
                    </button>
                  )}
                </div>
              ) : (
                <>
                  {/* Buscador y Filtros de Bodega */}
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
                        { id: 'todos', label: `Todos (${data.insumos.length})` },
                        { id: 'critico', label: `Stock Crítico (${criticalInsumosCount})` },
                        {
                          id: 'sin_stock',
                          label: `Sin Stock (${data.insumos.filter((i) => i.stock === 0).length})`
                        }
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

                  {/* Lista de Insumos */}
                  <div className={`grid gap-3 ${isMobileView ? 'grid-cols-1' : 'grid-cols-1 md:grid-cols-2'}`}>
                    {filteredInsumos.map((ins) => {
                      const isOut = ins.stock === 0;
                      const isLow = ins.stock > 0 && ins.stock <= ins.stockMinimo;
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
                              <h3 className="text-sm font-extrabold text-white mt-1 truncate">
                                {ins.nombre}
                              </h3>
                              <p className="text-[11px] text-slate-400 flex items-center gap-1 mt-0.5">
                                <MapPin className="w-3 h-3 text-[#8c9cf5]" />
                                {ins.ubicacion}
                              </p>
                            </div>

                            {/* Alerta Visual Automática */}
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

                          {/* Barra de Stock + Botones Rápidos + Entrada / - Salida */}
                          <div className="bg-[#161926] p-2.5 rounded-2xl border border-[#2d334d] flex items-center justify-between gap-2">
                            <div>
                              <span className="text-[10px] text-slate-400 block">Disponible / Mínimo</span>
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
                                  onClick={() => handleStockMovement(ins.id, -1)}
                                  disabled={ins.stock === 0}
                                  className="px-2.5 py-1.5 rounded-xl bg-red-500/15 hover:bg-red-500/25 disabled:opacity-40 text-red-300 border border-red-500/30 text-[11px] font-extrabold transition"
                                >
                                  - Salida
                                </button>
                                <button
                                  onClick={() => handleStockMovement(ins.id, 1)}
                                  className="px-2.5 py-1.5 rounded-xl bg-emerald-500/15 hover:bg-emerald-500/25 text-emerald-300 border border-emerald-500/30 text-[11px] font-extrabold transition"
                                >
                                  + Entrada
                                </button>
                              </div>
                            )}
                          </div>

                          {/* Acciones CRUD */}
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
              )}
            </section>
          )}

          {/* =========================================================
              MÓDULO 3: MANTENIMIENTO (MAQUINARIA E HISTORIAL)
             ========================================================= */}
          {activeTab === 'mantenimiento' && roleConfig.tabs.includes('mantenimiento') && (
            <section className="space-y-4">
              <div className="bg-[#202436] p-4 rounded-3xl border border-[#2d334d] flex items-center justify-between gap-3 shadow-[0_0_20px_rgba(140,156,245,0.08)]">
                <div>
                  <h2 className="text-sm font-extrabold text-white flex items-center gap-2">
                    <Wrench className="w-4 h-4 text-[#8c9cf5]" />
                    Plan de Mantenimiento
                  </h2>
                  <p className="text-[11px] text-slate-400">
                    Preventivo y correctivo por activo industrial
                  </p>
                </div>
                {perms.mantenimiento.create && (
                  <button
                    onClick={() => openMaquinaModal()}
                    className="px-3.5 py-2 rounded-2xl bg-[#8c9cf5] hover:bg-[#a4b2f6] text-[#0f111a] font-extrabold text-xs flex items-center gap-1.5 transition shadow-[0_0_20px_rgba(140,156,245,0.3)]"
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
                    <h3 className="text-sm font-bold text-white">Sin mantenimientos programados</h3>
                    <p className="text-xs text-slate-400 max-w-xs mx-auto">
                      Agrega máquinas e intervenciones preventivas o correctivas para llevar su historial.
                    </p>
                  </div>
                  {perms.mantenimiento.create && (
                    <button
                      onClick={() => openMaquinaModal()}
                      className="px-4 py-2.5 rounded-2xl bg-[#8c9cf5] hover:bg-[#a4b2f6] text-[#0f111a] font-extrabold text-xs inline-flex items-center gap-1.5 transition shadow-[0_0_20px_rgba(140,156,245,0.25)]"
                    >
                      <Plus className="w-4 h-4" />
                      Programar Primer Mantenimiento
                    </button>
                  )}
                </div>
              ) : (
                <>
                  {/* Filtro por Estado */}
                  <div className="bg-[#202436] p-1 rounded-2xl border border-[#2d334d] flex gap-1 text-[11px] font-bold overflow-x-auto">
                    {['todos', 'Pendiente', 'En Proceso', 'Completado'].map((st) => (
                      <button
                        key={st}
                        onClick={() => setMantFilter(st)}
                        className={`flex-1 py-1.5 px-2.5 rounded-xl capitalize whitespace-nowrap transition ${
                          mantFilter === st
                            ? 'bg-[#8c9cf5] text-[#0f111a]'
                            : 'text-slate-400 hover:text-white'
                        }`}
                      >
                        {st === 'todos' ? `Todos (${data.maquinas.length})` : st}
                      </button>
                    ))}
                  </div>

                  <div className={`grid gap-3 ${isMobileView ? 'grid-cols-1' : 'grid-cols-1 md:grid-cols-2'}`}>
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
                            <h3 className="text-sm font-extrabold text-white mt-1">{m.maquina}</h3>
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
                            <strong className="text-slate-200">{m.tecnico}</strong>
                          </span>
                          <span className="flex items-center gap-1">
                            <Calendar className="w-3.5 h-3.5 text-[#8c9cf5]" />
                            {m.fecha || 'Sin fecha'}
                          </span>
                        </div>

                        {(perms.mantenimiento.edit || perms.mantenimiento.delete) && (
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
              MÓDULO 4: EVIDENCIAS FOTOGRÁFICAS + MODAL DETALLE
             ========================================================= */}
          {activeTab === 'evidencias' && roleConfig.tabs.includes('evidencias') && (
            <section className="space-y-4">
              <div className="bg-[#202436] p-4 rounded-3xl border border-[#2d334d] flex items-center justify-between gap-3 shadow-[0_0_20px_rgba(140,156,245,0.08)]">
                <div>
                  <h2 className="text-sm font-extrabold text-white flex items-center gap-2">
                    <Camera className="w-4 h-4 text-[#8c9cf5]" />
                    Evidencias Fotográficas
                  </h2>
                  <p className="text-[11px] text-slate-400">
                    Respaldo visual y verificación de calidad
                  </p>
                </div>
                {perms.evidencias.create && (
                  <button
                    onClick={() => openEvidenciaModal()}
                    className="px-3.5 py-2 rounded-2xl bg-[#8c9cf5] hover:bg-[#a4b2f6] text-[#0f111a] font-extrabold text-xs flex items-center gap-1.5 transition shadow-[0_0_20px_rgba(140,156,245,0.3)]"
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
                    <h3 className="text-sm font-bold text-white">Sin evidencias cargadas</h3>
                    <p className="text-xs text-slate-400 max-w-xs mx-auto">
                      Sube fotografías desde tu dispositivo o enlace para respaldar los trabajos realizados en planta.
                    </p>
                  </div>
                  {perms.evidencias.create && (
                    <button
                      onClick={() => openEvidenciaModal()}
                      className="px-4 py-2.5 rounded-2xl bg-[#8c9cf5] hover:bg-[#a4b2f6] text-[#0f111a] font-extrabold text-xs inline-flex items-center gap-1.5 transition shadow-[0_0_20px_rgba(140,156,245,0.25)]"
                    >
                      <Camera className="w-4 h-4" />
                      Subir Primera Evidencia
                    </button>
                  )}
                </div>
              ) : (
                <div className={`grid gap-3 ${isMobileView ? 'grid-cols-1' : 'grid-cols-1 md:grid-cols-2 lg:grid-cols-3'}`}>
                  {data.evidencias.map((ev) => (
                    <div
                      key={ev.id}
                      className="bg-[#202436] rounded-2xl border border-[#2d334d] overflow-hidden flex flex-col hover:border-[#8c9cf5]/50 transition group"
                    >
                      {/* Fotografía clicable para abrir Modal Detalle */}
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

                        {/* Estado Verificada / Pendiente */}
                        <span
                          className={`absolute top-2.5 left-2.5 px-2.5 py-1 rounded-full text-[10px] font-extrabold backdrop-blur-md border ${
                            ev.verificada
                              ? 'bg-emerald-500/25 text-emerald-300 border-emerald-400/40'
                              : 'bg-amber-500/25 text-amber-200 border-amber-400/40'
                          }`}
                        >
                          {ev.verificada ? '✓ Verificada' : 'Pendiente de Revisión'}
                        </span>

                        <span className="absolute bottom-2.5 right-2.5 px-2.5 py-1 rounded-xl bg-[#161926]/90 text-[#a4b2f6] text-[10px] font-bold flex items-center gap-1 border border-[#2d334d]">
                          <Eye className="w-3 h-3" />
                          Ver detalle
                        </span>
                      </div>

                      <div className="p-3.5 flex-1 flex flex-col justify-between space-y-2.5">
                        <div onClick={() => setDetailEvidenciaId(ev.id)} className="cursor-pointer">
                          <h3 className="text-xs font-extrabold text-white truncate">{ev.maquina}</h3>
                          <p className="text-[11px] text-slate-400 line-clamp-2 mt-0.5">
                            {ev.observaciones}
                          </p>
                        </div>

                        <div className="flex items-center justify-between text-[10px] text-slate-400 pt-2 border-t border-[#2d334d]">
                          <span className="truncate">{ev.responsable}</span>
                          <span className="shrink-0">{ev.fecha}</span>
                        </div>

                        {(perms.evidencias.edit || perms.evidencias.delete) && (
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
              MÓDULO 5: BITÁCORA DIGITAL DE TRASPASO DE TURNO
             ========================================================= */}
          {activeTab === 'bitacora' && roleConfig.tabs.includes('bitacora') && (
            <section className="space-y-4">
              <div className="bg-[#202436] p-4 rounded-3xl border border-[#2d334d] flex items-center justify-between gap-3 shadow-[0_0_20px_rgba(140,156,245,0.08)]">
                <div>
                  <h2 className="text-sm font-extrabold text-white flex items-center gap-2">
                    <BookOpen className="w-4 h-4 text-[#8c9cf5]" />
                    Bitácora de Traspaso de Turno
                  </h2>
                  <p className="text-[11px] text-slate-400">
                    Continuidad operativa y alertas entre jornadas
                  </p>
                </div>
                {perms.bitacora.create && (
                  <button
                    onClick={() => openBitacoraModal()}
                    className="px-3.5 py-2 rounded-2xl bg-[#8c9cf5] hover:bg-[#a4b2f6] text-[#0f111a] font-extrabold text-xs flex items-center gap-1.5 transition shadow-[0_0_20px_rgba(140,156,245,0.3)]"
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
                    <h3 className="text-sm font-bold text-white">Sin novedades en bitácora</h3>
                    <p className="text-xs text-slate-400 max-w-xs mx-auto">
                      Registra las novedades y prioridades para coordinar el traspaso con el siguiente turno.
                    </p>
                  </div>
                  {perms.bitacora.create && (
                    <button
                      onClick={() => openBitacoraModal()}
                      className="px-4 py-2.5 rounded-2xl bg-[#8c9cf5] hover:bg-[#a4b2f6] text-[#0f111a] font-extrabold text-xs inline-flex items-center gap-1.5 transition shadow-[0_0_20px_rgba(140,156,245,0.25)]"
                    >
                      <Plus className="w-4 h-4" />
                      Registrar Primera Novedad
                    </button>
                  )}
                </div>
              ) : (
                <>
                  {/* Filtros por Prioridad y Turno */}
                  <div className="grid grid-cols-2 gap-2">
                    <div className="bg-[#202436] px-3 py-2 rounded-2xl border border-[#2d334d] flex items-center justify-between gap-1">
                      <span className="text-[10px] font-bold text-slate-400">Prioridad:</span>
                      <select
                        value={bitacoraPrioFilter}
                        onChange={(e) => setBitacoraPrioFilter(e.target.value)}
                        className="bg-transparent text-xs font-bold text-white focus:outline-none cursor-pointer"
                      >
                        <option value="Todas" className="bg-[#161926]">Todas</option>
                        <option value="Baja" className="bg-[#161926]">Baja</option>
                        <option value="Media" className="bg-[#161926]">Media</option>
                        <option value="Alta" className="bg-[#161926]">Alta</option>
                        <option value="Urgente" className="bg-[#161926]">Urgente</option>
                      </select>
                    </div>

                    <div className="bg-[#202436] px-3 py-2 rounded-2xl border border-[#2d334d] flex items-center justify-between gap-1">
                      <span className="text-[10px] font-bold text-slate-400">Turno:</span>
                      <select
                        value={bitacoraTurnoFilter}
                        onChange={(e) => setBitacoraTurnoFilter(e.target.value)}
                        className="bg-transparent text-xs font-bold text-white focus:outline-none cursor-pointer"
                      >
                        <option value="Todos" className="bg-[#161926]">Todos</option>
                        <option value="Mañana" className="bg-[#161926]">Mañana</option>
                        <option value="Tarde" className="bg-[#161926]">Tarde</option>
                        <option value="Noche" className="bg-[#161926]">Noche</option>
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
                            <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-extrabold ${getPriorityBadge(nota.prioridad)}`}>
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
                                  onClick={() => handleDeleteBitacora(nota.id)}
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
                          <h3 className="text-sm font-extrabold text-white">{nota.titulo}</h3>
                          <p className="text-xs text-slate-300 mt-1 leading-relaxed">{nota.detalle}</p>
                        </div>

                        <div className="flex items-center justify-between text-[10px] text-slate-400 pt-2 border-t border-[#2d334d]">
                          <span>
                            Registrado por <strong className="text-slate-200">{nota.autor}</strong>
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
              MÓDULO 6: TAREAS & CHAT INTERNO (CON SELECTOR INTERNO)
             ========================================================= */}
          {activeTab === 'tareas_chat' && roleConfig.tabs.includes('tareas_chat') && (
            <section className="space-y-4">
              {/* Selector Interno entre Tareas y Chat */}
              <div className="bg-[#202436] p-1.5 rounded-2xl border border-[#2d334d] flex gap-1.5 shadow-[0_0_20px_rgba(140,156,245,0.08)]">
                <button
                  onClick={() => {
                    setTareasChatSubTab('tareas');
                    setSelectedChatId(null);
                  }}
                  className={`flex-1 py-2.5 px-3 rounded-xl text-xs font-extrabold flex items-center justify-center gap-2 transition ${
                    tareasChatSubTab === 'tareas'
                      ? 'bg-[#8c9cf5] text-[#0f111a] shadow-[0_0_15px_rgba(140,156,245,0.3)]'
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
                      ? 'bg-[#8c9cf5] text-[#0f111a] shadow-[0_0_15px_rgba(140,156,245,0.3)]'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  <MessageSquare className="w-4 h-4" />
                  <span>Chat Interno ({data.chats.length})</span>
                </button>
              </div>

              {/* ---------------- SUB-MÓDULO 6A: TAREAS ---------------- */}
              {tareasChatSubTab === 'tareas' && (
                <div className="space-y-4">
                  <div className="bg-[#202436] p-4 rounded-3xl border border-[#2d334d] flex items-center justify-between gap-3">
                    <div>
                      <h2 className="text-sm font-extrabold text-white">Órdenes y Tareas</h2>
                      <p className="text-[11px] text-slate-400">
                        {data.tareas.filter((t) => t.estado === 'Completada').length} de{' '}
                        {data.tareas.length} completadas
                      </p>
                    </div>
                    {perms.tareas.create && (
                      <button
                        onClick={() => openTareaModal()}
                        className="px-3.5 py-2 rounded-2xl bg-[#8c9cf5] hover:bg-[#a4b2f6] text-[#0f111a] font-extrabold text-xs flex items-center gap-1.5 transition shadow-[0_0_20px_rgba(140,156,245,0.3)]"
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
                        <h3 className="text-sm font-bold text-white">Sin tareas asignadas</h3>
                        <p className="text-xs text-slate-400 max-w-xs mx-auto">
                          {perms.tareas.create
                            ? 'Crea tareas operativas y asígnalas a los integrantes del equipo.'
                            : 'No hay tareas registradas en este momento.'}
                        </p>
                      </div>
                      {perms.tareas.create && (
                        <button
                          onClick={() => openTareaModal()}
                          className="px-4 py-2.5 rounded-2xl bg-[#8c9cf5] hover:bg-[#a4b2f6] text-[#0f111a] font-extrabold text-xs inline-flex items-center gap-1.5 transition shadow-[0_0_20px_rgba(140,156,245,0.25)]"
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
                                    handleChangeTareaEstado(t.id, isDone ? 'Pendiente' : 'Completada')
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
                                  <h3
                                    className={`text-xs font-extrabold ${
                                      isDone ? 'line-through text-slate-500' : 'text-white'
                                    }`}
                                  >
                                    {t.titulo}
                                  </h3>
                                  {t.descripcion && (
                                    <p className="text-[11px] text-slate-400 mt-0.5">{t.descripcion}</p>
                                  )}
                                </div>
                              </div>

                              <span className={`px-2 py-0.5 rounded-full text-[9px] font-extrabold shrink-0 ${getPriorityBadge(t.prioridad)}`}>
                                {t.prioridad}
                              </span>
                            </div>

                            <div className="flex items-center justify-between gap-2 pt-2 border-t border-[#2d334d] flex-wrap">
                              <span className="text-[10px] text-slate-400">
                                Responsable: <strong className="text-slate-200">{t.responsable}</strong>
                              </span>

                              <div className="flex items-center gap-1.5">
                                {perms.tareas.status && (
                                  <select
                                    value={t.estado}
                                    onChange={(e) => handleChangeTareaEstado(t.id, e.target.value)}
                                    className={`text-[10px] font-extrabold px-2.5 py-1 rounded-xl border focus:outline-none cursor-pointer ${
                                      t.estado === 'Completada'
                                        ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30'
                                        : t.estado === 'En Progreso'
                                        ? 'bg-[#8c9cf5]/20 text-[#a4b2f6] border-[#8c9cf5]/40'
                                        : 'bg-[#161926] text-amber-300 border-[#2d334d]'
                                    }`}
                                  >
                                    <option value="Pendiente" className="bg-[#161926]">Pendiente</option>
                                    <option value="En Progreso" className="bg-[#161926]">En Progreso</option>
                                    <option value="Completada" className="bg-[#161926]">Completada</option>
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

              {/* ---------------- SUB-MÓDULO 6B: CHAT INTERNO ---------------- */}
              {tareasChatSubTab === 'chat' && (
                <div className="space-y-4">
                  {!activeChat ? (
                    <>
                      <div className="bg-[#202436] p-4 rounded-3xl border border-[#2d334d] flex items-center justify-between gap-3">
                        <div>
                          <h2 className="text-sm font-extrabold text-white">Chat Interno</h2>
                          <p className="text-[11px] text-slate-400">
                            Coordinación directa entre turnos y áreas
                          </p>
                        </div>
                        {perms.chat.createChat && (
                          <button
                            onClick={() => setActiveModal('nuevo_chat')}
                            className="px-3.5 py-2 rounded-2xl bg-[#8c9cf5] hover:bg-[#a4b2f6] text-[#0f111a] font-extrabold text-xs flex items-center gap-1.5 transition shadow-[0_0_20px_rgba(140,156,245,0.3)]"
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
                            <h3 className="text-sm font-bold text-white">Sin conversaciones activas</h3>
                            <p className="text-xs text-slate-400 max-w-xs mx-auto">
                              Crea un chat individual o grupal seleccionando integrantes del equipo o escribiendo un canal.
                            </p>
                          </div>
                          {perms.chat.createChat && (
                            <button
                              onClick={() => setActiveModal('nuevo_chat')}
                              className="px-4 py-2.5 rounded-2xl bg-[#8c9cf5] hover:bg-[#a4b2f6] text-[#0f111a] font-extrabold text-xs inline-flex items-center gap-1.5 transition shadow-[0_0_20px_rgba(140,156,245,0.25)]"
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
                                      <h3 className="text-xs font-extrabold text-white truncate">
                                        {c.titulo}
                                      </h3>
                                      <span className="px-1.5 py-0.5 rounded bg-[#161926] text-[9px] text-[#a4b2f6] font-bold uppercase">
                                        {c.tipo}
                                      </span>
                                    </div>
                                    <p className="text-[11px] text-slate-400 truncate mt-0.5">
                                      {lastMsg
                                        ? `${lastMsg.autor}: ${lastMsg.texto}`
                                        : c.participantes.length > 0
                                        ? `Participantes: ${c.participantes.join(', ')}`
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
                    /* Vista Interior de una Conversación */
                    <div className="bg-[#202436] rounded-3xl border border-[#2d334d] flex flex-col h-[490px] overflow-hidden shadow-xl">
                      {/* Cabecera del Chat */}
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
                            <h3 className="text-xs font-extrabold text-white truncate">
                              {activeChat.titulo}
                            </h3>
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

                      {/* Lista de Mensajes */}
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
                                    onChange={(e) => setEditingMsgText(e.target.value)}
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

                      {/* Compositor de Mensaje */}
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
                              <option value="">{roleConfig.label} (Rol actual)</option>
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
                            className="p-2.5 rounded-2xl bg-[#8c9cf5] hover:bg-[#a4b2f6] text-[#0f111a] font-bold transition shadow-[0_0_15px_rgba(140,156,245,0.3)]"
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
        </main>

        {/* BARRA DE NAVEGACIÓN INFERIOR FLOTANTE TIPO PÍLDORA */}
        <nav className="absolute bottom-3 left-3 right-3 z-30 pointer-events-none flex justify-center">
          <div className="pointer-events-auto w-full max-w-2xl bg-[#202436]/95 backdrop-blur-md border border-[#2d334d] rounded-full px-2 py-1.5 flex items-center justify-around shadow-[0_12px_35px_rgba(0,0,0,0.65)]">
            {visibleTabs.map((tab) => {
              const Icon = tab.icon;
              const isActive = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  onClick={() => {
                    setActiveTab(tab.id);
                    if (tab.id !== 'tareas_chat') setSelectedChatId(null);
                  }}
                  className="flex flex-col items-center justify-center py-1 px-1.5 rounded-full transition-all duration-200 group min-w-[48px]"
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
                    className={`text-[9px] mt-0.5 font-bold tracking-tight transition ${
                      isActive ? 'text-[#a4b2f6]' : 'text-slate-400 group-hover:text-slate-200'
                    }`}
                  >
                    {isMobileView ? tab.shortLabel : tab.label}
                  </span>
                </button>
              );
            })}
          </div>
        </nav>
      </div>

      {/* =================================================================
          MODAL DE DETALLE COMPLETO DE EVIDENCIA FOTOGRÁFICA
         ================================================================= */}
      {detailEvidencia && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-md z-50 flex items-center justify-center p-4">
          <div className="bg-[#202436] border border-[#2d334d] rounded-3xl max-w-lg w-full max-h-[90vh] overflow-y-auto p-5 space-y-4 shadow-[0_0_50px_rgba(0,0,0,0.9)]">
            <div className="flex items-center justify-between gap-2 border-b border-[#2d334d] pb-3">
              <div>
                <span className="text-[10px] font-bold uppercase tracking-wider text-[#a4b2f6]">
                  Inspección Visual de Mantenimiento
                </span>
                <h3 className="text-base font-extrabold text-white">{detailEvidencia.maquina}</h3>
              </div>
              <button
                onClick={() => setDetailEvidenciaId(null)}
                className="p-2 rounded-full bg-[#161926] text-slate-400 hover:text-white border border-[#2d334d]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Fotografía en alta visibilidad */}
            <div className="rounded-2xl overflow-hidden bg-[#0f111a] border border-[#2d334d]">
              <img
                src={detailEvidencia.imagen}
                alt={detailEvidencia.maquina}
                className="w-full max-h-[52vh] object-contain mx-auto"
              />
            </div>

            {/* Estado de Verificación + Control Supervisor */}
            <div className="bg-[#161926] p-3.5 rounded-2xl border border-[#2d334d] flex items-center justify-between gap-3 flex-wrap">
              <div>
                <span className="text-[10px] text-slate-400 block">Estado de Verificación:</span>
                <span
                  className={`inline-flex items-center gap-1 mt-0.5 text-xs font-extrabold ${
                    detailEvidencia.verificada ? 'text-emerald-400' : 'text-amber-300'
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
                  onClick={() => handleToggleVerifyEvidencia(detailEvidencia.id)}
                  className={`px-3.5 py-2 rounded-xl text-xs font-extrabold transition ${
                    detailEvidencia.verificada
                      ? 'bg-amber-500/20 text-amber-300 border border-amber-500/40 hover:bg-amber-500/30'
                      : 'bg-[#8c9cf5] text-[#0f111a] hover:bg-[#a4b2f6] shadow-[0_0_20px_rgba(140,156,245,0.3)]'
                  }`}
                >
                  {detailEvidencia.verificada ? 'Marcar Pendiente' : 'Aprobar Evidencia'}
                </button>
              )}
            </div>

            {/* Metadatos Completos */}
            <div className="grid grid-cols-2 gap-2.5 text-xs">
              <div className="bg-[#161926] p-3 rounded-2xl border border-[#2d334d]">
                <span className="text-[10px] text-slate-400 block">Responsable Técnico</span>
                <strong className="text-white">{detailEvidencia.responsable}</strong>
              </div>
              <div className="bg-[#161926] p-3 rounded-2xl border border-[#2d334d]">
                <span className="text-[10px] text-slate-400 block">Fecha de Registro</span>
                <strong className="text-white">{detailEvidencia.fecha}</strong>
              </div>
            </div>

            {/* Observaciones Técnicas */}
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
                {activeModal === 'usuario' && (editingItem ? 'Editar Integrante' : 'Nuevo Integrante')}
                {activeModal === 'insumo' && (editingItem ? 'Editar Insumo' : 'Registrar Insumo')}
                {activeModal === 'maquina' && (editingItem ? 'Editar Mantenimiento' : 'Programar Mantenimiento')}
                {activeModal === 'evidencia' && (editingItem ? 'Editar Evidencia' : 'Subir Evidencia Fotográfica')}
                {activeModal === 'bitacora' && (editingItem ? 'Editar Nota de Turno' : 'Nueva Nota de Traspaso')}
                {activeModal === 'tarea' && (editingItem ? 'Editar Tarea' : 'Crear Nueva Tarea')}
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
                  <label className="text-[11px] font-bold text-slate-300 block mb-1">Nombre completo *</label>
                  <input
                    type="text"
                    required
                    placeholder="Ej: Benjamín Sepúlveda"
                    value={usuarioForm.nombre}
                    onChange={(e) => setUsuarioForm({ ...usuarioForm, nombre: e.target.value })}
                    className="w-full bg-[#161926] border border-[#2d334d] rounded-xl p-2.5 text-xs text-white focus:outline-none focus:border-[#8c9cf5]"
                  />
                </div>
                <div>
                  <label className="text-[11px] font-bold text-slate-300 block mb-1">Rol / Cargo</label>
                  <select
                    value={usuarioForm.rolCargo}
                    onChange={(e) => setUsuarioForm({ ...usuarioForm, rolCargo: e.target.value })}
                    className="w-full bg-[#161926] border border-[#2d334d] rounded-xl p-2.5 text-xs text-white focus:outline-none focus:border-[#8c9cf5]"
                  >
                    <option value="Supervisor / Jefatura">Supervisor / Jefatura</option>
                    <option value="Encargado de Mantenimiento">Encargado de Mantenimiento</option>
                    <option value="Encargado de Bodega">Encargado de Bodega</option>
                    <option value="Operador de Turno">Operador de Turno</option>
                  </select>
                </div>
                <div>
                  <label className="text-[11px] font-bold text-slate-300 block mb-1">Área o Turno</label>
                  <input
                    type="text"
                    placeholder="Ej: Planta Línea 1 • Turno Mañana"
                    value={usuarioForm.areaTurno}
                    onChange={(e) => setUsuarioForm({ ...usuarioForm, areaTurno: e.target.value })}
                    className="w-full bg-[#161926] border border-[#2d334d] rounded-xl p-2.5 text-xs text-white focus:outline-none focus:border-[#8c9cf5]"
                  />
                </div>
                <label className="flex items-center gap-2 text-xs text-slate-200 cursor-pointer pt-1">
                  <input
                    type="checkbox"
                    checked={usuarioForm.activo}
                    onChange={(e) => setUsuarioForm({ ...usuarioForm, activo: e.target.checked })}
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
                  <label className="text-[11px] font-bold text-slate-300 block mb-1">Nombre del Insumo / Repuesto *</label>
                  <input
                    type="text"
                    required
                    placeholder="Ej: Rodamiento SKF 6205"
                    value={insumoForm.nombre}
                    onChange={(e) => setInsumoForm({ ...insumoForm, nombre: e.target.value })}
                    className="w-full bg-[#161926] border border-[#2d334d] rounded-xl p-2.5 text-xs text-white focus:outline-none focus:border-[#8c9cf5]"
                  />
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="text-[11px] font-bold text-slate-300 block mb-1">Código / SKU</label>
                    <input
                      type="text"
                      placeholder="Ej: REP-014"
                      value={insumoForm.sku}
                      onChange={(e) => setInsumoForm({ ...insumoForm, sku: e.target.value })}
                      className="w-full bg-[#161926] border border-[#2d334d] rounded-xl p-2.5 text-xs text-white focus:outline-none focus:border-[#8c9cf5]"
                    />
                  </div>
                  <div>
                    <label className="text-[11px] font-bold text-slate-300 block mb-1">Categoría</label>
                    <select
                      value={insumoForm.categoria}
                      onChange={(e) => setInsumoForm({ ...insumoForm, categoria: e.target.value })}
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
                  <label className="text-[11px] font-bold text-slate-300 block mb-1">Ubicación en Bodega</label>
                  <input
                    type="text"
                    placeholder="Ej: Pasillo B • Estante 3"
                    value={insumoForm.ubicacion}
                    onChange={(e) => setInsumoForm({ ...insumoForm, ubicacion: e.target.value })}
                    className="w-full bg-[#161926] border border-[#2d334d] rounded-xl p-2.5 text-xs text-white focus:outline-none focus:border-[#8c9cf5]"
                  />
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="text-[11px] font-bold text-slate-300 block mb-1">Stock Actual *</label>
                    <input
                      type="number"
                      min="0"
                      required
                      value={insumoForm.stock}
                      onChange={(e) => setInsumoForm({ ...insumoForm, stock: e.target.value })}
                      className="w-full bg-[#161926] border border-[#2d334d] rounded-xl p-2.5 text-xs text-white focus:outline-none focus:border-[#8c9cf5]"
                    />
                  </div>
                  <div>
                    <label className="text-[11px] font-bold text-slate-300 block mb-1">Stock Mínimo Crítico *</label>
                    <input
                      type="number"
                      min="0"
                      required
                      value={insumoForm.stockMinimo}
                      onChange={(e) => setInsumoForm({ ...insumoForm, stockMinimo: e.target.value })}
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
                  <label className="text-[11px] font-bold text-slate-300 block mb-1">Nombre de Máquina *</label>
                  <input
                    type="text"
                    required
                    placeholder="Ej: Envasadora Rotativa Línea 1"
                    value={maquinaForm.maquina}
                    onChange={(e) => setMaquinaForm({ ...maquinaForm, maquina: e.target.value })}
                    className="w-full bg-[#161926] border border-[#2d334d] rounded-xl p-2.5 text-xs text-white focus:outline-none focus:border-[#8c9cf5]"
                  />
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="text-[11px] font-bold text-slate-300 block mb-1">Código Activo</label>
                    <input
                      type="text"
                      placeholder="Ej: MAQ-101"
                      value={maquinaForm.codigoActivo}
                      onChange={(e) => setMaquinaForm({ ...maquinaForm, codigoActivo: e.target.value })}
                      className="w-full bg-[#161926] border border-[#2d334d] rounded-xl p-2.5 text-xs text-white focus:outline-none focus:border-[#8c9cf5]"
                    />
                  </div>
                  <div>
                    <label className="text-[11px] font-bold text-slate-300 block mb-1">Tipo</label>
                    <select
                      value={maquinaForm.tipo}
                      onChange={(e) => setMaquinaForm({ ...maquinaForm, tipo: e.target.value })}
                      className="w-full bg-[#161926] border border-[#2d334d] rounded-xl p-2.5 text-xs text-white focus:outline-none focus:border-[#8c9cf5]"
                    >
                      <option value="Preventivo">Preventivo</option>
                      <option value="Correctivo">Correctivo</option>
                    </select>
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="text-[11px] font-bold text-slate-300 block mb-1">Fecha Programada</label>
                    <input
                      type="date"
                      value={maquinaForm.fecha}
                      onChange={(e) => setMaquinaForm({ ...maquinaForm, fecha: e.target.value })}
                      className="w-full bg-[#161926] border border-[#2d334d] rounded-xl p-2.5 text-xs text-white focus:outline-none focus:border-[#8c9cf5]"
                    />
                  </div>
                  <div>
                    <label className="text-[11px] font-bold text-slate-300 block mb-1">Estado</label>
                    <select
                      value={maquinaForm.estado}
                      onChange={(e) => setMaquinaForm({ ...maquinaForm, estado: e.target.value })}
                      className="w-full bg-[#161926] border border-[#2d334d] rounded-xl p-2.5 text-xs text-white focus:outline-none focus:border-[#8c9cf5]"
                    >
                      <option value="Pendiente">Pendiente</option>
                      <option value="En Proceso">En Proceso</option>
                      <option value="Completado">Completado</option>
                    </select>
                  </div>
                </div>
                <div>
                  <label className="text-[11px] font-bold text-slate-300 block mb-1">Técnico Asignado</label>
                  {data.usuarios.length > 0 ? (
                    <select
                      value={maquinaForm.tecnico}
                      onChange={(e) => setMaquinaForm({ ...maquinaForm, tecnico: e.target.value })}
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
                      onChange={(e) => setMaquinaForm({ ...maquinaForm, tecnico: e.target.value })}
                      className="w-full bg-[#161926] border border-[#2d334d] rounded-xl p-2.5 text-xs text-white focus:outline-none focus:border-[#8c9cf5]"
                    />
                  )}
                </div>
                <div>
                  <label className="text-[11px] font-bold text-slate-300 block mb-1">Descripción Técnica</label>
                  <textarea
                    rows="2"
                    placeholder="Detalle de la intervención o falla..."
                    value={maquinaForm.descripcion}
                    onChange={(e) => setMaquinaForm({ ...maquinaForm, descripcion: e.target.value })}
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
                  <label className="text-[11px] font-bold text-slate-300 block mb-1">Máquina / Trabajo Realizado *</label>
                  <input
                    type="text"
                    required
                    list="maquinas-suggestions"
                    placeholder="Ej: Cambio de sellos Mezcladora B"
                    value={evidenciaForm.maquina}
                    onChange={(e) => setEvidenciaForm({ ...evidenciaForm, maquina: e.target.value })}
                    className="w-full bg-[#161926] border border-[#2d334d] rounded-xl p-2.5 text-xs text-white focus:outline-none focus:border-[#8c9cf5]"
                  />
                  <datalist id="maquinas-suggestions">
                    {data.maquinas.map((m) => (
                      <option key={m.id} value={`${m.maquina} (${m.codigoActivo})`} />
                    ))}
                  </datalist>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="text-[11px] font-bold text-slate-300 block mb-1">Responsable</label>
                    {data.usuarios.length > 0 ? (
                      <select
                        value={evidenciaForm.responsable}
                        onChange={(e) => setEvidenciaForm({ ...evidenciaForm, responsable: e.target.value })}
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
                        onChange={(e) => setEvidenciaForm({ ...evidenciaForm, responsable: e.target.value })}
                        className="w-full bg-[#161926] border border-[#2d334d] rounded-xl p-2.5 text-xs text-white focus:outline-none focus:border-[#8c9cf5]"
                      />
                    )}
                  </div>
                  <div>
                    <label className="text-[11px] font-bold text-slate-300 block mb-1">Fecha</label>
                    <input
                      type="date"
                      value={evidenciaForm.fecha}
                      onChange={(e) => setEvidenciaForm({ ...evidenciaForm, fecha: e.target.value })}
                      className="w-full bg-[#161926] border border-[#2d334d] rounded-xl p-2.5 text-xs text-white focus:outline-none focus:border-[#8c9cf5]"
                    />
                  </div>
                </div>

                {/* Selector Archivo vs URL */}
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <label className="text-[11px] font-bold text-slate-300">Fotografía *</label>
                    <div className="flex bg-[#161926] p-0.5 rounded-lg border border-[#2d334d] text-[10px] font-bold">
                      <button
                        type="button"
                        onClick={() => setEvidenciaForm({ ...evidenciaForm, imagenMode: 'file' })}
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
                        onClick={() => setEvidenciaForm({ ...evidenciaForm, imagenMode: 'url' })}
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
                      <span className="text-[10px] text-slate-400">JPG, PNG, WEBP</span>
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
                        onChange={(e) => setEvidenciaForm({ ...evidenciaForm, imagen: e.target.value })}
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
                        onClick={() => setEvidenciaForm({ ...evidenciaForm, imagen: '' })}
                        className="absolute top-2 right-2 p-1 rounded-full bg-black/70 text-white hover:bg-red-500 transition"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  )}
                </div>

                <div>
                  <label className="text-[11px] font-bold text-slate-300 block mb-1">Observaciones Técnicas</label>
                  <textarea
                    rows="2"
                    placeholder="Describe el estado del equipo tras la intervención..."
                    value={evidenciaForm.observaciones}
                    onChange={(e) => setEvidenciaForm({ ...evidenciaForm, observaciones: e.target.value })}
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
                  <label className="text-[11px] font-bold text-slate-300 block mb-1">Asunto / Título *</label>
                  <input
                    type="text"
                    required
                    placeholder="Ej: Calibración pendiente en Línea 2"
                    value={bitacoraForm.titulo}
                    onChange={(e) => setBitacoraForm({ ...bitacoraForm, titulo: e.target.value })}
                    className="w-full bg-[#161926] border border-[#2d334d] rounded-xl p-2.5 text-xs text-white focus:outline-none focus:border-[#8c9cf5]"
                  />
                </div>

                {/* Selector Obligatorio de Prioridad */}
                <div>
                  <label className="text-[11px] font-bold text-slate-300 block mb-1">Nivel de Prioridad *</label>
                  <div className="grid grid-cols-4 gap-1.5">
                    {['Baja', 'Media', 'Alta', 'Urgente'].map((prio) => (
                      <button
                        type="button"
                        key={prio}
                        onClick={() => setBitacoraForm({ ...bitacoraForm, prioridad: prio })}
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
                    <label className="text-[11px] font-bold text-slate-300 block mb-1">Turno</label>
                    <select
                      value={bitacoraForm.turno}
                      onChange={(e) => setBitacoraForm({ ...bitacoraForm, turno: e.target.value })}
                      className="w-full bg-[#161926] border border-[#2d334d] rounded-xl p-2.5 text-xs text-white focus:outline-none focus:border-[#8c9cf5]"
                    >
                      <option value="Mañana">Mañana</option>
                      <option value="Tarde">Tarde</option>
                      <option value="Noche">Noche</option>
                    </select>
                  </div>
                  <div>
                    <label className="text-[11px] font-bold text-slate-300 block mb-1">Autor</label>
                    {data.usuarios.length > 0 ? (
                      <select
                        value={bitacoraForm.autor}
                        onChange={(e) => setBitacoraForm({ ...bitacoraForm, autor: e.target.value })}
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
                        onChange={(e) => setBitacoraForm({ ...bitacoraForm, autor: e.target.value })}
                        className="w-full bg-[#161926] border border-[#2d334d] rounded-xl p-2.5 text-xs text-white focus:outline-none focus:border-[#8c9cf5]"
                      />
                    )}
                  </div>
                </div>

                <div>
                  <label className="text-[11px] font-bold text-slate-300 block mb-1">Detalle del Traspaso *</label>
                  <textarea
                    rows="3"
                    required
                    placeholder="Indica novedades, estado de máquinas y pendientes para el siguiente turno..."
                    value={bitacoraForm.detalle}
                    onChange={(e) => setBitacoraForm({ ...bitacoraForm, detalle: e.target.value })}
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
                  <label className="text-[11px] font-bold text-slate-300 block mb-1">Título de la Tarea *</label>
                  <input
                    type="text"
                    required
                    placeholder="Ej: Revisar presión de compresor"
                    value={tareaForm.titulo}
                    onChange={(e) => setTareaForm({ ...tareaForm, titulo: e.target.value })}
                    className="w-full bg-[#161926] border border-[#2d334d] rounded-xl p-2.5 text-xs text-white focus:outline-none focus:border-[#8c9cf5]"
                  />
                </div>
                <div>
                  <label className="text-[11px] font-bold text-slate-300 block mb-1">Descripción / Instrucciones</label>
                  <textarea
                    rows="2"
                    placeholder="Detalles operativos..."
                    value={tareaForm.descripcion}
                    onChange={(e) => setTareaForm({ ...tareaForm, descripcion: e.target.value })}
                    className="w-full bg-[#161926] border border-[#2d334d] rounded-xl p-2.5 text-xs text-white focus:outline-none focus:border-[#8c9cf5]"
                  />
                </div>
                <div>
                  <label className="text-[11px] font-bold text-slate-300 block mb-1">Responsable Asignado</label>
                  {data.usuarios.length > 0 ? (
                    <select
                      value={tareaForm.responsable}
                      onChange={(e) => setTareaForm({ ...tareaForm, responsable: e.target.value })}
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
                      onChange={(e) => setTareaForm({ ...tareaForm, responsable: e.target.value })}
                      className="w-full bg-[#161926] border border-[#2d334d] rounded-xl p-2.5 text-xs text-white focus:outline-none focus:border-[#8c9cf5]"
                    />
                  )}
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="text-[11px] font-bold text-slate-300 block mb-1">Prioridad</label>
                    <select
                      value={tareaForm.prioridad}
                      onChange={(e) => setTareaForm({ ...tareaForm, prioridad: e.target.value })}
                      className="w-full bg-[#161926] border border-[#2d334d] rounded-xl p-2.5 text-xs text-white focus:outline-none focus:border-[#8c9cf5]"
                    >
                      <option value="Baja">Baja</option>
                      <option value="Media">Media</option>
                      <option value="Alta">Alta</option>
                      <option value="Urgente">Urgente</option>
                    </select>
                  </div>
                  <div>
                    <label className="text-[11px] font-bold text-slate-300 block mb-1">Estado Inicial</label>
                    <select
                      value={tareaForm.estado}
                      onChange={(e) => setTareaForm({ ...tareaForm, estado: e.target.value })}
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
                    onClick={() => setChatForm({ ...chatForm, tipo: 'individual', selectedUserIds: [] })}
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
                    onClick={() => setChatForm({ ...chatForm, tipo: 'grupal', selectedUserIds: [] })}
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
                      Seleccionar Integrantes ({chatForm.tipo === 'individual' ? '1 usuario' : 'múltiples'}):
                    </label>
                    <div className="max-h-32 overflow-y-auto space-y-1 bg-[#161926] p-2 rounded-2xl border border-[#2d334d]">
                      {data.usuarios.map((u) => {
                        const selected = chatForm.selectedUserIds.includes(u.id);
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
                            <span className="text-[9px] text-slate-400 shrink-0">{u.rolCargo}</span>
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
                    onChange={(e) => setChatForm({ ...chatForm, nombreCanal: e.target.value })}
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