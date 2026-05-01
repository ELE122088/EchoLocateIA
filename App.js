import 'react-native-gesture-handler';
import { useEffect } from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { createStackNavigator } from '@react-navigation/stack';
import { inicializarDB } from './src/database/localDB';

import LoginScreen from './src/screens/LoginScreen';
import RegisterScreen from './src/screens/RegisterScreen';
import HomeScreen from './src/screens/HomeScreen';
import TareasScreen from './src/screens/TareasScreen';
import ConfigScreen from './src/screens/ConfigScreen';
import AlertaScreen from './src/screens/AlertaScreen';
import EstadoScreen from './src/screens/EstadoScreen';
import PerfilScreen from './src/screens/PerfilScreen';
import ReporteScreen from './src/screens/ReporteScreen';
import ComandosScreen from './src/screens/ComandosScreen';

const Stack = createStackNavigator();

export default function App() {
  useEffect(() => {
    inicializarDB();
  }, []);

  return (
    <NavigationContainer>
      <Stack.Navigator
        initialRouteName="Login"
        screenOptions={{
          headerStyle: { backgroundColor: '#0a0a1a' },
          headerTintColor: '#00f5ff',
          headerTitleStyle: { fontWeight: 'bold' },
        }}
      >
        <Stack.Screen name="Login" component={LoginScreen} options={{ headerShown: false }} />
        <Stack.Screen name="Register" component={RegisterScreen} options={{ title: 'Crear Cuenta' }} />
        <Stack.Screen name="Home" component={HomeScreen} options={{ title: 'EchoLocate IA' }} />
        <Stack.Screen name="Tareas" component={TareasScreen} options={{ title: 'Mis Tareas' }} />
        <Stack.Screen name="Config" component={ConfigScreen} options={{ title: 'Configuración IA' }} />
        <Stack.Screen name="Alerta" component={AlertaScreen} options={{ title: '🚨 Alerta', headerStyle: { backgroundColor: '#0a0a1a' }, headerTintColor: '#ff4444' }} />
        <Stack.Screen name="Estado" component={EstadoScreen} options={{ title: '📱 Estado del Dispositivo' }} />
        <Stack.Screen name="Perfil" component={PerfilScreen} options={{ title: '👤 Mi Perfil' }} />
        <Stack.Screen name="Reporte" component={ReporteScreen} options={{ title: '📊 Reporte de Productividad' }} />
        <Stack.Screen name="Comandos" component={ComandosScreen} options={{ title: '🎙️ Comandos de Voz' }} />
      </Stack.Navigator>
    </NavigationContainer>
  );
}