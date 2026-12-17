//ToDo: fix sliders ranges (display limits values) and sizes
//ToDo: add sawtooth waveform
// make the sliders wider to select the pass-band frequencies more accurately


"use strict";

/*
This code belongs to pubic domain (2026)
*/

let GlobalVariables = {
    signalProcessor: null,
    myAudioContext:null,
    isSoundTestRunning:false,
    WebMIDIOnDialogAlreadyDisplayed: false
}

function initializeUI() {
        document.addEventListener("keydown", (event) => {
        if (event.repeat) // avoid repeated keystrokes
            return;
        keyPressed(event.keyCode);
        // do something
      });
    document.addEventListener("keyup", (event) => {
        if (event.repeat)
            return;
        keyReleased(event.keyCode);
        // do something
      });
}


async function PlayContinuouslyClick() {
    if (GlobalVariables.isSoundTestRunning)
        return;

    // create the audio worklet and configure it via a message
    const audioContext = new AudioContext();
    await audioContext.audioWorklet.addModule("continuoussp.js");
    //
    let testSPNode = new AudioWorkletNode(
    audioContext,
    "continuoussp",
    );
    //
    testSPNode.port.onmessage = (e) => console.log("Main app: Received from sound procesor: "+e.data);
    testSPNode.connect(audioContext.destination);

    const minslider = document.getElementById('MinFreqSlider');
    const maxslider = document.getElementById('MaxFreqSlider');
    const WFSelect = document.getElementById('WaveformSelect');
    let packedValues={ MinFreq: minslider.value, MaxFreq: maxslider.value, WaveForm: WFSelect.value, audioTestStopRequested: false, audioCtxSampleRate: audioContext.sampleRate};

    let myAudioProcessorMessage =new PCAudioProcessorMessage(0, packedValues, null); // create config message
    testSPNode.port.postMessage(myAudioProcessorMessage); // send configuration message

    //send customwave values msg necesary to set custom wave values in the continuous audio processor
    const SB0 = document.getElementById('CustomB0Slider').value;
    const SB1 = document.getElementById('CustomB1Slider').value;
    const SB2 = document.getElementById('CustomB2Slider').value;
    const SB3 = document.getElementById('CustomB3Slider').value;
    const SB4 = document.getElementById('CustomB4Slider').value;
    const SB5 = document.getElementById('CustomB5Slider').value;
    const SB6 = document.getElementById('CustomB6Slider').value;
    const SB7 = document.getElementById('CustomB7Slider').value;
    const SB8 = document.getElementById('CustomB8Slider').value;
    const SB9 = document.getElementById('CustomB9Slider').value;
    let customWFPV={B0: SB0, B1: SB1, B2: SB2, B3: SB3, B4: SB4, B5: SB5, B6: SB6, B7: SB7, B8: SB8, B9: SB9};
    let myCAudioProcessorMessage =new PCAudioProcessorMessage(1, null, customWFPV); // create customwave msg
    testSPNode.port.postMessage(myCAudioProcessorMessage); // send customWave message

    //global variables
    GlobalVariables.signalProcessor=testSPNode;
    GlobalVariables.myAudioContext=audioContext; //global var
    GlobalVariables.isSoundTestRunning=true;
}

function StopPlayContinuouslyClick(){
    if (GlobalVariables.isSoundTestRunning==false)
        return;

    if ((GlobalVariables.myAudioContext!=null)&&(GlobalVariables.signalProcessor!=null)) {

        const minslider = document.getElementById('MinFreqSlider');
        const maxslider = document.getElementById('MaxFreqSlider');
        const WFSelect = document.getElementById('WaveformSelect');
        let packedValues={ MinFreq: minslider.value, MaxFreq: maxslider.value, WaveForm: WFSelect.value, audioTestStopRequested: true, audioCtxSampleRate: GlobalVariables.myAudioContext.sampleRate};
        let myAudioProcessorMessage =new PCAudioProcessorMessage(0, packedValues, null); // create a stop message
    
        GlobalVariables.signalProcessor.port.postMessage(myAudioProcessorMessage); //send the stop message
    
        //clean
        GlobalVariables.myAudioContext.close();
        GlobalVariables.signalProcessor=null;
        GlobalVariables.myAudioContext=null;
        GlobalVariables.isSoundTestRunning=false;    
        CheckWebMidiClick(); // we re-install midi sound processor
    }        
}

