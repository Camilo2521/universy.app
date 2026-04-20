# 🎯 FitTracker v1.2 - Notificaciones, Rachas y Personalización

## ✨ Nuevas Características

### 1️⃣ **Sistema de Notificaciones Push** 🔔

#### Auto-notificaciones Programadas
- ⏰ **Motivación diaria** - 9:00 AM
- 💧 **Recordatorio de agua** - 12:00 PM, 3:00 PM, 6:00 PM
- 🔥 **Alerta de racha en peligro** - Cuando no completes tareas

#### Notificaciones Manuales
```javascript
// Enviar notificación personalizada
await NOTIFICATIONS.sendCustom('¡Buen trabajo!', {
  body: 'Completaste todas tus tareas del día',
  requireInteraction: true
});

// Notificar hito de racha
await NOTIFICATIONS.notifyStreakMilestone(7);  // 7 días de racha

// Notificar progreso
await NOTIFICATIONS.notifyProgressMilestone(50);  // 50% de progreso
```

#### Cómo Activar Notificaciones
1. Abre la app FitTracker
2. La app te pedirá permiso para notificaciones
3. Haz clic en "Permitir" (o "Allow")
4. ¡Listo! Recibirás notificaciones automáticamente

---

### 2️⃣ **Sistema de Rachas (Streaks)** 🔥

#### Cómo Funciona
- Se registra **1 racha por día** cuando completas:
  - ✅ Al menos 3 de 5 tareas diarias, O
  - ✅ Un entrenamiento
  
- La racha continúa si completas el día siguiente
- Si faltas un día, tu racha se reinicia a 1
- Se guarda el **mejor record** histórico

#### Visualización en Dashboard
```
🔥 Racha Actual: 7 días
👑 Mejor Racha: 14 días
```

#### Hitos de Rachas
| Días | Recompensa | Notificación |
|------|-----------|--------------|
| 3 | 🔥 | "¡3 días de racha!" |
| 7 | 🚀 | "¡Semana completa!" |
| 14 | 💪 | "¡14 DÍAS!" |
| 30 | 👑 | "¡1 MES PERFECTO!" |
| 100 | 🏆 | "¡LEYENDA!" |

#### API de Rachas
```javascript
// Obtener racha actual
const streak = await STREAKS.getCurrentStreak();
// { count: 7, lastDate: '2024-01-15', isActive: true }

// Obtener mejor racha
const best = await STREAKS.getBestStreak();  // 14

// Obtener estadísticas
const stats = await STREAKS.getStreakStats();
// { current: 7, best: 14, totalDaysCompleted: 25, ... }

// Verificar si racha está en peligro
const risk = await STREAKS.checkStreakAtRisk();
// { atRisk: true, daysWithout: 2, currentStreak: 7 }

// Registrar actividad (automático, pero puedes llamar manualmente)
const result = await STREAKS.recordDailyActivity();
// { streak: 8, isContinued: true, newBest: false, broke: false }
```

---

### 3️⃣ **Rutinas Personalizadas** 💪

#### Las rutinas se adaptan automáticamente a:
- ✅ Tu objetivo (Perder, Ganar o Mantener peso)
- ✅ Tu nivel de actividad
- ✅ Tu progreso actual

#### Obtener Rutina Personalizada
```javascript
const routine = await PERSONALIZATION.getPersonalizedRoutine();

// Para PERDER PESO:
// Cardio 4-5 días/semana (30-45 min)
// Fuerza 2-3 días/semana (30-40 min)
// Enfoque: Preservar músculo

// Para GANAR PESO:
// Fuerza 4-5 días/semana
// Hipertrofia: 3-4 sets × 8-12 reps
// Descanso: 60-90 seg entre sets

// Para MANTENER:
// Cardio 2-3 días/semana (20-30 min)
// Fuerza 2 días/semana (25-30 min)
// Flexibilidad 1 día/semana
```

---

### 4️⃣ **Recomendaciones Nutricionales Personalizadas** 🍽️

#### Macro Recomendados
Se ajustan automáticamente según tu objetivo:

**Perder Peso:**
- Proteína: 40% (preservar músculo)
- Carbohidratos: 35%
- Grasas: 25%

