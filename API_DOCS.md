# FitTracker API - Documentación Completa

## 🚀 Inicialización

```javascript
// La API se inicializa automáticamente
await API.init();

// Verificar que está lista
console.log(API.initialized); // true
```

---

## 📊 Gestión de Pesos

### Agregar un registro de peso
```javascript
// Agregar peso para hoy
await API.addWeight(80.5);

// Agregar peso para una fecha específica
await API.addWeight(80.5, '2024-01-15');
```

### Obtener pesos
```javascript
// Obtener últimos 10 registros
const weights = await API.getWeights(10);
// [{id: 1, date: '2024-01-15', value: 80.5, ...}, ...]

// Obtener TODOS los registros
const allWeights = await API.getWeights();

// Obtener peso más reciente
const latest = await API.getLatestWeight();
// {id: 1, date: '2024-01-15', value: 80.5}
```

### Rango de fechas
```javascript
// Obtener pesos entre dos fechas
const weights = await API.getWeightsByDateRange('2024-01-01', '2024-01-31');
```

### Actualizar peso
```javascript
await API.updateWeight(id, 79.5);
```

### Eliminar peso
```javascript
await API.deleteWeight(id);
```

---

## 🎯 Gestión de Metas

### Establecer objetivo
```javascript
// Perder peso
await API.setGoal('lose', 70);

// Ganar peso
await API.setGoal('gain', 85);

// Mantener peso
await API.setGoal('maintain', 80);
```

**Valores válidos para goal:**
- `'lose'` - Perder peso
- `'gain'` - Ganar peso  
- `'maintain'` - Mantener peso

### Obtener objetivo actual
```javascript
const goal = await API.getGoal();
/* {
  id: 1,
  userId: 'user_xxx',
  goal: 'lose',
  targetWeight: 70,
  startDate: '2024-01-15T...',
  updatedAt: '2024-01-16T...'
} */
```

---

## ✅ Tareas Diarias

### Toggle una tarea
```javascript
// Toggle para hoy
await API.toggleCheck('c1');

// Toggle para una fecha específica
await API.toggleCheck('c1', '2024-01-15');
```

**IDs de tareas disponibles:**
- `'c1'` - Entrenamiento completado
- `'c2'` - Desayuno nutritivo
- `'c3'` - Almuerzo equilibrado
- `'c4'` - Cena ligera
- `'c5'` - Hidratación completa

### Obtener tareas del día
```javascript
// Obtener checks de hoy
const checks = await API.getDailyChecks();
/* {
  c1: false,
  c2: true,
  c3: false,
  c4: false,
  c5: true
} */

// Obtener checks de una fecha específica
const checks = await API.getDailyChecks('2024-01-15');
```

### Rango de fechas
```javascript
const checks = await API.getChecksForDateRange('2024-01-01', '2024-01-31');
// [{date: '2024-01-15', checks: {...}}, ...]
```

---

## 💧 Ingesta de Agua

### Registrar agua
```javascript
// Establecer 8 vasos para hoy
await API.setWaterIntake(8);

// Establecer para una fecha específica
await API.setWaterIntake(8, '2024-01-15');
```

### Obtener agua
```javascript
// Agua de hoy
const glasses = await API.getWaterIntake();

// Agua de una fecha específica
const glasses = await API.getWaterIntake('2024-01-15');
```

### Obtener rango de fechas
```javascript
const waterData = await API.getWaterIntakeForDateRange('2024-01-01', '2024-01-31');
/* [{
  id: 1,
  date: '2024-01-15',
  glasses: 8,
  ml: 2000,
  ...
}, ...] */
```

---

## 🏋️ Entrenamientos

### Registrar entrenamiento
```javascript
await API.logWorkout(
  'strength',      // type: 'strength', 'cardio', 'flexibility'
  60,              // duration en minutos
  'high',          // intensity: 'low', 'medium', 'high'
  '2024-01-15'     // fecha (opcional, hoy por defecto)
);
```

**Tipos de entrenamiento:**
- `'strength'` - Fuerza
- `'cardio'` - Cardio
- `'flexibility'` - Flexibilidad

**Intensidades:**
- `'low'` - Baja
- `'medium'` - Media
- `'high'` - Alta

### Obtener entrenamientos
```javascript
// Últimos 10
const workouts = await API.getWorkouts(10);

// Todos
const allWorkouts = await API.getWorkouts();
```

### Rango de fechas
```javascript
const workouts = await API.getWorkoutsForDateRange('2024-01-01', '2024-01-31');
/* [{
  id: 1,
  date: '2024-01-15',
  type: 'strength',
  duration: 60,
  intensity: 'high',
  calories: 480,
  ...
}, ...] */
```

---

## 📈 Estadísticas

### Estadísticas Semanales
```javascript
const stats = await API.getWeeklyStats(new Date('2024-01-15'));
/* {
  weightChange: -1.5,        // kg
  workoutDays: 4,            // días con entrenamientos
  totalCalories: 2400,       // total calorías quemadas
  completedChecks: 28,       // tareas completadas
  waterDays: 5,              // días con agua registrada
  averageWater: 8            // vasos/día promedio
} */
```

