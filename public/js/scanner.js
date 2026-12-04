
import { speak, stopSpeaking } from './speech.js'

const REPEAT_AFTER_MS = 4000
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

  const canvas = document.createElement('canvas')
  const ctx = canvas.getContext('2d', { willReadFrequently: true })

  const lastSeen = new Map()

  let contents = new Map()
  let previous = new Set()

  let worker = null
  let stream = null
  let animationFrameId = null
  let isRunning = false

  const setStatus = (text) => {
    $('status').textContent = text
  }

  const say = (text) => {
    $('text').textContent = text
    speak(text)
  }

  const announce = (code) => {
    const now = Date.now()
    const isNew = now - (lastSeen.get(code) ?? 0) > REPEAT_AFTER_MS

    lastSeen.set(code, now)

    if (!isNew) return

    const place = contents.get(code)

    if (!place) {
      return say('Este código no pertenece al sistema.')
    }

    const message = [
      place.title,
      place.warning,
      place.description,
      place.instructions
    ]
      .filter(Boolean)
      .map((text) => text.replace(/[.\s]+$/, ''))
      .join('. ') + '.'

    say(message)
  }

  const closeMenu = () => {
    document.body.classList.remove('reader-menu-open')

    menuButton.setAttribute('aria-expanded', 'false')
    menuButton.setAttribute('aria-label', 'Abrir menú de navegación')
  }

  const openMenu = () => {
    document.body.classList.add('reader-menu-open')

    menuButton.setAttribute('aria-expanded', 'true')
    menuButton.setAttribute('aria-label', 'Cerrar menú de navegación')

    sidebar.querySelector('a, button')?.focus()
  }

  const toggleMenu = () => {
    const isOpen = document.body.classList.contains('reader-menu-open')

    if (isOpen) {
      closeMenu()
      menuButton.focus()
    } else {
      openMenu()
    }
  }

  const cleanup = () => {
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

    video.pause()
    video.srcObject = null

    stopSpeaking()

    previous.clear()
    lastSeen.clear()
    contents.clear()

    closeMenu()

    document.body.classList.remove('reader-active')

    stage.hidden = true
    startPanel.hidden = false

    startButton.disabled = false
  }

  const stopReader = (message = 'Cámara detenida. Tocá el botón para empezar nuevamente.') => {
    cleanup()

    $('text').textContent = ''
    setStatus(message)

    startButton.focus()
  }

  const sendFrame = () => {
    if (!isRunning || !worker) return

    if (!video.videoWidth) {
      animationFrameId = requestAnimationFrame(sendFrame)
      return
    }

    const scale = Math.min(1, 640 / video.videoWidth)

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
      gray[i] = (
        data[i * 4] +
        data[i * 4 + 1] +
        data[i * 4 + 2]
      ) / 3
    }

    worker.postMessage(
      { gray, width, height },
      [gray.buffer]
    )
  }

  const handleWorkerMessage = ({ data }) => {
    if (!isRunning) return

    if (!data || !Array.isArray(data.codes)) {
      setStatus('Error al procesar la imagen.')
      return
    }

    data.codes
      .filter((code) => previous.has(code))
      .forEach(announce)

    previous = new Set(data.codes)

    setStatus('Apuntá la cámara a un AprilTag.')

    animationFrameId = requestAnimationFrame(sendFrame)
  }

  startButton.addEventListener('click', async () => {
    startButton.disabled = true

    speak('Cámara iniciada.')

    try {
      const response = await fetch('/api/contents')

      if (!response.ok) {
        if (response.status === 401 || response.status === 403) {
          throw new Error('Tu sesión venció. Volvé a iniciar sesión.')
        }

        throw new Error('No se pudieron cargar los lugares.')
      }

      const list = await response.json()

      if (!Array.isArray(list)) {
        throw new Error('La respuesta del servidor no es válida.')
      }

      contents = new Map(list.map((place) => [place.code, place]))

      stream = await navigator.mediaDevices.getUserMedia({
        video: {
          facingMode: 'environment'
        }
      })

      video.srcObject = stream

      await video.play()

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

      sendFrame()

    } catch (error) {
      cleanup()

      setStatus(`No se pudo iniciar: ${error.message}`)
    }
  })

  menuButton.addEventListener('click', toggleMenu)

  menuBackdrop.addEventListener('click', () => {
    closeMenu()
    menuButton.focus()
  })

  stopButton.addEventListener('click', () => {
    stopReader()
  })

  document.addEventListener('keydown', (event) => {
    if (
      event.key === 'Escape' &&
      document.body.classList.contains('reader-menu-open')
    ) {
      closeMenu()
      menuButton.focus()
    }
  })

  window.addEventListener('pagehide', cleanup)
}