**Ganar Peso:**
- Proteína: 35%
- Carbohidratos: 45% (energía para entrenar)
- Grasas: 20%

**Mantener:**
- Proteína: 30%
- Carbohidratos: 40%
- Grasas: 30%

#### Obtener Recomendaciones
```javascript
const nutrition = await PERSONALIZATION.getPersonalizedNutrition();

// Incluye:
// - Macros recomendados
// - Alimentos por comida (desayuno, almuerzo, cena, snacks)
// - Tips personalizados
// - Ejemplo:
nutrition.meals.breakfast; // ['Huevos + avena + frutas', ...]
nutrition.tips; // ['Crea déficit calórico', ...]
```

---

### 5️⃣ **Cambiar Metas Sin Afectar Progreso** 📊

#### Problema Anterior
Si cambias tu meta, se reinicia el progreso porcentual.

#### Solución Nueva
El progreso se calcula basándose en el **peso inicial de la meta**:

```javascript
// Ejemplo:
// Empezaste en 80 kg, meta: 70 kg (bajar 10 kg)
// Después de bajar a 75 kg: 50% progreso

// Cambias de idea, ahora quieres llegar a 65 kg
await API.setGoal('lose', 65);

// El progreso se mantiene:
// Peso inicial: 80 kg (se preserva)
// Peso actual: 75 kg
// Nueva meta: 65 kg
// Progreso: ... se recalcula correctamente sin afectar lo logrado
```

#### API
```javascript
// Cambiar meta de forma segura
await API.setGoal('lose', 70);

// El sistema automáticamente:
// 1. Guarda el peso inicial actual
// 2. Establece la nueva meta
// 3. Preserva todo el progreso anterior
```

---

## 🚀 Uso Práctico

### Escenario 1: Usuario Nuevo
```
Día 1: Usuario abre app, completa:
  ✅ Entrenamiento
  ✅ Desayuno
  ✅ Almuerzo
  ✅ Cena
  ✅ Agua (8 vasos)
  
→ Racha = 1 día 🔥
→ Notificación: "¡Buen comienzo!"

Día 2: Completa de nuevo
→ Racha = 2 días 🔥
→ Notificación de motivación a las 9 AM

Día 7: ¡Completó una semana!
→ Racha = 7 días 🚀
→ Notificación: "¡Semana completa! Increíble consistencia"
```

### Escenario 2: Cambio de Meta
```
Usuario inicial: Perder peso (80 kg → 70 kg)
Después de 3 meses: Ha bajado a 75 kg, quiere llegar a 65 kg

Acción: Cambiar meta a 65 kg
→ El progreso de los 5 kg perdidos se mantiene
→ Se recalcula el progreso hacia la nueva meta
→ Rutina y nutrición se adaptan automáticamente
```

### Escenario 3: Racha en Peligro
```
Usuario tiene racha de 14 días
Pero no completa el Día 15

→ App detecta falta de actividad
→ Día 16: Notificación "⚠️ Tu racha está en peligro!"
→ Si no completa Día 16: Racha se reinicia a 1
→ Pero el "mejor record" 14 días se mantiene como historial
```

---

## 📱 Notificaciones en Detalle

### Eventos que Disparan Notificaciones

| Evento | Cuándo | Tipo |
|--------|--------|------|
| Motivación Diaria | 9:00 AM | Toast |
| Recordatorio Agua | 12, 3, 6 PM | Toast |
| Racha Hito | Cada 3, 7, 14, 30, 100 días | Premium |
| Racha en Peligro | 2+ días sin completar | Urgente |
| Progreso Hito | 25%, 50%, 75%, 100% | Toast |

### Permisos
Primera vez que abras la app, ella te pedirá permiso:
```
"FitTracker necesita permission para enviarte notificaciones"
[Permitir]  [Cancelar]
```

Si deniegues:
- No recibirás notificaciones
- Pero puedes darle permiso después en:
  - **Android**: Ajustes → Aplicaciones → FitTracker → Notificaciones
  - **iOS**: Ajustes → Notificaciones → FitTracker

---

## 🔧 API Completa

