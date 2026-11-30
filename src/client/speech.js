export function speak(text, accent) {
  try {
    const synth = window.speechSynthesis
    if (!synth) return
    synth.cancel()
    const utterance = new SpeechSynthesisUtterance(text)
    const lang = accent === 'en-GB' ? 'en-GB' : 'en-US'
    utterance.lang = lang
    utterance.rate = 0.92
    const voices = synth.getVoices()
    const voice = voices.find(item => item.lang === lang) || voices.find(item => item.lang?.startsWith('en'))
    if (voice) utterance.voice = voice
    synth.speak(utterance)
  } catch {
    // Speech is a nicety; never block the learning flow on it.
  }
}
