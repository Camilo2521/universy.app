# 🏗️ FitTracker v1.2 - Arquitectura

## 📐 Diagrama General

```
┌─────────────────────────────────────────────────────────┐
│                    index.html (UI Layer)                 │
│  - Dashboard (rachas, progreso)                          │
│  - Nutrición (recomendaciones personalizadas)           │
│  - Entrenamientos (rutinas adaptadas)                    │
│  - Settings (cambiar metas)                              │
└────────────────┬────────────────────────────────────────┘
                 │
     ┌───────────┴──────────────┐
     │                          │
     ▼                          ▼
┌──────────────┐        ┌──────────────┐
│ UI Events    │        │ Main Load()  │
│ Functions    │        │              │
└──────────────┘        └──────────────┘
     │                          │
     └───────────┬──────────────┘
                 │
     ┌───────────▼───────────────────────────────────┐
     │        Initialization Layer                    │
     │  - API.init() → IndexedDB/localStorage         │
     │  - NOTIFICATIONS.init()                        │
     │  - STREAKS.init()                              │
     │  - PERSONALIZATION.init()                      │
     └───────────┬───────────────────────────────────┘
                 │
    ┌────────────┼──────────────┬─────────────────┐
    │            │              │                 │
    ▼            ▼              ▼                 ▼
┌────────┐ ┌──────────┐ ┌────────┐ ┌──────────────┐
│  API   │ │ NOTIF    │ │ STREAKS│ │PERSONALIZATION│
│        │ │          │ │        │ │              │
│ 30+    │ │ 8 Types  │ │ Daily  │ │ 3 Goals ×    │
│Methods │ │ +Schedul │ │Tracking│ │ 3 Levels     │
└────────┘ └──────────┘ └────────┘ └──────────────┘
    │            │              │                 │
    └────────────┼──────────────┴─────────────────┘
                 │
    ┌────────────▼──────────────┐
    │    Data Persistence       │
    │  ┌─────────────────────┐  │
    │  │ IndexedDB (Primary) │  │
    │  │ 8 Object Stores     │  │
    │  └─────────────────────┘  │
    │          ├──────────────  │
    │  ┌─────────────────────┐  │
    │  │ localStorage        │  │
    │  │ (Fallback)          │  │
    │  └─────────────────────┘  │
    └────────────────────────────┘
                 │
    ┌────────────▼──────────────┐
    │   Service Worker (v2)     │
    │  - Network-first HTML/API │
    │  - Cache-first assets     │
    │  - Offline fallback       │
    │  - Background sync prep   │
    └────────────────────────────┘
```

---

## 🔄 Data Flow

### 1. Inicialización (App Startup)

```
index.html: load() 
    ↓
1. API.init()
    └─→ Abre IndexedDB connection
    └─→ 8 Object Stores listos
    └─→ Carga metas, pesos, checks

2. NOTIFICATIONS.init()
    └─→ Verifica permiso de notificaciones
    └─→ Recupera programaciones guardadas
    └─→ Inicializa queue de notificaciones

3. STREAKS.init()
    └─→ Carga racha actual y mejor racha
    └─→ Calcula lastDate
    └─→ Determina si isActive

4. PERSONALIZATION.init()
    └─→ Analiza perfil usuario
    └─→ Calcula activityLevel
    └─→ Calcula velocidad de progreso
    └─→ Prepara recomendaciones

5. setupNotifications()
    └─→ Programa notificaciones diarias:
        ├─ 9:00 AM → Motivación
        ├─ 12:00 PM → Agua
        ├─ 3:00 PM → Agua
        ├─ 6:00 PM → Agua
        └─ 9:00 PM → Verificar racha en peligro

6. shouldCountToday() & recordDailyActivity()
    └─→ Verifica si hoy cuenta para racha
    └─→ Si sí, registra actividad
    └─→ Dispara notificaciones si aplica
```

### 2. Completar Tarea (User Action)

```
User toca: "✅ Completar Desayuno"
    ↓
index.html: completeBreakfast()
    ↓
API.addDailyCheck(date, 'breakfast')
    ├─→ Guarda en IndexedDB/localStorage
    └─→ Actualiza contador del día
    ↓
getStreakStats() 
    └─→ ¿Hoy tiene 3+ tareas?
        ├─→ Sí: recordDailyActivity()
        ├─→ No: Esperar más tareas
    ↓
API.getStatistics()
    └─→ Calcula progreso (% pérdida/ganancia)
    ├─→ Verifica hito: 25%, 50%, 75%, 100%
    └─→ Si hito alcanzado:
        └─→ NOTIFICATIONS.notifyProgressMilestone(%)
    ↓
updateStreakDisplay()
    └─→ Actualiza UI: "🔥 Racha: X días"
```