### Notificaciones
```javascript
NOTIFICATIONS.notifyDailyTask(task)           // Tarea del día
NOTIFICATIONS.notifyStreakMilestone(7)        // Hito de racha
NOTIFICATIONS.notifyProgressMilestone(50)     // Progreso %
NOTIFICATIONS.notifyWaterReminder()           // Agua
NOTIFICATIONS.notifyMotivation()              // Motivación
NOTIFICATIONS.notifyStreakAtRisk(2)           // Racha en peligro
NOTIFICATIONS.notifyGoalReminder(goal)        // Recordatorio de meta
NOTIFICATIONS.sendCustom(title, options)      // Personalizado
NOTIFICATIONS.scheduleAtTime(9, 0, fn)        // Schedule a hora
NOTIFICATIONS.requestPermission()             // Pedir permiso
```

### Rachas
```javascript
STREAKS.getCurrentStreak()                    // Racha actual
STREAKS.getBestStreak()                       // Mejor racha
STREAKS.getStreakStats()                      // Estadísticas
STREAKS.checkStreakAtRisk()                   // ¿En peligro?
STREAKS.recordDailyActivity(date)             // Registrar
STREAKS.resetStreak()                         // Reiniciar (cuando falla)
STREAKS.getStreakVisual()                     // Visual para UI
```

### Personalización
```javascript
PERSONALIZATION.getUserProfile()              // Perfil usuario
PERSONALIZATION.getPersonalizedRoutine()      // Rutina
PERSONALIZATION.getPersonalizedNutrition()    // Nutrición
PERSONALIZATION.getPersonalizedTraining()     // Entrenamiento
PERSONALIZATION.updateGoalWithoutResetProgress() // Cambiar meta
PERSONALIZATION.calculateRealProgress()       // Progreso real
```

---

## 💾 Persistencia

Todos los datos de rachas, notificaciones y personalización se guardan en:
- ✅ IndexedDB (principal)
- ✅ localStorage (fallback)
- ✅ Automáticas (no necesitas hacer nada)

---

## ❓ FAQ

**P: ¿Qué pasa si pierdo mi racha?**
- A: Se reinicia a 1, pero tu mejor record se mantiene en el historial.

**P: ¿Puedo cambiar de objetivo sin perder mi progreso?**
- A: ¡Sí! El sistema guarda el peso inicial y recalcula automáticamente.

**P: ¿Las notificaciones funcionan sin internet?**
- A: Sí, funcionan offline. El Service Worker las cachea.

**P: ¿Cuándo se activa la racha?**
- A: Cuando completas 3+ de 5 tareas diarias, o cuando haces un entrenamiento.

**P: ¿Puedo desactivar notificaciones?**
- A: Sí, desde los ajustes de tu teléfono (Aplicaciones → FitTracker → Notificaciones).

---

## 🎯 Ejemplos de Código

### Crear flow completo de motivación
```javascript
async function dailyMotivationFlow() {
  // Obtener perfil
  const profile = await PERSONALIZATION.getUserProfile();
  
  // Enviar motivación personalizada
  if (profile.streak < 7) {
    await NOTIFICATIONS.notifyMotivation();
  } else if (profile.streak === 7) {
    await NOTIFICATIONS.notifyStreakMilestone(7);
  }
  
  // Verificar racha en peligro
  const risk = await STREAKS.checkStreakAtRisk();
  if (risk.atRisk) {
    await NOTIFICATIONS.notifyStreakAtRisk(risk.daysWithout);
  }
  
  // Sugerir rutina
  const routine = await PERSONALIZATION.getPersonalizedRoutine();
  console.log('Rutina de hoy:', routine);
}

// Ejecutar al abrir la app
dailyMotivationFlow();
```

---

## 🚀 Próxima Fase (v1.3)

- [ ] Social sharing: "¡Tengo 7 días de racha! 🔥"
- [ ] Badges y logros personalizados
- [ ] Desafíos entre amigos
- [ ] Integración con calendarios
- [ ] Recordatorios de entrenamientos específicos
- [ ] Análisis de patrones de comportamiento

---

**Versión:** 1.2  
**Última actualización:** Abril 2024  
**Status:** Producción ✅

