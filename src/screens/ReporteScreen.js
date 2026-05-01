import { useState, useEffect } from 'react';
import {
    View, Text, StyleSheet, ScrollView, Dimensions, TouchableOpacity
} from 'react-native';
import { getTareasLocales } from '../database/localDB';

const { width } = Dimensions.get('window');

export default function ReporteScreen() {
    const [stats, setStats] = useState({
        total: 0,
        sincronizadas: 0,
        pendientes: 0,
        alta: 0,
        media: 0,
        baja: 0,
        progreso: 0
    });

    useEffect(() => {
        cargarEstadisticas();
    }, []);

    const cargarEstadisticas = () => {
        const tareas = getTareasLocales();
        const total = tareas.length;
        if (total === 0) return;

        const sincronizadas = tareas.filter(t => t.sincronizado).length;
        const pendientes = total - sincronizadas;
        const alta = tareas.filter(t => t.prioridad === 'Alta').length;
        const media = tareas.filter(t => t.prioridad === 'Media').length;
        const baja = tareas.filter(t => t.prioridad === 'Baja').length;
        const progreso = (sincronizadas / total) * 100;

        setStats({
            total, sincronizadas, pendientes, alta, media, baja, progreso
        });
    };

    const renderBarra = (label, cantidad, color) => {
        const porcentaje = stats.total > 0 ? (cantidad / stats.total) * 100 : 0;
        return (
            <View style={s.barraItem}>
                <View style={s.barraHeader}>
                    <Text style={s.barraLabel}>{label}</Text>
                    <Text style={s.barraCant}>{cantidad} ({Math.round(porcentaje)}%)</Text>
                </View>
                <View style={s.barraFondo}>
                    <View style={[s.barraProgreso, { width: `${porcentaje}%`, backgroundColor: color }]} />
                </View>
            </View>
        );
    };

    return (
        <ScrollView style={s.scroll} contentContainerStyle={s.container}>
            
            {/* Resumen General */}
            <View style={s.cardPrincipal}>
                <Text style={s.scoreTitle}>Eficiencia de Sincronización</Text>
                <Text style={[s.scoreValue, { color: stats.progreso > 70 ? '#00ff88' : '#ffaa00' }]}>
                    {Math.round(stats.progreso)}%
                </Text>
                <Text style={s.scoreSub}>Tareas en la nube vs locales</Text>
            </View>

            {/* Grid de Totales */}
            <View style={s.grid}>
                <View style={s.statsMini}>
                    <Text style={s.miniLabel}>Total</Text>
                    <Text style={s.miniValue}>{stats.total}</Text>
                </View>
                <View style={s.statsMini}>
                    <Text style={s.miniLabel}>Sincronizadas</Text>
                    <Text style={[s.miniValue, { color: '#00ff88' }]}>{stats.sincronizadas}</Text>
                </View>
                <View style={s.statsMini}>
                    <Text style={s.miniLabel}>Pendientes</Text>
                    <Text style={[s.miniValue, { color: '#ff4444' }]}>{stats.pendientes}</Text>
                </View>
            </View>

            {/* Distribución por Prioridad */}
            <View style={s.section}>
                <Text style={s.sectionTitle}>Distribución por Prioridad</Text>
                {renderBarra('🔴 Alta Prioridad', stats.alta, '#ff4444')}
                {renderBarra('🟠 Prioridad Media', stats.media, '#ffaa00')}
                {renderBarra('🔵 Prioridad Baja', stats.baja, '#00f5ff')}
            </View>

            {/* Mensaje IA */}
            <View style={s.iaCard}>
                <Text style={s.iaEmoji}>🤖</Text>
                <View style={s.iaContent}>
                    <Text style={s.iaTitle}>Sugerencia de Echo</Text>
                    <Text style={s.iaText}>
                        {stats.pendientes > 0 
                            ? `Tienes ${stats.pendientes} tareas sin respaldar. Te sugiero sincronizar pronto para no perder tus avances.`
                            : '¡Excelente! Mantienes tus tareas al día y respaldadas en la nube.'}
                    </Text>
                </View>
            </View>

            <TouchableOpacity style={s.refreshBtn} onPress={cargarEstadisticas}>
                <Text style={s.refreshText}>ACTUALIZAR REPORTE</Text>
            </TouchableOpacity>

        </ScrollView>
    );
}

const s = StyleSheet.create({
    scroll: { backgroundColor: '#0a0a1a' },
    container: { padding: 20, gap: 16, paddingBottom: 40 },
    cardPrincipal: { backgroundColor: '#111', borderRadius: 20, padding: 30, alignItems: 'center', borderWidth: 1, borderColor: '#1a1a2e', elevation: 10, shadowColor: '#00f5ff', shadowOpacity: 0.2, shadowRadius: 15 },
    scoreTitle: { color: '#aaa', fontSize: 14, fontWeight: 'bold' },
    scoreValue: { fontSize: 64, fontWeight: 'bold', marginVertical: 10 },
    scoreSub: { color: '#444', fontSize: 12 },
    grid: { flexDirection: 'row', gap: 12 },
    statsMini: { flex: 1, backgroundColor: '#111', borderRadius: 16, padding: 16, alignItems: 'center', borderWidth: 1, borderColor: '#1a1a2e' },
    miniLabel: { color: '#555', fontSize: 11, marginBottom: 4 },
    miniValue: { color: '#fff', fontSize: 20, fontWeight: 'bold' },
    section: { backgroundColor: '#111', borderRadius: 16, padding: 20, borderWidth: 1, borderColor: '#1a1a2e' },
    sectionTitle: { color: '#00f5ff', fontWeight: 'bold', marginBottom: 20, fontSize: 16 },
    barraItem: { marginBottom: 18 },
    barraHeader: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 6 },
    barraLabel: { color: '#ccc', fontSize: 13 },
    barraCant: { color: '#666', fontSize: 12 },
    barraFondo: { height: 8, backgroundColor: '#0a0a1a', borderRadius: 4, overflow: 'hidden' },
    barraProgreso: { height: '100%', borderRadius: 4 },
    iaCard: { flexDirection: 'row', backgroundColor: '#001a1a', borderRadius: 16, padding: 16, borderWidth: 1, borderColor: '#00f5ff55', gap: 15, alignItems: 'center' },
    iaEmoji: { fontSize: 32 },
    iaContent: { flex: 1 },
    iaTitle: { color: '#00f5ff', fontWeight: 'bold', fontSize: 14, marginBottom: 4 },
    iaText: { color: '#aaa', fontSize: 12, lineHeight: 18 },
    refreshBtn: { marginTop: 10, padding: 16, alignItems: 'center' },
    refreshText: { color: '#555', fontWeight: 'bold', fontSize: 13, letterSpacing: 1 },
});