### 3. Cambiar Meta (Settings Action)

```
User entra en Settings, cambia target weight de 70 a 65
    ↓
index.html: setTargetWeight(65)
    ↓
API.setSetting('goal_start_weight', currentWeight)
    └─→ Preserva el peso inicial para progreso
    ↓
API.setGoal('lose', 65)
    ├─→ Actualiza targetWeight
    ├─→ Preserva startWeight (no se toca)
    └─→ Guarda en IndexedDB
    ↓
NOTIFICATIONS.notifyGoalReminder('lose', 65)
    └─→ "Meta actualizada! Nueva meta: 65 kg"
    ↓
PERSONALIZATION.getUserProfile()
    └─→ Recalcula todo:
        ├─ Distancia a meta (5 kg menos)
        ├─ Velocidad a nuevo objetivo
        └─ Reajusta recomendaciones
    ↓
goPage('nutrition') / goPage('training')
    └─→ Reloaded con nuevas recomendaciones
```

### 4. Notificación Programada (Every 24h)

```
Timer dispara a las 9:00 AM
    ↓
NOTIFICATIONS.scheduleAtTime(9, 0, fn)
    ↓
1. Motivación diaria
    └─→ NOTIFICATIONS.notifyMotivation()
        └─→ Envía: "Completa tu entrenamiento hoy"
    
2. Verificar si hoy cuenta para racha
    └─→ STREAKS.shouldCountToday()
        ├─→ Si: registro automático
        └─→ Si no: notificación de alerta
    
3. Verificar racha en peligro
    └─→ STREAKS.checkStreakAtRisk()
        └─→ Si está en riesgo:
            └─→ NOTIFICATIONS.notifyStreakAtRisk(daysWithout)
    
4. Log: API.addLog()
    └─→ Guarda: "Notificación enviada a 9 AM"
```

### 5. Consultar Personalización (Tab Click)

```
User abre TAB "Nutrición"
    ↓
goPage('nutrition')
    ├─→ Carga layout HTML
    └─→ Llama loadPersonalizedNutrition()
    ↓
PERSONALIZATION.getPersonalizedNutrition()
    ├─→ Obtiene goal actual (lose/gain/maintain)
    ├─→ Calcula macros según objetivo
    ├─→ Selecciona 4-5 comidas por goal
    └─→ Genera tips personalizados
    ↓
Insertar en DOM
    ├─→ Tabla de macros
    ├─→ Cards de comidas
    └─→ Tips personalizados

---

User abre TAB "Entrenamientos"
    ↓
goPage('training')
    ├─→ Carga layout HTML
    └─→ Llama loadPersonalizedTraining()
    ↓
PERSONALIZATION.getPersonalizedTraining()
    ├─→ Obtiene goal actual
    ├─→ Selecciona tipo de entrenamiento
    ├─→ Genera split semanal (L/X/V)
    ├─→ Adapta volumen/intensidad por activityLevel
    └─→ Retorna ejercicios específicos
    ↓
Insertar en DOM
    ├─→ Lunes: [Ejercicios]
    ├─→ Miércoles: [Ejercicios]
    └─→ Viernes: [Ejercicios]
```

---

## 🔌 Módulos Detallados

### A. API (`www/api.js`)

**Responsabilidad:** Capa de datos abstracción para IndexedDB/localStorage

**Métodos principais:**

```javascript
// Inicialización
init()                          → Abre BD, crea stores

// Pesos
addWeight(date, weight)         → Registra peso diario
getWeights(daysBack)            → Últimos N días
getLatestWeight()               → Peso más reciente
getWeightTrend()                → Tendencia

// Metas
setGoal(type, targetWeight)     → Establece meta (lose/gain/maintain)
getGoal()                        → Obtiene meta actual
updateGoalProgress()            → Actualiza fecha

// Verificaciones Diarias
addDailyCheck(date, type)       → Marca tarea completada
getDailyChecks(date)            → Cuenta de tareas hoy
getCheckHistory(daysBack)       → Historial N días

// Agua
addWaterIntake(date, amount)    → +X vasos
getWaterIntake(date)            → Vasos hoy

// Entrenamientos
addWorkout(date, type, duration) → Registra entrenamiento
getWorkouts(daysBack)            → Últimos N entrenamientos
getMonthlyWorkoutCount()         → Entrenamientos este mes

// Estadísticas
getStatistics()                  → Progreso, tendencia, etc
getTrendData()                   → Para gráficos

// Settings
setSetting(key, value)           → Guarda configuración
getSetting(key)                  → Obtiene configuración
getAllSettings()                 → Todas las configuraciones

// Import/Export
exportData()                      → JSON de todos los datos
importData(json)                  → Restaura desde JSON
```

