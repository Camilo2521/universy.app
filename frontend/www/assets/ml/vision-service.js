/**
 * Vision Service - Orquestador principal de IA y visión por computadora
 * Maneja la integración de modelos ML para análisis de alimentos, poses y progreso físico
 * Requires: window.FoodDetector, window.PoseAnalyzer, window.ProgressTracker (loaded before this)
 * Capacitor Camera plugin (available via Capacitor bridge on device, falls back to browser API)
 */

class VisionService {
  constructor() {
    this.isInitialized = false;
    this.currentMode = null; // 'food', 'exercise', 'progress'
    this.cameraStream = null;
    this.videoElement = null;
    this.canvasElement = null;
    this.availableModels = { food: false, exercise: false, progress: false };
  }

  get Camera() {
    // Capacitor bridge on device, undefined in pure browser
    return (window.Capacitor && window.Capacitor.Plugins && window.Capacitor.Plugins.Camera) || null;
  }

  async initialize() {
    if (this.isInitialized) return;

    console.log('🔄 Inicializando servicios de visión...');

    // Use allSettled so one model failure doesn't block the others
    const results = await Promise.allSettled([
      window.FoodDetector?.initialize(),
      window.PoseAnalyzer?.initialize(),
      window.ProgressTracker?.initialize()
    ]);

    const [foodResult, poseResult, progressResult] = results;
    this.availableModels.food     = foodResult.status === 'fulfilled';
    this.availableModels.exercise = poseResult.status === 'fulfilled';
    this.availableModels.progress = progressResult.status === 'fulfilled';

    if (!this.availableModels.food)     console.warn('⚠️ Modelo de alimentos no disponible:', foodResult.reason);
    if (!this.availableModels.exercise) console.warn('⚠️ Modelo de poses no disponible:', poseResult.reason);
    if (!this.availableModels.progress) console.warn('⚠️ Modelo de progreso no disponible:', progressResult.reason);

    this.isInitialized = true;
    console.log('✅ Servicios de visión inicializados:', this.availableModels);
  }

  async startCameraAnalysis(mode, options = {}) {
    if (!this.isInitialized) await this.initialize();

    if (mode === 'food' && !this.availableModels.food) throw new Error('Modelo de alimentos no disponible');
    if (mode === 'exercise' && !this.availableModels.exercise) throw new Error('Modelo de poses no disponible');
    if (mode === 'progress' && !this.availableModels.progress) throw new Error('Modelo de progreso no disponible');

    this.currentMode = mode;

    try {
      let imgSrc;

      if (this.Camera) {
        // Capacitor native camera
        const { CameraResultType, CameraSource } = window.Capacitor.Plugins.Camera;
        const photo = await this.Camera.getPhoto({
          quality: 80,
          allowEditing: false,
          resultType: CameraResultType.Uri,
          source: CameraSource.Camera,
          direction: options.frontCamera ? 'FRONT' : 'REAR'
        });
        imgSrc = photo.webPath;
      } else {
        // Browser fallback: file input
        imgSrc = await this._pickImageFromBrowser();
      }

      const image = await this._loadImage(imgSrc);

      // Procesar según el modo
      let result;
      switch (mode) {
        case 'food':
          result = await window.FoodDetector.detectFood(image);
          break;
        case 'exercise':
          result = await window.PoseAnalyzer.analyzeFrame(image);
          break;
        case 'progress':
          result = await window.ProgressTracker.analyzeBody(image);
          break;
        default:
          throw new Error(`Modo no soportado: ${mode}`);
      }

      return result;

    } catch (error) {
      console.error('Error en análisis de cámara:', error);
      throw error;
    }
  }

  async startVideoAnalysis(mode, videoElement, canvasElement) {
    if (!this.isInitialized) await this.initialize();

    this.currentMode = mode;
    this.videoElement = videoElement;
    this.canvasElement = canvasElement;

    try {
      // Acceder a stream de video
      const stream = await navigator.mediaDevices.getUserMedia({
        video: {
          facingMode: 'user', // Cámara frontal para ejercicios
          width: { ideal: 640 },
          height: { ideal: 480 }
        }
      });

      this.cameraStream = stream;
      videoElement.srcObject = stream;

      // Esperar a que el video esté listo
      await new Promise((resolve) => {
        videoElement.onloadedmetadata = resolve;
      });

      // Iniciar análisis continuo
      this.startContinuousAnalysis(mode);

    } catch (error) {
      console.error('Error accediendo a video:', error);
      throw error;
    }
  }

