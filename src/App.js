import React, { useState, useRef, useEffect, useCallback } from 'react';
import Webcam from 'react-webcam';
import { Camera, Download, Printer, RefreshCcw, Zap, ChevronRight, Image as ImageIcon, Check, Share2 } from 'lucide-react';
import { Button } from './components/ui/button';
import { toast, Toaster } from 'sonner';

// --- Constants & Config ---
const COUNTDOWN_TIME = 3;
const PHOTOS_PER_SESSION = 3;
const FLASH_DURATION = 150;

// --- Frame Definitions ---
// In a real app, overlays would be PNGs. Here we simulate with CSS/SVG.
const FRAMES = [
  {
    id: 'classic-white',
    name: 'Classic White',
    class: 'bg-white p-4 gap-4',
    stripColor: 'bg-white',
    textColor: 'text-black',
    overlay: null
  },
  {
    id: 'retro-neon',
    name: 'Retro Neon',
    class: 'bg-black border-4 border-primary p-4 gap-4',
    stripColor: 'bg-black',
    textColor: 'text-primary',
    overlay: (
      <div className="absolute inset-0 pointer-events-none border-[8px] border-primary opacity-50 rounded-lg" />
    )
  },
  {
    id: 'pastel-dream',
    name: 'Pastel Dream',
    class: 'bg-gradient-to-b from-pink-200 to-blue-200 p-4 gap-4',
    stripColor: 'bg-pink-100',
    textColor: 'text-purple-600',
    overlay: null
  },
  {
    id: 'film-strip',
    name: 'Cinema',
    class: 'bg-black p-6 gap-6 border-x-[12px] border-dashed border-white',
    stripColor: 'bg-zinc-900',
    textColor: 'text-white',
    overlay: null
  }
];

// --- Sub-Components ---

// 1. Landing Page
const LandingPage = ({ onStart }) => (
  <div className="flex flex-col items-center justify-center min-h-screen bg-[radial-gradient(ellipse_at_center,_var(--tw-gradient-stops))] from-gray-900 via-background to-background p-6 text-center relative overflow-hidden">
    {/* Background decorative elements */}
    <div className="absolute top-10 left-10 w-32 h-32 bg-primary/20 rounded-full blur-3xl animate-pulse" />
    <div className="absolute bottom-10 right-10 w-40 h-40 bg-secondary/20 rounded-full blur-3xl animate-pulse delay-700" />

    <div className="z-10 max-w-md space-y-8 animate-in fade-in zoom-in duration-700">
      <div className="space-y-2">
        <h1 className="text-5xl md:text-7xl font-extrabold tracking-tighter text-transparent bg-clip-text bg-gradient-to-br from-primary via-white to-secondary drop-shadow-2xl">
          FLASH<br/>BOOTH
        </h1>
        <p className="text-muted-foreground text-lg md:text-xl font-medium tracking-wide">
          Capture the moment. <br/> Make it eternal.
        </p>
      </div>

      <div className="relative group">
        <div className="absolute -inset-1 bg-gradient-to-r from-primary to-secondary rounded-full blur opacity-70 group-hover:opacity-100 transition duration-1000 group-hover:duration-200"></div>
        <Button 
          size="lg" 
          onClick={onStart} 
          className="relative w-full md:w-auto min-w-[200px] text-xl font-bold h-16 rounded-full bg-background text-foreground border border-white/10 hover:bg-white/5"
        >
          Start Booth <Camera className="ml-2 w-6 h-6" />
        </Button>
      </div>

      <div className="pt-8 flex justify-center gap-4 opacity-60">
        <div className="w-16 h-20 bg-white/5 border border-white/10 rounded-lg rotate-[-12deg]" />
        <div className="w-16 h-20 bg-white/5 border border-white/10 rounded-lg rotate-[6deg] -mt-4" />
        <div className="w-16 h-20 bg-white/5 border border-white/10 rounded-lg rotate-[-3deg]" />
      </div>
    </div>
  </div>
);

// 2. Frame Selector
const FrameSelector = ({ onSelect, onBack }) => (
  <div className="flex flex-col h-screen bg-background p-4">
    <div className="flex items-center justify-between mb-6">
      <Button variant="ghost" onClick={onBack} className="text-muted-foreground">Back</Button>
      <h2 className="text-2xl font-bold text-center">Choose Your Vibe</h2>
      <div className="w-[70px]"></div>{/* Spacer */}
    </div>

    <div className="grid grid-cols-2 md:grid-cols-4 gap-4 flex-1 overflow-y-auto pb-20">
      {FRAMES.map((frame) => (
        <div 
          key={frame.id}
          onClick={() => onSelect(frame)}
          className="group cursor-pointer relative aspect-[2/3] rounded-xl overflow-hidden border-2 border-transparent hover:border-primary transition-all duration-300"
        >
          <div className={`h-full w-full flex flex-col items-center justify-center ${frame.stripColor}`}>
             <div className="w-3/4 aspect-square bg-black/20 mb-2 rounded-sm"></div>
             <div className="w-3/4 aspect-square bg-black/20 mb-2 rounded-sm"></div>
             <span className={`text-xs font-bold uppercase ${frame.textColor}`}>{frame.name}</span>
          </div>
          {/* Hover Overlay */}
          <div className="absolute inset-0 bg-black/0 group-hover:bg-black/20 transition-colors flex items-center justify-center opacity-0 group-hover:opacity-100">
             <Check className="w-8 h-8 text-white drop-shadow-lg" />
          </div>
        </div>
      ))}
    </div>
  </div>
);

