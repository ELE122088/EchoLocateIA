import { useState, useEffect } from 'react';
import {
    View, Text, TextInput, TouchableOpacity,
    StyleSheet, Alert, ActivityIndicator, KeyboardAvoidingView, Platform, ScrollView
} from 'react-native';
import { getUsuario, actualizarUsuario } from '../services/api';

export default function PerfilScreen({ route, navigation }) {
    const { user_id, nombre: initialNombre, usuario: initialUsuario } = route.params || {};
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [userData, setUserData] = useState({
        nombre: initialNombre || '',
        usuario: initialUsuario || '',
        correo: '',
        clave: ''
    });

    useEffect(() => {
        cargarPerfil();
    }, []);

    const cargarPerfil = async () => {
        try {
            // Intentar cargar datos frescos del servidor
            const res = await getUsuario(user_id);
            if (res.data) {
                setUserData({
                    ...res.data,
                    clave: ''
                });
            }
        } catch (err) {
            console.log('Aviso: Usando datos locales del perfil (Servidor no disponible)');
            // No mostramos alerta para no interrumpir al usuario
        } finally {
            setLoading(false);
        }
    };

    const handleUpdate = async () => {
        if (!userData.nombre || !userData.usuario || !userData.correo) {
            Alert.alert('Error', 'Nombre, Usuario y Correo son obligatorios');
            return;
        }

        setSaving(true);
        try {
            const dataToSend = { ...userData };
            if (!dataToSend.clave) {
                delete dataToSend.clave; // Si no escribió clave, no la enviamos para no sobreescribirla con vacío
            }
            
            await actualizarUsuario(user_id, dataToSend);
            Alert.alert('✅ Éxito', 'Perfil actualizado correctamente');
            // Regresamos al home para que se actualice el nombre en el saludo
            navigation.navigate('Home', { 
                nombre: userData.nombre, 
                usuario: userData.usuario,
                user_id: user_id
            });
        } catch (err) {
            const msg = err.response?.data ? JSON.stringify(err.response.data) : 'Error al actualizar';
            Alert.alert('Error', msg);
        } finally {
            setSaving(false);
        }
    };

    if (loading) {
        return (
            <View style={s.loader}>
                <ActivityIndicator size="large" color="#00f5ff" />
                <Text style={s.loaderText}>Cargando perfil...</Text>
            </View>
        );
    }

    return (
        <KeyboardAvoidingView 
            style={s.container}
            behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        >
            <ScrollView contentContainerStyle={s.scroll}>
                <View style={s.header}>
                    <View style={s.avatar}>
                        <Text style={s.avatarText}>{userData.nombre.charAt(0).toUpperCase()}</Text>
                    </View>
                    <Text style={s.userName}>{userData.nombre}</Text>
                    <Text style={s.userHandle}>@{userData.usuario}</Text>
                </View>

                <View style={s.form}>
                    <Text style={s.label}>Nombre Completo</Text>
                    <TextInput
                        style={s.input}
                        value={userData.nombre}
                        onChangeText={(t) => setUserData({...userData, nombre: t})}
                        placeholder="Tu nombre"
                        placeholderTextColor="#444"
                    />

                    <Text style={s.label}>Usuario</Text>
                    <TextInput
                        style={s.input}
                        value={userData.usuario}
                        onChangeText={(t) => setUserData({...userData, usuario: t})}
                        placeholder="tu_usuario"
                        placeholderTextColor="#444"
                        autoCapitalize="none"
                    />

                    <Text style={s.label}>Correo Electrónico</Text>
                    <TextInput
                        style={s.input}
                        value={userData.correo}
                        onChangeText={(t) => setUserData({...userData, correo: t})}
                        placeholder="correo@ejemplo.com"
                        placeholderTextColor="#444"
                        keyboardType="email-address"
                        autoCapitalize="none"
                    />

                    <Text style={s.label}>Nueva Contraseña (dejar vacío para no cambiar)</Text>
                    <TextInput
                        style={s.input}
                        value={userData.clave}
                        onChangeText={(t) => setUserData({...userData, clave: t})}
                        placeholder="••••••••"
                        placeholderTextColor="#444"
                        secureTextEntry
                    />

                    <TouchableOpacity 
                        style={[s.btn, saving && s.btnDisabled]} 
                        onPress={handleUpdate}
                        disabled={saving}
                    >
                        {saving 
                            ? <ActivityIndicator color="#0a0a1a" />
                            : <Text style={s.btnText}>GUARDAR CAMBIOS</Text>
                        }
                    </TouchableOpacity>
                </View>
            </ScrollView>
        </KeyboardAvoidingView>
    );
}

const s = StyleSheet.create({
    container: { flex: 1, backgroundColor: '#0a0a1a' },
    scroll: { padding: 24, paddingTop: 10 },
    loader: { flex: 1, backgroundColor: '#0a0a1a', justifyContent: 'center', alignItems: 'center' },
    loaderText: { color: '#00f5ff', marginTop: 10 },
    header: { alignItems: 'center', marginBottom: 30 },
    avatar: { width: 100, height: 100, borderRadius: 50, backgroundColor: '#00f5ff', justifyContent: 'center', alignItems: 'center', marginBottom: 15, elevation: 10, shadowColor: '#00f5ff', shadowOpacity: 0.5, shadowRadius: 10 },
    avatarText: { fontSize: 40, fontWeight: 'bold', color: '#0a0a1a' },
    userName: { color: '#fff', fontSize: 22, fontWeight: 'bold' },
    userHandle: { color: '#555', fontSize: 14, marginTop: 4 },
    form: { gap: 15 },
    label: { color: '#00f5ff', fontSize: 13, marginBottom: 2 },
    input: { backgroundColor: '#111', color: '#fff', borderRadius: 12, padding: 16, borderWidth: 1, borderColor: '#222' },
    btn: { backgroundColor: '#00f5ff', borderRadius: 12, padding: 18, alignItems: 'center', marginTop: 10, elevation: 5 },
    btnDisabled: { opacity: 0.6 },
    btnText: { color: '#0a0a1a', fontWeight: 'bold', fontSize: 16 },
});