**Object Stores en IndexedDB:**

```javascript
{
  "weights": {             // Registro histórico de pesos
    keyPath: "id",
    indexes: ["date", "userId"]
  },
  "goals": {               // Metas activas/históricas
    keyPath: "id",
    indexes: ["userId", "updatedAt"]
  },
  "dailyChecks": {         // Tareas completadas cada día
    keyPath: "id",
    indexes: ["date", "userId"]
  },
  "water": {               // Registro de agua
    keyPath: "id",
    indexes: ["date", "userId"]
  },
  "workouts": {            // Entrenamientos registrados
    keyPath: "id",
    indexes: ["date", "userId"]
  },
  "logs": {                // Historial de eventos
    keyPath: "id",
    indexes: ["timestamp", "type"]
  },
  "settings": {            // Configuraciones usuario
    keyPath: "key"
  },
  "notifications": {       // Historial de notificaciones
    keyPath: "id",
    indexes: ["timestamp", "type"]
  }
}
```

---

### B. Notificaciones (`www/notifications.js`)

**Responsabilidad:** Gestionar notificaciones push y programación

**Clase:** `NotificationsManager`

**Métodos principales:**

```javascript
// Inicialización
init()                              → Carga permisos y queue
requestPermission()                 → Pide permiso al usuario
hasPermission()                     → ¿Tiene permiso?
canNotify()                         → ¿Puede enviar ahora?

// Notificaciones específicas
notifyDailyTask(task)              → "Completa tu X"
notifyStreakMilestone(days)        → "¡X días de racha!"
notifyProgressMilestone(percent)   → "¡X% completado!"
notifyWaterReminder()              → "💧 Bebe agua"
notifyMotivation()                 → Mensaje aleatorio motivador
notifyStreakAtRisk(daysWithout)   → "⚠️ Racha en peligro"
notifyGoalReminder(goal, weight)  → "Meta: Llegar a X kg"

// Personalizadas
sendCustom(title, options)         → Notificación libre

// Programación
scheduleAtTime(hour, minute, fn)  → Ejecutar a hora X
scheduleNotification(ms, fn)       → Ejecutar en X ms

// Utilidades
getPermissionStatus()              → Estado actual
queueNotification(title, options)  → Encolar para después
flushQueue()                        → Enviar todo encolado

// Logging
getNotificationHistory()           → Historial
logNotification(title, type)       → Registrar envío
```

**Ciclo de vida de notificación:**

```
1. requestPermission()
   ├─→ Muestra popup al usuario
   ├─→ Usuario hace click en "Permitir"
   └─→ Guarda permiso en settings

2. canNotify()
   ├─→ Verifica si usuario dio permiso
   ├─→ Verifica si browser soporta Notification API
   └─→ Retorna true/false

3. sendCustom(title, options)
   ├─→ Si usuario NO permitió:
   │   └─→ Encola notificación
   ├─→ Si usuario SÍ permitió:
   │   ├─→ Crea new Notification()
   │   ├─→ Listening a eventos (click, close)
   │   └─→ Envía
   ↓
4. Listener (onClick)
   └─→ Abre app/tab específico

5. logNotification()
   └─→ Registra en IndexedDB para historial
```

---

### C. Rachas (`www/streaks.js`)

**Responsabilidad:** Rastrear consistencia diaria del usuario

**Clase:** `StreaksManager`

**Métodos principales:**

```javascript
// Información actual
getCurrentStreak()               → {count, lastDate, isActive}
getBestStreak()                  → Número máximo histórico
getStreakStats()                 → {current, best, totalDays, ...}

// Verificaciones
shouldCountToday()               → ¿Hoy cuenta para racha?
checkStreakAtRisk()              → {atRisk, daysWithout, currentStreak}

// Operaciones
recordDailyActivity(date)        → Registra actividad
resetStreak()                     → Reinicia a 1 (cuando falla)

// Utilidades
getStreakVisual()                → "🔥🔥" emoji representation
getStreakHistory(days)           → Últimos N días
calculateMilestones()            → Próximos hitos

// Eventos
onStreakMilestone(callback)      → Escuchar hitos (3, 7, 14, 30...)
onStreakBroke(callback)          → Escuchar ruptura
onStreakAtRisk(callback)         → Escuchar en peligro
```

