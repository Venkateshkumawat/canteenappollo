import React, { useState, useEffect, useRef } from 'react';
import { 
  Camera, QrCode, RefreshCw, Check, X, ShieldAlert, 
  Sparkles, ShoppingBag, Eye, Heart, HelpCircle, UserCheck, Smartphone
} from 'lucide-react';
import jsQR from 'jsqr';

interface QRScannerViewProps {
  onScan: (scannedText: string) => void;
  patients: any[];
  foodItems: any[];
  orders: any[];
  currentUser: any;
  qrFeedbacks: {
    title: string;
    message: string;
    success: boolean;
    type: 'login' | 'patient_link' | 'cart' | 'order' | 'info' | 'error' | 'blocked' | 'match' | null;
    meta?: any;
  } | null;
  onClearFeedback: () => void;
}

export default function QRScannerView({
  onScan,
  patients,
  foodItems,
  orders,
  currentUser,
  qrFeedbacks,
  onClearFeedback
}: QRScannerViewProps) {
  // Live camera states
  const [isCameraActive, setIsCameraActive] = useState(false);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [manualCode, setManualCode] = useState('');
  const [infoTab, setInfoTab] = useState<'wristband' | 'menu' | 'customer'>('wristband');

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const animationFrameRef = useRef<number | null>(null);

  // Initialize and clean up live camera stream
  useEffect(() => {
    if (isCameraActive) {
      startCamera();
    } else {
      stopCamera();
    }

    return () => {
      stopCamera();
    };
  }, [isCameraActive]);

  const startCamera = async () => {
    setCameraError(null);
    try {
      const constraints = {
        video: { facingMode: 'environment', width: { ideal: 640 }, height: { ideal: 485 } }
      };
      const stream = await navigator.mediaDevices.getUserMedia(constraints);
      streamRef.current = stream;
      
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        videoRef.current.setAttribute('playsinline', 'true'); // Required for iOS
        videoRef.current.play();
        animationFrameRef.current = requestAnimationFrame(scanTick);
      }
    } catch (err: any) {
      console.error('Webcam stream request error:', err);
      setCameraError(
        'Could not access video hardware. Check if browser camera permission is allowed inside the hospital iframe, or run the interactive Bedside Simulator Deck below!'
      );
      setIsCameraActive(false);
    }
  };

  const stopCamera = () => {
    if (animationFrameRef.current) {
      cancelAnimationFrame(animationFrameRef.current);
      animationFrameRef.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach(track => track.stop());
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
  };

  const scanTick = () => {
    const video = videoRef.current;
    const canvas = canvasRef.current;
    
    if (video && canvas && video.readyState === video.HAVE_CURRENT_DATA) {
      const ctx = canvas.getContext('2d', { willReadFrequently: true });
      if (ctx) {
        canvas.width = video.videoWidth;
        canvas.height = video.videoHeight;
        ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
        
        const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
        const code = jsQR(imageData.data, imageData.width, imageData.height, {
          inversionAttempts: 'dontInvert'
        });

        if (code && code.data) {
          // Detected QR code content!
          onScan(code.data);
          setIsCameraActive(false); // Stop scanner on match
          return;
        }
      }
    }
    if (isCameraActive) {
      animationFrameRef.current = requestAnimationFrame(scanTick);
    }
  };

  const handleManualSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (manualCode.trim()) {
      onScan(manualCode.trim());
      setManualCode('');
    }
  };

  // Demo wristbands list
  const mockWristbands = [
    { id: 'P101', name: 'Ramesh Kumawat', role: 'Patient', ward: 'General (ICU-3)', disease: 'Post-Op Cardiac', color: 'border-red-400 bg-red-50/50 text-red-800' },
    { id: 'P102', name: 'Savitri Devi', role: 'Patient', ward: 'Special Ward Rm 102', disease: 'Severe Type-2 Diabetes (Jain)', color: 'border-amber-400 bg-amber-50/50 text-amber-800' },
    { id: 'P104', name: 'Geeta Johri', role: 'Patient', ward: 'ICU Bed 2', disease: 'Neurological Renal Diet', color: 'border-purple-400 bg-purple-50/50 text-purple-800' }
  ];

  // Specific high priority canteen items to simulate scanning directly from food tray
  const mockFoodItems = [
    { id: 'M2', name: 'Idli Sambhar Platter', category: 'Breakfast', tag: 'Sodium Monitored', price: '₹80' },
    { id: 'M5', name: 'Eggwhite Sprouts Omelette', category: 'Breakfast', tag: 'High Protein', price: '₹120' },
    { id: 'M10', name: 'Care Diabetic Thali (Sugar-Free)', category: 'Lunch', tag: 'Clinically Restricted', price: '₹180' },
    { id: 'M31', name: 'Fresh Coconut Water', category: 'Beverages', tag: 'Potassium Rich', price: '₹60' }
  ];

  // Specific customer / outpatient tokens
  const mockCustomers = [
    { id: 'staff01', name: 'Dr. Lab Assistant', description: 'Cafeteria Staff Account', type: 'Staff' },
    { id: 'visitor01', name: 'Attendant Visitor', description: 'Bedside Relative Token', type: 'Outperson' },
    { id: 'delivery01', name: 'Sanjay Kumar (Rider)', description: 'Otp Dispatch verification scanner', type: 'Rider' }
  ];

  return (
    <div id="bedside-qr-scanner-widget" className="grid grid-cols-1 lg:grid-cols-12 gap-8">
      
      {/* LEFT PANEL: ACTIVE HARDWARE VIEWPORT */}
      <div className="lg:col-span-7 bg-white rounded-3xl p-6 shadow-sm border border-blue-50 flex flex-col h-full justify-between">
        <div>
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <Camera className="w-5 h-5 text-[#0F4C81]" />
              <h2 className="text-sm font-extrabold text-blue-900 tracking-tight">Precision WebCam Lens</h2>
            </div>
            <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-red-100 text-red-800 animation-pulse">
              Hardware Module
            </span>
          </div>
          <p className="text-xs text-gray-400 mb-4 leading-relaxed">
            Scan patients' wristbands, cafeteria item cards, or delivery receipts instantly. Tap Start then center the barcode inside the target field.
          </p>
        </div>

        {/* Viewport Box */}
        <div className="relative w-full aspect-[4/3] bg-black rounded-2xl overflow-hidden shadow-inner flex items-center justify-center border border-gray-800">
          
          {isCameraActive ? (
            <>
              {/* Actual Video Track */}
              <video 
                ref={videoRef}
                className="absolute inset-0 w-full h-full object-cover"
                muted
                playsInline
              />
              
              {/* Hidden Rendering Canvas used for jsQR frame calculations */}
              <canvas ref={canvasRef} className="hidden" />

              {/* CYBERPUNK VIEWPORT GUIDE LASERS */}
              <div id="cyber-lasers" className="absolute inset-0 pointer-events-none flex items-center justify-center">
                {/* Neon Green target brackets */}
                <div className="w-64 h-64 border-2 border-dashed border-emerald-400/40 rounded-xl relative flex items-center justify-center">
                  
                  {/* Bracket Corners */}
                  <div className="absolute top-0 left-0 w-6 h-6 border-t-4 border-l-4 border-emerald-400 -mt-1 -ml-1 rounded-sm"></div>
                  <div className="absolute top-0 right-0 w-6 h-6 border-t-4 border-r-4 border-emerald-400 -mt-1 -mr-1 rounded-sm"></div>
                  <div className="absolute bottom-0 left-0 w-6 h-6 border-b-4 border-l-4 border-emerald-400 -mb-1 -ml-1 rounded-sm"></div>
                  <div className="absolute bottom-0 right-0 w-6 h-6 border-b-4 border-r-4 border-emerald-400 -mb-1 -mr-1 rounded-sm"></div>
                  
                  {/* Hovering horizontal lasers scanline */}
                  <div className="w-full h-[3px] bg-red-500 absolute animate-bounce shadow-[0_0_10px_#ef4444]"></div>
                </div>

                {/* Ambient tag showing Camera Ready */}
                <span className="absolute bottom-4 px-3 py-1 bg-black/75 backdrop-blur-md rounded-full text-[10px] text-emerald-400 font-mono flex items-center gap-1.5 border border-emerald-400/10">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-ping"></span>
                  LENS ACTIVE: 640x480 FPS_60
                </span>
              </div>
            </>
          ) : (
            <div className="text-center p-6 flex flex-col items-center">
              <div className="w-16 h-16 rounded-full bg-gray-900 border border-gray-800 flex items-center justify-center text-gray-500 mb-4 shadow-md">
                <QrCode className="w-8 h-8 text-[#0F4C81]" />
              </div>
              <h3 className="text-sm font-bold text-gray-400">Scanner Uninitiated</h3>
              <p className="text-[11px] text-gray-500 max-w-xs mt-1.5">
                Enable patient camera authorization using the primary lens portal below.
              </p>
              
              <button 
                id="btn-trigger-camera"
                onClick={() => setIsCameraActive(true)}
                className="mt-5 px-5 py-2.5 bg-[#0F4C81] hover:bg-[#1b5d96] text-white text-xs font-black rounded-lg shadow-md flex items-center gap-2 transition-all cursor-pointer"
              >
                <Camera className="w-4 h-4" />
                <span>Initialize Bedside Camera</span>
              </button>
            </div>
          )}

          {/* Camera Access Hardware Error banner */}
          {cameraError && (
            <div className="absolute inset-0 bg-[#0c1424] p-6 text-center flex flex-col justify-center items-center">
              <ShieldAlert className="w-12 h-12 text-rose-500 mb-3" />
              <h4 className="text-xs font-bold text-white">Browser Camera Disabled</h4>
              <p className="text-[10px] text-gray-400 max-w-xs mt-1 leading-normal mb-4">
                {cameraError}
              </p>
              <button 
                onClick={() => setIsCameraActive(true)}
                className="px-3 py-1.5 bg-gray-800 text-white text-[10px] font-semibold rounded hover:bg-gray-700 max-w-sm flex items-center gap-1.5"
              >
                <RefreshCw className="w-3 h-3" /> Retry Device Handshake
              </button>
            </div>
          )}
        </div>

        {/* RECENT FEEDBACK RESULT OR ERROR NOTIFICATIONS */}
        <div id="scan-outcomes-board" className="mt-6 border-t border-blue-50 pt-6">
          {qrFeedbacks ? (
            <div className={`p-4 rounded-xl border ${
              qrFeedbacks.success 
                ? 'bg-emerald-50 border-emerald-100 text-emerald-950' 
                : 'bg-rose-50 border-rose-100 text-rose-950'
            } transition-all relative`}>
              
              {/* Clear feedback button */}
              <button 
                onClick={onClearFeedback}
                className="absolute top-3 right-3 text-gray-400 hover:text-gray-900"
              >
                <X className="w-4 h-4" />
              </button>

              <div className="flex gap-3">
                <div className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 mt-0.5 ${
                  qrFeedbacks.success ? 'bg-emerald-100 text-emerald-800' : 'bg-rose-100 text-rose-800'
                }`}>
                  {qrFeedbacks.success 
                    ? <Check className="w-4 h-4" /> 
                    : <ShieldAlert className="w-4 h-4" />
                  }
                </div>
                <div>
                  <h4 className="text-xs font-bold uppercase tracking-tight">{qrFeedbacks.title}</h4>
                  <p className="text-[11px] mt-1 text-gray-600 leading-normal">{qrFeedbacks.message}</p>
                  
                  {/* Category action helper recommendations */}
                  {qrFeedbacks.success && (
                    <div className="mt-2 text-[10px] uppercase font-bold text-[#0F4C81] flex items-center gap-1.5">
                      <Sparkles className="w-3 h-3 animate-spin text-amber-500" />
                      <span>Action Completed Automatically</span>
                    </div>
                  )}
                </div>
              </div>
            </div>
          ) : (
            <div className="bg-gray-50/50 p-4 rounded-xl border border-dashed border-gray-200 text-center text-xs text-gray-400 italic">
              No recent QR codes captured. Display camera viewport above or use the simulation console.
            </div>
          )}

          {/* Form manual input fallback */}
          <form onSubmit={handleManualSubmit} className="mt-4 flex gap-2">
            <input 
              id="txt-manual-qr"
              type="text" 
              placeholder="Or type wristband code directly (e.g. P101, M2, staff01)..." 
              value={manualCode}
              onChange={e => setManualCode(e.target.value)}
              className="flex-1 bg-gray-50 border border-gray-200 rounded-lg px-3 py-1.5 text-xs text-gray-700 placeholder-gray-400 focus:outline-none focus:ring-1 focus:ring-[#0F4C81]"
            />
            <button 
              type="submit" 
              className="bg-blue-900 hover:bg-blue-950 text-white text-[11px] font-extrabold px-3.5 rounded-lg shrink-0"
            >
              Simulate Code
            </button>
          </form>
        </div>
      </div>


      {/* RIGHT PANEL: INTERACTIVE BEDSIDE SIMULATOR DECK */}
      <div className="lg:col-span-5 bg-white rounded-3xl p-6 shadow-sm border border-blue-50 flex flex-col justify-between h-full">
        <div>
          <div className="flex items-center gap-2 mb-2">
            <Sparkles className="w-5 h-5 text-amber-500" />
            <h2 className="text-sm font-extrabold text-[#0F4C81] tracking-tight">Bedside Simulator Deck</h2>
          </div>
          <p className="text-xs text-gray-400 leading-relaxed mb-6">
            Hold up your phone to the QR images below to scan on a real camera, or click **"Beam Scan"** to simulate the hardware laser capturing that item code directly.
          </p>

          {/* Sub category tabs */}
          <div className="flex bg-blue-50/60 p-1 rounded-lg gap-1 border border-blue-50/50 mb-4 text-xs font-semibold text-gray-600">
            <button 
              onClick={() => setInfoTab('wristband')}
              className={`flex-1 py-1.5 text-center rounded-md ${infoTab === 'wristband' ? 'bg-white text-[#0F4C81] shadow-sm' : 'hover:bg-white/40'}`}
            >
              1. Wristbands
            </button>
            <button 
              onClick={() => setInfoTab('menu')}
              className={`flex-1 py-1.5 text-center rounded-md ${infoTab === 'menu' ? 'bg-white text-[#0F4C81] shadow-sm' : 'hover:bg-white/40'}`}
            >
              2. Cafe Menu
            </button>
            <button 
              onClick={() => setInfoTab('customer')}
              className={`flex-1 py-1.5 text-center rounded-md ${infoTab === 'customer' ? 'bg-white text-[#0F4C81] shadow-sm' : 'hover:bg-white/40'}`}
            >
              3. Walk-Ins
            </button>
          </div>

          {/* TAB CONTENT: WRISTBANDS */}
          {infoTab === 'wristband' && (
            <div className="space-y-4">
              <span className="text-[10px] font-black uppercase text-[#0F4C81] bg-blue-50 px-2 py-0.5 rounded tracking-widest">
                Bedside Patient Brackets
              </span>
              <p className="text-[11px] text-gray-500 leading-normal italic">
                Scanning a bedside wristband while logged out checks the patient in immediately, locking them to room state. Scanning while logged in as Doctor/Admin opens profiling.
              </p>

              <div className="space-y-3">
                {mockWristbands.map(wb => (
                  <div key={wb.id} className="p-3 border rounded-xl flex items-center justify-between gap-3 bg-gray-50/30 hover:border-[#2A9DF4]/30 hover:bg-blue-50/10 transition-colors">
                    <div className="flex gap-2">
                      <img 
                        src={`https://api.qrserver.com/v1/create-qr-code/?size=100x100&data=${wb.id}`} 
                        alt="QR representation" 
                        referrerPolicy="no-referrer"
                        className="w-12 h-12 border border-gray-200 bg-white p-0.5 rounded shadow-sm shrink-0" 
                      />
                      <div>
                        <h4 className="text-xs font-extrabold text-blue-900 leading-tight">{wb.name}</h4>
                        <p className="text-[10px] text-gray-500">{wb.ward}</p>
                        <span className="text-[9px] font-mono text-gray-400 mt-1 block">Code ID: <strong className="text-gray-700">{wb.id}</strong></span>
                      </div>
                    </div>

                    <button 
                      onClick={() => onScan(wb.id)}
                      className="px-2.5 py-1.5 bg-[#2A9DF4] hover:bg-[#2A9DF4]/80 text-white rounded-md text-[10px] font-black uppercase flex items-center gap-1 transition-all cursor-pointer shadow-sm shadow-[#2A9DF4]/20"
                    >
                      <Smartphone className="w-3.5 h-3.5" />
                      <span>Beam Scan</span>
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* TAB CONTENT: CAFE MENU */}
          {infoTab === 'menu' && (
            <div className="space-y-4">
              <span className="text-[10px] font-black uppercase text-[#0F4C81] bg-blue-50 px-2 py-0.5 rounded tracking-widest">
                Tray Meal Barcodes
              </span>
              <p className="text-[11px] text-gray-500 leading-normal italic">
                Canteen card QR codes are stickered on tables or bedside boards. Scanning one automatically adds it to the user's tray (giving nutritional warning blocks if prohibited).
              </p>

              <div className="space-y-3 max-h-[300px] overflow-y-auto pr-1">
                {mockFoodItems.map(food => (
                  <div key={food.id} className="p-3 border rounded-xl flex items-center justify-between gap-3 bg-gray-50/30 hover:border-[#2A9DF4]/30 hover:bg-blue-50/10 transition-colors">
                    <div className="flex gap-2">
                      <img 
                        src={`https://api.qrserver.com/v1/create-qr-code/?size=100x100&data=${food.id}`} 
                        alt="QR representation" 
                        referrerPolicy="no-referrer"
                        className="w-11 h-11 border border-gray-200 bg-white p-0.5 rounded shadow-sm shrink-0" 
                      />
                      <div>
                        <h4 className="text-xs font-extrabold text-blue-900 leading-tight truncate max-w-[120px]">{food.name}</h4>
                        <p className="text-[10px] text-[#0F4C81] font-bold">{food.price} <span className="text-gray-400 font-normal">({food.category})</span></p>
                        <span className="text-[9px] font-mono text-gray-400 block">Meal ID: <strong className="text-gray-700">{food.id}</strong></span>
                      </div>
                    </div>

                    <button 
                      onClick={() => onScan(food.id)}
                      className="px-2.5 py-1.5 bg-[#2A9DF4] hover:bg-[#2A9DF4]/80 text-white rounded-md text-[10px] font-black uppercase flex items-center gap-1 transition-all cursor-pointer shadow-sm shadow-[#2A9DF4]/20"
                    >
                      <Smartphone className="w-3.5 h-3.5" />
                      <span>Beam Scan</span>
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* TAB CONTENT: WALK-INS */}
          {infoTab === 'customer' && (
            <div className="space-y-4">
              <span className="text-[10px] font-black uppercase text-[#0F4C81] bg-blue-50 px-2 py-0.5 rounded tracking-widest">
                Visitor & Staff Badges
              </span>
              <p className="text-[11px] text-gray-500 leading-normal italic">
                Outpatients, hospital staff relatives, and logistics couriers have distinct badges printed to verify order pick-ups or authorize cafeteria wallet payments.
              </p>

              <div className="space-y-3">
                {mockCustomers.map(cust => (
                  <div key={cust.id} className="p-3 border rounded-xl flex items-center justify-between gap-3 bg-gray-50/30 hover:border-[#2A9DF4]/30 hover:bg-blue-50/10 transition-colors">
                    <div className="flex gap-2">
                      <img 
                        src={`https://api.qrserver.com/v1/create-qr-code/?size=100x100&data=${cust.id}`} 
                        alt="QR representation" 
                        referrerPolicy="no-referrer"
                        className="w-11 h-11 border border-gray-200 bg-white p-0.5 rounded shadow-sm shrink-0" 
                      />
                      <div>
                        <h4 className="text-xs font-extrabold text-blue-900 leading-tight">{cust.name}</h4>
                        <p className="text-[10px] text-gray-500">{cust.description}</p>
                        <span className="text-[9px] font-mono text-gray-400 block bg-gray-100 rounded px-1 max-w-max text-gray-700 font-bold mt-1 uppercase text-[8px]">{cust.type}</span>
                      </div>
                    </div>

                    <button 
                      onClick={() => onScan(cust.id)}
                      className="px-2.5 py-1.5 bg-[#2A9DF4] hover:bg-[#2A9DF4]/80 text-white rounded-md text-[10px] font-black uppercase flex items-center gap-1 transition-all cursor-pointer shadow-sm shadow-[#2A9DF4]/20"
                    >
                      <Smartphone className="w-3.5 h-3.5" />
                      <span>Beam Scan</span>
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* GUIDING BOTTOM PORTAL */}
        <div className="mt-6 border-t border-blue-50 pt-6">
          <div className="bg-[#0F4C81]/5 p-3 rounded-2xl border border-blue-100/30 flex gap-2.5 items-start">
            <HelpCircle className="w-4 h-4 text-[#0F4C81] shrink-0 mt-0.5" />
            <div className="text-[10px] text-gray-500 leading-relaxed">
              <strong>Interactive Demo Hack:</strong> To demonstrate full seamless bedsides, click sign-out, click "Beam Scan" beside <strong>Ramesh Kumawat (P101)</strong>. You will be logged in instantly and routed directly to the specialized therapeutic menu matching Ramesh's metabolic card!
            </div>
          </div>
        </div>
      </div>

    </div>
  );
}