### Estadísticas Mensuales
```javascript
const stats = await API.getMonthlyStats(2024, 0); // enero 2024
/* {
  weights: [{date, value}, ...],
  workouts: [{date, type, duration, ...}, ...],
  daysActive: 15             // días con actividad
} */
```

---

## ⚙️ Configuración

### Establecer configuración
```javascript
await API.setSetting('theme', 'dark');
await API.setSetting('notificationsEnabled', true);
```

### Obtener configuración
```javascript
const theme = await API.getSetting('theme', 'light'); // con default
const notifications = await API.getSetting('notificationsEnabled');
```

---

## 💾 Exportar/Importar Datos

### Exportar todos los datos
```javascript
const backup = await API.exportUserData();
/* {
  timestamp: '2024-01-16T10:30:00Z',
  userId: 'user_xxx',
  data: {
    weights: [...],
    workouts: [...],
    dailyChecks: [...],
    waterIntake: [...],
    goals: [...],
    settings: [...]
  }
} */

// Guardar en JSON
const json = JSON.stringify(backup);
localStorage.setItem('fit-tracker-backup', json);
```

### Importar datos
```javascript
const backup = JSON.parse(localStorage.getItem('fit-tracker-backup'));
await API.importUserData(backup);
```

---

## 🔍 Ejemplos Prácticos

### Caso 1: Flujo diario
```javascript
// Usuario registra su peso
await API.addWeight(79.5);

// Marca tareas completadas
await API.toggleCheck('c1'); // entrenamiento
await API.toggleCheck('c2'); // desayuno

// Registra agua
await API.setWaterIntake(10);
```

### Caso 2: Ver progreso semanal
```javascript
const weekStart = new Date();
weekStart.setDate(weekStart.getDate() - 7);

const stats = await API.getWeeklyStats(weekStart);
console.log(`Esta semana perdí ${Math.abs(stats.weightChange)} kg`);
console.log(`Completé ${stats.workoutDays} entrenamientos`);
console.log(`Tomé en promedio ${stats.averageWater} vasos de agua`);
```

### Caso 3: Cambiar objetivo
```javascript
// Usuario quiere cambiar a "ganar peso"
await API.setGoal('gain', 85);

// Luego puede ver su progreso
const goal = await API.getGoal();
console.log(`Objetivo: subir a ${goal.targetWeight} kg`);
```

### Caso 4: Respaldo automático
```javascript
// Cada semana, hacer backup
setInterval(async () => {
  const backup = await API.exportUserData();
  const json = JSON.stringify(backup);
  
  // Guardar en cloud (fase 2)
  await fetch('/api/backup', {
    method: 'POST',
    body: json
  });
}, 7 * 24 * 60 * 60 * 1000); // cada 7 días
```

---

## ⚠️ Validación y Errores

La API valida automáticamente:

```javascript
// ❌ Esto lanza error
await API.addWeight(25);  // Peso muy bajo
await API.setGoal('invalid', 70);  // Goal inválido

// ✅ Esto funciona
await API.addWeight(75);
await API.setGoal('lose', 70);
```

**Rangos válidos:**
- Peso: 40-200 kg
- Meta de peso: 40-200 kg
- Agua: 0-20 vasos
- Duración: cualquier número positivo
- Fechas: formato ISO (YYYY-MM-DD)

---

## 🛠️ Utilidades

```javascript
// Obtener fecha de hoy en formato ISO
const today = API._today(); // "2024-01-16"

// Obtener inicio de semana
const weekStart = API._weekStart(new Date());

// Obtener fin de semana
const weekEnd = API._weekEnd(new Date());
```

---

## 📱 En el HTML

```html
<button onclick="registrarPeso()">Guardar Peso</button>
<button onclick="changeGoal()">Cambiar Objetivo</button>

<script>
async function registrarPeso() {
  const peso = parseFloat(document.getElementById('peso-input').value);
  try {
    await API.addWeight(peso);
    showToast('¡Peso registrado!');
  } catch (error) {
    alert('Error: ' + error.message);
  }
}

async function changeGoal() {
  const goal = document.getElementById('goal-select').value;
  const target = parseFloat(document.getElementById('target-weight').value);
  
  try {
    await API.setGoal(goal, target);
    showToast('Objetivo actualizado');
  } catch (error) {
    alert('Error: ' + error.message);
  }
}
</script>
```

---

## 🔌 Integración con Backend (Fase 2)

Cuando tengas un backend, puedes reemplazar las llamadas de sincronización:

```javascript
// En api.js, agregar sync method
async function syncWithServer() {
  const data = await DB.exportData();
  
  const response = await fetch('https://api.fittracker.com/sync', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  
  return response.json();
}
```

---

## 📞 Soporte

Para dudas o problemas:
1. Revisa el console del navegador (F12)
2. Verifica que `await API.init()` se ejecutó
3. Comprueba que IndexedDB esté habilitado
4. Intenta con localStorage fallback

