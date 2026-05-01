import { useState, useEffect } from 'react';
import {
    View, Text, TextInput, TouchableOpacity,
    StyleSheet, ScrollView, Alert, Switch
} from 'react-native';
import { getConfig, actualizarConfig } from '../database/localDB';

const TONOS = [
    { key: 'motivador', label: '🔥 Motivador', desc: 'Te impulsa con energía positiva' },
    { key: 'logico', label: '🧠 Lógico', desc: 'Argumentos racionales y precisos' },
    { key: 'directo', label: '⚡ Directo', desc: 'Sin rodeos, al punto' },
];

export default function ConfigScreen() {
    const [frase, setFrase] = useState('Echo te perdí');
    const [tono, setTono] = useState('logico');
    const [sensibilidad, setSens] = useState(0.5);
    const [activo, setActivo] = useState(true);
    const [guardado, setGuardado] = useState(false);

    useEffect(() => {
        try {
            const cfg = getConfig();
            setFrase(cfg.frase_rescate);
            setTono(cfg.tono_ia);
            setSens(cfg.sensibilidad);
            setActivo(cfg.estado_servicio === 1);
        } catch { }
    }, []);

    const guardar = () => {
        if (!frase.trim()) { Alert.alert('Error', 'La frase de rescate no puede estar vacía'); return; }
        try {
            actualizarConfig(frase.trim(), tono, sensibilidad, activo ? 1 : 0);
            setGuardado(true);
            setTimeout(() => setGuardado(false), 2000);
        } catch (e) {
            Alert.alert('Error', 'No se pudo guardar la configuración');
        }
    };

    return (
        <ScrollView style={s.scroll} contentContainerStyle={s.container}>

            {/* Frase de rescate */}
            <View style={s.section}>
                <Text style={s.sectionTitle}>🎙️ Frase de Rescate</Text>
                <Text style={s.sectionDesc}>Palabra o frase que activa la alarma sonora</Text>
                <TextInput
                    style={s.input}
                    value={frase}
                    onChangeText={setFrase}
                    placeholder="Ej: Echo te perdí"
                    placeholderTextColor="#444"
                />
                <Text style={s.hint}>💡 Usa algo único que no digas en conversaciones normales</Text>
            </View>

            {/* Tono de IA */}
            <View style={s.section}>
                <Text style={s.sectionTitle}>🤖 Tono de Persuasión</Text>
                <Text style={s.sectionDesc}>Cómo te recordará tus tareas pendientes</Text>
                {TONOS.map(t => (
                    <TouchableOpacity
                        key={t.key}
                        style={[s.tonoBtn, tono === t.key && s.tonoBtnActive]}
                        onPress={() => setTono(t.key)}
                    >
                        <Text style={[s.tonoLabel, tono === t.key && s.tonoLabelActive]}>{t.label}</Text>
                        <Text style={s.tonoDesc}>{t.desc}</Text>
                    </TouchableOpacity>
                ))}
            </View>

            {/* Sensibilidad */}
            <View style={s.section}>
                <Text style={s.sectionTitle}>🎚️ Sensibilidad del Micrófono</Text>
                <View style={s.sensRow}>
                    {[0.3, 0.5, 0.7, 1.0].map(v => (
                        <TouchableOpacity
                            key={v}
                            style={[s.sensBtn, sensibilidad === v && s.sensBtnActive]}
                            onPress={() => setSens(v)}
                        >
                            <Text style={[s.sensBtnText, sensibilidad === v && s.sensBtnTextActive]}>
                                {v === 0.3 ? 'Baja' : v === 0.5 ? 'Media' : v === 0.7 ? 'Alta' : 'Máx'}
                            </Text>
                        </TouchableOpacity>
                    ))}
                </View>
            </View>

            {/* Estado servicio */}
            <View style={s.section}>
                <View style={s.switchRow}>
                    <View>
                        <Text style={s.sectionTitle}>⚡ Servicio Activo</Text>
                        <Text style={s.sectionDesc}>Escucha en segundo plano</Text>
                    </View>
                    <Switch
                        value={activo}
                        onValueChange={setActivo}
                        trackColor={{ false: '#333', true: '#00f5ff' }}
                        thumbColor={activo ? '#0a0a1a' : '#666'}
                    />
                </View>
            </View>

            {/* Botón guardar */}
            <TouchableOpacity style={[s.saveBtn, guardado && s.saveBtnOk]} onPress={guardar}>
                <Text style={s.saveBtnText}>{guardado ? '✅ ¡Guardado!' : 'GUARDAR CONFIGURACIÓN'}</Text>
            </TouchableOpacity>

        </ScrollView>
    );
}

const s = StyleSheet.create({
    scroll: { backgroundColor: '#0a0a1a' },
    container: { padding: 20, gap: 16, paddingBottom: 40 },
    section: { backgroundColor: '#111', borderRadius: 16, padding: 16, borderWidth: 1, borderColor: '#1a1a2e', gap: 10 },
    sectionTitle: { color: '#00f5ff', fontWeight: 'bold', fontSize: 15 },
    sectionDesc: { color: '#555', fontSize: 12 },
    input: { backgroundColor: '#0a0a1a', color: '#fff', borderRadius: 10, padding: 14, borderWidth: 1, borderColor: '#222', fontSize: 16 },
    hint: { color: '#444', fontSize: 11 },
    tonoBtn: { padding: 14, borderRadius: 10, borderWidth: 1, borderColor: '#222', gap: 4 },
    tonoBtnActive: { borderColor: '#00f5ff', backgroundColor: '#001a1a' },
    tonoLabel: { color: '#aaa', fontWeight: 'bold', fontSize: 14 },
    tonoLabelActive: { color: '#00f5ff' },
    tonoDesc: { color: '#555', fontSize: 12 },
    sensRow: { flexDirection: 'row', gap: 8 },
    sensBtn: { flex: 1, padding: 10, borderRadius: 8, borderWidth: 1, borderColor: '#333', alignItems: 'center' },
    sensBtnActive: { borderColor: '#00f5ff', backgroundColor: '#001a1a' },
    sensBtnText: { color: '#aaa', fontSize: 12 },
    sensBtnTextActive: { color: '#00f5ff', fontWeight: 'bold' },
    switchRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
    saveBtn: { backgroundColor: '#00f5ff', borderRadius: 12, padding: 16, alignItems: 'center' },
    saveBtnOk: { backgroundColor: '#00aa44' },
    saveBtnText: { color: '#0a0a1a', fontWeight: 'bold', fontSize: 16 },
});