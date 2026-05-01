import { useState, useEffect, useCallback } from 'react';
import {
  View, Text, StyleSheet, ScrollView,
  RefreshControl, Platform, Dimensions
} from 'react-native';
import * as Device from 'expo-device';
import * as Battery from 'expo-battery';
import * as Network from 'expo-network';
import * as Brightness from 'expo-brightness';

const { width } = Dimensions.get('window');

export default function EstadoScreen() {
  const [refreshing, setRefreshing] = useState(false);
  const [bateria, setBateria] = useState({ nivel: 0, cargando: false });
  const [red, setRed] = useState({ tipo: '—', conectado: false, ip: '—', avion: false });
  const [dispositivo, setDispositivo] = useState({});
  const [brillo, setBrillo] = useState(0);

  const cargarDatos = useCallback(async () => {
    try {
      // ── Batería ──
      const nivel = await Battery.getBatteryLevelAsync();
      const estado = await Battery.getBatteryStateAsync();
      setBateria({
        nivel: Math.round(nivel * 100),
        cargando: estado === Battery.BatteryState.CHARGING,
      });

      // ── Red ──
      const netState = await Network.getNetworkStateAsync();
      let ip = '—';
      try { ip = await Network.getIpAddressAsync(); } catch {}
      let avion = false;
      if (Platform.OS === 'android') {
        try { avion = await Network.isAirplaneModeEnabledAsync(); } catch {}
      }
      setRed({
        tipo: netState.type || '—',
        conectado: netState.isConnected,
        ip,
        avion,
      });

      // ── Dispositivo ──
      setDispositivo({
        marca: Device.brand || '—',
        modelo: Device.modelName || Device.modelId || '—',
        nombre: Device.deviceName || '—',
        so: `${Device.osName} ${Device.osVersion}`,
        tipo: getDeviceType(Device.deviceType),
        memoria: Device.totalMemory
          ? `${(Device.totalMemory / (1024 * 1024 * 1024)).toFixed(1)} GB`
          : '—',
        esReal: Device.isDevice ? 'Sí' : 'No (emulador)',
      });

      // ── Brillo ──
      try {
        const b = await Brightness.getBrightnessAsync();
        setBrillo(Math.round(b * 100));
      } catch { setBrillo(0); }

      // ── Estado del Servidor Echo ──
      try {
        const start = Date.now();
        // Llamada rápida para verificar latencia
        await require('../services/api').default.get('/usuarios/1/'); 
        const latencia = Date.now() - start;
        setServidor({ activo: true, latencia });
      } catch {
        setServidor({ activo: false, latencia: 0 });
      }

    } catch (e) {
      console.warn('Error cargando estado:', e);
    }
  }, []);

  const [servidor, setServidor] = useState({ activo: false, latencia: 0 });

  useEffect(() => { cargarDatos(); }, []);

  // Auto-refresh cada 5s para batería y red
  useEffect(() => {
    const interval = setInterval(cargarDatos, 5000);
    return () => clearInterval(interval);
  }, []);

  const onRefresh = async () => {
    setRefreshing(true);
    await cargarDatos();
    setRefreshing(false);
  };

  const getDeviceType = (type) => {
    switch (type) {
      case Device.DeviceType.PHONE: return '📱 Teléfono';
      case Device.DeviceType.TABLET: return '📟 Tablet';
      case Device.DeviceType.DESKTOP: return '🖥️ Escritorio';
      case Device.DeviceType.TV: return '📺 TV';
      default: return '❓ Desconocido';
    }
  };

  const getBateriaColor = (nivel) => {
    if (nivel > 60) return '#00ff88';
    if (nivel > 25) return '#ffaa00';
    return '#ff4444';
  };

  const getBateriaIcono = () => {
    if (bateria.cargando) return '⚡';
    if (bateria.nivel > 75) return '🔋';
    if (bateria.nivel > 25) return '🪫';
    return '🪫';
  };

  const getRedIcono = () => {
    if (red.avion) return '✈️';
    if (!red.conectado) return '📡';
    if (red.tipo === Network.NetworkStateType.WIFI) return '📶';
    if (red.tipo === Network.NetworkStateType.CELLULAR) return '📱';
    return '🌐';
  };

  return (
    <ScrollView
      style={s.scroll}
      contentContainerStyle={s.container}
      refreshControl={
        <RefreshControl
          refreshing={refreshing}
          onRefresh={onRefresh}
          tintColor="#00f5ff"
          colors={['#00f5ff']}
        />
      }
    >

      {/* ── Batería ── */}
      <View style={s.seccion}>
        <Text style={s.seccionTitulo}>Batería</Text>
        <View style={s.bateriaContainer}>
          <Text style={s.bateriaIcono}>{getBateriaIcono()}</Text>
          <View style={s.bateriaInfo}>
            <Text style={[s.bateriaNivel, { color: getBateriaColor(bateria.nivel) }]}>
              {bateria.nivel}%
            </Text>
            <Text style={s.bateriaEstado}>
              {bateria.cargando ? '⚡ Cargando' : '🔌 Descargando'}
            </Text>
          </View>
        </View>
        {/* Barra de progreso */}
        <View style={s.barraFondo}>
          <View style={[
            s.barraProgreso,
            {
              width: `${bateria.nivel}%`,
              backgroundColor: getBateriaColor(bateria.nivel),
            }
          ]} />
        </View>
      </View>

      {/* ── Red ── */}
      <View style={s.seccion}>
        <Text style={s.seccionTitulo}>Conectividad</Text>
        <View style={s.grid}>
          <View style={s.gridItem}>
            <Text style={s.gridIcono}>{getRedIcono()}</Text>
            <Text style={s.gridLabel}>Tipo</Text>
            <Text style={s.gridValor}>{String(red.tipo).toUpperCase()}</Text>
          </View>
          <View style={s.gridItem}>
            <Text style={s.gridIcono}>{red.conectado ? '✅' : '❌'}</Text>
            <Text style={s.gridLabel}>Estado</Text>
            <Text style={[s.gridValor, { color: red.conectado ? '#00ff88' : '#ff4444' }]}>
              {red.conectado ? 'Conectado' : 'Sin conexión'}
            </Text>
          </View>
          <View style={s.gridItem}>
            <Text style={s.gridIcono}>🌐</Text>
            <Text style={s.gridLabel}>IP Local</Text>
            <Text style={s.gridValor}>{red.ip}</Text>
          </View>
          {Platform.OS === 'android' && (
            <View style={s.gridItem}>
              <Text style={s.gridIcono}>✈️</Text>
              <Text style={s.gridLabel}>Modo Avión</Text>
              <Text style={[s.gridValor, { color: red.avion ? '#ffaa00' : '#00ff88' }]}>
                {red.avion ? 'Activado' : 'Desactivado'}
              </Text>
            </View>
          )}
        </View>
      </View>

      {/* ── Servidor Echo ── */}
      <View style={s.seccion}>
        <Text style={s.seccionTitulo}>Servidor EchoLocate</Text>
        <View style={s.servidorRow}>
          <View style={[s.punto, { backgroundColor: servidor.activo ? '#00ff88' : '#ff4444' }]} />
          <Text style={s.gridValor}>
            {servidor.activo ? `En línea (${servidor.latencia}ms)` : 'Desconectado'}
          </Text>
        </View>
        <Text style={s.gridLabel}>Sincronización de voz y tareas en tiempo real</Text>
      </View>

      {/* ── Dispositivos Vinculados ── */}
      <View style={s.seccion}>
        <Text style={s.seccionTitulo}>Dispositivos Vinculados</Text>
        <View style={s.dispositivoItem}>
          <Text style={s.gridIcono}>📱</Text>
          <View style={{ flex: 1 }}>
            <Text style={s.gridValor}>{dispositivo.modelo}</Text>
            <Text style={s.gridLabel}>Este dispositivo (Principal)</Text>
          </View>
          <Text style={s.activoBadge}>ACTIVO</Text>
        </View>
      </View>

      {/* ── Dispositivo Detalle ── */}
      <View style={s.seccion}>
        <Text style={s.seccionTitulo}>Detalles del Hardware</Text>
        <FilaInfo icono="📱" label="Marca" valor={dispositivo.marca} />
        <FilaInfo icono="📋" label="Modelo" valor={dispositivo.modelo} />
        <FilaInfo icono="⚙️" label="Sistema" valor={dispositivo.so} />
        <FilaInfo icono="💾" label="RAM" valor={dispositivo.memoria} />
      </View>

      <Text style={s.hint}>⬇️ Desliza hacia abajo para actualizar</Text>

    </ScrollView>
  );
}

