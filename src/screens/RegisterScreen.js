import { useState } from 'react';
import {
    View, Text, TextInput, TouchableOpacity,
    StyleSheet, ActivityIndicator, Alert, ScrollView
} from 'react-native';
import { registrarUsuario } from '../services/api';

export default function RegisterScreen({ navigation }) {
    const [form, setForm] = useState({
        usuario: '', nombre: '', correo: '', clave: '', confirmar: ''
    });
    const [loading, setLoading] = useState(false);

    const set = (field) => (val) => setForm(f => ({ ...f, [field]: val }));

    const handleRegister = async () => {
        if (!form.usuario || !form.nombre || !form.correo || !form.clave) {
            Alert.alert('Error', 'Completa todos los campos');
            return;
        }
        if (form.clave !== form.confirmar) {
            Alert.alert('Error', 'Las contraseñas no coinciden');
            return;
        }
        setLoading(true);
        try {
            await registrarUsuario({
                usuario: form.usuario,
                nombre: form.nombre,
                correo: form.correo,
                clave: form.clave,
            });
            Alert.alert('¡Listo!', 'Cuenta creada exitosamente', [
                { text: 'Iniciar sesión', onPress: () => navigation.navigate('Login') }
            ]);
        } catch (err) {
            const data = err.response?.data;
            const msg = data?.usuario?.[0] || data?.correo?.[0] || 'Error al registrar';
            Alert.alert('Error', msg);
        } finally {
            setLoading(false);
        }
    };

    return (
        <ScrollView style={s.scroll} contentContainerStyle={s.container}>
            <Text style={s.title}>Crear Cuenta</Text>

            {[
                { label: 'Nombre completo', field: 'nombre', placeholder: 'Tu nombre' },
                { label: 'Usuario', field: 'usuario', placeholder: 'sin espacios', auto: 'none' },
                { label: 'Correo', field: 'correo', placeholder: 'correo@ejemplo.com', keyboard: 'email-address' },
                { label: 'Contraseña', field: 'clave', placeholder: '••••••••', secure: true },
                { label: 'Confirmar clave', field: 'confirmar', placeholder: '••••••••', secure: true },
            ].map(({ label, field, placeholder, secure, keyboard, auto }) => (
                <View key={field}>
                    <Text style={s.label}>{label}</Text>
                    <TextInput
                        style={s.input}
                        placeholder={placeholder}
                        placeholderTextColor="#444"
                        value={form[field]}
                        onChangeText={set(field)}
                        secureTextEntry={!!secure}
                        keyboardType={keyboard || 'default'}
                        autoCapitalize={auto || 'sentences'}
                    />
                </View>
            ))}

            <TouchableOpacity
                style={[s.btn, loading && s.btnDisabled]}
                onPress={handleRegister}
                disabled={loading}
            >
                {loading
                    ? <ActivityIndicator color="#0a0a1a" />
                    : <Text style={s.btnText}>CREAR CUENTA</Text>
                }
            </TouchableOpacity>

            <TouchableOpacity onPress={() => navigation.goBack()}>
                <Text style={s.link}>¿Ya tienes cuenta? Inicia sesión</Text>
            </TouchableOpacity>
        </ScrollView>
    );
}

const s = StyleSheet.create({
    scroll: { backgroundColor: '#0a0a1a' },
    container: { padding: 30, paddingTop: 20, gap: 10 },
    title: { fontSize: 24, fontWeight: 'bold', color: '#00f5ff', marginBottom: 10 },
    label: { color: '#00f5ff', fontSize: 13, marginBottom: 2 },
    input: { backgroundColor: '#111', color: '#fff', borderRadius: 10, padding: 14, borderWidth: 1, borderColor: '#222' },
    btn: { backgroundColor: '#00f5ff', borderRadius: 10, padding: 16, alignItems: 'center', marginTop: 10 },
    btnDisabled: { opacity: 0.6 },
    btnText: { color: '#0a0a1a', fontWeight: 'bold', fontSize: 16 },
    link: { color: '#555', textAlign: 'center', marginTop: 16, fontSize: 13 },
});