**Lógica: Cuándo se Registra**

```
Un día cuenta para racha SI:
  ├─ Usuario completó 3+ de 5 tareas diarias, O
  ├─ Usuario completó al menos 1 entrenamiento, O
  └─ Está habilitada "streaks automática"

Racha se rompe SI:
  ├─ Pasa 1 día sin completar (con notificación de alerta), Y
  ├─ Pasa 2 días sin completar
  └─→ Se reinicia a 1

Racha "en riesgo" SI:
  ├─ Ya pasó 1 día sin completar
  ├─ Es el día siguiente
  └─→ Envía notificación urgente
```

**Data Persisted:**

```javascript
settings: {
  'streak_current': {
    count: 7,
    lastDate: '2024-01-15',
    isActive: true
  },
  'streak_best': 14,
  'streak_history': [
    { date: '2024-01-15', completion: 4 },
    { date: '2024-01-14', completion: 5 },
    ...
  ]
}
```

---

### D. Personalización (`www/personalization.js`)

**Responsabilidad:** Adapt rutinas, nutrición, entrenamientos a usuario

**Clase:** `PersonalizationEngine`

**Métodos principales:**

```javascript
// Análisis del usuario
getUserProfile()                    → Datos completos usuario
calculateActivityLevel()            → sedentary → very_active
calculateProgressVelocity()         → kg por semana

// Recomendaciones
getPersonalizedRoutine()            → Rutina adaptada
getPersonalizedNutrition()          → Macros + alimentos
getPersonalizedTraining()           → Split semanal de ejercicios

// Meta management
updateGoalWithoutResetProgress()    → Cambiar objetivo sin perder progreso
calculateRealProgress()             → % basado en startWeight

// Utilidades
getNutritionTips()                  → Lista de tips
getExerciseByGoal(goal)             → Ejercicios específicos
getRecommendationReason()           → Explicar por qué X recomendación
```

**Activity Level Calculation:**

```javascript
// Basado en:
// 1. Entrenamientos por semana
// 2. Promedio de duración
// 3. Variedad de tipos

const activityLevel = 
  if (workoutsPerWeek < 1)          → 'sedentary'
  else if (workoutsPerWeek < 2)     → 'light'
  else if (workoutsPerWeek < 4)     → 'active'
  else                               → 'very_active'
```

**Personalización por Goal:**

```javascript
// LOSE (Adelgazar)
├─ Macros: 40% Protein, 35% Carbs, 25% Fats
├─ Rutina: 4-5 días/semana
│  ├─ Cardio: 30-45 min (5 días)
│  ├─ Fuerza: 30-40 min (3 días, ligero)
│  └─ Énfasis: Preservar músculo, déficit calórico
├─ Comidas: Proteína alta, carbos complejos
└─ Tips: Crea déficit, mantén proteína alta

// GAIN (Ganar Peso)
├─ Macros: 35% Protein, 45% Carbs, 20% Fats
├─ Rutina: 4-5 días/semana
│  ├─ Fuerza: 50-60 min (5 días)
│  ├─ Hipertrofia: 3-4 sets × 8-12 reps
│  ├─ Cardio: 15-20 min (ligero, post-workout)
│  └─ Énfasis: Superávit calórico, volumen
├─ Comidas: Calorías densas, mucho carbohidrato
└─ Tips: Cread superávit, come cada 3-4 horas

// MAINTAIN (Mantener)
├─ Macros: 30% Protein, 40% Carbs, 30% Fats
├─ Rutina: 3-4 días/semana
│  ├─ Fuerza: 25-30 min (2 días)
│  ├─ Cardio: 20-30 min (2 días)
│  └─ Énfasis: Balance, consistencia
├─ Comidas: Balanced, variado
└─ Tips: Mantén equilibrio, come conscientemente
```

**Progress Calculation con startWeight:**

