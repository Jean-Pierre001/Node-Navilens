
export function speak(text) {
  if (!('speechSynthesis' in window)) return

  speechSynthesis.cancel()

  const utterance = new SpeechSynthesisUtterance(text)
  utterance.lang = 'es-AR'

  speechSynthesis.speak(utterance)
}

export function stopSpeaking() {
  if (!('speechSynthesis' in window)) return

  speechSynthesis.cancel()
}
