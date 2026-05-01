import { useState, useEffect, useCallback } from 'react';
import {
    View, Text, TextInput, TouchableOpacity,
    StyleSheet, FlatList, Alert, Modal
} from 'react-native';
import {
    getTareasLocales, crearTareaLocal,
    eliminarTareaLocal, marcarSincronizada
} from '../database/localDB';
import { crearTarea } from '../services/api';

const PRIORIDADES = ['Alta', 'Media', 'Baja'];
const COLORES = { Alta: '#ff4444', Media: '#ffaa00', Baja: '#00f5ff' };

export default function TareasScreen({ route }) {
    const { user_id = 1 } = route?.params || {};
    const [tareas, setTareas] = useState([]);
    const [modal, setModal] = useState(false);
    const [editando, setEditando] = useState(null);
    const [desc, setDesc] = useState('');
    const [prioridad, setPrioridad] = useState('Media');
    const [sincronizando, setSincronizando] = useState(false);

    const cargar = useCallback(() => {
        try { setTareas(getTareasLocales()); } catch { setTareas([]); }
    }, []);

    useEffect(() => { cargar(); }, []);

    const abrirNueva = () => {
        setEditando(null);
        setDesc('');
        setPrioridad('Media');
        setModal(true);
    };

    const abrirEditar = (tarea) => {
        setEditando(tarea);
        setDesc(tarea.descripcion);
        setPrioridad(tarea.prioridad);
        setModal(true);
    };

    const guardar = () => {
        if (!desc.trim()) { Alert.alert('Error', 'Escribe una descripción'); return; }
        if (editando) {
            eliminarTareaLocal(editando.id_tarea);
            crearTareaLocal(desc.trim(), prioridad);
            setDesc(''); setPrioridad('Media'); setModal(false); setEditando(null);
            cargar();
            Alert.alert('✅ Actualizado', 'La tarea fue actualizada exitosamente');
        } else {
            crearTareaLocal(desc.trim(), prioridad);
            setDesc(''); setPrioridad('Media'); setModal(false);
            cargar();
            Alert.alert('✅ Guardado', 'Tarea creada exitosamente');
        }
    };

    const eliminar = (id) => {
        Alert.alert('Eliminar', '¿Eliminar esta tarea?', [
            { text: 'Cancelar', style: 'cancel' },
            { text: 'Eliminar', style: 'destructive', onPress: () => { eliminarTareaLocal(id); cargar(); } }
        ]);
    };

    const sincronizar = async () => {
        const pendientes = tareas.filter(t => !t.sincronizado);
        if (pendientes.length === 0) {
            Alert.alert('Info', 'No hay tareas pendientes de sincronizar ☁️');
            return;
        }
        setSincronizando(true);
        let exitosas = 0;
        let errorMsg = '';
        for (const t of pendientes) {
            try {
                await crearTarea({
                    id_usuario: user_id,
                    descripcion: t.descripcion,
                    prioridad: t.prioridad,
                    sincronizado: true,
                });
                marcarSincronizada(t.id_tarea);
                exitosas++;
            } catch (e) {
                errorMsg = e?.response?.data
                    ? JSON.stringify(e.response.data)
                    : e?.message || 'Error desconocido';
            }
        }
        setSincronizando(false);
        cargar();
        if (exitosas > 0) {
            Alert.alert('☁️ Sincronizado', `${exitosas} tarea(s) enviadas a MySQL`);
        } else {
            Alert.alert('❌ Error al sincronizar', errorMsg);
        }
    };

    const renderTarea = ({ item }) => (
        <View style={s.tareaCard}>
            <View style={[s.prioBar, { backgroundColor: COLORES[item.prioridad] }]} />
            <View style={s.tareaInfo}>
                <Text style={s.tareaDesc}>{item.descripcion}</Text>
                <Text style={[s.tarioPrio, { color: COLORES[item.prioridad] }]}>
                    {item.prioridad} · {item.sincronizado ? '☁️ sync' : '📱 local'}
                </Text>
            </View>
            <View style={s.acciones}>
                <TouchableOpacity onPress={() => abrirEditar(item)} style={s.editBtn}>
                    <Text style={s.editIcon}>✏️</Text>
                </TouchableOpacity>
                <TouchableOpacity onPress={() => eliminar(item.id_tarea)} style={s.deleteBtn}>
                    <Text style={s.deleteIcon}>🗑️</Text>
                </TouchableOpacity>
            </View>
        </View>
    );

    return (
        <View style={s.container}>

            {/* Stats + Sincronizar */}
            <View style={s.statsBar}>
                <View style={s.statsTop}>
                    <Text style={s.statsText}>
                        {tareas.length} tarea{tareas.length !== 1 ? 's' : ''} pendiente{tareas.length !== 1 ? 's' : ''}
                    </Text>
                    <TouchableOpacity onPress={sincronizar} style={s.syncBtn} disabled={sincronizando}>
                        <Text style={s.syncText}>{sincronizando ? '⏳ Sincronizando...' : '☁️ Sincronizar'}</Text>
                    </TouchableOpacity>
                </View>
                <View style={s.statsRow}>
                    {PRIORIDADES.map(p => (
                        <Text key={p} style={[s.statsPrio, { color: COLORES[p] }]}>
                            {p}: {tareas.filter(t => t.prioridad === p).length}
                        </Text>
                    ))}
                </View>
            </View>

            {/* Lista */}
            <FlatList
                data={tareas}
                keyExtractor={i => String(i.id_tarea)}
                renderItem={renderTarea}
                contentContainerStyle={s.list}
                ListEmptyComponent={
                    <View style={s.empty}>
                        <Text style={s.emptyIcon}>✅</Text>
                        <Text style={s.emptyText}>No tienes tareas pendientes</Text>
                        <Text style={s.emptyHint}>Toca + para agregar una</Text>
                    </View>
                }
            />

            {/* Botón agregar */}
            <TouchableOpacity style={s.fab} onPress={abrirNueva}>
                <Text style={s.fabText}>+</Text>
            </TouchableOpacity>

            {/* Modal nueva/editar tarea */}
            <Modal visible={modal} transparent animationType="slide">
                <View style={s.modalOverlay}>
                    <View style={s.modalBox}>
                        <Text style={s.modalTitle}>
                            {editando ? '✏️ Editar Tarea' : '➕ Nueva Tarea'}
                        </Text>
                        <TextInput
                            style={s.input}
                            placeholder="Descripción de la tarea..."
                            placeholderTextColor="#444"
                            value={desc}
                            onChangeText={setDesc}
                            multiline
                        />
                        <Text style={s.label}>Prioridad</Text>
                        <View style={s.prioRow}>
                            {PRIORIDADES.map(p => (
                                <TouchableOpacity
                                    key={p}
                                    style={[s.prioBtn, prioridad === p && { backgroundColor: COLORES[p] }]}
                                    onPress={() => setPrioridad(p)}
                                >
                                    <Text style={[s.prioBtnText, prioridad === p && { color: '#0a0a1a' }]}>{p}</Text>
                                </TouchableOpacity>
                            ))}
                        </View>
                        <View style={s.modalBtns}>
                            <TouchableOpacity style={s.cancelBtn} onPress={() => { setModal(false); setEditando(null); }}>
                                <Text style={s.cancelText}>Cancelar</Text>
                            </TouchableOpacity>
                            <TouchableOpacity style={s.saveBtn} onPress={guardar}>
                                <Text style={s.saveText}>{editando ? 'Actualizar' : 'Guardar'}</Text>
                            </TouchableOpacity>
                        </View>
                    </View>
                </View>
            </Modal>

        </View>
    );
}