// constains the info sent via message to an audio signal processor
class PCAudioProcessorMessage {  
    msgType=null;

    configMsg=null;
    customWaveMsg=null;
    /*audioTestStopRequested, // configmsg=0
    audioCtxSampleRate, MinFreq, MaxFreq, WaveForm,*/
    /*
    B0, B1, B2, B3, B4, B5, B6, B7, B8, B9 //cumstowaveMsg=1
    */ 
    constructor(msgTypep, configMsgp, customWaveMsgp) { 
        this.msgType=msgTypep;
        this.configMsg=configMsgp;
        this.customWaveMsg=customWaveMsgp;
       }
}  


// constains the info sent via message to a MIDI audio signal processor
class MIDIAudioProcessorMessage {  
    audioStopRequested= false; // request audio signal processing to stop
    audioCtxSampleRate= -1;
    parsedValues=null;
    customWaveAmplitudeValues=null;

    constructor(messageTypep, keyp, timeShiftingRatiop, sampleratep, exitreqp, WaveFormp, cutFreqLowp, cutFreqHip, customWaveAmplitudeValuesp) { 

        this.audioCtxSampleRate=sampleratep;
        this.audioStopRequested=exitreqp;    
        this.customWaveAmplitudeValues=customWaveAmplitudeValuesp; // amplitude values for the custom wave

        this.parsedValues= {msgType: messageTypep, key: keyp, speedUp: timeShiftingRatiop, waveform: WaveFormp, cutFreqLow: cutFreqLowp, cutFreqHi: cutFreqHip};
    }  
}

function MinFreqSliderInput(){
    const minslider = document.getElementById('MinFreqSlider');
    const maxslider = document.getElementById('MaxFreqSlider');
    const WFSelect = document.getElementById('WaveformSelect');

    if (GlobalVariables.isSoundTestRunning) {
        let packedValues={ MinFreq: minslider.value, MaxFreq: maxslider.value, WaveForm: WFSelect.value, audioTestStopRequested: false, audioCtxSampleRate: GlobalVariables.myAudioContext.sampleRate};
        GlobalVariables.signalProcessor.port.postMessage(new PCAudioProcessorMessage(0 /*0=configMsg*/, packedValues, null));
    }
}

function MaxFreqSliderInput(){
    const minslider = document.getElementById('MinFreqSlider');
    const maxslider = document.getElementById('MaxFreqSlider');
    const WFSelect = document.getElementById('WaveformSelect');

    if (GlobalVariables.isSoundTestRunning) {
        let packedValues={ MinFreq: minslider.value, MaxFreq: maxslider.value, WaveForm: WFSelect.value, audioTestStopRequested: false, audioCtxSampleRate: GlobalVariables.myAudioContext.sampleRate};
        GlobalVariables.signalProcessor.port.postMessage(new PCAudioProcessorMessage(0 /*0=configMsg*/, packedValues, null));
    }
}

function WaveformSelectChange(){
    const WFSelect = document.getElementById('WaveformSelect');
    const minslider = document.getElementById('MinFreqSlider');
    const maxslider = document.getElementById('MaxFreqSlider');

    if ((WFSelect.value==5)||(WFSelect.value==6)) 
        document.getElementById("customWaveDiv").style.display = "initial";
    else
        document.getElementById("customWaveDiv").style.display = "none";

    if (GlobalVariables.isSoundTestRunning) {
        let packedValues={ MinFreq: minslider.value, MaxFreq: maxslider.value, WaveForm: WFSelect.value, audioTestStopRequested: false, audioCtxSampleRate: GlobalVariables.myAudioContext.sampleRate};
        GlobalVariables.signalProcessor.port.postMessage(new PCAudioProcessorMessage(0 /*0=configMsg*/, packedValues, null));
    }
}