  _loadImage(src) {
    return new Promise((resolve, reject) => {
      const img = new Image();
      img.crossOrigin = 'anonymous';
      img.onload = () => resolve(img);
      img.onerror = reject;
      img.src = src;
    });
  }

  _pickImageFromBrowser() {
    return new Promise((resolve, reject) => {
      const input = document.createElement('input');
      input.type = 'file';
      input.accept = 'image/*';
      input.onchange = (e) => {
        const file = e.target.files[0];
        if (!file) return reject(new Error('No image selected'));
        resolve(URL.createObjectURL(file));
      };
      input.click();
    });
  }

  startContinuousAnalysis(mode) {
    const analyzeFrame = async () => {
      if (!this.videoElement || !this.cameraStream) return;

      try {
        let result;
        switch (mode) {
          case 'exercise':
            result = await window.PoseAnalyzer.analyzeFrame(this.videoElement);
            this.drawPoseOverlay(result);
            break;
          case 'food':
            // Para alimentos, análisis por frame no es eficiente
            break;
        }

        // Continuar análisis si sigue activo
        if (this.cameraStream) {
          requestAnimationFrame(analyzeFrame);
        }

      } catch (error) {
        console.error('Error en análisis continuo:', error);
      }
    };

    analyzeFrame();
  }

  drawPoseOverlay(poseData) {
    if (!this.canvasElement || !poseData) return;

    const ctx = this.canvasElement.getContext('2d');
    const video = this.videoElement;

    // Ajustar canvas al video
    this.canvasElement.width = video.videoWidth;
    this.canvasElement.height = video.videoHeight;

    // Limpiar canvas
    ctx.clearRect(0, 0, this.canvasElement.width, this.canvasElement.height);

    // Dibujar landmarks
    if (poseData.landmarks) {
      ctx.strokeStyle = '#5BBD72';
      ctx.lineWidth = 2;

      // Dibujar conexiones
      const connections = [
        [11, 12], [11, 13], [13, 15], [12, 14], [14, 16], // Brazos
        [11, 23], [12, 24], [23, 24], // Torso
        [23, 25], [25, 27], [24, 26], [26, 28] // Piernas
      ];

      connections.forEach(([start, end]) => {
        const startPoint = poseData.landmarks[start];
        const endPoint = poseData.landmarks[end];

        if (startPoint && endPoint) {
          ctx.beginPath();
          ctx.moveTo(startPoint.x * this.canvasElement.width, startPoint.y * this.canvasElement.height);
          ctx.lineTo(endPoint.x * this.canvasElement.width, endPoint.y * this.canvasElement.height);
          ctx.stroke();
        }
      });

      // Dibujar puntos
      poseData.landmarks.forEach(point => {
        ctx.beginPath();
        ctx.arc(point.x * this.canvasElement.width, point.y * this.canvasElement.height, 4, 0, 2 * Math.PI);
        ctx.fillStyle = '#5BBD72';
        ctx.fill();
      });
    }

    // Mostrar métricas
    if (poseData.angles) {
      ctx.fillStyle = 'rgba(0, 0, 0, 0.7)';
      ctx.fillRect(10, 10, 200, 80);

      ctx.fillStyle = 'white';
      ctx.font = '12px Arial';
      ctx.fillText(`Postura: ${poseData.postureScore.toFixed(1)}%`, 20, 30);
      ctx.fillText(`Rodilla Izq: ${poseData.angles.leftKnee.toFixed(1)}°`, 20, 50);
      ctx.fillText(`Rodilla Der: ${poseData.angles.rightKnee.toFixed(1)}°`, 20, 70);
    }
  }

  stopAnalysis() {
    if (this.cameraStream) {
      this.cameraStream.getTracks().forEach(track => track.stop());
      this.cameraStream = null;
    }

    this.currentMode = null;
    this.videoElement = null;
    this.canvasElement = null;
  }

  // Utilidades
  async checkCameraPermissions() {
    if (!this.Camera) return true; // browser handles its own permissions
    try {
      const result = await this.Camera.checkPermissions();
      return result.camera === 'granted';
    } catch (error) {
      console.error('Error verificando permisos:', error);
      return false;
    }
  }

  async requestCameraPermissions() {
    if (!this.Camera) {
      // Try browser getUserMedia to trigger permission prompt
      try {
        const stream = await navigator.mediaDevices.getUserMedia({ video: true });
        stream.getTracks().forEach(t => t.stop());
        return true;
      } catch { return false; }
    }
    try {
      const result = await this.Camera.requestPermissions();
      return result.camera === 'granted';
    } catch (error) {
      console.error('Error solicitando permisos:', error);
      return false;
    }
  }
}

window.VisionService = new VisionService();