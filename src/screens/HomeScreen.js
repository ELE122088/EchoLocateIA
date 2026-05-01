import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
  View, Text, TouchableOpacity, StyleSheet,
  Animated, ActivityIndicator, Modal, ScrollView
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { getTareasLocales, getConfig } from '../database/localDB';
import { Audio } from 'expo-av';
import * as Speech from 'expo-speech';
import { activateKeepAwake, deactivateKeepAwake } from 'expo-keep-awake';

export default function HomeScreen({ navigation, route }) {
  const { nombre, usuario, user_id } = route?.params || {};
  const [tareas, setTareas] = useState([]);
  const [escuchando, setEscuchando] = useState(false);
  const [modalVoz, setModalVoz] = useState(false);
  const [comandoPrueba, setComandoPrueba] = useState('');
  const [procesando, setProcesando] = useState(false);
  const [modoMonitor, setModoMonitor] = useState(false);
  const [fraseRescate, setFraseRescate] = useState('echo te perdí');
  
  const recordingRef = useRef(null);
  const isProcessing = useRef(false);
  const timeoutRef = useRef(null);
  const pulso = useRef(new Animated.Value(1)).current;

  useFocusEffect(
    useCallback(() => {
      const cargar = () => {
        try {
          const list = getTareasLocales();
          setTareas(list || []);
          const cfg = getConfig();
          if (cfg) {
            setFraseRescate(cfg.frase_rescate || 'echo te perdí');
            if (cfg.estado_servicio === 1 && !modoMonitor) {
              setModoMonitor(true);
              setTimeout(() => iniciarGrabacion(true), 1500);
            }
          }
        } catch (e) { console.log('Error carga:', e); }
      };
      cargar();
    }, [modoMonitor])
  );

  useEffect(() => {
    if (modoMonitor) {
      activateKeepAwake();
      Animated.loop(
        Animated.sequence([
          Animated.timing(pulso, { toValue: 1.1, duration: 1000, useNativeDriver: true }),
          Animated.timing(pulso, { toValue: 1, duration: 1000, useNativeDriver: true }),
        ])
      ).start();
    } else { deactivateKeepAwake(); }
    return () => deactivateKeepAwake();
  }, [modoMonitor]);

  const procesarComando = (texto) => {
    const t = texto.toLowerCase();
    if (t.includes('tarea')) navigation.navigate('Tareas', { user_id });
    else if (t.includes('perfil')) navigation.navigate('Perfil', { user_id });
    else if (t.includes('reporte')) navigation.navigate('Reporte', { user_id });
    else if (t.includes('config')) navigation.navigate('Config', { user_id });
    else if (t.includes('estado')) navigation.navigate('Estado', { user_id });
    else if (t.includes('alerta')) navigation.navigate('Alerta', { user_id });
  };

  const iniciarGrabacion = async (esMonitor) => {
    if (isProcessing.current) return;
    isProcessing.current = true;
    try {
      if (recordingRef.current) { try { await recordingRef.current.stopAndUnloadAsync(); } catch {} recordingRef.current = null; }
      await Audio.setAudioModeAsync({ allowsRecordingIOS: true, playsInSilentModeIOS: true, staysActiveInBackground: true });
      const { recording: newRec } = await Audio.Recording.createAsync({
        android: { extension: '.m4a', outputFormat: Audio.AndroidOutputFormat.MPEG_4, audioEncoder: Audio.AndroidAudioEncoder.AAC, sampleRate: 44100, numberOfChannels: 1, bitRate: 128000 },
        ios: { extension: '.m4a', audioQuality: Audio.IOSAudioQuality.MAX, sampleRate: 44100, numberOfChannels: 1, bitRate: 128000 },
      });
      recordingRef.current = newRec;
      setEscuchando(true);
      if (!esMonitor) setModalVoz(true);
      isProcessing.current = false;
      if (esMonitor) {
        if (timeoutRef.current) clearTimeout(timeoutRef.current);
        timeoutRef.current = setTimeout(() => { if (modoMonitor) detenerGrabacion(true); }, 8000); 
      }
    } catch (err) {
      isProcessing.current = false;
      if (esMonitor && modoMonitor) setTimeout(() => iniciarGrabacion(true), 2000);
    }
  };

  const detenerGrabacion = async (esMonitor = false) => {
    if (isProcessing.current && esMonitor === true) return;
    isProcessing.current = true;
    const rec = recordingRef.current;
    recordingRef.current = null;
    setEscuchando(false);
    if (!esMonitor) setProcesando(true);
    try {
      if (rec) {
        await rec.stopAndUnloadAsync();
        const uri = rec.getURI();
        const formData = new FormData();
        formData.append('audio', { uri, name: 'audio.m4a', type: 'audio/m4a' });
        const { data } = await require('../services/api').transcribirAudio(formData);
        const texto = data.text || '';
        setComandoPrueba(texto);
        const norm = (t) => t.toLowerCase().replace(/[.,\/#!$%\^&\*;:{}=\-_`~()¡!¿?]/g,"").normalize("NFD").replace(/[\u0300-\u036f]/g, "").trim();
        const tLimpio = norm(texto);
        const emerg = ['perdi', 'ayuda', 'alarma', 'echo', 'marco'].some(p => tLimpio.includes(p));
        if (tLimpio && (tLimpio.includes(norm(fraseRescate)) || emerg)) {
          setModoMonitor(false); setModalVoz(false);
          navigation.navigate('Alerta', { autoStart: true });
          return;
        }
        if (!esMonitor && texto) procesarComando(texto);
      }
    } catch (e) { setComandoPrueba("Reintenta..."); }
    finally {
      isProcessing.current = false; setProcesando(false);
      if (esMonitor && modoMonitor) timeoutRef.current = setTimeout(() => iniciarGrabacion(true), 1000);
      else setModalVoz(false);
    }
  };

  return (
    <ScrollView style={s.container} contentContainerStyle={{paddingBottom: 40}}>
      <View style={s.header}>
        <View><Text style={s.saludo}>Hola, {nombre}</Text><Text style={s.sub}>@{usuario}</Text></View>
        <TouchableOpacity onPress={() => navigation.navigate('Login')}><Text style={s.logout}>Salir</Text></TouchableOpacity>
      </View>

      {/* SECCIÓN DE TAREAS (HU005) */}
      <View style={s.tasksSection}>
        <View style={s.tasksHeader}>
          <Text style={s.tasksTitle}>Tus Tareas</Text>
          <TouchableOpacity onPress={() => navigation.navigate('Tareas')}>
            <Text style={s.tasksLink}>Ver todas ({tareas.length})</Text>
          </TouchableOpacity>
        </View>
        {tareas.length > 0 ? (
          tareas.slice(0, 2).map(t => (
            <View key={t.id_tarea} style={s.taskCard}>
              <View style={[s.taskPrio, t.prioridad === 'Alta' && {backgroundColor: '#ff4444'}]} />
              <Text style={s.taskText} numberOfLines={1}>{t.descripcion}</Text>
            </View>
          ))
        ) : (
          <Text style={s.noTasks}>No tienes tareas pendientes hoy</Text>
        )}
      </View>

      <View style={s.orbeContainer}>
        <Animated.View style={[s.orbeOuter, { transform: [{ scale: pulso }] }]}>
          <TouchableOpacity style={[s.orbeInner, modoMonitor && {borderColor: '#ff4444'}]} onPress={() => setModalVoz(true)}>
            <Text style={{fontSize: 40}}>{modoMonitor ? '📡' : (escuchando ? '🎙️' : '🧠')}</Text>
          </TouchableOpacity>
        </Animated.View>
        <View style={{height: 40, marginTop: 10, justifyContent: 'center'}}>
          {procesando && <ActivityIndicator color="#00f5ff" />}
          {comandoPrueba !== '' && <Text style={s.feedback}>Echo: "{comandoPrueba}"</Text>}
        </View>
      </View>

      <View style={s.grid}>
        <TouchableOpacity style={s.gCard} onPress={() => navigation.navigate('Config', { user_id })}><Text style={s.gIcon}>⚙️</Text><Text style={s.gLabel}>Config</Text></TouchableOpacity>
        <TouchableOpacity style={s.gCard} onPress={() => navigation.navigate('Reporte', { user_id })}><Text style={s.gIcon}>📊</Text><Text style={s.gLabel}>Reportes</Text></TouchableOpacity>
        <TouchableOpacity style={s.gCard} onPress={() => navigation.navigate('Estado', { user_id })}><Text style={s.gIcon}>📱</Text><Text style={s.gLabel}>Estado</Text></TouchableOpacity>
        <TouchableOpacity style={s.gCard} onPress={() => navigation.navigate('Perfil', { user_id })}><Text style={s.gIcon}>👤</Text><Text style={s.gLabel}>Perfil</Text></TouchableOpacity>
      </View>

      <Modal visible={modalVoz} transparent animationType="slide">
        <View style={s.vOverlay}>
          <View style={s.vBox}>
            <Text style={s.vTitle}>{modoMonitor ? 'MONITOR ACTIVO' : 'MODO VOZ'}</Text>
            {escuchando ? (
              <TouchableOpacity style={s.vStop} onPress={() => detenerGrabacion(false)}>
                <Text style={s.vStopText}>DETENER Y ENVIAR</Text>
              </TouchableOpacity>
            ) : (
              <View style={{width: '100%', gap: 10}}>
                <TouchableOpacity style={s.vAct} onPress={() => { setModoMonitor(!modoMonitor); if (!modoMonitor) iniciarGrabacion(true); setModalVoz(false); }}>
                  <Text style={s.vActText}>{modoMonitor ? 'DESACTIVAR MONITOR' : 'ACTIVAR MONITOR'}</Text>
                </TouchableOpacity>
                {!modoMonitor && (
                  <TouchableOpacity style={s.vHablar} onPress={() => iniciarGrabacion(false)}>
                    <Text style={s.vHablarText}>HABLAR AHORA</Text>
                  </TouchableOpacity>
                )}
              </View>
            )}
            <TouchableOpacity onPress={() => setModalVoz(false)}><Text style={{color: '#444'}}>CERRAR</Text></TouchableOpacity>
          </View>
        </View>
      </Modal>
    </ScrollView>
  );
}

const s = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#0a0a1a', padding: 20 },
  header: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 40, marginBottom: 20 },
  saludo: { color: '#fff', fontSize: 22, fontWeight: 'bold' },
  sub: { color: '#555', fontSize: 13 },
  logout: { color: '#ff4444' },
  tasksSection: { backgroundColor: '#111', borderRadius: 20, padding: 15, marginBottom: 20, borderWidth: 1, borderColor: '#1a1a2e' },
  tasksHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 },
  tasksTitle: { color: '#00f5ff', fontWeight: 'bold' },
  tasksLink: { color: '#555', fontSize: 12 },
  taskCard: { backgroundColor: '#0a0a1a', padding: 12, borderRadius: 12, flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 6 },
  taskPrio: { width: 4, height: 20, backgroundColor: '#00f5ff', borderRadius: 2 },
  taskText: { color: '#aaa', fontSize: 13 },
  noTasks: { color: '#444', fontSize: 12, textAlign: 'center', padding: 10 },
  orbeContainer: { alignItems: 'center', marginBottom: 20 },
  orbeOuter: { width: 140, height: 140, borderRadius: 70, backgroundColor: '#00f5ff08', justifyContent: 'center', alignItems: 'center' },
  orbeInner: { width: 100, height: 100, borderRadius: 50, backgroundColor: '#0a0a1a', justifyContent: 'center', alignItems: 'center', borderWidth: 2, borderColor: '#00f5ff' },
  feedback: { color: '#00f5ff', fontSize: 13, textAlign: 'center', fontWeight: 'bold' },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  gCard: { width: '48%', backgroundColor: '#111', padding: 15, borderRadius: 15, alignItems: 'center', borderWidth: 1, borderColor: '#1a1a2e' },
  gIcon: { fontSize: 20, marginBottom: 5 },
  gLabel: { color: '#fff', fontSize: 12, fontWeight: 'bold' },
  vOverlay: { flex: 1, backgroundColor: '#000000cc', justifyContent: 'flex-end' },
  vBox: { backgroundColor: '#111', width: '100%', padding: 30, borderTopLeftRadius: 30, borderTopRightRadius: 30, alignItems: 'center', gap: 20 },
  vTitle: { color: '#00f5ff', fontSize: 14, fontWeight: 'bold' },
  vStop: { backgroundColor: '#ff4444', padding: 20, borderRadius: 15, width: '100%', alignItems: 'center' },
  vStopText: { color: '#fff', fontWeight: 'bold' },
  vAct: { backgroundColor: '#00f5ff', padding: 18, borderRadius: 15, width: '100%', alignItems: 'center' },
  vActText: { color: '#0a0a1a', fontWeight: 'bold' },
  vHablar: { backgroundColor: '#001a1a', padding: 18, borderRadius: 15, width: '100%', alignItems: 'center', borderWidth: 1, borderColor: '#00f5ff' },
  vHablarText: { color: '#00f5ff', fontWeight: 'bold' }
});