function CustomSlidersInput(){

    if (GlobalVariables.isSoundTestRunning) {
        //send customwave values msg necesary to set custom wave values in the continuous audio processor
        const SB0 = document.getElementById('CustomB0Slider').value;
        const SB1 = document.getElementById('CustomB1Slider').value;
        const SB2 = document.getElementById('CustomB2Slider').value;
        const SB3 = document.getElementById('CustomB3Slider').value;
        const SB4 = document.getElementById('CustomB4Slider').value;
        const SB5 = document.getElementById('CustomB5Slider').value;
        const SB6 = document.getElementById('CustomB6Slider').value;
        const SB7 = document.getElementById('CustomB7Slider').value;
        const SB8 = document.getElementById('CustomB8Slider').value;
        const SB9 = document.getElementById('CustomB9Slider').value;
        let customWFPV={B0: SB0, B1: SB1, B2: SB2, B3: SB3, B4: SB4, B5: SB5, B6: SB6, B7: SB7, B8: SB8, B9: SB9};
        let myCAudioProcessorMessage =new PCAudioProcessorMessage(1, null, customWFPV); // create customwave msg
        GlobalVariables.signalProcessor.port.postMessage(myCAudioProcessorMessage);
    }
}

function getCustomWaveValues() {
    const SB0 = document.getElementById('CustomB0Slider').value;
    const SB1 = document.getElementById('CustomB1Slider').value;
    const SB2 = document.getElementById('CustomB2Slider').value;
    const SB3 = document.getElementById('CustomB3Slider').value;
    const SB4 = document.getElementById('CustomB4Slider').value;
    const SB5 = document.getElementById('CustomB5Slider').value;
    const SB6 = document.getElementById('CustomB6Slider').value;
    const SB7 = document.getElementById('CustomB7Slider').value;
    const SB8 = document.getElementById('CustomB8Slider').value;
    const SB9 = document.getElementById('CustomB9Slider').value;
    let customWFPV={B0: SB0, B1: SB1, B2: SB2, B3: SB3, B4: SB4, B5: SB5, B6: SB6, B7: SB7, B8: SB8, B9: SB9};
    return customWFPV;
}

function PlayOnceClick(){
    playSound();
}

function PlayMidiClick(){
        CheckWebMidiClick(); // install midi sound processor
}

function DownloadWAVClick(){
    DownloadWAV();
}

// we can have multiple  keypressed events for the same key (repetition)
/* This function triggers when a keyboard key is pressed, via computer keyboard or midi device
*/
async function keyPressed(keyCode) {
    //console.log("keyPressed :"+keyCode)

    if (GlobalVariables.isSoundTestRunning)
        return;

    if ((GlobalVariables.myAudioContext==null)||(GlobalVariables.signalProcessor==null))
        return;

    //
    let myTimeShiftingRatio=1;
    let mustIPlayThisKey=false;

    // stretch the time T to play the correct note
    switch (keyCode) {
        case 65: //A
            myTimeShiftingRatio=349/440;
            mustIPlayThisKey=true;
            break;
        case 83: //S
            myTimeShiftingRatio=369/440;
            mustIPlayThisKey=true;
            break;
        case 68: //D
            myTimeShiftingRatio=392/440;
            mustIPlayThisKey=true;
            break;
        case 70: //F
            myTimeShiftingRatio=415/440;
            mustIPlayThisKey=true;
            break;
        case 71: //G
            myTimeShiftingRatio=440/440;
            mustIPlayThisKey=true;
            break;
        case 72: //H
            myTimeShiftingRatio=466/440;
            mustIPlayThisKey=true;
            break;
        case 74: //J
            myTimeShiftingRatio=493/440;
            mustIPlayThisKey=true;
            break;
        case 75: //K
            myTimeShiftingRatio=525/440;
            mustIPlayThisKey=true;
            break;
        case 76: //L
            myTimeShiftingRatio=554/440;
            mustIPlayThisKey=true;
            break;
    }

    if (keyCode>1000){ // received from MIDI dev
        myTimeShiftingRatio=midiNoteToFrequency(keyCode-1000)/440; // convert the key received from midi device into frequency
        mustIPlayThisKey=true;
    }

    if (mustIPlayThisKey) {
        const WFVal = document.getElementById('WaveformSelect').value;
        const minFreq = document.getElementById('MinFreqSlider').value;
        const maxFreq = document.getElementById('MaxFreqSlider').value;

        let myAudioProcessorMessage =new MIDIAudioProcessorMessage("noteOn", keyCode, myTimeShiftingRatio, GlobalVariables.myAudioContext.sampleRate, false, WFVal, minFreq, maxFreq, getCustomWaveValues());
        GlobalVariables.signalProcessor.port.postMessage(myAudioProcessorMessage);
    }
}

