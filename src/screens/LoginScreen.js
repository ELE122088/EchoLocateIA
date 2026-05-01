import { useState } from 'react';
import {
    View, Text, TextInput, TouchableOpacity,
    StyleSheet, ActivityIndicator, Alert, KeyboardAvoidingView, Platform
} from 'react-native';
import { loginUser, setToken } from '../services/api';

export default function LoginScreen({ navigation }) {
    const [usuario, setUsuario] = useState('');
    const [clave, setClave] = useState('');
    const [loading, setLoading] = useState(false);

    const handleLogin = async () => {
        if (!usuario || !clave) {
            Alert.alert('Error', 'Completa todos los campos');
            return;
        }
        setLoading(true);
        try {
            const res = await loginUser(usuario, clave);
            setToken(res.data.access);
            // Guarda datos del usuario para usarlos en otras pantallas
            navigation.replace('Home', {
                usuario: res.data.usuario,
                nombre: res.data.nombre,
                user_id: res.data.user_id,
            });
        } catch (err) {
            const msg = err.response?.data?.error || 'Error de conexión';
            Alert.alert('Error', msg);
        } finally {
            setLoading(false);
        }
    };

    return (
        <KeyboardAvoidingView
            style={s.container}
            behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        >
            {/* Logo / título */}
            <View style={s.header}>
                <Text style={s.logo}>◎</Text>
                <Text style={s.title}>EchoLocate IA</Text>
                <Text style={s.subtitle}>La inteligencia que te encuentra e impulsa.</Text>
            </View>

            {/* Formulario */}
            <View style={s.form}>
                <Text style={s.label}>Usuario</Text>
                <TextInput
                    style={s.input}
                    placeholder="tu_usuario"
                    placeholderTextColor="#444"
                    value={usuario}
                    onChangeText={setUsuario}
                    autoCapitalize="none"
                />

                <Text style={s.label}>Contraseña</Text>
                <TextInput
                    style={s.input}
                    placeholder="••••••••"
                    placeholderTextColor="#444"
                    value={clave}
                    onChangeText={setClave}
                    secureTextEntry
                />

                <TouchableOpacity
                    style={[s.btn, loading && s.btnDisabled]}
                    onPress={handleLogin}
                    disabled={loading}
                >
                    {loading
                        ? <ActivityIndicator color="#0a0a1a" />
                        : <Text style={s.btnText}>INGRESAR</Text>
                    }
                </TouchableOpacity>

                <TouchableOpacity onPress={() => navigation.navigate('Register')}>
                    <Text style={s.link}>¿No tienes cuenta? Regístrate</Text>
                </TouchableOpacity>
            </View>
        </KeyboardAvoidingView>
    );
}

const s = StyleSheet.create({
    container: { flex: 1, backgroundColor: '#0a0a1a', justifyContent: 'center', paddingHorizontal: 30 },
    header: { alignItems: 'center', marginBottom: 40 },
    logo: { fontSize: 64, color: '#00f5ff' },
    title: { fontSize: 28, fontWeight: 'bold', color: '#00f5ff', marginTop: 8 },
    subtitle: { fontSize: 13, color: '#555', marginTop: 4, textAlign: 'center' },
    form: { gap: 10 },
    label: { color: '#00f5ff', fontSize: 13, marginBottom: 2 },
    input: { backgroundColor: '#111', color: '#fff', borderRadius: 10, padding: 14, borderWidth: 1, borderColor: '#222' },
    btn: { backgroundColor: '#00f5ff', borderRadius: 10, padding: 16, alignItems: 'center', marginTop: 10 },
    btnDisabled: { opacity: 0.6 },
    btnText: { color: '#0a0a1a', fontWeight: 'bold', fontSize: 16 },
    link: { color: '#555', textAlign: 'center', marginTop: 16, fontSize: 13 },
});