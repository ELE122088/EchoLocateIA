import { useState, useEffect, useRef } from 'react';
import {
  View, Text, TouchableOpacity, StyleSheet,
  Animated, Vibration, Platform, Alert
} from 'react-native';
import { Audio } from 'expo-av';
import { CameraView, useCameraPermissions } from 'expo-camera';
import * as Haptics from 'expo-haptics';
import * as Speech from 'expo-speech';

const FLASH_INTERVAL = 400; // ms entre parpadeos del flash
const SPEECH_INTERVAL = 4000; // ms entre cada vez que Echo habla

export default function AlertaScreen({ navigation, route }) {
  const { autoStart = false } = route?.params || {};
  const [activa, setActiva] = useState(false);
  const [torch, setTorch] = useState(false);
  const [permission, requestPermission] = useCameraPermissions();
  const soundRef = useRef(null);
  const flashTimer = useRef(null);
  const vibrateTimer = useRef(null);
  const speechTimer = useRef(null);
  const [cameraReady, setCameraReady] = useState(false);
  
  // Animaciones
  const pulso = useRef(new Animated.Value(1)).current;
  const opacidad = useRef(new Animated.Value(0.3)).current;
  const bgColor = useRef(new Animated.Value(0)).current;

  // Pedir permisos de cámara al entrar
  useEffect(() => {
    if (!permission?.granted) {
      requestPermission();
    }
    
    if (autoStart && cameraReady) {
      setTimeout(() => {
        iniciarAlarma();
      }, 300); 
    }
    return () => detenerTodo();
  }, [autoStart, cameraReady]);

  // Animación de pulso cuando está activa
  useEffect(() => {
    if (activa) {
      Animated.loop(
        Animated.sequence([
          Animated.parallel([
            Animated.timing(pulso, { toValue: 1.3, duration: 300, useNativeDriver: true }),
            Animated.timing(opacidad, { toValue: 1, duration: 300, useNativeDriver: true }),
            Animated.timing(bgColor, { toValue: 1, duration: 300, useNativeDriver: false }),
          ]),
          Animated.parallel([
            Animated.timing(pulso, { toValue: 0.9, duration: 300, useNativeDriver: true }),
            Animated.timing(opacidad, { toValue: 0.4, duration: 300, useNativeDriver: true }),
            Animated.timing(bgColor, { toValue: 0, duration: 300, useNativeDriver: false }),
          ]),
        ])
      ).start();
    } else {
      pulso.setValue(1);
      opacidad.setValue(0.3);
      bgColor.setValue(0);
    }
  }, [activa]);

  const iniciarAlarma = async () => {
    setActiva(true);

    // ── Sonido de Sirena ──
    try {
      await Audio.setAudioModeAsync({
        playsInSilentModeIOS: true,
        staysActiveInBackground: true,
        shouldDuckAndroid: false,
      });
      const { sound } = await Audio.Sound.createAsync(
        { uri: 'https://actions.google.com/sounds/v1/alarms/alarm_clock.ogg' },
        { isLooping: true, volume: 0.7 } // Bajamos un poco el volumen para que se oiga la voz
      );
      soundRef.current = sound;
      await sound.playAsync();
    } catch (e) {
      console.warn('Error al reproducir sonido:', e);
    }

    // ── Voz de Echo ──
    const hablar = () => {
      Speech.speak('¡Aquí estoy! ¡Te encontré!', {
        language: 'es-ES',
        pitch: 1.0,
        rate: 0.9,
      });
    };
    hablar(); // Habla de inmediato
    speechTimer.current = setInterval(hablar, SPEECH_INTERVAL);

    // ── Flash (parpadeo) ──
    flashTimer.current = setInterval(() => {
      if (permission?.granted) {
        setTorch(prev => !prev);
      } else {
        requestPermission();
      }
    }, FLASH_INTERVAL);

    // ── Vibración continua ──
    if (Platform.OS === 'android') {
      Vibration.vibrate([0, 500, 200], true);
    } else {
      vibrateTimer.current = setInterval(() => {
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy);
      }, 400);
    }
  };

  const detenerTodo = async () => {
    setActiva(false);
    setTorch(false);

    // Parar Voz
    if (speechTimer.current) {
      clearInterval(speechTimer.current);
      speechTimer.current = null;
    }
    Speech.stop();

    // Parar sonido
    if (soundRef.current) {
      try {
        await soundRef.current.stopAsync();
        await soundRef.current.unloadAsync();
      } catch {}
      soundRef.current = null;
    }

    // Parar flash
    if (flashTimer.current) {
      clearInterval(flashTimer.current);
      flashTimer.current = null;
    }

    // Parar vibración
    Vibration.cancel();
    if (vibrateTimer.current) {
      clearInterval(vibrateTimer.current);
      vibrateTimer.current = null;
    }
  };

  const toggleAlarma = () => {
    if (activa) {
      detenerTodo();
    } else {
      iniciarAlarma();
    }
  };

  const bgInterpolado = bgColor.interpolate({
    inputRange: [0, 1],
    outputRange: ['#0a0a1a', '#1a0000'],
  });

  return (
    <Animated.View style={[s.container, { backgroundColor: bgInterpolado }]}>

      {/* Cámara oculta para el flash */}
      {permission?.granted && (
        <CameraView
          style={s.hiddenCamera}
          facing="back"
          flash="off"
          enableTorch={torch}
          onCameraReady={() => setCameraReady(true)}
        />
      )}

      {/* Título */}
      <View style={s.header}>
        <Text style={s.emoji}>🚨</Text>
        <Text style={s.titulo}>Modo Alerta</Text>
        <Text style={s.subtitulo}>
          {activa
            ? 'ALARMA ACTIVA — Toca para detener'
            : 'Activa sonido + flash + vibración'}
        </Text>
      </View>

      {/* Botón central */}
      <View style={s.botonContainer}>
        <Animated.View style={[
          s.botonOuter,
          activa && s.botonOuterActivo,
          { transform: [{ scale: pulso }], opacity: opacidad }
        ]}>
          <TouchableOpacity
            style={[s.botonInner, activa && s.botonInnerActivo]}
            onPress={toggleAlarma}
            activeOpacity={0.7}
          >
            <Text style={s.botonIcono}>{activa ? '⛔' : '🔔'}</Text>
            <Text style={[s.botonTexto, activa && s.botonTextoActivo]}>
              {activa ? 'DETENER' : 'ACTIVAR\nALERTA'}
            </Text>
          </TouchableOpacity>
        </Animated.View>
      </View>

      {/* Info */}
      <View style={s.infoContainer}>
        <View style={s.infoRow}>
          <Text style={s.infoIcon}>🔊</Text>
          <Text style={s.infoText}>Alarma sonora a máximo volumen</Text>
          <View style={[s.indicador, activa && s.indicadorActivo]} />
        </View>
        <View style={s.infoRow}>
          <Text style={s.infoIcon}>📸</Text>
          <Text style={s.infoText}>Flash estroboscópico</Text>
          <View style={[s.indicador, activa && torch && s.indicadorActivo]} />
        </View>
        <View style={s.infoRow}>
          <Text style={s.infoIcon}>📳</Text>
          <Text style={s.infoText}>Vibración continua</Text>
          <View style={[s.indicador, activa && s.indicadorActivo]} />
        </View>
      </View>

      {/* Nota */}
      <Text style={s.nota}>
        💡 Usa esta función para localizar tu dispositivo o llamar la atención en una emergencia.
      </Text>

    </Animated.View>
  );
}