async function keyReleased(keyCode) {
    //console.log("keyReleased :"+keyCode)    

    if (GlobalVariables.isSoundTestRunning)
        return;

    if ((GlobalVariables.myAudioContext==null)||(GlobalVariables.signalProcessor==null))
        return;

    //
    const WFVal = document.getElementById('WaveformSelect').value;
    const minFreq = document.getElementById('MinFreqSlider').value;
    const maxFreq = document.getElementById('MaxFreqSlider').value;
    let myAudioProcessorMessage =new MIDIAudioProcessorMessage("noteOff", keyCode, null, GlobalVariables.myAudioContext.sampleRate, false, WFVal, minFreq, maxFreq, getCustomWaveValues());
    GlobalVariables.signalProcessor.port.postMessage(myAudioProcessorMessage);
}

/*
Checks if webmidi is available and configures it, but first, installs the midi sound processor.
*/
async function CheckWebMidiClick() {

    if (GlobalVariables.isSoundTestRunning)
        return;

    if (GlobalVariables.myAudioContext!=null) {
        GlobalVariables.myAudioContext.close();
    }

    //console.log(""+window.signalProcessor.constructor.name);

    // create the audio worklet and configure it via a message
    const audioContext = new AudioContext();
    await audioContext.audioWorklet.addModule("midisp.js");
        //
    let midiSPNode = new AudioWorkletNode(
        audioContext,
        "midisp",
    );
    //
    midiSPNode.port.onmessage = (e) => console.log("Main app: Received from sound procesor: "+e.data);
    midiSPNode.connect(audioContext.destination);
    
    //global variables
    GlobalVariables.signalProcessor=midiSPNode;
    GlobalVariables.myAudioContext=audioContext; //global var

    // send configuration message
    //GlobalVariables.signalProcessor.port.postMessage( {messageType:"config", audioTestStopRequested:false, audioCtxSampleRate: audioContext.sampleRate});
    let myAudioProcessorMessage =new MIDIAudioProcessorMessage(null, null, null, GlobalVariables.myAudioContext.sampleRate, false, null, null);
    GlobalVariables.signalProcessor.port.postMessage(myAudioProcessorMessage);


    await navigator.requestMIDIAccess()
    .then(
      (midi) => midiReady(midi),
      (err) => console.log('MIDI: Something went wrong', err));

    if (!GlobalVariables.WebMIDIOnDialogAlreadyDisplayed) {
        //document.getElementById("MIDIDialog").show(); //show dialog informing that you can use midi
        alert("WebMIDI active.");
        /* can't get this to work: 
        const dialog = document.querySelector('#WebMIDIDialog');
        dialog.open=true;*/
        //
        GlobalVariables.WebMIDIOnDialogAlreadyDisplayed=true;
    }
}