// 3. Camera Booth
const CameraBooth = ({ selectedFrame, onComplete, onBack }) => {
  const webcamRef = useRef(null);
  const [photos, setPhotos] = useState([]);
  const [countdown, setCountdown] = useState(null);
  const [isFlashing, setIsFlashing] = useState(false);
  const [facingMode, setFacingMode] = useState("user");

  const capture = useCallback(() => {
    const imageSrc = webcamRef.current?.getScreenshot();
    if (!imageSrc) {
        // Fallback for testing environment or if camera fails
        // Returns a 1x1 pixel black image
        return "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==";
    }
    return imageSrc;
  }, [webcamRef]);

  const startSession = async () => {
    setPhotos([]);
    
    // Sequence logic
    for (let i = 0; i < PHOTOS_PER_SESSION; i++) {
      // 1. Countdown
      for (let c = COUNTDOWN_TIME; c > 0; c--) {
        setCountdown(c);
        await new Promise(r => setTimeout(r, 1000));
      }
      setCountdown(null);

      // 2. Flash & Capture
      setIsFlashing(true);
      const photo = capture();
      if (photo) {
        setPhotos(prev => [...prev, photo]);
      }
      setTimeout(() => setIsFlashing(false), FLASH_DURATION);

      // 3. Short pause between shots (unless it's the last one)
      if (i < PHOTOS_PER_SESSION - 1) {
        await new Promise(r => setTimeout(r, 1000)); // 1s review/breather
      }
    }
  };

  // Auto-trigger onComplete when we have enough photos
  useEffect(() => {
    if (photos.length === PHOTOS_PER_SESSION) {
        const timer = setTimeout(() => onComplete(photos), 1000);
        return () => clearTimeout(timer);
    }
  }, [photos, onComplete]);

  const toggleCamera = () => {
    setFacingMode(prev => prev === "user" ? "environment" : "user");
  };

  return (
    <div className="relative h-screen w-full bg-black overflow-hidden flex flex-col">
      {/* Live Feed */}
      <div className="flex-1 relative">
         <Webcam
            audio={false}
            ref={webcamRef}
            screenshotFormat="image/jpeg"
            videoConstraints={{ facingMode: facingMode, aspectRatio: 3/4 }}
            className="absolute inset-0 w-full h-full object-cover"
            mirrored={facingMode === "user"}
            onUserMediaError={() => toast.error("Camera access denied. Using fallback mode.")}
         />

         {/* Overlays */}
         {selectedFrame.overlay && (
             <div className="absolute inset-0 pointer-events-none z-10 flex items-center justify-center opacity-30">
                 {/* Render a preview of the overlay if possible, or just a border guide */}
                 <div className="border-4 border-dashed border-white/30 w-[80%] h-[80%] rounded-xl"></div>
             </div>
         )}
         
         {/* Countdown Overlay */}
         {countdown !== null && (
             <div className="absolute inset-0 flex items-center justify-center z-50 bg-black/20 backdrop-blur-sm">
                 <div className="text-9xl font-black text-white animate-countdown-pulse drop-shadow-[0_0_30px_rgba(0,0,0,0.5)]">
                     {countdown}
                 </div>
             </div>
         )}

         {/* Flash Overlay */}
         {isFlashing && (
             <div className="absolute inset-0 bg-white z-[60] animate-flash" />
         )}
      </div>

      {/* Controls */}
      <div className="bg-black/80 p-6 pb-10 flex items-center justify-between backdrop-blur-md">
         <Button 
            variant="ghost" 
            size="icon" 
            onClick={onBack} 
            disabled={countdown !== null || photos.length > 0}
            className="text-white hover:bg-white/20 rounded-full h-12 w-12"
         >
             Back
         </Button>

         <button 
            onClick={startSession}
            disabled={countdown !== null || photos.length > 0}
            className="w-20 h-20 rounded-full bg-white border-4 border-gray-300 shadow-[0_0_0_4px_rgba(255,255,255,0.3)] active:scale-95 transition-transform flex items-center justify-center group"
         >
             <div className="w-16 h-16 rounded-full bg-primary group-hover:bg-primary/90 transition-colors" />
         </button>

         <Button 
            variant="ghost" 
            size="icon" 
            onClick={toggleCamera}
            disabled={countdown !== null || photos.length > 0}
            className="text-white hover:bg-white/20 rounded-full h-12 w-12"
         >
             <RefreshCcw className="w-6 h-6" />
         </Button>
      </div>

      {/* Progress Indicator */}
      <div className="absolute top-6 left-0 right-0 flex justify-center gap-2 z-40">
          {[...Array(PHOTOS_PER_SESSION)].map((_, i) => (
              <div 
                key={i} 
                className={`w-3 h-3 rounded-full transition-colors ${i < photos.length ? 'bg-primary' : 'bg-white/30'}`} 
              />
          ))}
      </div>
    </div>
  );
};

