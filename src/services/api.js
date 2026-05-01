import axios from 'axios';

// ⚠️ Reemplaza con la IP de tu PC en la red local
// En PowerShell ejecuta: ipconfig → busca "Dirección IPv4"
const BASE_URL = 'http://192.168.1.5:8000/api';

const api = axios.create({
  baseURL: BASE_URL,
  timeout: 10000,
  headers: { 'Content-Type': 'application/json' },
});

// Interceptor: agrega el token JWT a cada request automáticamente
let authToken = null;

export const setToken = (token) => {
  authToken = token;
  api.defaults.headers.common['Authorization'] = `Bearer ${token}`;
};

export const clearToken = () => {
  authToken = null;
  delete api.defaults.headers.common['Authorization'];
};

// ── AUTH ─────────────────────────────────────────────────────
export const loginUser = (usuario, clave) =>
  api.post('/login/', { usuario, clave });

// ── USUARIOS ─────────────────────────────────────────────────
export const registrarUsuario = (data) =>
  api.post('/usuarios/', data);

export const getUsuario = (id) =>
  api.get(`/usuarios/${id}/`);

export const actualizarUsuario = (id, data) =>
  api.patch(`/usuarios/${id}/`, data);

// ── TAREAS ───────────────────────────────────────────────────
export const getTareas = (id_usuario) =>
  api.get(`/tareas/?id_usuario=${id_usuario}`);

export const crearTarea = (data) =>
  api.post('/tareas/', data);

export const actualizarTarea = (id, data) =>
  api.patch(`/tareas/${id}/`, data);

export const eliminarTarea = (id) =>
  api.delete(`/tareas/${id}/`);

// ── CONFIGURACIÓN IA ─────────────────────────────────────────
export const getConfiguracion = (id_dispositivo) =>
  api.get(`/configuracion/?id_dispositivo=${id_dispositivo}`);

export const guardarConfiguracion = (data) =>
  api.post('/configuracion/', data);

// ── TRANSCRIPCIÓN ────────────────────────────────────────────
export const transcribirAudio = (formData) =>
  api.post('/transcribir/', formData, {
    headers: { 'Content-Type': 'multipart/form-data' }
  });

export default api;