function midiReady(midi) {
    // Also react to device changes.
    midi.addEventListener('statechange', (event) => MIDIinitDevices(event.target));
    MIDIinitDevices(midi); // see the next section!
  }

  function MIDIinitDevices(midi) {
    // Reset.
    let midiIn = [];
    let midiOut = [];
    
    // MIDI devices that send you data.
    const inputs = midi.inputs.values();
    for (let input = inputs.next(); input && !input.done; input = inputs.next()) {
      midiIn.push(input.value);
    }
    
    // MIDI devices that you send data to.
    const outputs = midi.outputs.values();
    for (let output = outputs.next(); output && !output.done; output = outputs.next()) {
      midiOut.push(output.value);
    }
    
    //displayDevices();
    MIDIstartListening(midiIn);
  }
  
  
  // Start listening to MIDI messages.
  function MIDIstartListening(midiIn) {
    for (const input of midiIn) {
      input.addEventListener('midimessage', midiMessageReceived);
    }
  }

  function midiMessageReceived(event) {
    // MIDI commands we care about. See
    // http://webaudio.github.io/web-midi-api/#a-simple-monophonic-sine-wave-midi-synthesizer.
    const NOTE_ON = 9;
    const NOTE_OFF = 8;
  
    const cmd = event.data[0] >> 4;
    const pitch = event.data[1];
    const velocity = (event.data.length > 2) ? event.data[2] : 1;
    
    // You can use the timestamp to figure out the duration of each note.
    //const timestamp = Date.now();
    
    // Note that not all MIDI controllers send a separate NOTE_OFF command for every NOTE_ON.
    if (cmd === NOTE_OFF || (cmd === NOTE_ON && velocity === 0)) {
      //console.log(`from ${event.srcElement.name} note off: pitch:${pitch}, velocity: ${velocity}`);
      /////console.log ("Noteoff: NoteId="+pitch);
      keyReleased(1000+pitch);
    
/*      // Complete the note!
      const note = notesOn.get(pitch);
      if (note) {
        console.log(`🎵 pitch:${pitch}, duration:${timestamp - note} ms.`);
        //notesOn.delete(pitch);
      }*/

    } else if (cmd === NOTE_ON) {
      //console.log(`from ${event.srcElement.name} note on: pitch:${pitch}, velocity: {velocity}`);
      ///////////////console.log ("NoteOn: NoteID= "+pitch+"freq="+midiNoteToFrequency(event.data[1]));
      keyPressed(1000+pitch);
      
      // One note can only be on at once.
      //notesOn.set(pitch, timestamp);
    }
  }

function midiNoteToFrequency (note) {
    return Math.pow(2, ((note - 69) / 12)) * 440;
}

// called when play sound button is pressed
function playSound() {
    const A = document.getElementById('AttackSlider').value;
    const D = document.getElementById('DecaySlider').value;
    const S = document.getElementById('SustainSlider').value;
    const R = document.getElementById('ReleaseSlider').value;

    let totalSampleTime=A+D+S+R;
    if (totalSampleTime<=0) 
        return;

    const audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    const myArrayBuffer = audioCtx.createBuffer(
    2,
    audioCtx.sampleRate*totalSampleTime,
    audioCtx.sampleRate
    );


    const minslider = document.getElementById('MinFreqSlider').value;
    const maxslider = document.getElementById('MaxFreqSlider').value;
    let loFreq=(audioCtx.sampleRate/2)*minslider/100;
    let hiFreq=(audioCtx.sampleRate/2)*maxslider/100;
    let fftSize=4096;

    // Fill the buffer with sound;
    // just values between -1.0 and 1.0
    for (let channel = 0; channel < myArrayBuffer.numberOfChannels; channel++) {
        // This gives us the actual array that contains the data
        const nowBuffering = myArrayBuffer.getChannelData(channel);
        for (let i = 0; i < myArrayBuffer.length; i++) {
            let t=i/audioCtx.sampleRate;
            nowBuffering[i]=getSelectedWaveAmplitude(t)*getWaveScaleFor(t); // gets the amplitude [0..1] for the given time t
            //nowBuffering[i]*=getWaveScaleFor(formulaValues, t); // multiplies it for a scale to give the wave the shape according to attack, sustain and release times
        }
        //
        let processedSample=processSample50WH(nowBuffering, loFreq, hiFreq, fftSize, audioCtx.sampleRate);
        //
        for (let i = 0; i < myArrayBuffer.length; i++) {
            let t=i/audioCtx.sampleRate;
            nowBuffering[i]=processedSample[i];
        }
    }

    const source = audioCtx.createBufferSource();
    source.buffer = myArrayBuffer;
    source.connect(audioCtx.destination);
    source.start();
}

