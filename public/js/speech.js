
let speechQueue = []
let isSpeaking = false
let currentTimer = null

export function speak(text, settings = {}) {
  if (!('speechSynthesis' in window) || !text) return

  speechQueue.push({
    text,
    settings: {
      voiceURI: settings.voiceURI || '',
      rate: Number(settings.rate ?? 1),
      volume: Number(settings.volume ?? 1),
      pitch: Number(settings.pitch ?? 1),
      gap: Number(settings.announcementGapMs ?? 0)
    }
  })

  processQueue()
}

function processQueue() {
  if (isSpeaking || speechQueue.length === 0) return

  const item = speechQueue.shift()
  const utterance = new SpeechSynthesisUtterance(item.text)
  const voices = speechSynthesis.getVoices()

  const selectedVoice = voices.find(
    (voice) => voice.voiceURI === item.settings.voiceURI
  )

  const spanishVoice = voices.find(
    (voice) => voice.lang.toLowerCase() === 'es-ar'
  )

  const fallbackVoice = voices.find(
    (voice) => voice.lang.toLowerCase().startsWith('es')
  )

  utterance.voice = selectedVoice || spanishVoice || fallbackVoice || null
  utterance.lang = utterance.voice?.lang || 'es-AR'
  utterance.rate = item.settings.rate
  utterance.volume = item.settings.volume
  utterance.pitch = item.settings.pitch

  isSpeaking = true

  const finish = () => {
    isSpeaking = false

    currentTimer = setTimeout(() => {
      currentTimer = null
      processQueue()
    }, item.settings.gap)
  }

  utterance.onend = finish
  utterance.onerror = finish

  speechSynthesis.speak(utterance)
}

export function stopSpeaking() {
  speechQueue = []
  isSpeaking = false

  if (currentTimer !== null) {
    clearTimeout(currentTimer)
    currentTimer = null
  }

  if ('speechSynthesis' in window) {
    speechSynthesis.cancel()
  }
}