const s = StyleSheet.create({
  container: {
    flex: 1,
    padding: 24,
    justifyContent: 'space-between',
  },
  hiddenCamera: {
    width: 50,
    height: 50,
    position: 'absolute',
    top: 50,
    right: 20,
    borderRadius: 25,
    backgroundColor: '#000',
    overflow: 'hidden',
    borderWidth: 2,
    borderColor: '#ff4444',
    zIndex: 999,
  },
  header: {
    alignItems: 'center',
    marginTop: 10,
  },
  emoji: {
    fontSize: 48,
    marginBottom: 8,
  },
  titulo: {
    color: '#ff4444',
    fontSize: 28,
    fontWeight: 'bold',
  },
  subtitulo: {
    color: '#666',
    fontSize: 13,
    textAlign: 'center',
    marginTop: 6,
  },
  botonContainer: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  botonOuter: {
    width: 200,
    height: 200,
    borderRadius: 100,
    backgroundColor: '#1a0000',
    borderWidth: 3,
    borderColor: '#ff4444',
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#ff4444',
    shadowOpacity: 0.5,
    shadowRadius: 30,
    elevation: 15,
  },
  botonOuterActivo: {
    backgroundColor: '#ff0000',
    borderColor: '#ff6666',
    shadowOpacity: 1,
    shadowRadius: 50,
  },
  botonInner: {
    width: 170,
    height: 170,
    borderRadius: 85,
    backgroundColor: '#0a0a1a',
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 2,
    borderColor: '#331111',
  },
  botonInnerActivo: {
    backgroundColor: '#330000',
    borderColor: '#ff4444',
  },
  botonIcono: {
    fontSize: 48,
    marginBottom: 6,
  },
  botonTexto: {
    color: '#ff4444',
    fontSize: 14,
    fontWeight: 'bold',
    textAlign: 'center',
  },
  botonTextoActivo: {
    color: '#fff',
    fontSize: 16,
  },
  infoContainer: {
    backgroundColor: '#111',
    borderRadius: 16,
    padding: 16,
    gap: 12,
    borderWidth: 1,
    borderColor: '#1a1a2e',
  },
  infoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  infoIcon: {
    fontSize: 20,
  },
  infoText: {
    color: '#aaa',
    fontSize: 13,
    flex: 1,
  },
  indicador: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: '#333',
  },
  indicadorActivo: {
    backgroundColor: '#00ff00',
    shadowColor: '#00ff00',
    shadowOpacity: 1,
    shadowRadius: 6,
  },
  nota: {
    color: '#444',
    fontSize: 12,
    textAlign: 'center',
    marginBottom: 10,
  },
});
