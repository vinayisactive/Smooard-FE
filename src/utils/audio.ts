// A highly responsive, zero-latency synthesizer for a mechanical keyboard typing sound.
let audioCtx: AudioContext | null = null;

export function initAudio() {
  if (!audioCtx) {
    audioCtx = new (window.AudioContext || (window as any).webkitAudioContext)();
  }
  if (audioCtx.state === 'suspended') {
    audioCtx.resume();
  }
}

export function playTypingSound() {
  if (!audioCtx) return;
  if (audioCtx.state === 'suspended') audioCtx.resume();

  const time = audioCtx.currentTime;
  
  // Mechanical typewriter "clack"
  const osc = audioCtx.createOscillator();
  osc.type = 'square';
  osc.frequency.setValueAtTime(300, time);
  osc.frequency.exponentialRampToValueAtTime(100, time + 0.04);
  
  const gainNode = audioCtx.createGain();
  gainNode.gain.setValueAtTime(0.3, time);
  gainNode.gain.exponentialRampToValueAtTime(0.001, time + 0.04);
  
  // High-frequency click for crispness
  const highOsc = audioCtx.createOscillator();
  highOsc.type = 'triangle';
  highOsc.frequency.setValueAtTime(1200, time);
  highOsc.frequency.exponentialRampToValueAtTime(600, time + 0.02);

  const highGain = audioCtx.createGain();
  highGain.gain.setValueAtTime(0.15, time);
  highGain.gain.exponentialRampToValueAtTime(0.001, time + 0.02);

  osc.connect(gainNode);
  gainNode.connect(audioCtx.destination);
  
  highOsc.connect(highGain);
  highGain.connect(audioCtx.destination);
  
  osc.start(time);
  osc.stop(time + 0.04);
  
  highOsc.start(time);
  highOsc.stop(time + 0.02);
}