function DownloadWAV() {
    const A = document.getElementById('AttackSlider').value;
    const D = document.getElementById('DecaySlider').value;
    const S = document.getElementById('SustainSlider').value;
    const R = document.getElementById('ReleaseSlider').value;

    let totalSampleTime=A+D+S+R;
    if (totalSampleTime<=0) 
        return;

    const minslider = document.getElementById('MinFreqSlider').value;
    const maxslider = document.getElementById('MaxFreqSlider').value;
    let loFreq=(44100/2)*minslider/100;
    let hiFreq=(44100/2)*maxslider/100;
    let fftSize=4096;

    // create a 16 bit/mono 44100hz WAV
    let wav = new wavefile.WaveFile();
    let myInt16Array = new Int16Array(44100*totalSampleTime);

    // Fill the buffer with sound;
    // just values between -1.0 and 1.0
    let floatBuffer=new Float64Array(myInt16Array.length); // the amount of overlapping window signal
    for (let i = 0; i < floatBuffer.length; i++) {
            let t=i/44100;
            floatBuffer[i]=getSelectedWaveAmplitude(t)*getWaveScaleFor(t); // gets the amplitude [0..1] for the given time t
    }
    let processedSample=processSample50WH(floatBuffer, loFreq, hiFreq, fftSize, 44100);

    for (let i=0; i<myInt16Array.length; i++) {
        let smpl=processedSample[i];
        smpl=Math.floor(smpl*32766); // convert it to 16 bit signed integers
        myInt16Array[i]=smpl;
    }
        // Create a mono wave file, 44.1 kHz, 16-bit
    wav.fromScratch(1, 44100, '16', myInt16Array);
    //
    var blob = new Blob([wav.toBuffer()], {type: "audio/wav"});
    var link = document.createElement('a');
    link.href = window.URL.createObjectURL(blob);
    var fileName = "sound.wav";
    link.download = fileName;
    link.click();
}

// applies the wave shape functions (volume levels) returns [0..1]
function getWaveScaleFor (t) {

    const A = document.getElementById('AttackSlider').value;
    const D = document.getElementById('DecaySlider').value;
    const S = document.getElementById('SustainSlider').value;
    const R = document.getElementById('ReleaseSlider').value;
    const SV = document.getElementById('SustainVolumeSlider').value;

    if( (A>0)&& ((t>=0)&&(t<=A)) ) {
        return (1/A)*t;
    }
    if( (D>0)&& ((t>=A)&&(t<=(A+D))) ) {
        return ( 1- (((1-SV)/D)*(t-A)) );
    }
    if( (S>0)&& ((t>=(A+D))&&(t<=(A+D+S))) ) {
        return SV;
    }
    if( (R>0)&& ((t>=(A+D+S))&&(t<=(A+D+S+R))) ) {
        return ( SV-((SV/R)*(t-A-D-S)) );
    }
    return 0;
}


function getSelectedWaveAmplitude(t){
    const WFSelect = document.getElementById('WaveformSelect');
    if (WFSelect.value==0)
        return getSquareWaveAmplitudeFor(t);
    if (WFSelect.value==1)
        return getTriangleWaveAmplitudeFor(t);
    if (WFSelect.value==2)
        return getSawtoothWaveAmplitudeFor(t);
    if (WFSelect.value==3)
        return getExponentialWaveAmplitudeFor(t);
    if (WFSelect.value==4)
        return getTangWaveAmplitudeFor(t);
    if (WFSelect.value==5)
        return getCustomSquareWaveAmplitudeFor(t);
    if (WFSelect.value==6)
        return getCustomTriangularWaveAmplitudeFor(t);
    if (WFSelect.value==7)
        return getNoiseAmplitudeFor(t);
    //console.log(WFSelect.value);
}

function getNoiseAmplitudeFor(t){
    return ((Math.random()*2)-1);
}

  //generate a square wave
function getSquareWaveAmplitudeFor (t) {
    let freq=440;
    let v=Math.sin( (2*Math.PI*freq*t) );
    let squarewave=1;
    if (v<0)
      squarewave=-1;
    return squarewave;
  }

  //generate a triangle wave
function getTriangleWaveAmplitudeFor (t) {
    let freq=440;
    let A=1; // amplitude
    let P=1/freq; // period
    let Tx=((4*A/P)*Math.abs( ((t-(P/4)) % P)- (P/2) )) - A;
    return Tx;
  }

  function getHannWaveAmplitudeFor(t) {
    let freq=440;
    return Hann(((freq*t)%1), 1);
}

function getExponentialWaveAmplitudeFor(t) {
    let freq=440;
    let n=(t*freq)%1;
    let N=1;
    let decay=8.69/60;
    let tau=(N/2)*decay;
    let expo=Math.pow( Math.E, -1*Math.abs(n-(N/2))*(1/tau) );
    return expo;
}