// Componente fila de info
function FilaInfo({ icono, label, valor }) {
  return (
    <View style={s.fila}>
      <Text style={s.filaIcono}>{icono}</Text>
      <Text style={s.filaLabel}>{label}</Text>
      <Text style={s.filaValor}>{valor || '—'}</Text>
    </View>
  );
}

const s = StyleSheet.create({
  scroll: {
    backgroundColor: '#0a0a1a',
  },
  container: {
    padding: 16,
    paddingBottom: 40,
    gap: 14,
  },
  seccion: {
    backgroundColor: '#111',
    borderRadius: 16,
    padding: 18,
    borderWidth: 1,
    borderColor: '#1a1a2e',
  },
  seccionTitulo: {
    color: '#00f5ff',
    fontSize: 16,
    fontWeight: 'bold',
    marginBottom: 14,
  },
  // Batería
  bateriaContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
    marginBottom: 12,
  },
  bateriaIcono: {
    fontSize: 42,
  },
  bateriaInfo: {
    flex: 1,
  },
  bateriaNivel: {
    fontSize: 36,
    fontWeight: 'bold',
  },
  bateriaEstado: {
    color: '#666',
    fontSize: 13,
    marginTop: 2,
  },
  barraFondo: {
    height: 8,
    backgroundColor: '#1a1a2e',
    borderRadius: 4,
    overflow: 'hidden',
  },
  barraProgreso: {
    height: '100%',
    borderRadius: 4,
  },
  // Grid
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  gridItem: {
    flex: 1,
    minWidth: (width - 80) / 2,
    backgroundColor: '#0a0a1a',
    borderRadius: 12,
    padding: 14,
    alignItems: 'center',
    gap: 4,
    borderWidth: 1,
    borderColor: '#1a1a2e',
  },
  gridIcono: {
    fontSize: 24,
    marginBottom: 2,
  },
  gridLabel: {
    color: '#555',
    fontSize: 11,
  },
  gridValor: {
    color: '#fff',
    fontSize: 13,
    fontWeight: 'bold',
    textAlign: 'center',
  },
  // Filas info
  fila: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#1a1a1a',
    gap: 10,
  },
  filaIcono: {
    fontSize: 18,
    width: 28,
    textAlign: 'center',
  },
  filaLabel: {
    color: '#666',
    fontSize: 13,
    width: 110,
  },
  filaValor: {
    color: '#fff',
    fontSize: 13,
    fontWeight: 'bold',
    flex: 1,
    textAlign: 'right',
  },
  hint: {
    color: '#333',
    fontSize: 12,
    textAlign: 'center',
    marginTop: 6,
  },
  servidorRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginBottom: 4,
  },
  punto: {
    width: 10,
    height: 10,
    borderRadius: 5,
  },
  dispositivoItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 15,
    backgroundColor: '#0a0a1a',
    padding: 15,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#1a1a2e',
  },
  activoBadge: {
    backgroundColor: '#00f5ff22',
    color: '#00f5ff',
    fontSize: 10,
    fontWeight: 'bold',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
    overflow: 'hidden',
  },
});
