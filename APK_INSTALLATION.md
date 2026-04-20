# 📱 FitTracker v1.2 - Instalación APK

## ✅ APK Compilada Exitosamente

**Ubicación:** `android/app/build/outputs/apk/debug/app-debug.apk`
**Tamaño:** 3.8 MB
**Estado:** Lista para instalación

## 🚀 Métodos de Instalación

### Método 1: Instalación Automática (cuando dispositivo esté listo)
```bash
# Verificar dispositivos conectados
adb devices

# Instalar APK
adb install -r android/app/build/outputs/apk/debug/app-debug.apk
```

### Método 2: Instalación Manual
1. **Abrir el emulador o conectar dispositivo físico**
2. **Arrastrar y soltar** el archivo `app-debug.apk` al emulador
3. **O usar** el explorador de archivos del dispositivo para instalar

### Método 3: Desde Android Studio
1. **En Android Studio:** Run → Run 'app'
2. **Seleccionar dispositivo** cuando aparezca el diálogo

## 🔍 Verificar Instalación

```bash
# Verificar que la app está instalada
adb shell pm list packages | grep fittracker

# Verificar que se puede ejecutar
adb shell am start -n com.fittracker.app/.MainActivity
```

## 🧪 Checklist de Testing Post-Instalación

### ✅ Instalación
- [ ] APK se instala sin errores
- [ ] App aparece en el launcher
- [ ] App se abre correctamente

### 📢 Notificaciones (Primer Lanzamiento)
- [ ] App pide permisos de notificaciones
- [ ] Hacer click en "Permitir"
- [ ] Verificar que no hay errores

### 🔥 Sistema de Rachas
- [ ] Completar 3+ tareas diarias
- [ ] Verificar que racha aumenta
- [ ] Recibir notificación de hito

### 🎯 Personalización
- [ ] Abrir pestañas Nutrición/Entrenamiento
- [ ] Verificar recomendaciones personalizadas
- [ ] Cambiar meta y verificar adaptación

### 📊 Progreso
- [ ] Verificar que progreso se preserva
- [ ] Cambiar meta sin perder histórico

## 🔧 Troubleshooting

### Problema: "INSTALL_FAILED_INSUFFICIENT_STORAGE"
```bash
# Liberar espacio en emulador
adb shell pm clear com.fittracker.app  # Si existe versión anterior
```

### Problema: "DEVICE_NOT_FOUND"
```bash
# Verificar emulador
adb devices

# Reiniciar ADB
adb kill-server && adb start-server
```

### Problema: App no se abre
```bash
# Ver logs
adb logcat | grep -i fittracker

# Forzar inicio
adb shell am start -n com.fittracker.app/.MainActivity
```

## 📊 Información de la APK

- **Package Name:** `com.fittracker.app`
- **Version:** 1.2-debug
- **Min SDK:** API 22 (Android 5.1)
- **Target SDK:** API 34 (Android 14)
- **Permisos:** INTERNET, WAKE_LOCK, VIBRATE, POST_NOTIFICATIONS

## 🎯 Próximos Pasos

1. **✅ Compilar APK** ← Completado
2. **📱 Instalar en dispositivo** ← Próximo
3. **🧪 Testing completo en Android**
4. **🚀 Preparar para Play Store** (si testing pasa)

---

**¡La APK está lista! Una vez instalada, tendrás FitTracker v1.2 con todas las nuevas funcionalidades funcionando en Android real.**