function getSawtoothWaveAmplitudeFor(t) {
    let freq=440;
    let period=1/freq;
    let sawt=2*( (t/period)- Math.floor(0.5+(t/period)) );
    return sawt;
}

  //generate a sine wave
function getSineWaveAmplitudeFor (t) {
    let freq=440;
    let v=Math.sin( (2*Math.PI*freq*t) );
    return v;
  }

function getTangWaveAmplitudeFor(t) {
    let freq=440;
    return ( (Math.tan(2*Math.PI*freq*t)%1) );
}

function getCustomSquareWaveAmplitudeFor(t) {
    let freq=440;
    let newT=((freq*t)%1);
    const BA0SliderVal = document.getElementById('CustomB0Slider').value;
    const BA1SliderVal = document.getElementById('CustomB1Slider').value;
    const BA2SliderVal = document.getElementById('CustomB2Slider').value;
    const BA3SliderVal = document.getElementById('CustomB3Slider').value;
    const BA4SliderVal = document.getElementById('CustomB4Slider').value;
    const BA5SliderVal = document.getElementById('CustomB5Slider').value;
    const BA6SliderVal = document.getElementById('CustomB6Slider').value;
    const BA7SliderVal = document.getElementById('CustomB7Slider').value;
    const BA8SliderVal = document.getElementById('CustomB8Slider').value;
    const BA9SliderVal = document.getElementById('CustomB9Slider').value;
    if (newT<0.1)
        return BA0SliderVal;
    if ((newT>=0.1)&&(newT<0.2))
        return BA1SliderVal;
    if ((newT>=0.2)&&(newT<0.3))
        return BA2SliderVal;
    if ((newT>=0.3)&&(newT<0.4))
        return BA3SliderVal;
    if ((newT>=0.4)&&(newT<0.5))
        return BA4SliderVal;
    if ((newT>=0.5)&&(newT<0.6))
        return BA5SliderVal;
    if ((newT>=0.6)&&(newT<0.7))
        return BA6SliderVal;
    if ((newT>=0.7)&&(newT<0.8))
        return BA7SliderVal;
    if ((newT>=0.8)&&(newT<0.9))
        return BA8SliderVal;
    if (newT>=0.9)
        return BA9SliderVal;
}

function getCustomTriangularWaveAmplitudeFor(t) {
    let freq=440;
    let newT=((freq*t)%1);
    const BA0SliderVal = document.getElementById('CustomB0Slider').value;
    const BA1SliderVal = document.getElementById('CustomB1Slider').value;
    const BA2SliderVal = document.getElementById('CustomB2Slider').value;
    const BA3SliderVal = document.getElementById('CustomB3Slider').value;
    const BA4SliderVal = document.getElementById('CustomB4Slider').value;
    const BA5SliderVal = document.getElementById('CustomB5Slider').value;
    const BA6SliderVal = document.getElementById('CustomB6Slider').value;
    const BA7SliderVal = document.getElementById('CustomB7Slider').value;
    const BA8SliderVal = document.getElementById('CustomB8Slider').value;
    const BA9SliderVal = document.getElementById('CustomB9Slider').value;
    if (newT<0.1) {
        let weight=(newT/0.1);
        let result=(weight*BA0SliderVal);
        return result;
    }
    if ((newT>=0.1)&&(newT<0.2)) {
        let weight=((newT-0.1)/0.1);
        let result=((weight*BA1SliderVal)+((1-weight)*BA0SliderVal));
        return result;
    }
    if ((newT>=0.2)&&(newT<0.3)) {
        let weight=((newT-0.2)/0.1);
        let result=((weight*BA2SliderVal)+((1-weight)*BA1SliderVal));
        return result;
    }
    if ((newT>=0.3)&&(newT<0.4)) {
        let weight=((newT-0.3)/0.1);
        let result=((weight*BA3SliderVal)+((1-weight)*BA2SliderVal));
        return result;
    }
    if ((newT>=0.4)&&(newT<0.5)) {
        let weight=((newT-0.4)/0.1);
        let result=((weight*BA4SliderVal)+((1-weight)*BA3SliderVal));
        return result;
    }
    if ((newT>=0.5)&&(newT<0.6)) {
        let weight=((newT-0.5)/0.1);
        let result=((weight*BA5SliderVal)+((1-weight)*BA4SliderVal));
        return result;
    }
    if ((newT>=0.6)&&(newT<0.7)) {
        let weight=((newT-0.6)/0.1);
        let result=((weight*BA6SliderVal)+((1-weight)*BA5SliderVal));
        return result;
    }
    if ((newT>=0.7)&&(newT<0.8)) {
        let weight=((newT-0.7)/0.1);
        let result=((weight*BA7SliderVal)+((1-weight)*BA6SliderVal));
        return result;
    }
    if ((newT>=0.8)&&(newT<0.9)) {
        let weight=((newT-0.8)/0.1);
        let result=((weight*BA8SliderVal)+((1-weight)*BA7SliderVal));
        return result;
    }
    if (newT>=0.9) {
        let weight=((newT-0.9)/0.1);
        let result=((weight*BA9SliderVal)+((1-weight)*BA8SliderVal));
        return result;
    }
}


