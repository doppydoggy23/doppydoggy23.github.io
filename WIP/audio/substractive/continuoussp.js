'use strict';

// Audio worklet code
class continuoussp extends AudioWorkletProcessor {

    audioTestStopRequested=null;
    audioCtxSampleRate=-1;

    samplesProcessed=0;

    MinFreq=100;
    MaxFreq=1000;
    WaveForm=0;
    CustomWF=new Array(10);

    // audio buffer vars
    bufferLength=4096;
    bufferStart=0;
    bufferNumOfSamples=0;
    bufferFFT=new Float64Array(this.bufferLength); // signal to be processed
    bufferFFTOldHalf=new Float64Array(this.bufferLength/2); // signal to be processed
    bufferFFTFutureWindow=new Float64Array(this.bufferLength); // signal to be processed
    // audio buffer vars

    // fills the audio buffer
    fillBuffer() {
      // fill the current fft buffer
      for (let i=0; i<this.bufferLength; i++) {
        let t=this.samplesProcessed/this.audioCtxSampleRate;
        this.samplesProcessed++;
        this.bufferFFT[i]=this.getSelectedWaveAmplitude(t); //*Hann(i, this.bufferLength);
      }
      this.bufferStart=0;
      this.bufferNumOfSamples=this.bufferLength;
      
      //fill the "future" fft buffer with a 50% overlap window
      let bftwi=0;
      for (let i=(this.bufferLength/2); i<this.bufferLength; i++) {
        this.bufferFFTFutureWindow[bftwi]=this.bufferFFT[i];
        bftwi++;
      }
      let bfwisp=0;
      for (let i=this.bufferLength/2; i<this.bufferLength; i++) {
        let t=(this.samplesProcessed+bfwisp)/this.audioCtxSampleRate;
        this.bufferFFTFutureWindow[i]=this.getSelectedWaveAmplitude(t);
        bfwisp++;
      }
      for (let i=0; i<this.bufferLength; i++) {
        this.bufferFFTFutureWindow[i]*=Hann(i, this.bufferLength); // apply hanning to the second window
        this.bufferFFT[i]*=Hann(i, this.bufferLength); // apply hanning to the first window
      }
      // end of fill the "future" fft buffer with a 50% overlap window
      //
      // perform the first FFT for the band-pass on the first window with 50% overlap
      let bandPassFreq1=0;
      let bandPassFreq2=24000;
      if (this.MinFreq<=this.MaxFreq) {
        bandPassFreq1=this.MinFreq;
        bandPassFreq2=this.MaxFreq; 
      }
      else {
        bandPassFreq2=this.MinFreq;
        bandPassFreq1=this.MaxFreq; 
      }
      bandPassFreq1=bandPassFreq1*(this.audioCtxSampleRate*0.5)/100; 
      bandPassFreq2=bandPassFreq2*(this.audioCtxSampleRate*0.5)/100; 
      //
      let phasors = fft(this.bufferFFT);
      // first we clear the upper part of the FFT
      for (let i=(phasors.real.length/2)+1; i<phasors.real.length; i++) {
          phasors.real[i]=0;
          phasors.imag[i]=0;
      }
      // we cut all the frequencies except between bandPassFreq1 and bandPassFreq2
      // The frequency of the kth bin is given by, k × (sampling_rate / N)
      for (let i=0; i<=(phasors.real.length/2); i++) {
        let thisBinFreq=i*this.audioCtxSampleRate/this.bufferLength;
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
      let reconstructedSignal = ifft(phasors);
      for (let i=0; i<this.bufferLength; i++)
        this.bufferFFT[i]=reconstructedSignal.real[i];
      // first FFT

      // apply the average to the first half of the reconstructed signal buffer
      for (let i=0; i<this.bufferLength/2; i++)
        this.bufferFFT[i]=((this.bufferFFT[i]+this.bufferFFTOldHalf[i])/2);
      //

      //
      // perform the second FFT for the band-pass on the second window with 50% overlap
      phasors = fft(this.bufferFFTFutureWindow);
      // first we clear the upper part of the FFT
      for (let i=(phasors.real.length/2)+1; i<phasors.real.length; i++) {
          phasors.real[i]=0;
          phasors.imag[i]=0;
      }
      // we cut all the frequencies except between bandPassFreq1 and bandPassFreq2
      // The frequency of the kth bin is given by, k × (sampling_rate / N)
      for (let i=0; i<=(phasors.real.length/2); i++) {
        let thisBinFreq=i*this.audioCtxSampleRate/this.bufferLength;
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
      reconstructedSignal = ifft(phasors);
      for (let i=0; i<this.bufferLength; i++)
        this.bufferFFTFutureWindow[i]=reconstructedSignal.real[i];
      // second FFT

      // average the second half of the first ifft with this new second ifft first half
      for (let i=0; i<this.bufferLength/2; i++)
        this.bufferFFT[i+(this.bufferLength/2)]=((this.bufferFFT[i+(this.bufferLength/2)]+this.bufferFFTFutureWindow[i])/2);
      //

      // now copy the later half of the ifft of the second window to the "past" buffer for use on the next iteration
      for (let i=0; i<this.bufferLength/2; i++)
        this.bufferFFTOldHalf[i]=this.bufferFFTFutureWindow[i+(this.bufferLength/2)];

    }
    

    // gets one sample from buffer
    getOneSample() {
      if (this.bufferNumOfSamples<=0)
        this.fillBuffer()
      let res=this.bufferFFT[this.bufferStart];
      this.bufferStart++;
      this.bufferNumOfSamples--;
      return res;
    }

    // get the amplitude at time t for the selected waveform
    getSelectedWaveAmplitude(t){
      if (this.WaveForm==0)
        return this.getSquareWaveAmplitudeFor(t);
      if (this.WaveForm==1)
        return this.getTriangleWaveAmplitudeFor(t);
      if (this.WaveForm==2)
        return this.getSawtoothWaveAmplitudeFor(t);
      if (this.WaveForm==3)
        return this.getExponentialWaveAmplitudeFor(t);
      if (this.WaveForm==4)
        return this.getTangWaveAmplitudeFor(t);
      if (this.WaveForm==5)
        return this.getCustomSquareWaveAmplitudeFor(t);
      if (this.WaveForm==6)
        return this.getCustomTriangularWaveAmplitudeFor(t);
      if (this.WaveForm==7)
        return this.getNoiseAmplitudeFor(t);
    }

  getNoiseAmplitudeFor(t){
    return ((Math.random()*2)-1);
  }

  //generate a square wave
   getSquareWaveAmplitudeFor (t) {
    let freq=440;
    let v=Math.sin( (2*Math.PI*freq*t) );
    let squarewave=1;
    if (v<0)
      squarewave=-1;
    return squarewave;
  }

  //generate a triangle wave
  getTriangleWaveAmplitudeFor (t) {
    let freq=440;
    let A=1; // amplitude
    let P=1/freq; // period
    let Tx=((4*A/P)*Math.abs( ((t-(P/4)) % P)- (P/2) )) - A;
    return Tx;
  }

   getHannWaveAmplitudeFor(t) {
    let freq=440;
    return Hann(((freq*t)%1), 1);
  }

  getExponentialWaveAmplitudeFor(t) {
    let freq=440;
    let n=(t*freq)%1;
    let N=1;
    let decay=8.69/60;
    let tau=(N/2)*decay;
    let expo=Math.pow( Math.E, -1*Math.abs(n-(N/2))*(1/tau) );
    return expo;
  }

  getSawtoothWaveAmplitudeFor(t) {
    let freq=440;
    //let T=freq*t;
    let period=1/freq;
    let sawt=2*( (t/period)- Math.floor(0.5+(t/period)) );
    return sawt;
  }

  //generate a sine wave
  getSineWaveAmplitudeFor (t) {
    let freq=440;
    let v=Math.sin( (2*Math.PI*freq*t) );
    return v;
  }

  getTangWaveAmplitudeFor(t) {
    let freq=440;
    return ( (Math.tan(2*Math.PI*freq*t)%1) );
  }


 getCustomSquareWaveAmplitudeFor(t) {
    let freq=440;
    let newT=((freq*t)%1);
    const BA0SliderVal = this.CustomWF[0];
    const BA1SliderVal = this.CustomWF[1];
    const BA2SliderVal = this.CustomWF[2];
    const BA3SliderVal = this.CustomWF[3];
    const BA4SliderVal = this.CustomWF[4];
    const BA5SliderVal = this.CustomWF[5];
    const BA6SliderVal = this.CustomWF[6];
    const BA7SliderVal = this.CustomWF[7];
    const BA8SliderVal = this.CustomWF[8];
    const BA9SliderVal = this.CustomWF[9];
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

 getCustomTriangularWaveAmplitudeFor(t) {
    let freq=440;
    let newT=((freq*t)%1);
    const BA0SliderVal = this.CustomWF[0];
    const BA1SliderVal = this.CustomWF[1];
    const BA2SliderVal = this.CustomWF[2];
    const BA3SliderVal = this.CustomWF[3];
    const BA4SliderVal = this.CustomWF[4];
    const BA5SliderVal = this.CustomWF[5];
    const BA6SliderVal = this.CustomWF[6];
    const BA7SliderVal = this.CustomWF[7];
    const BA8SliderVal = this.CustomWF[8];
    const BA9SliderVal = this.CustomWF[9];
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

    // we need to define an onmessage function to received the audio data from audio.js
    constructor(...args) {
        super(...args);
        this.port.onmessage = (e) => {

          //send deserialized data to variables

          if (e.data.msgType==0) { // configmsg
            this.audioTestStopRequested=e.data.configMsg.audioTestStopRequested;
            this.audioCtxSampleRate=e.data.configMsg.audioCtxSampleRate;
            this.MaxFreq=e.data.configMsg.MaxFreq;
            this.MinFreq=e.data.configMsg.MinFreq;
            this.WaveForm=e.data.configMsg.WaveForm;
          }

          if (e.data.msgType==1) { // cumstowaveMsg
            this.CustomWF[0]=e.data.customWaveMsg.B0;
            this.CustomWF[1]=e.data.customWaveMsg.B1;
            this.CustomWF[2]=e.data.customWaveMsg.B2;
            this.CustomWF[3]=e.data.customWaveMsg.B3;
            this.CustomWF[4]=e.data.customWaveMsg.B4;
            this.CustomWF[5]=e.data.customWaveMsg.B5;
            this.CustomWF[6]=e.data.customWaveMsg.B6;
            this.CustomWF[7]=e.data.customWaveMsg.B7;
            this.CustomWF[8]=e.data.customWaveMsg.B8;
            this.CustomWF[9]=e.data.customWaveMsg.B9;
          }

          //
        };
      }

      // function that processes the audio
    process(inputs, outputs, parameters) {

      if (this.audioTestStopRequested==null) { // it hasn't been configured yet
        return true;
      }

      // process the current audio values chunk
      const output = outputs[0];
      output.forEach((channel) => {
          for (let i = 0; i < channel.length; i++) {

            //let t=((i+this.samplesProcessed)/this.audioCtxSampleRate);    // this is why we need the count of samples processed, to get time t
            channel[i] = this.getOneSample(); //this.getAmplitudeFor(t); // simply write the amplitude values to output buffer
          }
      });

      if (this.audioTestStopRequested==true) {
            console.log("AudioWorkletProcessor: exit requested");
            return false;
      }

      //console.log("outputs.length="+outputs[0][0].length) //128 in mozilla and chrome
      return true;
    }
  }

////// FFT FUNCTIONS

// memoization of the reversal of different lengths.
var memoizedReversal = {};
var memoizedZeroBuffers = {}

let constructComplexArray = function(signal){
  var complexSignal = {};

  complexSignal.real = (signal.real === undefined) ? signal.slice() : signal.real.slice();

  var bufferSize = complexSignal.real.length;

  if(memoizedZeroBuffers[bufferSize] === undefined){
    memoizedZeroBuffers[bufferSize] = Array.apply(null, Array(bufferSize)).map(Number.prototype.valueOf, 0);
  }

  complexSignal.imag = memoizedZeroBuffers[bufferSize].slice();

  return complexSignal;
}

let bitReverseArray = function(N){
  if(memoizedReversal[N] === undefined){
    let maxBinaryLength = (N - 1).toString(2).length; //get the binary length of the largest index.
    let templateBinary = '0'.repeat(maxBinaryLength); //create a template binary of that length.
    let reversed = {};
    for(let n = 0; n < N; n++){
      let currBinary = n.toString(2); //get binary value of current index.

      //prepend zeros from template to current binary. This makes binary values of all indices have the same length.
      currBinary = templateBinary.substr(currBinary.length) + currBinary;

      currBinary = [...currBinary].reverse().join(''); //reverse
      reversed[n] = parseInt(currBinary, 2); //convert to decimal
    }
    memoizedReversal[N] = reversed; //save
  }
  return memoizedReversal[N];
}

// complex multiplication
let multiply = function(a, b){
  return {
          'real': a.real * b.real - a.imag * b.imag,
          'imag': a.real * b.imag + a.imag * b.real
        };
}

// complex addition
let add = function(a, b){
  return {
          'real': a.real + b.real,
          'imag': a.imag + b.imag
        };
}

// complex subtraction
let subtract = function(a, b){
  return {
            'real': a.real - b.real,
            'imag': a.imag - b.imag
        };
}

// euler's identity e^x = cos(x) + sin(x)
let euler = function(kn, N){
  let x = -2 * Math.PI * kn / N;
  return {'real': Math.cos(x), 'imag': Math.sin(x)};
}

// complex conjugate
let conj = function(a){
  a.imag *= -1;
  return a;
}
////////7


// real to complex fft
let fft = function(signal){

  let complexSignal = {};

  if(signal.real === undefined || signal.imag === undefined){
    complexSignal = constructComplexArray(signal);
  }
  else {
    complexSignal.real = signal.real.slice();
    complexSignal.imag = signal.imag.slice();
  }

  const N = complexSignal.real.length;
  const logN = Math.log2(N);

  if(Math.round(logN) != logN) throw new Error('Input size must be a power of 2.');

  if(complexSignal.real.length != complexSignal.imag.length){
    throw new Error('Real and imaginary components must have the same length.');
  }

  const bitReversedIndices = bitReverseArray(N);

  // sort array
  let ordered = {
    'real': [],
    'imag': []
  };

  for(let i = 0; i < N; i++){
    ordered.real[bitReversedIndices[i]] = complexSignal.real[i];
    ordered.imag[bitReversedIndices[i]] = complexSignal.imag[i];
  }

  for(let i = 0; i < N; i++){
    complexSignal.real[i] = ordered.real[i];
    complexSignal.imag[i] = ordered.imag[i];
  }
  // iterate over the number of stages
  for(let n = 1; n <= logN; n++){
    let currN = Math.pow(2, n);

    // find twiddle factors
    for(let k = 0; k < currN / 2; k++){
      let twiddle = euler(k, currN);

      // on each block of FT, implement the butterfly diagram
      for(let m = 0; m < N / currN; m++){
        let currEvenIndex = (currN * m) + k;
        let currOddIndex = (currN * m) + k + (currN / 2);

        let currEvenIndexSample = {
                          'real': complexSignal.real[currEvenIndex],
                          'imag': complexSignal.imag[currEvenIndex]
                        }
        let currOddIndexSample = {
                          'real': complexSignal.real[currOddIndex],
                          'imag': complexSignal.imag[currOddIndex]
                        }

        let odd = multiply(twiddle, currOddIndexSample);

        let subtractionResult = subtract(currEvenIndexSample, odd);
        complexSignal.real[currOddIndex] = subtractionResult.real;
        complexSignal.imag[currOddIndex] = subtractionResult.imag;

        let additionResult = add(odd, currEvenIndexSample);
        complexSignal.real[currEvenIndex] = additionResult.real;
        complexSignal.imag[currEvenIndex] = additionResult.imag;
      }
    }
  }

  return complexSignal;
}

// complex to real ifft
let ifft = function(signal){

  if(signal.real === undefined || signal.imag === undefined){
    throw new Error("IFFT only accepts a complex input.")
  }

  const N = signal.real.length;

  var complexSignal = {
    'real': [],
    'imag': []
  };

  //take complex conjugate in order to be able to use the regular FFT for IFFT
  for(let i = 0; i < N; i++){
    let currentSample = {
      'real': signal.real[i],
      'imag': signal.imag[i]
    };

    let conjugateSample = conj(currentSample);
    complexSignal.real[i] = conjugateSample.real;
    complexSignal.imag[i] = conjugateSample.imag;
  }

  //compute
  let X = fft(complexSignal);

  //normalize
  complexSignal.real = X.real.map((val) => {
    return val / N;
  });

  complexSignal.imag = X.imag.map((val) => {
    return val / N;
  });

  return complexSignal;
}

function Hann(n, N) {
  return (0.5-( 0.5*Math.cos((2*Math.PI*n)/N) ));
}
  
  registerProcessor("continuoussp", continuoussp);
  