const s = StyleSheet.create({
    container: { flex: 1, backgroundColor: '#0a0a1a' },
    statsBar: { backgroundColor: '#111', padding: 14, borderBottomWidth: 1, borderBottomColor: '#1a1a2e' },
    statsTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 },
    statsText: { color: '#fff', fontWeight: 'bold' },
    syncBtn: { backgroundColor: '#001a1a', borderRadius: 8, padding: 8, borderWidth: 1, borderColor: '#00f5ff' },
    syncText: { color: '#00f5ff', fontSize: 11, fontWeight: 'bold' },
    statsRow: { flexDirection: 'row', gap: 12 },
    statsPrio: { fontSize: 12, fontWeight: 'bold' },
    list: { padding: 16, paddingBottom: 80 },
    tareaCard: { flexDirection: 'row', backgroundColor: '#111', borderRadius: 12, marginBottom: 10, overflow: 'hidden', alignItems: 'center', borderWidth: 1, borderColor: '#1a1a2e' },
    prioBar: { width: 4, alignSelf: 'stretch' },
    tareaInfo: { flex: 1, padding: 14 },
    tareaDesc: { color: '#fff', fontSize: 14, marginBottom: 4 },
    tarioPrio: { fontSize: 12, fontWeight: 'bold' },
    acciones: { flexDirection: 'row' },
    editBtn: { padding: 12 },
    editIcon: { fontSize: 16 },
    deleteBtn: { padding: 12 },
    deleteIcon: { fontSize: 16 },
    empty: { alignItems: 'center', marginTop: 80, gap: 8 },
    emptyIcon: { fontSize: 48 },
    emptyText: { color: '#444', fontSize: 16 },
    emptyHint: { color: '#333', fontSize: 13 },
    fab: { position: 'absolute', bottom: 24, right: 24, width: 60, height: 60, borderRadius: 30, backgroundColor: '#00f5ff', justifyContent: 'center', alignItems: 'center', elevation: 8 },
    fabText: { fontSize: 32, color: '#0a0a1a', fontWeight: 'bold', marginTop: -2 },
    modalOverlay: { flex: 1, backgroundColor: '#000000aa', justifyContent: 'flex-end' },
    modalBox: { backgroundColor: '#111', borderTopLeftRadius: 24, borderTopRightRadius: 24, padding: 24, gap: 12 },
    modalTitle: { color: '#00f5ff', fontSize: 20, fontWeight: 'bold', marginBottom: 4 },
    input: { backgroundColor: '#0a0a1a', color: '#fff', borderRadius: 10, padding: 14, borderWidth: 1, borderColor: '#222', minHeight: 80, textAlignVertical: 'top' },
    label: { color: '#00f5ff', fontSize: 13 },
    prioRow: { flexDirection: 'row', gap: 8 },
    prioBtn: { flex: 1, padding: 10, borderRadius: 8, borderWidth: 1, borderColor: '#333', alignItems: 'center' },
    prioBtnText: { color: '#aaa', fontWeight: 'bold' },
    modalBtns: { flexDirection: 'row', gap: 12, marginTop: 8 },
    cancelBtn: { flex: 1, padding: 14, borderRadius: 10, borderWidth: 1, borderColor: '#333', alignItems: 'center' },
    cancelText: { color: '#aaa' },
    saveBtn: { flex: 1, padding: 14, borderRadius: 10, backgroundColor: '#00f5ff', alignItems: 'center' },
    saveText: { color: '#0a0a1a', fontWeight: 'bold' },
});