// 4. Preview & Result
const PhotoStrip = ({ photos, frame, onRetake, onHome }) => {
  const stripRef = useRef(null);

  const handlePrint = () => {
    window.print();
  };

  const handleDownload = () => {
      // Basic implementation of download
      // In a real app, use html2canvas on stripRef
      toast("Downloading not fully implemented in prototype, try Print > Save as PDF");
      window.print(); 
  };

  return (
    <div className="min-h-screen bg-background flex flex-col">
        <div className="flex-1 overflow-y-auto p-4 md:p-8 flex justify-center">
            <div 
                id="printable-area" 
                ref={stripRef}
                className={`relative shadow-2xl transform transition-transform hover:scale-[1.01] duration-500 ${frame.class} max-w-sm w-full mx-auto flex flex-col items-center`}
            >
                {photos.map((photo, idx) => (
                    <div key={idx} className="relative w-full aspect-[4/3] overflow-hidden rounded-sm shadow-inner bg-black">
                        <img src={photo} alt={`Pose ${idx+1}`} className="w-full h-full object-cover" />
                        {frame.overlay && (
                            <div className="absolute inset-0">{frame.overlay}</div>
                        )}
                    </div>
                ))}
                
                <div className={`mt-4 text-center ${frame.textColor} font-bold tracking-widest uppercase text-xl pb-2`}>
                    FLASH BOOTH
                    <div className="text-[10px] opacity-70 font-normal mt-1">{new Date().toLocaleDateString()}</div>
                </div>
            </div>
        </div>

        <div className="bg-card p-4 border-t border-border flex flex-col gap-4">
            <div className="flex gap-4 justify-center">
                <Button onClick={handlePrint} className="flex-1" size="lg">
                    <Printer className="mr-2 w-5 h-5" /> Print
                </Button>
                <Button onClick={handleDownload} variant="secondary" className="flex-1" size="lg">
                    <Download className="mr-2 w-5 h-5" /> Save
                </Button>
            </div>
            <div className="flex gap-4 justify-center">
                <Button onClick={onRetake} variant="ghost" className="flex-1">
                    Retake
                </Button>
                <Button onClick={onHome} variant="ghost" className="flex-1">
                    New Session
                </Button>
            </div>
        </div>
    </div>
  );
};

// --- Main App Orchestrator ---

export default function App() {
  const [step, setStep] = useState('landing'); // landing | select | camera | preview
  const [selectedFrame, setSelectedFrame] = useState(null);
  const [capturedPhotos, setCapturedPhotos] = useState([]);

  const handleStart = () => {
    setStep('select');
  };

  const handleFrameSelect = (frame) => {
    setSelectedFrame(frame);
    setStep('camera');
  };

  const handleCaptureComplete = (photos) => {
    setCapturedPhotos(photos);
    setStep('preview');
  };

  const handleRetake = () => {
      setCapturedPhotos([]);
      setStep('camera');
  };

  const handleHome = () => {
      setCapturedPhotos([]);
      setSelectedFrame(null);
      setStep('landing');
  };

  return (
    <div className="min-h-screen bg-background font-sans text-foreground select-none">
      <Toaster position="top-center" />
      
      {step === 'landing' && <LandingPage onStart={handleStart} />}
      
      {step === 'select' && (
          <FrameSelector 
             onSelect={handleFrameSelect} 
             onBack={() => setStep('landing')} 
          />
      )}
      
      {step === 'camera' && selectedFrame && (
          <CameraBooth 
             selectedFrame={selectedFrame} 
             onComplete={handleCaptureComplete}
             onBack={() => setStep('select')}
          />
      )}
      
      {step === 'preview' && selectedFrame && (
          <PhotoStrip 
             photos={capturedPhotos} 
             frame={selectedFrame} 
             onRetake={handleRetake}
             onHome={handleHome}
          />
      )}
    </div>
  );
}