```javascript
// Antes (incorrecto):
progress = ((currentWeight - targetWeight) / targetWeight) * 100

// Después (correcto):
const startWeight = getSetting('goal_start_weight');
const distance = startWeight - targetWeight;
const covered = startWeight - currentWeight;
progress = (covered / distance) * 100;

// Ejemplo:
// Inicio: 80 kg, Meta: 70 kg (distancia = 10 kg)
// Ahora: 75 kg (cubierto = 5 kg)
// Progreso: (5 / 10) * 100 = 50%

// Cambias meta a 65 kg:
// startWeight sigue siendo 80 kg (preservado)
// Progreso: (5 / 15) * 100 = 33%
// → Recalculado pero sin perder log histórico
```

---

## 🔐 Security & Data

### Data Encryption (Future)
```javascript
// Actualmente: Plain storage
// Futuro: Implementar
// - AES-256 para datos sensibles
// - Hash para comparación
// - Salt único por usuario
```

### Privacy
```javascript
// Todo se guarda localmente en dispositivo
// NO se envía a servidor (hasta Phase 2)
// Usuario puede:
// - Exportar sus datos (JSON)
// - Importar datos (backup)
// - Limpiar todo (reset)
```

---

## 📊 State Management

### App State (En Memoria)

```javascript
// Ejemplos de estado en tiempo real:
window.appState = {
  user: {
    goal: 'lose',
    currentWeight: 75,
    targetWeight: 70,
    activityLevel: 'active'
  },
  today: {
    date: '2024-01-15',
    tasksCompleted: 4,
    waterIntake: 6,
    exerciseDone: false
  },
  streak: {
    current: 7,
    best: 14,
    isActive: true
  },
  notifications: {
    hasPermission: true,
    scheduled: ['9:00 AM', '12:00 PM', ...]
  }
}
```

**Actualización de State:**
```javascript
// Se actualiza en eventos:
1. load() → Carga inicial desde BD
2. Cada acción UI → updateAppState()
3. Cada notificación → updateStreakDisplay()
4. Cada cambio API → refreshState()
```

---

## 🔌 Integration Points

### 1. UI calls API
```javascript
// index.html → API calls
await API.addDailyCheck(date, 'breakfast')
await API.setGoal('lose', 65)
await API.getStatistics()
```

### 2. API calls Notifications
```javascript
// api.js detecta cambio
// → notifica a NOTIFICATIONS
NOTIFICATIONS.notifyProgressMilestone(50) // Si alcanzó 50%
NOTIFICATIONS.notifyStreakMilestone(7)    // Si alcanzó 7 días
```

### 3. STREAKS triggers Notifications
```javascript
// streaks.js detecta racha en riesgo
// → notifica a usuario
NOTIFICATIONS.notifyStreakAtRisk(daysWithout)
```

### 4. PERSONALIZATION uses API data
```javascript
// personalization.js reads:
await API.getWeights()          // Datos de peso
await API.getWorkouts()         // Entrenamientos
await API.getGoal()             // Meta actual
await STREAKS.getStreakStats()  // Para profile
```

---

## 🚀 Performance Considerations

### Caching Strategy

```javascript
// API calls se cachean en memoria
const cache = {
  goal: null,                 // Refresca cada 5 min
  weights: null,              // Refresca cada 1 min
  notifications: null,        // Refresca cada hora
  personalization: null       // Refresca cada 12 horas
}

// Service Worker cachea:
// - HTML/JS/CSS → Cache-first
// - API calls → Network-first
// - Assets → Cache-first
```

### Database Queries Optimization

```javascript
// Índices en IndexedDB:
- weights.date          // Búsquedas por fecha
- goals.userId          // Búsquedas por usuario
- dailyChecks.date      // Búsquedas por día
- logs.timestamp        // Ordenar por tiempo

// Consultas típicas:
- getLatestWeight() → O(1) con índice
- getWeights(last30) → O(log n) con índice
- getDailyChecks() → O(log n) con índice
```

---

## 🔄 Update Cycle

```
APP STARTUP (load())
    ↓
INITIALIZATION (API, NOTIF, STREAKS, PERSONALIZATION)
    ↓
UI RENDERS with data
    ↓
USER INTERACTION (click, input)
    ↓
UPDATE STATE & DATABASE
    ↓
TRIGGER SIDE EFFECTS (notifications, streak check)
    ↓
REFRESH UI (updateStreakDisplay, goPage)
    ↓
[Loop back to USER INTERACTION]
    ↓
PERIODIC TASKS (9 AM notifications, streak check)
```

---

**Última actualización:** Abril 2024
**Versión:** 1.2
**Status:** Documentado ✅