//Windowing function (n=sample index, N=numSamples)
function Hann(n, N) {
    return (0.5-( 0.5*Math.cos((2*Math.PI*n)/N) ));
}

// process sample with 50% hanning window overlap
function processSample50WH(sample, loFreq, hiFreq, fftSize, sampleRate) {
    let bufferFFT=new Float64Array(fftSize); // 
    let pastBuffer=new Float64Array(fftSize/2); // the amount of overlapping window signal
    let result=new Float64Array(sample.length);
    let pos=0; // initial position of window
    bufferFFT.fill(0);
    pastBuffer.fill(0);
    result.fill(0);

    let bandPassFreq1=loFreq;
    let bandPassFreq2=hiFreq;
    if (bandPassFreq1>bandPassFreq2) {
        let temp=bandPassFreq1;
        bandPassFreq1=bandPassFreq2;
        bandPassFreq2=temp;
    }

    while (pos < sample.length) {

        // copy the block to the fft buffer
        for (let i=0; i<fftSize; i++)
            bufferFFT[i]=getSample(sample, pos+i)*Hann(i, fftSize); 

        //perform the FFT
        let phasors = fft(bufferFFT);
        // perform the bandpass filter
        //
        // first we clear the upper part of the FFT
        for (let i=(phasors.real.length/2)+1; i<phasors.real.length; i++) {
            phasors.real[i]=0;
            phasors.imag[i]=0;
        }
        // we cut all the frequencies except between bandPassFreq1 and bandPassFreq2
        // The frequency of the kth bin is given by, k × (sampling_rate / N)
        for (let i=0; i<=(phasors.real.length/2); i++) {
            let thisBinFreq=i*sampleRate/fftSize;
            if ((thisBinFreq<bandPassFreq1) || (thisBinFreq>bandPassFreq2)) {
                phasors.real[i]=0;
                phasors.imag[i]=0;
            }
        }
        // after that, we need to double the remaining coeficients in the
        // left half to compensate for the loss of energy
        for (let i=0; i<=(phasors.real.length/2); i++) {
            phasors.real[i]*=2;
            phasors.imag[i]*=2;
        }
        //
        // reconstruct the signal
        let reconstructedSignal = ifft(phasors);
        
        //copy the first half of reconstructedSignal to result
        // after having averaged with the first half of pastBuffer
        for (let i=0; i<(fftSize/2); i++) {
            let val=(reconstructedSignal.real[i]+pastBuffer[i])/2;
            setSample(result, pos+i, val);
        }

        // copy the last half of the reconstructed signal to the pastBuffer
        let ri=0;
        for (let i=(fftSize/2); i<fftSize; i++) {
            pastBuffer[ri]=reconstructedSignal.real[i]; // ToDo: missing hanning weighting
            ri++;
        }

        pos += (fftSize/2);
    }//while

    return result;
}

// helper functions. They check for array boundaries before trying to access array buffers
function getSample(buffervar, pos){
    if ((pos >=0) && (pos < buffervar.length))
        return buffervar[pos];
    else
        return 0;
}
function setSample(buffervar, pos, val){
    if ((pos >=0) && (pos < buffervar.length))
        buffervar[pos]=val;
}
