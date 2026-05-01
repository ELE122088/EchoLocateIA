import { useState, useEffect } from 'react';
import {
    View, Text, TextInput, TouchableOpacity,
    StyleSheet, FlatList, Alert, Modal
} from 'react-native';
import { getComandos, crearComando, eliminarComando } from '../database/localDB';

const ACCIONES = [
    { key: 'ACTIVAR_ALERTA', label: '🚨 Activar Alerta' },
    { key: 'SYNC_TAREAS', label: '☁️ Sincronizar Tareas' },
    { key: 'ABRIR_TAREAS', label: '✅ Abrir Mis Tareas' },
    { key: 'ABRIR_ESTADO', label: '📊 Ver Estado Dispositivo' },
    { key: 'MODO_MOTIVADOR', label: '🔥 Cambiar a Tono Motivador' },
    { key: 'MODO_LOGICO', label: '🧠 Cambiar a Tono Lógico' },
    { key: 'MODO_DIRECTO', label: '⚡ Cambiar a Tono Directo' },
];

export default function ComandosScreen() {
    const [comandos, setComandos] = useState([]);
    const [modal, setModal] = useState(false);
    const [frase, setFrase] = useState('');
    const [accion, setAccion] = useState('ACTIVAR_ALERTA');

    useEffect(() => {
        cargar();
    }, []);

    const cargar = () => {
        setComandos(getComandos());
    };

    const guardar = () => {
        if (!frase.trim()) {
            Alert.alert('Error', 'Ingresa una frase');
            return;
        }
        crearComando(frase.trim(), accion);
        setFrase('');
        setModal(false);
        cargar();
    };

    const eliminar = (id) => {
        Alert.alert('Eliminar', '¿Eliminar este comando?', [
            { text: 'Cancelar', style: 'cancel' },
            { text: 'Eliminar', style: 'destructive', onPress: () => {
                eliminarComando(id);
                cargar();
            }}
        ]);
    };

    const renderComando = ({ item }) => (
        <View style={s.card}>
            <View style={s.cardContent}>
                <Text style={s.frase}>"{item.frase}"</Text>
                <Text style={s.accionLabel}>
                    Acción: {ACCIONES.find(a => a.key === item.accion)?.label || item.accion}
                </Text>
            </View>
            <TouchableOpacity onPress={() => eliminar(item.id_comando)} style={s.deleteBtn}>
                <Text style={s.deleteIcon}>🗑️</Text>
            </TouchableOpacity>
        </View>
    );

    return (
        <View style={s.container}>
            <Text style={s.desc}>
                Define frases personalizadas que Echo reconocerá para ejecutar acciones rápidas.
            </Text>

            <FlatList
                data={comandos}
                keyExtractor={i => String(i.id_comando)}
                renderItem={renderComando}
                contentContainerStyle={s.list}
                ListEmptyComponent={
                    <View style={s.empty}>
                        <Text style={s.emptyText}>No hay comandos personalizados</Text>
                    </View>
                }
            />

            <TouchableOpacity style={s.fab} onPress={() => setModal(true)}>
                <Text style={s.fabText}>+</Text>
            </TouchableOpacity>

            <Modal visible={modal} transparent animationType="slide">
                <View style={s.modalOverlay}>
                    <View style={s.modalBox}>
                        <Text style={s.modalTitle}>Nuevo Comando de Voz</Text>
                        
                        <Text style={s.label}>Cuando diga:</Text>
                        <TextInput
                            style={s.input}
                            placeholder="Ej: Echo, modo pánico"
                            placeholderTextColor="#444"
                            value={frase}
                            onChangeText={setFrase}
                        />

                        <Text style={s.label}>Ejecutar acción:</Text>
                        <View style={s.accionesList}>
                            {ACCIONES.map(a => (
                                <TouchableOpacity 
                                    key={a.key}
                                    style={[s.accionBtn, accion === a.key && s.accionBtnActive]}
                                    onPress={() => setAccion(a.key)}
                                >
                                    <Text style={[s.accionBtnText, accion === a.key && s.accionBtnTextActive]}>
                                        {a.label}
                                    </Text>
                                </TouchableOpacity>
                            ))}
                        </View>

                        <View style={s.modalBtns}>
                            <TouchableOpacity style={s.cancelBtn} onPress={() => setModal(false)}>
                                <Text style={s.cancelText}>Cancelar</Text>
                            </TouchableOpacity>
                            <TouchableOpacity style={s.saveBtn} onPress={guardar}>
                                <Text style={s.saveText}>Guardar</Text>
                            </TouchableOpacity>
                        </View>
                    </View>
                </View>
            </Modal>
        </View>
    );
}

const s = StyleSheet.create({
    container: { flex: 1, backgroundColor: '#0a0a1a', padding: 16 },
    desc: { color: '#666', fontSize: 13, marginBottom: 20, textAlign: 'center' },
    list: { paddingBottom: 80 },
    card: { flexDirection: 'row', backgroundColor: '#111', borderRadius: 12, padding: 16, marginBottom: 10, alignItems: 'center', borderWidth: 1, borderColor: '#1a1a2e' },
    cardContent: { flex: 1 },
    frase: { color: '#00f5ff', fontSize: 16, fontWeight: 'bold', marginBottom: 4 },
    accionLabel: { color: '#555', fontSize: 12 },
    deleteBtn: { padding: 8 },
    deleteIcon: { fontSize: 18 },
    empty: { alignItems: 'center', marginTop: 50 },
    emptyText: { color: '#333' },
    fab: { position: 'absolute', bottom: 24, right: 24, width: 60, height: 60, borderRadius: 30, backgroundColor: '#00f5ff', justifyContent: 'center', alignItems: 'center', elevation: 8 },
    fabText: { fontSize: 32, color: '#0a0a1a', fontWeight: 'bold' },
    modalOverlay: { flex: 1, backgroundColor: '#000000aa', justifyContent: 'center', padding: 20 },
    modalBox: { backgroundColor: '#111', borderRadius: 20, padding: 24, gap: 12, borderWidth: 1, borderColor: '#1a1a2e' },
    modalTitle: { color: '#00f5ff', fontSize: 18, fontWeight: 'bold', marginBottom: 10 },
    label: { color: '#555', fontSize: 12, marginBottom: -4 },
    input: { backgroundColor: '#0a0a1a', color: '#fff', borderRadius: 10, padding: 14, borderWidth: 1, borderColor: '#222' },
    accionesList: { gap: 6, marginVertical: 10 },
    accionBtn: { padding: 12, borderRadius: 8, borderWidth: 1, borderColor: '#222' },
    accionBtnActive: { borderColor: '#00f5ff', backgroundColor: '#001a1a' },
    accionBtnText: { color: '#666', fontSize: 13 },
    accionBtnTextActive: { color: '#00f5ff', fontWeight: 'bold' },
    modalBtns: { flexDirection: 'row', gap: 12, marginTop: 10 },
    cancelBtn: { flex: 1, padding: 14, alignItems: 'center' },
    cancelText: { color: '#555' },
    saveBtn: { flex: 1, backgroundColor: '#00f5ff', borderRadius: 10, padding: 14, alignItems: 'center' },
    saveText: { color: '#0a0a1a', fontWeight: 'bold' },
});
