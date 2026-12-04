
import { speak, stopSpeaking } from './speech.js'

const STORAGE_KEY = 'nodeNavilens.readerSettings'

const DEFAULT_SETTINGS = {
  voiceURI: '',
  rate: 1,
  volume: 1,
  pitch: 1,
  repeatAfterMs: 4000,
  confirmFrames: 2,
  announcementGapMs: 1200,
  cameraResolution: '',
  cameraDeviceId: ''
}

const root = document.querySelector('[data-reader]')

if (root) {
  const $ = (name) => root.querySelector(`[data-${name}]`)

  const video = $('video')
  const startButton = $('start')
  const startPanel = $('start-panel')
  const stage = $('stage')
  const menuButton = $('menu-toggle')
  const menuBackdrop = $('menu-backdrop')
  const stopButton = $('stop')
  const sidebar = document.querySelector('#panel-sidebar')

  const settingsPanel = $('settings-panel')
  const settingsBackdrop = $('settings-backdrop')
  const settingsClose = $('settings-close')
  const settingsButtons = root.querySelectorAll('[data-settings-open]')
  const testVoiceButton = $('test-voice')
  const cameraResolutionSelect = $('camera-resolution')
  const cameraDeviceSelect = $('camera-device')
  const detectResolutionsButton = $('detect-resolutions')
  const cameraDetectionStatus = $('camera-detection-status')
  const cameraCurrent = $('camera-current')
  const cameraHud = $('camera-hud')

  const voiceSelect = $('voice')
  const rateInput = $('rate')
  const volumeInput = $('volume')
  const pitchInput = $('pitch')
  const repeatInput = $('repeat')
  const confirmInput = $('confirm-frames')
  const gapInput = $('announcement-gap')

  const canvas = document.createElement('canvas')
  const ctx = canvas.getContext('2d', { willReadFrequently: true })

  let settings = loadSettings()
  let voices = []

  let contents = new Map()
  let detectionCounts = new Map()
  let lastSeenAt = new Map()

  let worker = null
  let stream = null
  let animationFrameId = null
  let isRunning = false
  let settingsReturnFocus = null
  let activeTrack = null
  let cameraHudInterval = null

  function loadSettings() {
    try {
      const stored = JSON.parse(localStorage.getItem(STORAGE_KEY) || '{}')

      return {
        ...DEFAULT_SETTINGS,
        ...stored
      }
    } catch {
      return { ...DEFAULT_SETTINGS }
    }
  }

  function saveSettings() {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(settings))
  }

  function formatSeconds(milliseconds) {
    const seconds = milliseconds / 1000
    return `${Number(seconds.toFixed(1))} segundos`
  }

  function updateOutputs() {
    $('rate-value').textContent = `${Number(settings.rate).toFixed(1)}x`
    $('volume-value').textContent = `${Math.round(settings.volume * 100)}%`
    $('pitch-value').textContent = Number(settings.pitch).toFixed(1)
    $('repeat-value').textContent = formatSeconds(settings.repeatAfterMs)
    $('gap-value').textContent = formatSeconds(settings.announcementGapMs)
  }

  function applySettingsToInputs() {
    voiceSelect.value = settings.voiceURI
    rateInput.value = settings.rate
    volumeInput.value = settings.volume
    pitchInput.value = settings.pitch
    repeatInput.value = settings.repeatAfterMs
    confirmInput.value = settings.confirmFrames
    gapInput.value = settings.announcementGapMs

    updateOutputs()
  }

  function populateVoices() {
    if (!('speechSynthesis' in window)) return

    voices = speechSynthesis.getVoices()

    const previousValue = settings.voiceURI
    voiceSelect.replaceChildren()

    const defaultOption = document.createElement('option')
    defaultOption.value = ''
    defaultOption.textContent = 'Automática (español)'
    voiceSelect.append(defaultOption)

    voices
      .slice()
      .sort((a, b) => {
        const aSpanish = a.lang.toLowerCase().startsWith('es')
        const bSpanish = b.lang.toLowerCase().startsWith('es')
        return Number(bSpanish) - Number(aSpanish)
      })
      .forEach((voice) => {
        const option = document.createElement('option')
        option.value = voice.voiceURI
        option.textContent = `${voice.name} (${voice.lang})`
        voiceSelect.append(option)
      })

    const voiceExists = voices.some(
      (voice) => voice.voiceURI === previousValue
    )

    if (!voiceExists) {
      settings.voiceURI = ''
      saveSettings()
    }

    voiceSelect.value = settings.voiceURI
  }

  function updateSetting(key, value) {
    settings[key] = value
    saveSettings()
    updateOutputs()
  }

  function updateCameraStatus(message) {
    cameraDetectionStatus.textContent = message
  }

  async function populateCameraDevices() {
    if (!navigator.mediaDevices?.enumerateDevices || !cameraDeviceSelect) return

    try {
      const devices = await navigator.mediaDevices.enumerateDevices()
      const cameras = devices.filter((device) => device.kind === 'videoinput')
      const previousValue = settings.cameraDeviceId

      cameraDeviceSelect.replaceChildren()

      const automaticOption = document.createElement('option')
      automaticOption.value = ''
      automaticOption.textContent = 'Automática (cámara trasera)'
      cameraDeviceSelect.append(automaticOption)

      cameras.forEach((camera, index) => {
        const option = document.createElement('option')
        option.value = camera.deviceId
        option.textContent = camera.label || `Cámara ${index + 1}`
        cameraDeviceSelect.append(option)
      })

      const savedCameraExists = cameras.some(
        (camera) => camera.deviceId === previousValue
      )

      cameraDeviceSelect.value = savedCameraExists ? previousValue : ''

      if (!savedCameraExists && previousValue) {
        settings.cameraDeviceId = ''
        saveSettings()
      }

      cameraDeviceSelect.disabled = cameras.length <= 1
    } catch {
      cameraDeviceSelect.disabled = true
      updateCameraStatus('El navegador no permitió enumerar las cámaras disponibles.')
    }
  }

  function updateHudValue(name, value, state = 'neutral') {
    const element = cameraHud?.querySelector(`[data-hud-${name}]`)
    if (!element) return

    element.textContent = value
    element.dataset.state = state
  }

  function updateCameraHudState(message, state = 'neutral') {
    updateHudValue('camera-state', message, state)
  }

  async function applyCameraEnhancements(track) {
    const capabilities = track.getCapabilities?.() || {}
    const results = {}

    const modes = [
      ['focusMode', 'continuous', 'Enfoque'],
      ['exposureMode', 'continuous', 'Exposición'],
      ['whiteBalanceMode', 'continuous', 'Balance de blancos']
    ]

    for (const [property, preferredMode, label] of modes) {
      const supportedModes = capabilities[property]

      if (!Array.isArray(supportedModes)) {
        results[property] = {
          text: 'No disponible',
          state: 'neutral'
        }
        continue
      }

      if (!supportedModes.includes(preferredMode)) {
        results[property] = {
          text: 'No compatible',
          state: 'warning'
        }
        continue
      }

      try {
        await track.applyConstraints({
          advanced: [{ [property]: preferredMode }]
        })

        const actualMode = track.getSettings()[property]

        if (actualMode === preferredMode) {
          results[property] = {
            text: 'Continuo · aplicado',
            state: 'success'
          }
        } else if (actualMode) {
          results[property] = {
            text: `Actual: ${actualMode}`,
            state: 'warning'
          }
        } else {
          results[property] = {
            text: 'Solicitud aceptada · sin confirmación',
            state: 'warning'
          }
        }
      } catch {
        results[property] = {
          text: 'No aplicado',
          state: 'warning'
        }
      }
    }

    return results
  }

  function refreshCameraHud(track) {
    if (!track || track.readyState !== 'live') return

    const actual = track.getSettings()
    const resolution = actual.width && actual.height
      ? `${actual.width} × ${actual.height}`
      : 'No informada'
    const frameRate = actual.frameRate
      ? `${Math.round(actual.frameRate)} FPS`
      : 'No informado'

    updateHudValue('resolution', resolution)
    updateHudValue('fps', frameRate)
    cameraCurrent.textContent = `${resolution} · ${frameRate}`
    refreshCameraHud(track)
  }

  function renderCameraHud(track, enhancementResults) {
    const actual = track.getSettings()
    const selectedCamera = cameraDeviceSelect?.selectedOptions[0]?.textContent
    const resolution = actual.width && actual.height
      ? `${actual.width} × ${actual.height}`
      : 'No informada'
    const frameRate = actual.frameRate
      ? `${Math.round(actual.frameRate)} FPS`
      : 'No informado'

    updateHudValue('camera-name', selectedCamera || 'Cámara trasera automática')
    updateHudValue('resolution', resolution)
    updateHudValue('fps', frameRate)
    updateHudValue('focus', enhancementResults.focusMode.text, enhancementResults.focusMode.state)
    updateHudValue('exposure', enhancementResults.exposureMode.text, enhancementResults.exposureMode.state)
    updateHudValue('white-balance', enhancementResults.whiteBalanceMode.text, enhancementResults.whiteBalanceMode.state)
    updateCameraHudState('Cámara activa', 'success')

    cameraCurrent.textContent = `${resolution} · ${frameRate}`
  }

  function renderCameraResolutions(resolutions) {
    const previousValue = settings.cameraResolution
    cameraResolutionSelect.replaceChildren()

    const automaticOption = document.createElement('option')
    automaticOption.value = ''
    automaticOption.textContent = 'Automática (predeterminada por el dispositivo)'
    cameraResolutionSelect.append(automaticOption)

    resolutions
      .sort((a, b) => (b.width * b.height) - (a.width * a.height))
      .forEach(({ width, height }) => {
        const option = document.createElement('option')
        option.value = `${width}x${height}`
        option.textContent = `${width} × ${height}`
        cameraResolutionSelect.append(option)
      })

    const savedOptionExists = [...cameraResolutionSelect.options]
      .some((option) => option.value === previousValue)

    if (savedOptionExists) {
      cameraResolutionSelect.value = previousValue
    } else {
      cameraResolutionSelect.value = ''
      if (previousValue) {
        settings.cameraResolution = ''
        saveSettings()
      }
    }
  }

  async function detectCameraResolutions() {
    if (isRunning) {
      updateCameraStatus('Detené el lector antes de detectar los modos de cámara.')
      return
    }

    detectResolutionsButton.disabled = true
    cameraResolutionSelect.disabled = true
    updateCameraStatus('Solicitando acceso y consultando los modos compatibles...')

    let testStream = null

    try {
      if (!navigator.mediaDevices?.getUserMedia) {
        throw new Error('Este navegador no permite acceder a la cámara.')
      }

      const testVideoConstraints = settings.cameraDeviceId
        ? { deviceId: { exact: settings.cameraDeviceId } }
        : { facingMode: { ideal: 'environment' } }

      testStream = await navigator.mediaDevices.getUserMedia({
        video: testVideoConstraints,
        audio: false
      })

      const track = testStream.getVideoTracks()[0]
      await populateCameraDevices()
      const capabilities = track.getCapabilities?.()
      const initial = track.getSettings()
      const candidates = [
        { width: 3840, height: 2160 },
        { width: 2560, height: 1440 },
        { width: 1920, height: 1080 },
        { width: 1600, height: 1200 },
        { width: 1280, height: 960 },
        { width: 1280, height: 720 },
        { width: 1024, height: 768 },
        { width: 800, height: 600 },
        { width: 640, height: 480 }
      ]

      if (capabilities?.width?.max && capabilities?.height?.max) {
        candidates.unshift({
          width: capabilities.width.max,
          height: capabilities.height.max
        })
      }

      const detected = new Map()

      if (initial.width && initial.height) {
        detected.set(`${initial.width}x${initial.height}`, {
          width: initial.width,
          height: initial.height
        })
      }

      for (const candidate of candidates) {
        if (capabilities?.width && (
          candidate.width < capabilities.width.min ||
          candidate.width > capabilities.width.max
        )) continue

        if (capabilities?.height && (
          candidate.height < capabilities.height.min ||
          candidate.height > capabilities.height.max
        )) continue

        try {
          await track.applyConstraints({
            width: { exact: candidate.width },
            height: { exact: candidate.height }
          })

          const actual = track.getSettings()

          if (actual.width && actual.height) {
            detected.set(`${actual.width}x${actual.height}`, {
              width: actual.width,
              height: actual.height
            })
          }
        } catch {
          // El dispositivo no admite esta combinación de dimensiones.
        }
      }

      const resolutions = [...detected.values()]
      renderCameraResolutions(resolutions)

      if (resolutions.length) {
        const maximum = resolutions[0]
        updateCameraStatus(
          `${resolutions.length} modos detectados. Máximo comprobado: ${maximum.width} × ${maximum.height}.`
        )
      } else {
        updateCameraStatus('No se pudieron enumerar los modos. Podés usar la opción automática.')
      }
    } catch (error) {
      updateCameraStatus(`No se pudo acceder a la cámara: ${error.message}`)
    } finally {
      testStream?.getTracks().forEach((track) => track.stop())
      detectResolutionsButton.disabled = false
      cameraResolutionSelect.disabled = false
    }
  }

  async function getCameraStream() {
    const videoConstraints = {
      width: { ideal: 1920 },
      height: { ideal: 1080 },
      frameRate: { ideal: 30, max: 30 },
      ...(settings.cameraDeviceId
        ? { deviceId: { exact: settings.cameraDeviceId } }
        : { facingMode: { ideal: 'environment' } })
    }

    if (settings.cameraResolution) {
      const [width, height] = settings.cameraResolution.split('x').map(Number)

      try {
        return {
          stream: await navigator.mediaDevices.getUserMedia({
            video: {
              ...videoConstraints,
              width: { exact: width },
              height: { exact: height }
            },
            audio: false
          }),
          fallback: false
        }
      } catch {
        settings.cameraResolution = ''
        saveSettings()
        cameraResolutionSelect.value = ''

        return {
          stream: await navigator.mediaDevices.getUserMedia({
            video: videoConstraints,
            audio: false
          }),
          fallback: true
        }
      }
    }

    return {
      stream: await navigator.mediaDevices.getUserMedia({
        video: videoConstraints,
        audio: false
      }),
      fallback: false
    }
  }

  function setStatus(message) {
    const startStatus = $('start-status')
    const liveStatus = $('live-status')

    if (startStatus) startStatus.textContent = message
    if (liveStatus) liveStatus.textContent = message
  }

  function say(text) {
    $('text').textContent = text
    speak(text, settings)
  }

  function announce(code) {
    const place = contents.get(String(code))

    if (!place) {
      say('Este código no pertenece al sistema.')
      return
    }

    const message = [
      place.title,
      place.warning,
      place.description,
      place.instructions
    ]
      .filter(Boolean)
      .map((text) => String(text).replace(/[.\s]+$/, ''))
      .join('. ')

    if (message) say(`${message}.`)
  }

  function closeMenu() {
    document.body.classList.remove('reader-menu-open')

    menuButton.setAttribute('aria-expanded', 'false')
    menuButton.setAttribute('aria-label', 'Abrir menú de navegación')
  }

  function openMenu() {
    if (!sidebar) return

    closeSettings()

    document.body.classList.add('reader-menu-open')
    menuButton.setAttribute('aria-expanded', 'true')
    menuButton.setAttribute('aria-label', 'Cerrar menú de navegación')

    sidebar.querySelector('a, button')?.focus()
  }

  function toggleMenu() {
    const isOpen = document.body.classList.contains('reader-menu-open')

    if (isOpen) {
      closeMenu()
      menuButton.focus()
    } else {
      openMenu()
    }
  }

  function openSettings(button) {
    closeMenu()

    settingsReturnFocus = button || document.activeElement

    settingsPanel.hidden = false
    settingsBackdrop.hidden = false

    settingsClose.focus()
  }

  function closeSettings() {
    if (settingsPanel.hidden) return

    settingsPanel.hidden = true
    settingsBackdrop.hidden = true

    if (settingsReturnFocus?.isConnected) {
      settingsReturnFocus.focus()
    }
  }

  function cleanup() {
    isRunning = false

    if (animationFrameId !== null) {
      cancelAnimationFrame(animationFrameId)
      animationFrameId = null
    }

    if (worker) {
      worker.terminate()
      worker = null
    }

    if (stream) {
      stream.getTracks().forEach((track) => track.stop())
      stream = null
    }

    activeTrack = null
    if (cameraHudInterval !== null) {
      clearInterval(cameraHudInterval)
      cameraHudInterval = null
    }
    updateCameraHudState('Cámara detenida', 'neutral')
    updateHudValue('detector', 'Detenido', 'neutral')

    video.pause()
    video.srcObject = null

    stopSpeaking()

    detectionCounts.clear()
    lastSeenAt.clear()
    contents.clear()

    closeMenu()
    closeSettings()

    document.body.classList.remove('reader-active')

    stage.hidden = true
    startPanel.hidden = false
    startButton.disabled = false
  }

  function stopReader(message = 'Cámara detenida. Tocá el botón para empezar nuevamente.') {
    cleanup()
    $('text').textContent = ''
    setStatus(message)
    startButton.focus()
  }

  function sendFrame() {
    if (!isRunning || !worker) return

    if (!video.videoWidth || !video.videoHeight) {
      animationFrameId = requestAnimationFrame(sendFrame)
      return
    }

    const maxDimension = 1280
    const scale = Math.min(
      1,
      maxDimension / Math.max(video.videoWidth, video.videoHeight)
    )

    canvas.width = Math.round(video.videoWidth * scale)
    canvas.height = Math.round(video.videoHeight * scale)

    ctx.drawImage(video, 0, 0, canvas.width, canvas.height)

    const { data, width, height } = ctx.getImageData(
      0,
      0,
      canvas.width,
      canvas.height
    )

    const gray = new Uint8Array(width * height)

    for (let i = 0; i < gray.length; i++) {
      const offset = i * 4

      gray[i] = (
        77 * data[offset] +
        150 * data[offset + 1] +
        29 * data[offset + 2]
      ) >> 8
    }

    worker.postMessage(
      { gray, width, height },
      [gray.buffer]
    )
  }

  function processDetections(codes) {
    const now = Date.now()
    const detected = new Set(codes.map(String))

    for (const code of detectionCounts.keys()) {
      if (!detected.has(code)) {
        detectionCounts.delete(code)
      }
    }

    for (const code of detected) {
      const count = (detectionCounts.get(code) || 0) + 1

      detectionCounts.set(code, count)

      if (count < settings.confirmFrames) continue

      const previousSeen = lastSeenAt.get(code)
      const canAnnounce = (
        previousSeen === undefined ||
        now - previousSeen >= settings.repeatAfterMs
      )

      if (canAnnounce) {
        announce(code)
      }

      lastSeenAt.set(code, now)
    }
  }

  function handleWorkerMessage({ data }) {
    if (!isRunning) return

    if (data?.type === 'ready') {
      updateHudValue('detector', 'Activo', 'success')
      animationFrameId = requestAnimationFrame(sendFrame)
      return
    }

    if (!data || !Array.isArray(data.codes)) {
      setStatus('Error al procesar la imagen.')
      updateHudValue('detector', 'Error de respuesta', 'warning')
      animationFrameId = requestAnimationFrame(sendFrame)
      return
    }

    if (data.error) {
      updateHudValue('detector', 'Error de detección', 'warning')
    } else {
      updateHudValue('detector', 'Activo', 'success')
    }

    processDetections(data.codes)

    setStatus('Apuntá la cámara a un AprilTag.')

    animationFrameId = requestAnimationFrame(sendFrame)
  }

  function handleSettingEvents() {
    voiceSelect.addEventListener('change', () => {
      updateSetting('voiceURI', voiceSelect.value)
    })

    rateInput.addEventListener('input', () => {
      updateSetting('rate', Number(rateInput.value))
    })

    volumeInput.addEventListener('input', () => {
      updateSetting('volume', Number(volumeInput.value))
    })

    pitchInput.addEventListener('input', () => {
      updateSetting('pitch', Number(pitchInput.value))
    })

    repeatInput.addEventListener('input', () => {
      updateSetting('repeatAfterMs', Number(repeatInput.value))
    })

    confirmInput.addEventListener('change', () => {
      updateSetting('confirmFrames', Number(confirmInput.value))
    })

    gapInput.addEventListener('input', () => {
      updateSetting('announcementGapMs', Number(gapInput.value))
    })

    cameraResolutionSelect.addEventListener('change', () => {
      updateSetting('cameraResolution', cameraResolutionSelect.value)
      updateCameraStatus('La resolución elegida se aplicará al iniciar la cámara nuevamente.')
    })

    cameraDeviceSelect?.addEventListener('change', () => {
      updateSetting('cameraDeviceId', cameraDeviceSelect.value)
      updateCameraStatus('La cámara elegida se utilizará al iniciar el lector nuevamente.')
    })

    detectResolutionsButton.addEventListener('click', detectCameraResolutions)

    testVoiceButton.addEventListener('click', () => {
      stopSpeaking()
      speak(
        'Esta es una prueba de la configuración de voz del lector de AprilTags.',
        settings
      )
    })
  }

  startButton.addEventListener('click', async () => {
    startButton.disabled = true
    setStatus('Preparando cámara y detector...')

    try {
      if (!navigator.mediaDevices?.getUserMedia) {
        throw new Error('El navegador no permite acceder a la cámara.')
      }

      const response = await fetch('/api/contents')

      if (!response.ok) {
        if (response.status === 401 || response.status === 403) {
          throw new Error('Tu sesión venció. Volvé a iniciar sesión.')
        }

        throw new Error('No se pudieron cargar los marcadores.')
      }

      const list = await response.json()

      if (!Array.isArray(list)) {
        throw new Error('La respuesta del servidor no es válida.')
      }

      contents = new Map(
        list.map((place) => [String(place.code), place])
      )

      const cameraResult = await getCameraStream()
      stream = cameraResult.stream

      video.srcObject = stream
      await video.play()

      activeTrack = stream.getVideoTracks()[0]

      await populateCameraDevices()
      const enhancementResults = await applyCameraEnhancements(activeTrack)
      renderCameraHud(activeTrack, enhancementResults)
      cameraHudInterval = setInterval(() => refreshCameraHud(activeTrack), 1500)

      activeTrack.addEventListener('mute', () => {
        updateCameraHudState('Señal de cámara interrumpida', 'warning')
      })

      activeTrack.addEventListener('unmute', () => {
        updateCameraHudState('Cámara activa', 'success')
      })

      activeTrack.addEventListener('ended', () => {
        updateCameraHudState('Cámara desconectada', 'warning')
      })

      updateHudValue('detector', 'Iniciando…', 'neutral')

      if (cameraResult.fallback) {
        setStatus('La resolución elegida ya no está disponible. Se utilizó la predeterminada.')
        updateCameraHudState('Resolución alternativa activa', 'warning')
      }

      worker = new Worker('/js/detector.worker.js')

      worker.onerror = () => {
        stopReader('No se pudo cargar el detector. Volvé a intentarlo.')
      }

      worker.onmessage = handleWorkerMessage

      isRunning = true

      startPanel.hidden = true
      stage.hidden = false

      document.body.classList.add('reader-active')

      setStatus('Apuntá la cámara a un AprilTag.')

      speak('Cámara iniciada.', settings)

      sendFrame()
    } catch (error) {
      cleanup()
      setStatus(`No se pudo iniciar: ${error.message}`)
    }
  })

  settingsButtons.forEach((button) => {
    button.addEventListener('click', () => openSettings(button))
  })

  settingsClose.addEventListener('click', closeSettings)

  settingsBackdrop.addEventListener('click', closeSettings)

  menuButton.addEventListener('click', toggleMenu)

  menuBackdrop.addEventListener('click', () => {
    closeMenu()
    menuButton.focus()
  })

  stopButton.addEventListener('click', () => {
    stopReader()
  })

  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') {
      if (!settingsPanel.hidden) {
        closeSettings()
        return
      }

      if (document.body.classList.contains('reader-menu-open')) {
        closeMenu()
        menuButton.focus()
      }
    }
  })

  window.addEventListener('pagehide', cleanup)

  if ('speechSynthesis' in window) {
    populateVoices()
    speechSynthesis.addEventListener('voiceschanged', populateVoices)
  } else {
    voiceSelect.disabled = true
    testVoiceButton.disabled = true
  }

  applySettingsToInputs()

  if (settings.cameraResolution) {
    const savedOption = document.createElement('option')
    savedOption.value = settings.cameraResolution
    savedOption.textContent = `${settings.cameraResolution.replace('x', ' × ')} (guardada; volver a detectar para validar)`
    cameraResolutionSelect.append(savedOption)
    cameraResolutionSelect.value = settings.cameraResolution
  }

  handleSettingEvents()
}
