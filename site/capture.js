// Mono input only. No monitoring through the speakers.
class Microphone extends AudioWorkletProcessor {
 process(inputs){
  const data=inputs[0][0];
  if(data)this.port.postMessage(data);
  return true;
 }
}
registerProcessor('nitaoto-mic',Microphone);
