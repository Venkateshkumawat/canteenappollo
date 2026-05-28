import React, { useState, useEffect } from 'react';
import { 
  Activity, Users, ShoppingCart, Truck, Utensils, Award, 
  Search, ShieldAlert, Heart, LogIn, AlertTriangle, RefreshCw, 
  FileText, Download, CheckCircle2, ChevronRight, MessageSquare, 
  Plus, Trash2, Mic, ArrowUpRight, Check, X, CreditCard, 
  Sparkles, Calendar, PlusCircle, HelpCircle, Camera, QrCode,
  UserCheck, Ticket, User as UserIcon, Home
} from 'lucide-react';
import jsQR from 'jsqr';

import { User, Patient, Doctor, FoodItem, Order, InventoryItem, Feedback, AuditLog } from './types';
import QRScannerView from './components/QRScannerView';

export default function App() {
  // Session States
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [loginInput, setLoginInput] = useState('admin');
  const [loginError, setLoginError] = useState('');

  // Core Db Sync Lists
  const [patients, setPatients] = useState<Patient[]>([]);
  const [foodItems, setFoodItems] = useState<FoodItem[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [inventory, setInventory] = useState<InventoryItem[]>([]);
  const [feedbacks, setFeedbacks] = useState<Feedback[]>([]);
  const [auditLogs, setAuditLogs] = useState<AuditLog[]>([]);

  // UI state controllers
  const [activeTab, setActiveTab ] = useState('dashboard');
  const [loading, setLoading] = useState(false);
  const [systemTime, setSystemTime] = useState('');
  const [voiceInputText, setVoiceInputText] = useState('');
  const [isVoiceSimulating, setIsVoiceSimulating] = useState(false);

  // Cart
  const [cart, setCart] = useState<{ food: FoodItem; qty: number }[]>([]);
  const [paymentMethod, setPaymentMethod] = useState<'UPI' | 'Card' | 'Cash' | 'Hospital Wallet'>('UPI');
  const [orderNotes, setOrderNotes] = useState('');

  // AI Recommendation outcomes
  const [aiLoading, setAiLoading] = useState(false);
  const [aiAdvice, setAiAdvice] = useState<any>(null);
  const [selectedAiPatient, setSelectedAiPatient] = useState('P101');

  // Form states: New Meal
  const [newMeal, setNewMeal] = useState({
    id: '', name: '', displayName: '', calories: 200, protein: 10, carbs: 30, fat: 5, sodium: 150, sugar: 2, 
    price: 120, category: 'Breakfast' as any, timings: ['Breakfast'] as any[], isVeg: true, 
    typeTags: ['General'] as any, available: true
  });
  
  // Form states: New Patient
  const [newPatient, setNewPatient] = useState({
    id: '', name: '', age: 45, gender: 'Male' as any, ward: 'General Medicine', room: 'G-201', diseaseType: 'General Recovery', dietRestrictions: [] as string[]
  });

  // Form states: New Diet Restrictions (Doctor flow)
  const [doctorSelectPatient, setDoctorSelectPatient] = useState('P101');
  const [docNotes, setDocNotes] = useState('');

  // Feedbacks Form
  const [customerRating, setCustomerRating] = useState(5);
  const [customerComment, setCustomerComment] = useState('');
  const [customerCat, setCustomerCat] = useState<'Food Quality' | 'Delivery Speed' | 'Hygiene' | 'Diet Customization' | 'Other'>('Food Quality');

  // Visitor self-registration form state
  const [visitorName, setVisitorName] = useState('');
  const [visitorPhone, setVisitorPhone] = useState('');
  const [visitorServingMode, setVisitorServingMode] = useState<'counter' | 'table' | 'bedside'>('counter');
  const [visitorTableSelect, setVisitorTableSelect] = useState('Table 4 (Bento Lounge)');
  const [visitorAssociatedPatient, setVisitorAssociatedPatient] = useState('');

  // Barcode / QR Scanner state management
  const [scanResult, setScanResult] = useState<string | null>(null);
  const [qrFeedbacks, setQrFeedbacks] = useState<{
    title: string;
    message: string;
    success: boolean;
    type: 'login' | 'patient_link' | 'cart' | 'order' | 'info' | 'error' | 'blocked' | 'match' | null;
    meta?: any;
  } | null>(null);

  // Delivery OTP simulation inputs mapped by order ID
  const [deliveryOtps, setDeliveryOtps] = useState<Record<string, string>>({});

  // Simple Synthesizer Audio Beep for scan feedback
  const playBeep = () => {
    try {
      const audioCtx = new (window.AudioContext || (window as any).webkitAudioContext)();
      const oscillator = audioCtx.createOscillator();
      const gainNode = audioCtx.createGain();
      oscillator.connect(gainNode);
      gainNode.connect(audioCtx.destination);
      oscillator.type = 'sine';
      oscillator.frequency.setValueAtTime(1400, audioCtx.currentTime); 
      gainNode.gain.setValueAtTime(0.08, audioCtx.currentTime);
      oscillator.start();
      oscillator.stop(audioCtx.currentTime + 0.1);
    } catch (e) {
      console.warn("Audio feedback blocked:", e);
    }
  };

  // QR Decoder target evaluation logic
  const handleQRScan = async (scannedText: string) => {
    if (!scannedText) return;
    playBeep();
    setScanResult(scannedText);
    
    const codeUpper = scannedText.trim().toUpperCase();
    
    // 1. Check if it's a Patient Bedside Wristband code (e.g. P101, P102, P104)
    const patientMatch = patients.find(p => p.id === codeUpper || p.id === scannedText.trim());
    if (patientMatch) {
      if (!currentUser) {
        setLoginError('');
        try {
          const res = await fetch('/api/auth/login', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ username: patientMatch.id.toLowerCase() })
          });
          const data = await res.json();
          if (res.ok && data.user) {
            setCurrentUser(data.user);
            setCart([]);
            setAiAdvice(null);
            setQrFeedbacks({
              title: "Bedside Login Authorized 🏥",
              message: `Auto-authenticated Patient: ${patientMatch.name} at Bedside Room [${patientMatch.room}], Ward: ${patientMatch.ward}. Daily clinically-approved metabolic menu is ready.`,
              success: true,
              type: 'login',
              meta: patientMatch
            });
            setActiveTab('food-menu');
            syncDatabase();
          } else {
            setQrFeedbacks({
              title: "Bedside Authentication Error",
              message: `Identified resident ${patientMatch.name} (${patientMatch.id}) but login validation failed server-side.`,
              success: false,
              type: 'error'
            });
          }
        } catch (err) {
          setQrFeedbacks({
            title: "Database Sync Offline",
            message: `Identified ${patientMatch.name} from offline cache, but server connection failed.`,
            success: false,
            type: 'error'
          });
        }
      } else if (currentUser.role === 'doctor' || currentUser.role === 'admin') {
        setDoctorSelectPatient(patientMatch.id);
        setSelectedAiPatient(patientMatch.id);
        setQrFeedbacks({
          title: "Clinical Record Linked 🩺",
          message: `Doctor Focus Session: Loaded metabolic profile of ${patientMatch.name} (Age: ${patientMatch.age}) in Ward: ${patientMatch.ward}.`,
          success: true,
          type: 'patient_link',
          meta: patientMatch
        });
        if (currentUser.role === 'doctor') {
          setActiveTab('doctor-panel');
        } else {
          setActiveTab('manage-patients');
        }
      } else {
        setQrFeedbacks({
          title: "Bedside Wristband Verified 🩼",
          message: `Bedside Match: ${patientMatch.name} · ${patientMatch.diseaseType} program. Clinical food clearance is ACTIVE.`,
          success: true,
          type: 'match',
          meta: patientMatch
        });
      }
      return;
    }

    // 2. Check if it's a Food Item ID (e.g. M1, M2, M3, M10, etc.)
    const mealMatch = foodItems.find(f => f.id.toUpperCase() === codeUpper || f.id === scannedText.trim());
    if (mealMatch) {
      if (!currentUser) {
        setQrFeedbacks({
          title: "Meal Code Decoded 🏷️",
          message: `Found item: "${mealMatch.displayName || mealMatch.name}" (₹${mealMatch.price}). Please check in or scan your patient wristband first at bedside before adding items.`,
          success: false,
          type: 'error'
        });
        return;
      }
      
      if (currentUser.role === 'patient') {
        const pProfile = patients.find(p => p.id === currentUser.patientId);
        if (pProfile && pProfile.restrictedMeals.includes(mealMatch.id)) {
          setQrFeedbacks({
            title: "🚫 CLASSIFIED DIET WARNING",
            message: `CRITICAL BLOCK: The item "${mealMatch.name}" is restricted from your therapeutic plan (${pProfile.diseaseType}) by Dr. Meera.`,
            success: false,
            type: 'blocked',
            meta: mealMatch
          });
          return;
        }
      }
      
      addToCart(mealMatch);
      setQrFeedbacks({
        title: "Added to Bedside Tray 🍳",
        message: `"${mealMatch.displayName || mealMatch.name}" is loaded onto your active canteen cart/tray.`,
        success: true,
        type: 'cart',
        meta: mealMatch
      });
      return;
    }

    // 3. Check if it's an Order ID (like ORD1, ORD2...)
    const orderMatch = orders.find(o => o.id === codeUpper || o.id === scannedText.trim() || o.id.toUpperCase() === codeUpper);
    if (orderMatch) {
      setQrFeedbacks({
        title: "Canteen Receipt Identified 📋",
        message: `Invoice #${orderMatch.id} for ${orderMatch.fullName}. Status: [${orderMatch.orderStatus}]. Payment Balance: ₹${orderMatch.totalPrice}. Bedside OTP: ${orderMatch.otpVerification || "No code"}`,
        success: true,
        type: 'order',
        meta: orderMatch
      });
      return;
    }

    // 4. Check if it's Staff / Visitor / Kitchen / Delivery cafeteria username
    const systemUsernames = ['staff01', 'visitor01', 'kitchen01', 'delivery01', 'admin'];
    const lowerInput = scannedText.trim().toLowerCase();
    if (systemUsernames.includes(lowerInput)) {
      setLoginError('');
      try {
        const res = await fetch('/api/auth/login', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ username: lowerInput })
        });
        const data = await res.json();
        if (res.ok && data.user) {
          setCurrentUser(data.user);
          setCart([]);
          setAiAdvice(null);
          setQrFeedbacks({
            title: "Token Authenticated 🔑",
            message: `Verified: ${data.user.fullName} (${data.user.role.toUpperCase()}). Canteen wallet: ₹${data.user.walletBalance || 0}.`,
            success: true,
            type: 'login',
            meta: data.user
          });
          setActiveTab('food-menu');
          syncDatabase();
        }
      } catch (err) {
        console.warn(err);
      }
      return;
    }

    // 5. Fallback Unknown
    setQrFeedbacks({
      title: "Scanned Value Decoded 📡",
      message: `Content: "${scannedText}" was successfully parsed, but it does not match any current patient wristbands, menu IDs, or order tokens.`,
      success: false,
      type: 'error'
    });
  };

  // Live simulation of time
  useEffect(() => {
    const updateTime = () => {
      const now = new Date();
      setSystemTime(now.toLocaleString('en-US', { hour: 'numeric', minute: 'numeric', second: 'numeric', hour12: true, month: 'short', day: 'numeric', year: 'numeric' }));
    };
    updateTime();
    const interval = setInterval(updateTime, 1000);
    return () => clearInterval(interval);
  }, []);

  // Fetch initial db state
  const syncDatabase = async () => {
    setLoading(true);
    try {
      const [resPat, resFood, resOrd, resInv, resFeed, resLogs] = await Promise.all([
        fetch('/api/patients').then(r => r.json()),
        fetch('/api/food').then(r => r.json()),
        fetch('/api/orders').then(r => r.json()),
        fetch('/api/inventory').then(r => r.json()),
        fetch('/api/feedback').then(r => r.json()),
        fetch('/api/audit-logs').then(r => r.json())
      ]);
      setPatients(resPat);
      setFoodItems(resFood);
      setOrders(resOrd);
      setInventory(resInv);
      setFeedbacks(resFeed);
      setAuditLogs(resLogs);
    } catch (e) {
      console.error('Error syncing backend database:', e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    syncDatabase();
    // Auto-login default admin for testing convenience
    handleLogin('admin');
  }, []);

  // Visitor dynamic registration
  const handleVisitorRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!visitorName.trim()) {
      alert("⚠️ Action Blocked: Please enter your Full Name to generate a Visitor Pass.");
      return;
    }

    const randomNum = String(Math.floor(100 + Math.random() * 900));
    const visitorUsername = `visitor-${visitorName.toLowerCase().replace(/[^a-z0-9]/g, '')}-${randomNum}`;
    
    let locationTag = 'Canteen Self-Counter Pickup';
    let roomNum = 'Counter';
    
    if (visitorServingMode === 'table') {
      locationTag = `Cafeteria Serving: ${visitorTableSelect}`;
      roomNum = visitorTableSelect;
    } else if (visitorServingMode === 'bedside' && visitorAssociatedPatient) {
      const pObj = patients.find(p => p.id === visitorAssociatedPatient);
      locationTag = `Attendant to Patient: ${pObj?.name || visitorAssociatedPatient} (${pObj?.ward || 'General'})`;
      roomNum = pObj?.room || 'Companion Desk';
    }

    const newUserPayload = {
      id: `usr-${visitorUsername}`,
      username: visitorUsername,
      fullName: `${visitorName} (Visitor)`,
      role: 'visitor',
      walletBalance: 1000, // Seed visitor with demo ₹1000 balance!
      wardNumber: locationTag,
      roomNumber: roomNum,
      avatar: 'https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?auto=format&fit=crop&q=80&w=120'
    };

    try {
      const res = await fetch('/api/users', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(newUserPayload)
      });
      if (res.ok) {
        setCurrentUser(newUserPayload);
        setCart([]);
        setAiAdvice(null);
        alert(`🎟️ Pass Granted! Welcome, ${visitorName}! A complimentary ₹1,000 smart wallet balance has been linked to your attendant badge.`);
        setActiveTab('food-menu');
        syncDatabase();
      } else {
        const errorData = await res.json();
        alert(`❌ Could not generate pass: ${errorData.error || 'Check server connection'}`);
      }
    } catch (err) {
      alert("❌ Critical database handshake failure during visitor self check-in.");
    }
  };

  // Handle Login Flow
  const handleLogin = async (username: string) => {
    if (!username) return;
    setLoginError('');
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username })
      });
      const data = await res.json();
      if (res.ok && data.user) {
        setCurrentUser(data.user);
        setCart([]); // Clear cart on session change
        setAiAdvice(null); // Clear suggestions
        // Switch tab context accordingly
        if (data.user.role === 'admin') setActiveTab('dashboard');
        else if (data.user.role === 'doctor') {
          setActiveTab('doctor-panel');
          const firstPatient = patients[0]?.id || 'P101';
          setDoctorSelectPatient(firstPatient);
        }
        else if (data.user.role === 'kitchen') setActiveTab('kitchen-panel');
        else if (data.user.role === 'delivery') setActiveTab('delivery-panel');
        else setActiveTab('food-menu');
        syncDatabase();
      } else {
        setLoginError(data.error || 'Identity verification failed.');
      }
    } catch (err) {
      setLoginError('Could not establish connection to Express auth server.');
    }
  };

  const handleLogout = () => {
    setCurrentUser(null);
    setCart([]);
  };

  // Submit Order
  const handlePlaceOrder = async () => {
    if (cart.length === 0 || !currentUser) return;
    
    // Check patient-wide restrictive warnings first to act as smart block
    if (currentUser.role === 'patient') {
      const pProfile = patients.find(p => p.id === currentUser.patientId);
      if (pProfile) {
        const restrictedItemsInCart = cart.filter(ci => pProfile.restrictedMeals.includes(ci.food.id));
        if (restrictedItemsInCart.length > 0) {
          alert(`🚫 ORDER BLOCKED: The item "${restrictedItemsInCart[0].food.name}" is strictly restricted/banned under patient's medical diet program.`);
          return;
        }
      }
    }

    const orderPayload = {
      userRole: currentUser.role,
      userId: currentUser.username,
      fullName: currentUser.fullName,
      patientId: currentUser.patientId,
      patientName: currentUser.role === 'patient' ? currentUser.fullName : undefined,
      wardNumber: currentUser.wardNumber || (currentUser.role === 'patient' ? 'General' : undefined),
      roomNumber: currentUser.roomNumber || (currentUser.role === 'patient' ? 'G-01' : undefined),
      items: cart.map(c => ({
        foodId: c.food.id,
        name: c.food.name,
        quantity: c.qty,
        price: c.food.price
      })),
      totalPrice: calculateTotal(),
      paymentMethod,
      paymentStatus: paymentMethod === 'Hospital Wallet' || paymentMethod === 'UPI' || paymentMethod === 'Card' ? 'Paid' : 'Pending',
      notes: orderNotes
    };

    try {
      const res = await fetch('/api/orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(orderPayload)
      });
      if (res.ok) {
        setCart([]);
        setOrderNotes('');
        alert('🎉 ApolloCare Canteen: Order dispatched successfully! Kitchen has queued your request.');
        syncDatabase();
        setActiveTab('order-list');
      } else {
        const err = await res.json();
        alert('Order Failure: ' + err.error);
      }
    } catch (e) {
      alert('Network failure processing canteen ticket.');
    }
  };

  // Update Order Status
  const handleUpdateOrderStatus = async (orderId: string, status: string, deliveryTime?: string) => {
    try {
      const res = await fetch(`/api/orders/${orderId}/status`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status, estimatedDeliveryTime: deliveryTime })
      });
      if (res.ok) {
        syncDatabase();
      }
    } catch (e) {
       console.error(e);
    }
  };

  // Assign/Approve Diet (Doctor Workflow)
  const handleDoctorSubmitDiet = async () => {
    const targetPatient = patients.find(p => p.id === doctorSelectPatient);
    if (!targetPatient) return;

    try {
      const res = await fetch('/api/patients', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...targetPatient,
          dietRestrictions: targetPatient.dietRestrictions, // update list
          approvedMeals: targetPatient.approvedMeals,
          restrictedMeals: targetPatient.restrictedMeals
        })
      });
      if (res.ok) {
        alert(`Successfully customized Clinical Nutrition criteria for Patient ${targetPatient.name}.`);
        syncDatabase();
      }
    } catch (e) {
      alert('Error updating clinical parameters.');
    }
  };

  // Fetch AI Smart Gemini Recommendations
  const executeAiAdvisor = async (pId: string) => {
    setAiLoading(true);
    setAiAdvice(null);
    try {
      const res = await fetch('/api/ai/recommend', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ patientId: pId })
      });
      const data = await res.json();
      if (res.ok) {
        setAiAdvice(data);
        
        // Auto apply suggested guidelines to clinical patient list to assist doctor
        if (currentUser?.role === 'doctor' && data.recommendedMealIds) {
          const targetPatient = patients.find(p => p.id === pId);
          if (targetPatient) {
            targetPatient.approvedMeals = Array.from(new Set([...targetPatient.approvedMeals, ...data.recommendedMealIds]));
            targetPatient.restrictedMeals = Array.from(new Set([...targetPatient.restrictedMeals, ...(data.restrictedMealIds || [])]));
            setPatients([...patients]);
          }
        }
      } else {
        alert(data.error || 'Failed to pull advice.');
      }
    } catch (e) {
      alert('Gateway connection error for AI screening.');
    } finally {
      setAiLoading(false);
    }
  };

  // Add Dynamic Canteen Meal
  const handleAddMeal = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newMeal.id || !newMeal.name || !newMeal.displayName) {
      alert('Specify Unique Code and Full Display Label');
      return;
    }
    try {
      const res = await fetch('/api/food', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(newMeal)
      });
      if (res.ok) {
        alert('Meal standard added onto ApolloCare Active Menu.');
        setNewMeal({
          id: '', name: '', displayName: '', calories: 200, protein: 10, carbs: 30, fat: 5, sodium: 150, sugar: 2, 
          price: 120, category: 'Breakfast', timings: ['Breakfast'], isVeg: true, 
          typeTags: ['General'], available: true
        });
        syncDatabase();
      }
    } catch (e) {
       alert('Failed to insert custom food metadata.');
    }
  };

  // Add Dynamic Patient profile
  const handleAddPatient = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newPatient.id || !newPatient.name) {
      alert('Specify Unique Patient ID and Full Label');
      return;
    }

    const payload = {
      ...newPatient,
      approvedMeals: ['M1', 'M2', 'M10', 'M20', 'M30', 'M31'], // Default approved starting items
      restrictedMeals: []
    };

    try {
      const res = await fetch('/api/patients', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      if (res.ok) {
        alert(`Registered Patient ${newPatient.name} on standard healthcare registry.`);
        setNewPatient({
          id: '', name: '', age: 45, gender: 'Male', ward: 'General Medicine', room: 'G-201', diseaseType: 'General Recovery', dietRestrictions: []
        });
        syncDatabase();
      }
    } catch (e) {
       alert('Operation failed.');
    }
  };

  // Replenish inventory stock trigger
  const handleReplenishInventory = async (id: string, amount: number) => {
    const item = inventory.find(i => i.id === id);
    if (!item) return;
    const updated = { ...item, stock: item.stock + amount };
    try {
      const res = await fetch('/api/inventory', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(updated)
      });
      if (res.ok) {
        syncDatabase();
      }
    } catch (e) {
      console.error(e);
    }
  };

  // Submit patient satisfaction ticket feedback
  const handleSubmitFeedback = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!customerComment || !currentUser) return;

    try {
      const res = await fetch('/api/feedback', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          userId: currentUser.username,
          userName: currentUser.fullName,
          userRole: currentUser.role,
          rating: customerRating,
          comments: customerComment,
          category: customerCat
        })
      });
      if (res.ok) {
        alert('Feedback ticket launched on Quality Assurance dashboards. Thank you!');
        setCustomerComment('');
        syncDatabase();
      }
    } catch (e) {
      console.error(e);
    }
  };

  // Voice command simulation helper
  const triggerVoiceSimulation = () => {
    if (!voiceInputText) {
      alert('First type/enter a quick spoken text phrase into the simulation assistant box.');
      return;
    }
    setIsVoiceSimulating(true);
    
    setTimeout(() => {
      setIsVoiceSimulating(false);
      // Parse phrases: e.g. "order upma", "order tea", "order soup"
      const lower = voiceInputText.toLowerCase();
      let matchedFood: FoodItem | undefined;

      if (lower.includes('upma')) matchedFood = foodItems.find(f => f.id === 'M1');
      else if (lower.includes('idli') || lower.includes('idly')) matchedFood = foodItems.find(f => f.id === 'M2');
      else if (lower.includes('tea') || lower.includes('green tea')) matchedFood = foodItems.find(f => f.id === 'M34');
      else if (lower.includes('broth') || lower.includes('soup')) matchedFood = foodItems.find(f => f.id === 'M30');
      else if (lower.includes('coconut')) matchedFood = foodItems.find(f => f.id === 'M31');
      else if (lower.includes('paratha')) matchedFood = foodItems.find(f => f.id === 'M3');
      
      if (matchedFood) {
        addToCart(matchedFood);
        alert(`🎙️ Voice assistant recognized: "Order ${matchedFood.name}". Item successfully appended in your cart.`);
        setVoiceInputText('');
      } else {
        alert(`🎙️ Parsed speech phrase: "${voiceInputText}". Could not find reliable meal matches. Try specifying 'upma', 'idli', 'soup', or 'green tea'.`);
      }
    }, 1200);
  };

  // Cart Helper functions
  const addToCart = (meal: FoodItem) => {
    // Restrictions checks for patients
    if (currentUser?.role === 'patient') {
      const pProfile = patients.find(p => p.id === currentUser.patientId);
      if (pProfile && pProfile.restrictedMeals.includes(meal.id)) {
        alert(`⚠️ CLINICAL WARNING: The item "${meal.name}" is marked as RESTRICTED by your Doctor. Ordering is forbidden due to ${pProfile.diseaseType}.`);
        return;
      }
    }
    
    setCart(prev => {
      const existing = prev.find(item => item.food.id === meal.id);
      if (existing) {
        return prev.map(item => item.food.id === meal.id ? { ...item, qty: item.qty + 1 } : item);
      }
      return [...prev, { food: meal, qty: 1 }];
    });
  };

  const removeFromCart = (foodId: string) => {
    setCart(prev => prev.filter(c => c.food.id !== foodId));
  };

  const calculateTotal = () => {
    return cart.reduce((total, item) => total + (item.food.price * item.qty), 0);
  };

  // CSV Report downloader function
  const handleDownloadCSV = () => {
    const headers = 'Order ID,Patient/Customer,User Role,Total Price,Status,Payment Method,Date\n';
    const rows = orders.map(o => `${o.id},"${o.fullName}",${o.userRole},₹${o.totalPrice},${o.orderStatus},${o.paymentMethod},${o.createdAt.slice(0,10)}`).join('\n');
    const blob = new Blob([headers + rows], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `ApolloCare_Canteen_Report_${new Date().toISOString().slice(0,10)}.csv`;
    link.click();
  };

  // Helper toggle list elements
  const toggleRestrictionTag = (patientId: string, itemType: string) => {
    setPatients(prev => prev.map(p => {
      if (p.id === patientId) {
        const contains = p.dietRestrictions.includes(itemType);
        return {
          ...p,
          dietRestrictions: contains 
            ? p.dietRestrictions.filter(r => r !== itemType)
            : [...p.dietRestrictions, itemType]
        };
      }
      return p;
    }));
  };

  const toggleApprovedFood = (patientId: string, foodId: string) => {
    setPatients(prev => prev.map(p => {
      if (p.id === patientId) {
        const approved = p.approvedMeals.includes(foodId);
        return {
          ...p,
          approvedMeals: approved 
            ? p.approvedMeals.filter(id => id !== foodId)
            : [...p.approvedMeals, foodId],
          restrictedMeals: p.restrictedMeals.filter(id => id !== foodId) // remove from restricted if approved
        };
      }
      return p;
    }));
  };

  const toggleRestrictedFood = (patientId: string, foodId: string) => {
    setPatients(prev => prev.map(p => {
      if (p.id === patientId) {
        const restricted = p.restrictedMeals.includes(foodId);
        return {
          ...p,
          restrictedMeals: restricted 
            ? p.restrictedMeals.filter(id => id !== foodId)
            : [...p.restrictedMeals, foodId],
          approvedMeals: p.approvedMeals.filter(id => id !== foodId) // remove from approved if restricted
        };
      }
      return p;
    }));
  };

  // Filter food items
  const [filterVegOnly, setFilterVegOnly] = useState(false);
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [searchMealTerm, setSearchMealTerm] = useState('');

  const filteredMeals = foodItems.filter(item => {
    if (filterVegOnly && !item.isVeg) return false;
    if (selectedCategory !== 'All' && item.category !== selectedCategory) return false;
    if (searchMealTerm && !item.name.toLowerCase().includes(searchMealTerm.toLowerCase()) && !item.id.toLowerCase().includes(searchMealTerm.toLowerCase())) return false;
    return true;
  });

  return (
    <div id="healthcare-root" className="flex h-[880px] w-full bg-[#EAF6FF] text-[#1A1A1A] font-sans overflow-hidden">
      
      {/* SIDEBAR NAVIGATION: Premium Dark Blue Custom Slate */}
      <aside id="canteen-sidebar" className="w-[280px] bg-[#0F4C81] text-white flex flex-col shrink-0">
        <div className="p-6 border-b border-white/10">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-white rounded-xl flex items-center justify-center shadow-lg transform rotate-2">
              <span className="text-[#0F4C81] font-black text-2xl leading-none">+</span>
            </div>
            <div>
              <h1 className="text-lg font-bold leading-none tracking-tight">ApolloCare</h1>
              <span className="text-[10px] uppercase tracking-widest text-[#2A9DF4] font-bold">Canteen Mgmt</span>
            </div>
          </div>
          <p className="text-[10px] text-white/60 mt-2 font-medium italic">“Smart Nutrition for Hospitals”</p>
        </div>

        {/* Current Active Persona Widget */}
        <div className="p-4 bg-[#0F4C81]/80 border-b border-white/10">
          <div className="bg-white/5 p-3 rounded-xl border border-white/10">
            <p className="text-[9px] text-[#2A9DF4] uppercase font-black tracking-wider">Identified User Mode</p>
            {currentUser ? (
              <div className="flex items-center gap-3 mt-1.5 overflow-hidden">
                <img src={currentUser.avatar || "https://images.unsplash.com/photo-1559839734-2b71ea197ec2?auto=format&fit=crop&q=80&w=120"} alt="" className="w-9 h-9 rounded-full object-cover border border-[#2A9DF4]" />
                <div className="overflow-hidden">
                  <h4 className="text-xs font-bold truncate leading-tight text-white">{currentUser.fullName}</h4>
                  <p className="text-[10px] text-white/70 capitalize flex items-center gap-1">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-400"></span>
                    {currentUser.role} {currentUser.patientId && `(${currentUser.patientId})`}
                  </p>
                </div>
              </div>
            ) : (
              <div className="flex items-center gap-2 mt-1">
                <LogIn className="w-4 h-4 text-white/80" />
                <span className="text-xs text-white/80 italic">Not Checked In</span>
              </div>
            )}
          </div>
        </div>

        {/* Dynamic Sidebar Menus based on Role authorization */}
        <nav className="flex-1 p-4 space-y-1 overflow-y-auto">
          <p className="text-[9px] font-black tracking-widest uppercase text-white/40 mb-2 px-3">Primary Gateways</p>
          
          <button 
            id="btn-nav-landing-gate"
            onClick={() => {
              setActiveTab('home');
            }} 
            className={`w-full text-left rounded-lg px-4 py-2.5 text-xs font-semibold flex items-center gap-3 transition-all ${activeTab === 'home' ? 'bg-[#2A9DF4] text-white shadow-md' : 'text-white/80 hover:bg-white/5 hover:text-white'}`}
          >
            <Home className="w-4 h-4 text-sky-300 animate-pulse" />
            <span>Home Welcome Hub</span>
          </button>

          <button 
            id="btn-nav-menu"
            onClick={() => setActiveTab('food-menu')} 
            className={`w-full text-left rounded-lg px-4 py-2.5 text-xs font-semibold flex items-center gap-3 transition-all ${activeTab === 'food-menu' && currentUser ? 'bg-[#2A9DF4] text-white shadow-md' : 'text-white/80 hover:bg-white/5 hover:text-white'}`}
          >
            <Utensils className="w-4 h-4" />
            <span>Digital Canteen Menu</span>
          </button>

          <button 
            id="btn-nav-qr"
            onClick={() => setActiveTab('qr-scan')} 
            className={`w-full text-left rounded-lg px-4 py-2.5 text-xs font-semibold flex items-center gap-3 transition-all ${activeTab === 'qr-scan' ? 'bg-[#2A9DF4] text-white shadow-md' : 'text-white/80 hover:bg-white/5 hover:text-white'}`}
          >
            <QrCode className="w-4 h-4 text-emerald-400 animate-pulse" />
            <span>Bedside QR Scanner</span>
            <span className="ml-auto px-1.5 py-0.5 bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 text-[8px] font-black tracking-widest uppercase rounded">New</span>
          </button>

          <button 
            id="btn-nav-orders"
            onClick={() => setActiveTab('order-list')} 
            className={`w-full text-left rounded-lg px-4 py-2.5 text-xs font-semibold flex items-center gap-3 transition-all ${activeTab === 'order-list' ? 'bg-[#2A9DF4] text-white shadow-md' : 'text-white/80 hover:bg-white/5 hover:text-white'}`}
          >
            <ShoppingCart className="w-4 h-4" />
            <span>Live Order Tracker</span>
            {cart.length > 0 && (
              <span className="ml-auto w-4 h-4 bg-amber-400 text-black rounded-full flex items-center justify-center font-black text-[9px]">{cart.length}</span>
            )}
          </button>

          {/* Admin authorized modules */}
          {currentUser?.role === 'admin' && (
            <>
              <p className="text-[9px] font-black tracking-widest uppercase text-white/40 mt-4 mb-2 px-3">Canteen Admin Ops</p>
              <button 
                id="btn-nav-admin"
                onClick={() => setActiveTab('dashboard')} 
                className={`w-full text-left rounded-lg px-4 py-2.5 text-xs font-semibold flex items-center gap-3 transition-all ${activeTab === 'dashboard' ? 'bg-[#2A9DF4] text-white shadow-md' : 'text-white/80 hover:bg-white/5'}`}
              >
                <Activity className="w-4 h-4" />
                <span>Admin Command Board</span>
              </button>
              <button 
                id="btn-nav-patients"
                onClick={() => setActiveTab('manage-patients')} 
                className={`w-full text-left rounded-lg px-4 py-2.5 text-xs font-semibold flex items-center gap-3 transition-all ${activeTab === 'manage-patients' ? 'bg-[#2A9DF4] text-white shadow-md' : 'text-white/80 hover:bg-white/5'}`}
              >
                <Users className="w-4 h-4" />
                <span>Hospital Patient List</span>
              </button>
              <button 
                id="btn-nav-inventory"
                onClick={() => setActiveTab('manage-inventory')} 
                className={`w-full text-left rounded-lg px-4 py-2.5 text-xs font-semibold flex items-center gap-3 transition-all ${activeTab === 'manage-inventory' ? 'bg-[#2A9DF4] text-white shadow-md' : 'text-white/80 hover:bg-white/5'}`}
              >
                <Award className="w-4 h-4" />
                <span>Canteen Kitchen Inventory</span>
              </button>
            </>
          )}

          {/* Doctor authorized modules */}
          {currentUser?.role === 'doctor' && (
            <>
              <p className="text-[9px] font-black tracking-widest uppercase text-white/40 mt-4 mb-2 px-3">Doctor Ward Access</p>
              <button 
                onClick={() => setActiveTab('doctor-panel')} 
                className={`w-full text-left rounded-lg px-4 py-2.5 text-xs font-semibold flex items-center gap-3 transition-all ${activeTab === 'doctor-panel' ? 'bg-[#2A9DF4] text-white' : 'text-white/80 hover:bg-white/5'}`}
              >
                <Award className="w-4 h-4 text-emerald-300" />
                <span>Clinical Diet Assigns</span>
              </button>
            </>
          )}

          {/* Kitchen authorized modules */}
          {currentUser?.role === 'kitchen' && (
            <>
              <p className="text-[9px] font-black tracking-widest uppercase text-white/40 mt-4 mb-2 px-3">Kitchen Station</p>
              <button 
                onClick={() => setActiveTab('kitchen-panel')} 
                className={`w-full text-left rounded-lg px-4 py-2.5 text-xs font-semibold flex items-center gap-3 transition-all ${activeTab === 'kitchen-panel' ? 'bg-[#2A9DF4] text-white' : 'text-white/80 hover:bg-white/5'}`}
              >
                <Utensils className="w-4 h-4 text-orange-300" />
                <span>Food Prep Queue</span>
              </button>
            </>
          )}

          {/* Delivery authorized modules */}
          {currentUser?.role === 'delivery' && (
            <>
              <p className="text-[9px] font-black tracking-widest uppercase text-white/40 mt-4 mb-2 px-3">Logistics Dispatch</p>
              <button 
                onClick={() => setActiveTab('delivery-panel')} 
                className={`w-full text-left rounded-lg px-4 py-2.5 text-xs font-semibold flex items-center gap-3 transition-all ${activeTab === 'delivery-panel' ? 'bg-[#2A9DF4] text-white' : 'text-white/80 hover:bg-white/5'}`}
              >
                <Truck className="w-4 h-4 text-amber-300" />
                <span>Ward Delivery Ledger</span>
              </button>
            </>
          )}

          {/* General feedback entry for logged in items */}
          {currentUser && (
            <>
              <p className="text-[9px] font-black tracking-widest uppercase text-white/40 mt-4 mb-2 px-3">Quality Assurance</p>
              <button 
                onClick={() => setActiveTab('feedback-form')} 
                className={`w-full text-left rounded-lg px-4 py-2.5 text-xs font-semibold flex items-center gap-3 transition-all ${activeTab === 'feedback-form' ? 'bg-[#2A9DF4] text-white' : 'text-white/80 hover:bg-white/5'}`}
              >
                <MessageSquare className="w-4 h-4 text-teal-300" />
                <span>Log Complaint / Feedback</span>
              </button>
            </>
          )}
        </nav>

        {/* LOGOUT / RE-ROLE FAST CHANGER */}
        <div className="p-4 border-t border-white/10 space-y-3 bg-[#0F4C81]/40">
          <div>
            <label className="block text-[10px] text-white/60 font-medium mb-1">Fast Switch Session Role:</label>
            <select 
              value={currentUser?.username || ''} 
              onChange={(e) => handleLogin(e.target.value)}
              className="w-full bg-[#1b5d96] text-white text-[11px] rounded-md px-2 py-1.5 focus:outline-none border border-white/20"
            >
              <option value="" disabled>-- Choose Demo User --</option>
              <option value="admin">👨‍💼 Admin (Chief Overseer)</option>
              <option value="doc01">🩺 Dr. Anand (Cardiologist)</option>
              <option value="doc02">🥛 Dr. Meera (Dietician - Chief)</option>
              <option value="P101">🩼 Ramesh Kumawat (Diet: Cardiac)</option>
              <option value="P102">👵 Savitri Devi (Diet: Diabetic, Jain)</option>
              <option value="P104">🏥 Geeta Johri (Diet: ICU, Liquid)</option>
              <option value="staff01">🔬 Lab Staff (Wallet / Cafeteria)</option>
              <option value="visitor01">🚶 Attendant Visitor (Token counter)</option>
              <option value="kitchen01">🍳 Kitchen Chef (Cook Station)</option>
              <option value="delivery01">🚴 Sanjay Kumar (Logistics Agent)</option>
            </select>
          </div>

          <div className="flex gap-2">
            <button 
              onClick={syncDatabase} 
              className="flex-1 py-1 px-2 text-[10px] rounded bg-white/10 text-white font-medium hover:bg-white/20 flex items-center justify-center gap-1.5"
              title="Pull latest data from JSON storage"
            >
              <RefreshCw className="w-3 h-3" />
              <span>Full Sync</span>
            </button>
            {currentUser && (
              <button 
                onClick={handleLogout} 
                className="py-1 px-2 text-[10px] text-red-100 rounded hover:text-red-300 font-bold bg-[#8a2626]/20 hover:bg-[#8a2626]/40"
              >
                Sign Out
              </button>
            )}
          </div>
          <div className="text-center">
            <span className="text-[10px] opacity-40">ApolloCare v2.9 · Jaipur Cent</span>
          </div>
        </div>
      </aside>

      {/* MAIN LAYOUT CANVAS CONTAINER */}
      <main id="canteen-main" className="flex-1 flex flex-col overflow-hidden bg-[#EAF6FF]">
        {/* TOP STATUS HEADER BAR */}
        <header id="canteen-topheader" className="h-16 bg-white border-b border-blue-100 flex items-center justify-between px-8 shrink-0">
          <div className="flex items-center gap-4">
            <span className="text-[#0F4C81] font-extrabold text-base tracking-tight flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
              {activeTab === 'home' && 'ApolloCare Portal: Home Welcome Hub'}
              {activeTab === 'dashboard' && 'Apollo Care Jaipur: Admin Command Center'}
              {activeTab === 'manage-patients' && 'Clinical Ward Profiles'}
              {activeTab === 'manage-inventory' && 'Canteen Food Stocks Tracker'}
              {activeTab === 'food-menu' && 'ApolloCare Smart Cafeteria Menu'}
              {activeTab === 'order-list' && 'Client Orders & Delivery tracking'}
              {activeTab === 'doctor-panel' && 'Smart Metabolic Diet Prescriber'}
              {activeTab === 'kitchen-panel' && 'Therapeutic Cook Station Board'}
              {activeTab === 'delivery-panel' && 'Floor & Ward Dispatch Tracking'}
              {activeTab === 'feedback-form' && 'Client Feedback Logs & Complaints'}
            </span>
            <span id="label-live-tag" className="px-2.5 py-0.5 bg-green-100 text-green-700 text-[9px] font-black rounded uppercase tracking-wider">
              Live Connection
            </span>
          </div>

          <div className="flex items-center gap-4">
            <div className="text-right">
              <p className="text-[9px] text-gray-400 font-bold uppercase tracking-widest leading-none">Apollo System Time</p>
              <p className="text-xs font-semibold text-[#0F4C81] mt-1">{systemTime || 'May 27, 2026'}</p>
            </div>
            
            {currentUser && (
              <button 
                onClick={() => {
                  setActiveTab('home');
                }}
                className="px-3.5 py-1.5 bg-[#0F4C81]/10 hover:bg-[#0F4C81]/20 text-[#0F4C81] border border-blue-100 text-xs font-black rounded-xl transition-colors flex items-center gap-1.5 cursor-pointer animate-bounce"
                title="Go to Home Welcome Hub"
              >
                <Home className="w-3.5 h-3.5 text-[#0F4C81]" />
                <span className="hidden sm:inline">Go to Home</span>
              </button>
            )}

            {loading ? (
              <div className="w-8 h-8 bg-blue-50 rounded-full flex items-center justify-center animate-spin">
                <RefreshCw className="w-4 h-4 text-[#0F4C81]" />
              </div>
            ) : (
              <button onClick={syncDatabase} className="w-8 h-8 bg-blue-50 rounded-full flex items-center justify-center border border-blue-100 hover:bg-blue-100 transition-colors" title="Force database update">
                <RefreshCw className="w-4 h-4 text-[#0F4C81]" />
              </button>
            )}
          </div>
        </header>

        {/* PRIMARY WINDOW SCROLLABLE AREA */}
        <div id="canteen-scroller" className="flex-1 p-8 overflow-y-auto">
          
          {/* USER NOT SIGNED IN LOGIN GATEWAY (Fallback View) */}
          {!currentUser && activeTab !== 'qr-scan' && (
            <div className="max-w-4xl mx-auto my-12 bg-white rounded-3xl shadow-xl border border-blue-100 overflow-hidden">
              <div className="p-8 text-center border-b border-gray-100 bg-[#EAF6FF]/30">
                <Activity className="w-12 h-12 text-[#0F4C81] mx-auto mb-2" />
                <h2 className="text-2xl font-black text-[#0F4C81]">ApolloCare Canteen Portal</h2>
                <p className="text-xs text-gray-500 mt-1">Smart Hospital Nutrition, Ward Logistics & Companion Dining Terminal</p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-8 p-8 divide-y md:divide-y-0 md:divide-x divide-gray-100">
                
                {/* COLUMN 1: OFFICIAL REGISTERED USER & PATIENT GATEWAY */}
                <div className="space-y-6 pb-6 md:pb-0">
                  <div>
                    <h3 className="text-sm font-black text-gray-700 tracking-wider uppercase mb-1 flex items-center gap-1.5">
                      <ShieldAlert className="w-4 h-4 text-blue-500" />
                      <span>Staff & Patient Sign-In</span>
                    </h3>
                    <p className="text-[11px] text-gray-400">Access registered wards, clinical metabolic trackers, and standard kitchen schedules.</p>
                  </div>

                  {/* QUICK CAM HANDSHAKE FOR BEDSIDE PATIENTS */}
                  <div className="p-1 bg-emerald-50 rounded-xl border border-emerald-100">
                    <button 
                      onClick={() => setActiveTab('qr-scan')} 
                      className="w-full bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-black py-2.5 rounded-lg flex items-center justify-center gap-2 shadow-sm cursor-pointer transition-all border-0"
                    >
                      <Camera className="w-4 h-4 text-white" />
                      <span>Bedside Wristband Scan ordering</span>
                    </button>
                  </div>

                  <div className="text-left space-y-2">
                    <label className="block text-xs font-bold text-gray-600">Enter Patient ID Code or Staff Username:</label>
                    <div className="flex gap-2">
                      <input 
                        type="text" 
                        value={loginInput} 
                        onChange={e => setLoginInput(e.target.value)} 
                        placeholder="e.g. admin, P101, staff01" 
                        className="flex-1 bg-gray-50 border border-gray-205 rounded-lg px-3 py-2 text-xs focus:outline-none focus:ring-2 focus:ring-[#2A9DF4]"
                      />
                      <button onClick={() => handleLogin(loginInput)} className="bg-[#0F4C81] hover:bg-[#1b5d96] text-white text-xs font-bold px-4 rounded-lg cursor-pointer border-0">
                        Check In
                      </button>
                    </div>
                    {loginError && <p className="text-xs text-red-500 font-semibold">❌ {loginError}</p>}
                  </div>

                  <div className="pt-4 border-t border-gray-100">
                    <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest mb-2">Instant Demo Session Roles</p>
                    <div className="grid grid-cols-2 gap-2 text-left">
                      <button onClick={() => handleLogin('admin')} className="p-2 border border-blue-50 bg-blue-50/40 rounded-lg text-[10px] font-medium hover:bg-blue-50 text-gray-755 text-left">👨‍💼 admin (Chief Admin)</button>
                      <button onClick={() => handleLogin('doc02')} className="p-2 border border-blue-50 bg-blue-50/40 rounded-lg text-[10px] font-medium hover:bg-blue-50 text-gray-755 text-left">🩺 doc02 (Dietician)</button>
                      <button onClick={() => handleLogin('P101')} className="p-2 border border-blue-50 bg-blue-50/40 rounded-lg text-[10px] font-medium hover:bg-blue-50 text-gray-755 text-left">🩼 P101 (Ramesh BP)</button>
                      <button onClick={() => handleLogin('P104')} className="p-2 border border-blue-50 bg-blue-50/40 rounded-lg text-[10px] font-medium hover:bg-blue-50 text-gray-755 text-left">🏥 P104 (Geeta ICU)</button>
                    </div>
                  </div>
                </div>

                {/* COLUMN 2: VISITORS, LOUNGE PATIENTS & WALK-INS FAST PASS */}
                <div className="space-y-6 pt-6 md:pt-0 md:pl-8">
                  <div>
                    <h3 className="text-sm font-black text-[#0F4C81] tracking-wider uppercase mb-1 flex items-center gap-1.5">
                      <UserCheck className="w-4 h-4 text-[#2A9DF4]" />
                      <span>Visitor & Attendant Self-Service</span>
                    </h3>
                    <p className="text-[11px] text-gray-400">No account required. Register your location to trigger immediate counter or tableside orders.</p>
                  </div>

                  <form onSubmit={handleVisitorRegister} className="space-y-3 text-left">
                    <div>
                      <label className="block text-[10.5px] font-bold text-gray-650 mb-1">Your Full Name:</label>
                      <div className="relative">
                        <UserIcon className="absolute left-2.5 top-2.5 w-3.5 h-3.5 text-gray-400" />
                        <input 
                          type="text" 
                          required
                          value={visitorName}
                          onChange={e => setVisitorName(e.target.value)}
                          placeholder="e.g. Mohit Sharma" 
                          className="w-full bg-gray-50 border border-gray-205 rounded-lg pl-8 pr-3 py-2 text-xs focus:outline-none focus:ring-2 focus:ring-[#2A9DF4]"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-[10.5px] font-bold text-gray-650 mb-1">Mobile Number (Optional):</label>
                      <input 
                        type="tel" 
                        value={visitorPhone}
                        onChange={e => setVisitorPhone(e.target.value)}
                        placeholder="e.g. +91 94140 91024" 
                        className="w-full bg-gray-50 border border-gray-205 rounded-lg px-3 py-2 text-xs focus:outline-none focus:ring-2 focus:ring-[#2A9DF4]"
                      />
                    </div>

                    <div>
                      <label className="block text-[10.5px] font-bold text-gray-650 mb-1">Canteen Delivery/Serving Location:</label>
                      <div className="flex gap-2">
                        <button 
                          type="button"
                          onClick={() => setVisitorServingMode('counter')}
                          className={`flex-1 py-1.5 rounded text-[10.5px] font-bold border transition-colors ${visitorServingMode === 'counter' ? 'bg-[#0F4C81] text-white border-[#0F4C81]' : 'bg-gray-50 text-gray-650 border-gray-200'}`}
                        >
                          Self-Counter
                        </button>
                        <button 
                          type="button"
                          onClick={() => setVisitorServingMode('table')}
                          className={`flex-1 py-1.5 rounded text-[10.5px] font-bold border transition-colors ${visitorServingMode === 'table' ? 'bg-[#0F4C81] text-white border-[#0F4C81]' : 'bg-gray-50 text-gray-650 border-gray-200'}`}
                        >
                          Tableside
                        </button>
                        <button 
                          type="button"
                          onClick={() => setVisitorServingMode('bedside')}
                          className={`flex-1 py-1.5 rounded text-[10.5px] font-bold border transition-colors ${visitorServingMode === 'bedside' ? 'bg-[#0F4C81] text-white border-[#0F4C81]' : 'bg-gray-50 text-gray-650 border-gray-200'}`}
                        >
                          Bedside Ward
                        </button>
                      </div>
                    </div>

                    {visitorServingMode === 'table' && (
                      <div className="p-2.5 bg-blue-50/50 rounded-lg border border-blue-100">
                        <label className="block text-[10px] font-bold text-blue-800 mb-1">Select Cafeteria Table / Seating Lounge:</label>
                        <select 
                          value={visitorTableSelect}
                          onChange={e => setVisitorTableSelect(e.target.value)}
                          className="w-full bg-white border border-gray-200 p-1 text-xs rounded"
                        >
                          <option value="Table 1 (North Area)">Table 1 (North Area)</option>
                          <option value="Table 2 (Gardenside)">Table 2 (Gardenside)</option>
                          <option value="Table 3 (Bento Lounge)">Table 3 (Bento Lounge / Row B)</option>
                          <option value="Table 4 (Special ICU Corridor Lounge)">Table 4 (ICU Waiting Lobby Area)</option>
                          <option value="Table 5 (General Courtyard)">Table 5 (General Courtyard View)</option>
                        </select>
                      </div>
                    )}

                    {visitorServingMode === 'bedside' && (
                      <div className="p-2.5 bg-purple-50/50 rounded-lg border border-purple-100">
                        <label className="block text-[10px] font-bold text-purple-800 mb-1">Whose attendant are you? (Patient Ward link):</label>
                        <select 
                          value={visitorAssociatedPatient}
                          onChange={e => setVisitorAssociatedPatient(e.target.value)}
                          className="w-full bg-white border border-gray-200 p-1 text-xs rounded"
                        >
                          <option value="">-- Generic Walker / No Bed Link --</option>
                          {patients.map(p => (
                            <option key={p.id} value={p.id}>{p.id} - {p.name} ({p.room} · {p.ward})</option>
                          ))}
                        </select>
                      </div>
                    )}

                    <button 
                      type="submit" 
                      className="w-full py-2.5 bg-[#2A9DF4] hover:bg-blue-600 text-white rounded-lg text-xs font-black shadow-md uppercase tracking-wider flex items-center justify-center gap-1.5 cursor-pointer border-0 mt-2"
                    >
                      <Ticket className="w-4 h-4 text-white" />
                      <span>Generate Visitor Dining pass 🎟️</span>
                    </button>
                  </form>
                </div>

              </div>
            </div>
          )}

          {/* RENDERS THE QR SCANNER COMPONENT (Accessible to both Guest Bedside scanners and Checked In users) */}
          {activeTab === 'qr-scan' && (
            <div className="space-y-6">
              <div className="bg-white p-6 rounded-3xl border border-blue-100 shadow-sm">
                <div className="flex justify-between items-center pb-4 border-b border-gray-100 mb-6">
                  <div>
                    <h1 className="text-xl font-extrabold text-[#0F4C81] flex items-center gap-2">
                      <QrCode className="w-6 h-6 text-[#2A9DF4]" />
                      <span>ApolloCare Bedside QR Portal</span>
                    </h1>
                    <p className="text-xs text-gray-400 font-medium">Scan patients' bedside wristbands, food tray item cards, or relative pickup tokens</p>
                  </div>
                  {!currentUser && (
                    <button 
                      onClick={() => setActiveTab('food-menu')} 
                      className="px-4 py-2 bg-gray-100 hover:bg-gray-200 text-gray-700 text-xs font-extrabold rounded-xl"
                    >
                      Back to Standard Page Check-In
                    </button>
                  )}
                </div>

                <QRScannerView 
                  onScan={handleQRScan}
                  patients={patients}
                  foodItems={foodItems}
                  orders={orders}
                  currentUser={currentUser}
                  qrFeedbacks={qrFeedbacks}
                  onClearFeedback={() => setQrFeedbacks(null)}
                />
              </div>
            </div>
          )}

          {currentUser && (
            <>
              {/* HOME PORTAL & WELCOME HUB */}
              {activeTab === 'home' && (
                <div id="welcome-home-hub" className="space-y-8 animate-fadeIn">
                  {/* Hero banner card */}
                  <div className="bg-gradient-to-r from-[#0F4C81] to-[#2A9DF4] text-white p-8 rounded-3xl shadow-lg relative overflow-hidden">
                    <div className="absolute right-0 top-0 bottom-0 opacity-10 flex items-center pr-8 pointer-events-none">
                      <Activity className="w-64 h-64 text-white font-black" />
                    </div>
                    <div className="relative z-10 space-y-3">
                      <div className="flex items-center gap-2">
                        <span className="px-2.5 py-0.5 bg-white/20 text-white text-[9px] font-black uppercase rounded tracking-widest leading-none bg-blue-500/30 border border-blue-400/30">
                          Active Companion Session
                        </span>
                        <span className="text-white/80 text-xs">· ID Tag: {currentUser.username}</span>
                      </div>
                      <h1 className="text-2xl md:text-3xl font-black tracking-tight font-sans">
                        Namaste, {currentUser.fullName}!
                      </h1>
                      <p className="text-xs md:text-sm text-sky-100 max-w-xl leading-relaxed">
                        Welcome back to the ApolloCare Smart Food & Therapeutic Ward Logistics Suite. Use your personalized quick shortcuts below to navigate all canteen modules, order customized meals, or run bedside log audits.
                      </p>
                    </div>
                  </div>

                  {/* Top Stats of Balance & Roles */}
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                    <div className="bg-white p-6 rounded-2xl border border-blue-50 shadow-sm flex items-center justify-between">
                      <div>
                        <p className="text-[10px] text-gray-400 font-bold uppercase tracking-widest">Your Account Role</p>
                        <h4 className="text-sm font-black text-[#0F4C81] capitalize mt-1.5 flex items-center gap-1.5">
                          {currentUser.role === 'admin' ? '💼 Chief Admin' :
                           currentUser.role === 'doctor' ? '🩺 Ward Dietician' :
                           currentUser.role === 'kitchen' ? '🍳 Kitchen Chef' :
                           currentUser.role === 'delivery' ? '🚴 Floor Dispatch Courier' :
                           currentUser.role === 'visitor' ? '🚶 Companion Attendant' : '🩼 Patient'}
                        </h4>
                      </div>
                      <div className="p-2.5 bg-blue-50 rounded-xl">
                        <UserIcon className="w-5 h-5 text-[#0F4C81]" />
                      </div>
                    </div>

                    <div className="bg-white p-6 rounded-2xl border border-blue-50 shadow-sm flex items-center justify-between">
                      <div>
                        <p className="text-[10px] text-gray-400 font-bold uppercase tracking-widest">Current Ward/Location</p>
                        <h4 className="text-xs font-bold text-gray-800 mt-1.5 truncate max-w-[200px]">
                          {currentUser.wardNumber || 'General Area Pickup'}
                        </h4>
                        <p className="text-[10px] text-gray-400 mt-0.5">Room ID: {currentUser.roomNumber || 'Counter-pickup'}</p>
                      </div>
                      <div className="p-2.5 bg-sky-50 rounded-xl">
                        <Home className="w-5 h-5 text-sky-600" />
                      </div>
                    </div>

                    <div className="bg-white p-6 rounded-2xl border border-blue-50 shadow-sm flex items-center justify-between">
                      <div>
                        <p className="text-[10px] text-gray-400 font-bold uppercase tracking-widest font-mono">Smart Wallet Balance</p>
                        <h4 className="text-lg font-extrabold text-emerald-600 mt-1">
                          ₹{currentUser.walletBalance ?? 1000}
                        </h4>
                        <p className="text-[9px] text-gray-400 mt-0.5">Linked Canteen Pass Credit</p>
                      </div>
                      <div className="p-2.5 bg-emerald-50 rounded-xl">
                        <CreditCard className="w-5 h-5 text-emerald-600" />
                      </div>
                    </div>
                  </div>

                  {/* Primary System Navigation Grid */}
                  <div>
                    <h3 className="text-xs font-black text-gray-500 uppercase tracking-wider mb-4">
                      Permitted Services & Shortcuts
                    </h3>
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                      
                      {/* Standard User & Companion shortcuts */}
                      <button 
                        onClick={() => setActiveTab('food-menu')}
                        className="p-5 bg-white rounded-2xl border border-blue-100 hover:border-[#2A9DF4] transition-all cursor-pointer shadow-sm hover:shadow group text-left block w-full focus:outline-none"
                      >
                        <div className="w-10 h-10 bg-amber-50 text-amber-600 rounded-xl flex items-center justify-center mb-4 group-hover:scale-105 transition-transform">
                          <Utensils className="w-5 h-5" />
                        </div>
                        <h4 className="font-bold text-gray-800 text-sm">Explore Food Menu</h4>
                        <p className="text-xs text-gray-500 mt-1 leading-relaxed">Browse healthy diabetic/low-sodium meals, configure allergy parameters, and place counter pickup or tableside orders.</p>
                        <div className="mt-4 text-[#2A9DF4] flex items-center gap-1 text-[11px] font-bold">
                          <span>Browse Menu</span>
                          <ChevronRight className="w-3.5 h-3.5" />
                        </div>
                      </button>

                      <button 
                        onClick={() => setActiveTab('order-list')}
                        className="p-5 bg-white rounded-2xl border border-blue-100 hover:border-[#2A9DF4] transition-all cursor-pointer shadow-sm hover:shadow group text-left block w-full focus:outline-none"
                      >
                        <div className="w-10 h-10 bg-blue-50 text-blue-600 rounded-xl flex items-center justify-center mb-4 group-hover:scale-105 transition-transform">
                          <ShoppingCart className="w-5 h-5" />
                        </div>
                        <h4 className="font-bold text-gray-800 text-sm">Track My Orders</h4>
                        <p className="text-xs text-gray-500 mt-1 leading-relaxed">Check preparation stage, view OTP verified security numbers, and track floor courier delivery status in real-time.</p>
                        <div className="mt-4 text-[#2A9DF4] flex items-center gap-1 text-[11px] font-bold">
                          <span>View Orders</span>
                          <ChevronRight className="w-3.5 h-3.5" />
                        </div>
                      </button>

                      <button 
                        onClick={() => setActiveTab('qr-scan')}
                        className="p-5 bg-white rounded-2xl border border-blue-100 hover:border-[#2A9DF4] transition-all cursor-pointer shadow-sm hover:shadow group text-left block w-full focus:outline-none"
                      >
                        <div className="w-10 h-10 bg-emerald-50 text-emerald-600 rounded-xl flex items-center justify-center mb-4 group-hover:scale-105 transition-transform">
                          <QrCode className="w-5 h-5" />
                        </div>
                        <h4 className="font-bold text-gray-800 text-sm">Bedside Wristband Scanner</h4>
                        <p className="text-xs text-gray-500 mt-1 leading-relaxed">Instantly login dynamic companion systems or view matching patient meal sheets by scanning QR code wristbands.</p>
                        <div className="mt-4 text-emerald-600 flex items-center gap-1 text-[11px] font-bold">
                          <span>Open Camera</span>
                          <ChevronRight className="w-3.5 h-3.5" />
                        </div>
                      </button>

                      {/* Admin shortcuts */}
                      {currentUser.role === 'admin' && (
                        <>
                          <button 
                            onClick={() => setActiveTab('dashboard')}
                            className="p-5 bg-white rounded-2xl border border-indigo-100 hover:border-indigo-600 transition-all cursor-pointer shadow-sm hover:shadow group text-left block w-full focus:outline-none"
                          >
                            <div className="w-10 h-10 bg-indigo-50 text-indigo-600 rounded-xl flex items-center justify-center mb-4 group-hover:scale-105 transition-transform">
                              <Activity className="w-5 h-5" />
                            </div>
                            <h4 className="font-bold text-indigo-950 text-sm">Chief Admin Terminal</h4>
                            <p className="text-xs text-gray-500 mt-1 leading-relaxed">Supervise daily sales registers, change cooking priorities, trigger instant custom items, and check ward metrics.</p>
                            <div className="mt-4 text-indigo-600 flex items-center gap-1 text-[11px] font-bold">
                              <span>Enter Command Board</span>
                              <ChevronRight className="w-3.5 h-3.5" />
                            </div>
                          </button>

                          <button 
                            onClick={() => setActiveTab('manage-patients')}
                            className="p-5 bg-white rounded-2xl border border-pink-100 hover:border-pink-600 transition-all cursor-pointer shadow-sm hover:shadow group text-left block w-full focus:outline-none"
                          >
                            <div className="w-10 h-10 bg-pink-50 text-pink-600 rounded-xl flex items-center justify-center mb-4 group-hover:scale-105 transition-transform">
                              <Heart className="w-5 h-5" />
                            </div>
                            <h4 className="font-bold text-pink-950 text-sm">Ward Medical Profiles</h4>
                            <p className="text-xs text-gray-500 mt-1 leading-relaxed">Monitor metabolic restrictives, patient bed occupancy status, and read AI automatic dietary guidelines for risk validation.</p>
                            <div className="mt-4 text-pink-600 flex items-center gap-1 text-[11px] font-bold">
                              <span>Open Profiles</span>
                              <ChevronRight className="w-3.5 h-3.5" />
                            </div>
                          </button>

                          <button 
                            onClick={() => setActiveTab('manage-inventory')}
                            className="p-5 bg-white rounded-2xl border border-orange-100 hover:border-orange-600 transition-all cursor-pointer shadow-sm hover:shadow group text-left block w-full focus:outline-none"
                          >
                            <div className="w-10 h-10 bg-orange-50 text-orange-600 rounded-xl flex items-center justify-center mb-4 group-hover:scale-105 transition-transform">
                              <AlertTriangle className="w-5 h-5" />
                            </div>
                            <h4 className="font-bold text-orange-950 text-sm">Food Stock & Inventory</h4>
                            <p className="text-xs text-gray-500 mt-1 leading-relaxed">Stock limits, ingredient replenishments, warnings, audits, and real-time alerts for low-level critical kitchen items.</p>
                            <div className="mt-4 text-orange-600 flex items-center gap-1 text-[11px] font-bold">
                              <span>Adjust stock</span>
                              <ChevronRight className="w-3.5 h-3.5" />
                            </div>
                          </button>
                        </>
                      )}

                      {/* Doctor shortcuts */}
                      {currentUser.role === 'doctor' && (
                        <button 
                          onClick={() => setActiveTab('doctor-panel')}
                          className="p-5 bg-white rounded-2xl border border-teal-100 hover:border-teal-600 transition-all cursor-pointer shadow-sm hover:shadow group text-left block w-full focus:outline-none"
                        >
                          <div className="w-10 h-10 bg-teal-50 text-teal-600 rounded-xl flex items-center justify-center mb-4 group-hover:scale-105 transition-transform">
                            <FileText className="w-5 h-5" />
                          </div>
                          <h4 className="font-bold text-teal-950 text-sm">Diet Prescriber Station</h4>
                          <p className="text-xs text-gray-500 mt-1 leading-relaxed">Create customized therapeutic meal schedules, write ward dietary guidelines, and check patient metadata.</p>
                          <div className="mt-4 text-teal-600 flex items-center gap-1 text-[11px] font-bold">
                            <span>Open Prescriber</span>
                            <ChevronRight className="w-3.5 h-3.5" />
                          </div>
                        </button>
                      )}

                      {/* Kitchen shortcuts */}
                      {currentUser.role === 'kitchen' && (
                        <button 
                          onClick={() => setActiveTab('kitchen-panel')}
                          className="p-5 bg-white rounded-2xl border border-yellow-100 hover:border-yellow-600 transition-all cursor-pointer shadow-sm hover:shadow group text-left block w-full focus:outline-none"
                        >
                          <div className="w-10 h-10 bg-yellow-50 text-yellow-600 rounded-xl flex items-center justify-center mb-4 group-hover:scale-105 transition-transform">
                            <Activity className="w-5 h-5" />
                          </div>
                          <h4 className="font-bold text-yellow-950 text-sm">Therapeutic Kitchen Queue</h4>
                          <p className="text-xs text-gray-500 mt-1 leading-relaxed">Manage preparation phases, cooking tags, liquid diets, and high-protein therapeutic food components.</p>
                          <div className="mt-4 text-yellow-600 flex items-center gap-1 text-[11px] font-bold">
                            <span>Open Cook Status</span>
                            <ChevronRight className="w-3.5 h-3.5" />
                          </div>
                        </button>
                      )}

                      {/* Logistics Delivery shortcuts */}
                      {currentUser.role === 'delivery' && (
                        <button 
                          onClick={() => setActiveTab('delivery-panel')}
                          className="p-5 bg-white rounded-2xl border border-cyan-100 hover:border-cyan-600 transition-all cursor-pointer shadow-sm hover:shadow group text-left block w-full focus:outline-none"
                        >
                          <div className="w-10 h-10 bg-cyan-50 text-cyan-600 rounded-xl flex items-center justify-center mb-4 group-hover:scale-105 transition-transform">
                            <CheckCircle2 className="w-5 h-5" />
                          </div>
                          <h4 className="font-bold text-cyan-950 text-sm">Floor Dispatch Hub</h4>
                          <p className="text-xs text-gray-500 mt-1 leading-relaxed">Verify nurse/patient delivery with secure OTP logins, check bed coordinates, and manage dispatch times.</p>
                          <div className="mt-4 text-cyan-600 flex items-center gap-1 text-[11px] font-bold">
                            <span>Enter Dispatcher</span>
                            <ChevronRight className="w-3.5 h-3.5" />
                          </div>
                        </button>
                      )}

                      <button 
                        onClick={() => setActiveTab('feedback-form')}
                        className="p-5 bg-white rounded-2xl border border-gray-150 hover:border-[#2A9DF4] transition-all cursor-pointer shadow-sm hover:shadow group text-left block w-full focus:outline-none"
                      >
                        <div className="w-10 h-10 bg-red-50 text-red-600 rounded-xl flex items-center justify-center mb-4 group-hover:scale-105 transition-transform">
                          <MessageSquare className="w-5 h-5" />
                        </div>
                        <h4 className="font-bold text-gray-800 text-sm font-sans">Reviews & Quality Logs</h4>
                        <p className="text-xs text-gray-500 mt-1 leading-relaxed">Submit high-contrast quality stars, post cooking criticism or delivery speed complaints, and read hospital responses.</p>
                        <div className="mt-4 text-[#2A9DF4] flex items-center gap-1 text-[11px] font-bold">
                          <span>Submit Review</span>
                          <ChevronRight className="w-3.5 h-3.5" />
                        </div>
                      </button>

                    </div>
                  </div>

                  {/* Active Station Node Status */}
                  <div className="bg-emerald-50 border border-emerald-100 p-5 rounded-2xl flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-emerald-800">
                    <div className="flex items-center gap-3">
                      <span className="w-2.5 h-2.5 bg-emerald-500 rounded-full animate-pulse"></span>
                      <div>
                        <strong className="font-bold">Apollo Care Integrated Live Node: Connected</strong>
                        <p className="text-[10px] text-emerald-600 mt-0.5">Real-time local JSON storage synced correctly.</p>
                      </div>
                    </div>
                    <button 
                      onClick={() => handleLogout()}
                      className="px-5 py-2.5 bg-red-600 hover:bg-red-700 text-white rounded-xl font-bold tracking-wide text-xs cursor-pointer border-0 shadow-sm transition-all whitespace-nowrap"
                    >
                      Sign Out Session
                    </button>
                  </div>
                </div>
              )}

              {/* MODULE 1: ADMIN GLOBAL DASHBOARD */}
              {activeTab === 'dashboard' && currentUser.role === 'admin' && (
                <div className="space-y-8">
                  {/* Top Stats Widget Cards Grid */}
                  <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
                    <div className="bg-white p-5 rounded-2xl shadow-sm border border-blue-50 hover:shadow-md transition-shadow">
                      <p className="text-[11px] text-gray-400 font-bold uppercase tracking-widest mb-1">Total System Orders</p>
                      <div className="flex items-end justify-between">
                        <h3 className="text-3xl font-extrabold text-[#0F4C81]">{orders.length}</h3>
                        <span className="text-xs text-green-600 bg-green-50 px-2 py-0.5 rounded-full font-bold">+15% today</span>
                      </div>
                    </div>
                    <div className="bg-white p-5 rounded-2xl shadow-sm border border-blue-50 hover:shadow-md transition-shadow">
                      <p className="text-[11px] text-gray-400 font-bold uppercase tracking-widest mb-1">Today's Revenue</p>
                      <div className="flex items-end justify-between">
                        <h3 className="text-3xl font-extrabold text-[#2A9DF4]">₹{orders.filter(o => o.orderStatus !== 'Cancelled').reduce((a, b) => a + b.totalPrice, 0)}</h3>
                        <span className="text-[10px] text-gray-400 font-medium">Accumulating</span>
                      </div>
                    </div>
                    <div className="bg-white p-5 rounded-2xl shadow-sm border border-blue-50 hover:shadow-md transition-shadow">
                      <p className="text-[11px] text-gray-400 font-bold uppercase tracking-widest mb-1">Registered Patients</p>
                      <div className="flex items-end justify-between">
                        <h3 className="text-3xl font-extrabold text-emerald-600">{patients.length}</h3>
                        <span className="text-xs text-blue-600 bg-blue-50 px-2 py-0.5 rounded-full">100% cataloged</span>
                      </div>
                    </div>
                    <div className="bg-white p-5 rounded-2xl shadow-sm border border-blue-50 hover:shadow-md transition-shadow">
                      <p className="text-[11px] text-gray-400 font-bold uppercase tracking-widest mb-1">Stock Alerts</p>
                      <div className="flex items-end justify-between">
                        <h3 className="text-3xl font-extrabold text-red-500">
                          {inventory.filter(i => i.stock <= i.minimumRequired).length}
                        </h3>
                        <span className="text-[10px] text-red-600 bg-red-50 px-2.5 py-0.5 rounded-full font-bold">Needs Order</span>
                      </div>
                    </div>
                  </div>

                  {/* Active Orders List Control Table for Admins */}
                  <div className="bg-white rounded-3xl shadow-sm border border-blue-50 overflow-hidden">
                    <div className="p-6 border-b border-blue-50 flex items-center justify-between bg-gray-50/50">
                      <div>
                        <h2 className="font-bold text-gray-800 text-sm">Real-time Global Orders Registry</h2>
                        <p className="text-xs text-gray-400">Manage payment parameters, ward verification numbers, and chef status</p>
                      </div>
                      <button onClick={handleDownloadCSV} className="bg-[#0F4C81] text-white hover:bg-[#1b5d96] text-xs font-bold py-1.5 px-3 rounded-lg flex items-center gap-2">
                        <Download className="w-3.5 h-3.5" />
                        <span>Export CSV Ledger</span>
                      </button>
                    </div>

                    <div className="p-4">
                      <div className="overflow-x-auto">
                        <table className="w-full text-left text-xs">
                          <thead>
                            <tr className="text-gray-400 border-b border-gray-100 uppercase tracking-widest">
                              <th className="pb-3 px-2">Order ID</th>
                              <th className="pb-3 px-2">Client / Focus Room</th>
                              <th className="pb-3 px-2">Meals Included</th>
                              <th className="pb-3 px-2">Total Paid</th>
                              <th className="pb-3 px-2">Status Trigger</th>
                              <th className="pb-3 px-2">Delivery Track</th>
                              <th className="pb-3 px-2">Logistics Verified</th>
                            </tr>
                          </thead>
                          <tbody>
                            {orders.map((order, idx) => (
                              <tr key={order.id || idx} className="border-b border-gray-50 hover:bg-gray-50/50">
                                <td className="py-3 px-2 font-mono font-bold text-[#0F4C81]">{order.id}</td>
                                <td className="py-3 px-2">
                                  <div className="font-bold text-gray-800">{order.fullName}</div>
                                  <div className="text-[10px] text-gray-400">
                                    {order.userRole === 'patient' ? `Ward: ${order.wardNumber} | Room: ${order.roomNumber}` : `Staff Café Delivery`}
                                  </div>
                                </td>
                                <td className="py-3 px-2 max-w-[200px]">
                                  {order.items.map((it, i) => (
                                    <div key={i} className="font-medium text-gray-600 truncate">
                                      • {it.name} (x{it.quantity})
                                    </div>
                                  ))}
                                </td>
                                <td className="py-3 px-2">
                                  <span className="font-bold text-[#0F4C81]">₹{order.totalPrice}</span>
                                  <div className="text-[9px] text-emerald-600 font-bold">{order.paymentMethod} • {order.paymentStatus}</div>
                                </td>
                                <td className="py-3 px-2">
                                  <select 
                                    value={order.orderStatus} 
                                    onChange={(e) => handleUpdateOrderStatus(order.id, e.target.value)}
                                    className="bg-blue-50 border border-blue-100 rounded px-1.5 py-0.5 font-bold text-[#0F4C81]"
                                  >
                                    <option value="Pending">🔴 Pending</option>
                                    <option value="Accepted">🔵 Accepted</option>
                                    <option value="Preparing">🟠 Preparing</option>
                                    <option value="Out for delivery">🚀 Out for delivery</option>
                                    <option value="Delivered">✔️ Delivered</option>
                                    <option value="Cancelled">❌ Cancelled</option>
                                  </select>
                                </td>
                                <td className="py-3 px-2">
                                  <div className="text-[10px] text-gray-400 font-mono">Token: {order.token}</div>
                                  <div className="text-[9px] font-bold text-[#2A9DF4]">Est: {order.estimatedDeliveryTime || '25 mins'}</div>
                                </td>
                                <td className="py-3 px-2">
                                  {order.otpVerification ? (
                                    <span className="bg-gray-100 text-gray-700 px-1.5 py-0.5 rounded font-mono font-black text-[10px]">OTP: {order.otpVerification}</span>
                                  ) : (
                                    <span className="text-gray-400">N/A (Cash Pickup)</span>
                                  )}
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  </div>

                  {/* Two Column Grid for Registration and Operations */}
                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                    {/* Add Foods Panel Form */}
                    <div className="bg-white p-6 rounded-3xl shadow-sm border border-blue-50">
                      <div className="border-b border-gray-100 pb-3 mb-4">
                        <h3 className="font-bold text-[#0F4C81] text-sm flex items-center gap-2">
                          <PlusCircle className="w-4 h-4" />
                          <span>Add New Canteen Meal Option</span>
                        </h3>
                        <p className="text-xs text-gray-400">Specify nutritional elements and restrictive tags to avoid clinical mismatching.</p>
                      </div>

                      <form onSubmit={handleAddMeal} className="space-y-4 text-xs">
                        <div className="grid grid-cols-2 gap-4">
                          <div>
                            <label className="block text-gray-500 font-bold mb-1">Meal Code (Unique ID):</label>
                            <input 
                              type="text" 
                              placeholder="e.g. M41" 
                              value={newMeal.id}
                              onChange={e => setNewMeal({ ...newMeal, id: e.target.value })}
                              className="w-full bg-gray-50 border border-gray-200 rounded-lg p-2 focus:outline-none"
                            />
                          </div>
                          <div>
                            <label className="block text-gray-500 font-bold mb-1">Full Meal Name:</label>
                            <input 
                              type="text" 
                              placeholder="e.g. Low Sodium Tomato Soup" 
                              value={newMeal.name}
                              onChange={e => setNewMeal({ ...newMeal, name: e.target.value, displayName: e.target.value })}
                              className="w-full bg-gray-50 border border-gray-200 rounded-lg p-2 focus:outline-none"
                            />
                          </div>
                        </div>

                        <div className="grid grid-cols-4 gap-2">
                          <div>
                            <label className="block text-gray-500 mb-0.5">Calories:</label>
                            <input type="number" value={newMeal.calories} onChange={e => setNewMeal({ ...newMeal, calories: Number(e.target.value) })} className="w-full bg-gray-50 border p-1" />
                          </div>
                          <div>
                            <label className="block text-gray-500 mb-0.5">Protein (g):</label>
                            <input type="number" value={newMeal.protein} onChange={e => setNewMeal({ ...newMeal, protein: Number(e.target.value) })} className="w-full bg-gray-50 border p-1" />
                          </div>
                          <div>
                            <label className="block text-gray-500 mb-0.5">Carbs (g):</label>
                            <input type="number" value={newMeal.carbs} onChange={e => setNewMeal({ ...newMeal, carbs: Number(e.target.value) })} className="w-full bg-gray-50 border p-1" />
                          </div>
                          <div>
                            <label className="block text-gray-500 mb-0.5">Price (₹):</label>
                            <input type="number" value={newMeal.price} onChange={e => setNewMeal({ ...newMeal, price: Number(e.target.value) })} className="w-full bg-gray-50 border p-1" />
                          </div>
                        </div>

                        <div className="grid grid-cols-3 gap-2">
                          <div>
                            <label className="block text-gray-500 mb-0.5">Sugar (g):</label>
                            <input type="number" value={newMeal.sugar} onChange={e => setNewMeal({ ...newMeal, sugar: Number(e.target.value) })} className="w-full bg-gray-50 border p-1" />
                          </div>
                          <div>
                            <label className="block text-gray-500 mb-0.5">Sodium (mg):</label>
                            <input type="number" value={newMeal.sodium} onChange={e => setNewMeal({ ...newMeal, sodium: Number(e.target.value) })} className="w-full bg-gray-50 border p-1" />
                          </div>
                          <div>
                            <label className="block text-gray-500 mb-0.5">Category:</label>
                            <select value={newMeal.category} onChange={e => setNewMeal({ ...newMeal, category: e.target.value as any })} className="w-full bg-gray-50 border p-1">
                              <option value="Breakfast">Breakfast</option>
                              <option value="Lunch">Lunch</option>
                              <option value="Dinner">Dinner</option>
                              <option value="Snacks">Snacks</option>
                              <option value="Beverages">Beverages</option>
                              <option value="Diet Meals">Diet Meals</option>
                              <option value="ICU Meals">ICU Meals</option>
                            </select>
                          </div>
                        </div>

                        <div>
                          <label className="block text-gray-500 font-bold mb-1">Clinical Tag Classifications:</label>
                          <div className="flex flex-wrap gap-2">
                            {['General', 'Jain', 'Diabetic', 'ICU', 'Liquid', 'Low Sodium', 'Heart Healthy', 'High Protein'].map(tag => {
                              const includes = newMeal.typeTags.includes(tag);
                              return (
                                <button 
                                  type="button" 
                                  key={tag} 
                                  onClick={() => {
                                    const next = includes ? newMeal.typeTags.filter((t: any) => t !== tag) : [...newMeal.typeTags, tag];
                                    setNewMeal({ ...newMeal, typeTags: next });
                                  }}
                                  className={`px-2 py-0.5 rounded font-black text-[9px] ${includes ? 'bg-[#0F4C81] text-white' : 'bg-gray-100 text-gray-500'}`}
                                >
                                  {tag}
                                </button>
                              );
                            })}
                          </div>
                        </div>

                        <button type="submit" className="w-full py-2 bg-[#0F4C81] text-white hover:bg-[#155a96] rounded-xl font-bold flex items-center justify-center gap-2">
                          <Plus className="w-4 h-4" />
                          <span>Publish Food Item to Menu</span>
                        </button>
                      </form>
                    </div>

                    {/* Audit Logs and System Activity Logs */}
                    <div className="bg-white p-6 rounded-3xl shadow-sm border border-blue-50 flex flex-col min-h-[300px]">
                      <div className="border-b border-gray-100 pb-2 mb-3">
                        <h3 className="font-bold text-gray-800 text-xs">Clinical Software Audit Logs (HIPAA Compliant)</h3>
                        <p className="text-[10px] text-gray-400">Automatic logging of clinical diet toggles and prescription checks</p>
                      </div>

                      <div className="flex-1 overflow-y-auto space-y-2 max-h-[320px]">
                        {auditLogs.map((log) => (
                          <div key={log.id} className="p-3 bg-gray-50 rounded-xl border border-gray-100 flex items-start gap-3">
                            <div className="w-2 h-2 rounded-full bg-blue-500 mt-1.5 flex-shrink-0"></div>
                            <div className="flex-1 min-w-0">
                              <p className="text-xs font-bold text-gray-800 truncate">{log.details}</p>
                              <div className="flex items-center gap-2 mt-1 text-[10px] text-gray-400">
                                <span className="font-semibold text-[#0F4C81]">{log.userName} ({log.userRole})</span>
                                <span>•</span>
                                <span>{new Date(log.timestamp).toLocaleTimeString()}</span>
                              </div>
                            </div>
                            <span className="text-[9px] font-mono text-gray-400 bg-gray-200 px-1 py-0.5 rounded uppercase">{log.action.split('_')[0]}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* MODULE 2: REGULATION OF PATIENTS & AI SCREENING RECOMMENDATIONS */}
              {activeTab === 'manage-patients' && (
                <div className="space-y-8">
                  {/* Two Column Layout: Clinical directory & Register patient */}
                  <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                    
                    {/* Add New Register Patient card */}
                    <div className="bg-white p-6 rounded-3xl shadow-sm border border-blue-50">
                      <div className="border-b border-gray-100 pb-3 mb-4">
                        <h3 className="font-bold text-[#0F4C81] text-sm">Register New Ward Patient</h3>
                        <p className="text-xs text-gray-400">Enlist patient identifier matching their hospital room tag.</p>
                      </div>

                      <form onSubmit={handleAddPatient} className="space-y-4 text-xs">
                        <div>
                          <label className="block text-gray-500 font-bold mb-1">Patient ID (Must be Unique):</label>
                          <input 
                            type="text" 
                            placeholder="e.g. P116" 
                            value={newPatient.id}
                            onChange={e => setNewPatient({ ...newPatient, id: e.target.value.toUpperCase() })}
                            className="w-full bg-gray-50 border border-gray-200 rounded-lg p-2 focus:outline-none"
                            required
                          />
                        </div>
                        <div>
                          <label className="block text-gray-500 font-bold mb-1">Full Patient Name:</label>
                          <input 
                            type="text" 
                            placeholder="e.g. Chiman Singh" 
                            value={newPatient.name}
                            onChange={e => setNewPatient({ ...newPatient, name: e.target.value })}
                            className="w-full bg-gray-50 border border-gray-200 rounded-lg p-2 focus:outline-none"
                            required
                          />
                        </div>

                        <div className="grid grid-cols-2 gap-2">
                          <div>
                            <label className="block text-gray-500 mb-1">Age:</label>
                            <input type="number" value={newPatient.age} onChange={e => setNewPatient({ ...newPatient, age: Number(e.target.value) })} className="w-full bg-gray-50 border p-2" />
                          </div>
                          <div>
                            <label className="block text-gray-500 mb-1">Gender:</label>
                            <select value={newPatient.gender} onChange={e => setNewPatient({ ...newPatient, gender: e.target.value as any })} className="w-full bg-gray-50 border p-2">
                              <option value="Male">Male</option>
                              <option value="Female">Female</option>
                              <option value="Other">Other</option>
                            </select>
                          </div>
                        </div>

                        <div className="grid grid-cols-2 gap-2">
                          <div>
                            <label className="block text-gray-500 mb-1">Ward Block:</label>
                            <input type="text" placeholder="e.g. Cardiology" value={newPatient.ward} onChange={e => setNewPatient({ ...newPatient, ward: e.target.value })} className="w-full bg-gray-50 border p-2" />
                          </div>
                          <div>
                            <label className="block text-gray-500 mb-1">Room No:</label>
                            <input type="text" placeholder="e.g. C-101" value={newPatient.room} onChange={e => setNewPatient({ ...newPatient, room: e.target.value })} className="w-full bg-gray-50 border p-2" />
                          </div>
                        </div>

                        <div>
                          <label className="block text-gray-500 mb-1">General Medical Condition / Diagnosis:</label>
                          <input type="text" placeholder="Diabetes mellitus / Renal stroke" value={newPatient.diseaseType} onChange={e => setNewPatient({ ...newPatient, diseaseType: e.target.value })} className="w-full bg-gray-50 border p-2" />
                        </div>

                        <button type="submit" className="w-full py-2 bg-[#0F4C81] text-white rounded-xl font-bold hover:bg-[#1c5f99]">
                          Create Register Intake
                        </button>
                      </form>
                    </div>

                    {/* Patient Master Directory Index list  */}
                    <div className="lg:col-span-2 bg-white rounded-3xl shadow-sm border border-blue-50 overflow-hidden flex flex-col">
                      <div className="p-5 border-b border-gray-100 bg-gray-50/50 flex justify-between items-center">
                        <div>
                          <h3 className="font-bold text-gray-800 text-sm">Admitted Healthcare Directory ({patients.length} Active)</h3>
                          <p className="text-xs text-gray-400">View metabolic tags and assign active clinical restrictions</p>
                        </div>
                      </div>

                      <div className="p-4 flex-1 overflow-y-auto space-y-4 max-h-[500px]">
                        {patients.map(p => (
                          <div key={p.id} className="p-4 bg-gray-50 rounded-2xl border border-gray-100 flex flex-col md:flex-row md:items-center justify-between gap-4">
                            <div>
                              <div className="flex items-center gap-2">
                                <span className="text-xs font-black text-white bg-[#0F4C81] px-2 py-0.5 rounded-md">{p.id}</span>
                                <h4 className="font-bold text-sm text-gray-800">{p.name}</h4>
                                <span className="text-xs text-gray-400">({p.age}y / {p.gender})</span>
                              </div>
                              <p className="text-xs text-gray-500 mt-1">Diagnosis: <span className="text-[#0F4C81] font-semibold">{p.diseaseType}</span> · Location: {p.ward} ({p.room})</p>
                              
                              <div className="flex flex-wrap gap-1.5 mt-2.5">
                                <span className="text-[10px] text-gray-400 font-bold uppercase tracking-wider">Restrictions:</span>
                                {['Low Sodium', 'Diabetic', 'Jain', 'Liquid', 'ICU', 'High Protein'].map(tag => {
                                  const active = p.dietRestrictions.includes(tag);
                                  return (
                                    <button 
                                      key={tag}
                                      onClick={() => toggleRestrictionTag(p.id, tag)}
                                      className={`px-1.5 py-0.5 rounded text-[9.5px] font-bold ${active ? 'bg-red-100 text-red-700 border border-red-200' : 'bg-gray-100 text-gray-400 hover:bg-gray-200'}`}
                                    >
                                      {tag}
                                    </button>
                                  );
                                })}
                              </div>
                            </div>

                            <div className="flex flex-col gap-2 shrink-0 md:text-right">
                              <button 
                                onClick={() => {
                                  setSelectedAiPatient(p.id);
                                  executeAiAdvisor(p.id);
                                }}
                                className="px-3 py-1.5 bg-[#EAF6FF] text-[#0F4C81] hover:bg-[#2A9DF4] hover:text-white transition-all text-xs font-black rounded-lg flex items-center gap-1.5 border border-[#2A9DF4]/20"
                              >
                                <Sparkles className="w-3.5 h-3.5 text-[#2A9DF4]" />
                                <span>Get Smart Gemini Diet AI</span>
                              </button>
                              
                              <div className="text-[10px] text-gray-400 font-bold">
                                {p.approvedMeals.length} Approved Meals
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>

                  {/* AI Dietitian Panel - Full details generated by Gemini */}
                  <div className="bg-gradient-to-br from-[#0F4C81] to-[#155a96] text-white rounded-3xl p-6 shadow-lg border border-blue-200 relative overflow-hidden">
                    <div className="relative z-10 max-w-4xl">
                      <div className="flex items-center gap-3 mb-2">
                        <Sparkles className="text-amber-300 w-8 h-8 animate-pulse" />
                        <div>
                          <h3 className="text-base font-extrabold text-white tracking-tight">ApolloCare Intelligence - Smart Metabolic Assistant</h3>
                          <p className="text-xs text-[#2A9DF4] font-medium">Automatic clinical food screening using state-of-the-art Gemini 3.5-flash reasoning</p>
                        </div>
                      </div>

                      <div className="flex gap-4 items-center mb-6">
                        <label className="text-xs font-bold text-white/80">Select Target Admitted Patient for Automated Diet Check:</label>
                        <select 
                          value={selectedAiPatient} 
                          onChange={e => setSelectedAiPatient(e.target.value)}
                          className="bg-[#2A9DF4]/20 text-white border border-white/20 rounded px-2.5 py-1 text-xs outline-none"
                        >
                          {patients.map(p => (
                            <option key={p.id} value={p.id} className="text-[#0F4C81]">{p.id} - {p.name}</option>
                          ))}
                        </select>
                        <button 
                          onClick={() => executeAiAdvisor(selectedAiPatient)}
                          className="bg-amber-400 text-black px-4 py-1.5 text-xs font-black rounded-lg shadow hover:bg-amber-300 transition-colors flex items-center gap-1.5"
                        >
                          <Sparkles className="w-3.5 h-3.5" />
                          <span>Run Screen Analyzer</span>
                        </button>
                      </div>

                      {aiLoading && (
                        <div className="p-8 text-center text-white/80 animate-pulse space-y-3 bg-white/5 rounded-2xl border border-white/10">
                          <RefreshCw className="w-8 h-8 animate-spin mx-auto text-[#2A9DF4]" />
                          <p className="text-xs font-black tracking-widest uppercase">Consulting Apollo AI Clinical Database...</p>
                          <p className="text-[10px] opacity-75">Screening oats, protein isolates, sodium binders, and liquids against diagnosis restrictions</p>
                        </div>
                      )}

                      {aiAdvice && (
                        <div className="space-y-4 bg-white/5 p-5 rounded-2xl border border-white/10">
                          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 text-xs text-left">
                            <div className="bg-emerald-950/30 p-4 rounded-xl border border-emerald-500/20">
                              <h4 className="text-xs font-extrabold text-emerald-300 uppercase tracking-widest mb-2 flex items-center gap-2">
                                <span className="w-2 h-2 rounded bg-emerald-400"></span>
                                Recommended Foods to Approve
                              </h4>
                              <div className="space-y-2">
                                {aiAdvice.recommendedMealIds?.map((mid: string) => {
                                  const mObj = foodItems.find(f => f.id === mid);
                                  return (
                                    <div key={mid} className="border-b border-emerald-500/10 pb-2">
                                      <span className="font-bold text-white bg-emerald-600 px-1 py-0.2 rounded text-[9px] mr-1.5">{mid}</span>
                                      <span className="font-semibold text-white">{mObj?.name || 'Assigned Nutritional Spec'}</span>
                                      <p className="text-[10px] text-emerald-200 mt-0.5 italic">{aiAdvice.recommendationsReasoning?.[mid] || 'Therapeutic profile match.'}</p>
                                    </div>
                                  );
                                })}
                              </div>
                            </div>

                            <div className="bg-red-950/30 p-4 rounded-xl border border-red-500/20">
                              <h4 className="text-xs font-extrabold text-red-300 uppercase tracking-widest mb-2 flex items-center gap-2">
                                <span className="w-2 h-2 bg-red-400 rounded"></span>
                                Strict Restrictions / Prohibited Foods
                              </h4>
                              <div className="space-y-2">
                                {aiAdvice.restrictedMealIds?.map((mid: string) => {
                                  const mObj = foodItems.find(f => f.id === mid);
                                  return (
                                    <div key={mid} className="border-b border-red-500/10 pb-2">
                                      <span className="font-bold text-white bg-red-600 px-1 py-0.2 rounded text-[9px] mr-1.5">{mid}</span>
                                      <span className="font-semibold text-white">{mObj?.name || 'High Sugar/Sodium/Solid Food'}</span>
                                      <p className="text-[10px] text-red-200 mt-0.5 italic">{aiAdvice.restrictionsReasoning?.[mid] || 'Clinical restriction breach.'}</p>
                                    </div>
                                  );
                                })}
                              </div>
                            </div>
                          </div>

                          <div className="pt-3 border-t border-white/10 bg-white/5 p-3 rounded-xl">
                            <span className="text-[10px] font-extrabold text-amber-300 uppercase tracking-wider block">Advisory Nutrology Advice</span>
                            <p className="text-xs opacity-90 leading-relaxed mt-1 text-white italic">"{aiAdvice.clinicalAdvice}"</p>
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              )}

              {/* MODULE 3: INVENTORY TRACKING & Replenish */}
              {activeTab === 'manage-inventory' && (
                <div className="space-y-6">
                  <div className="bg-white rounded-3xl shadow-sm border border-blue-50 overflow-hidden">
                    <div className="p-6 border-b border-gray-100 bg-gray-50/50 flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
                      <div>
                        <h2 className="font-bold text-gray-800 text-sm">Canteen Kitchen Raw Materials</h2>
                        <p className="text-xs text-gray-400">Monitor bulk organic ingredients, isolates, and critical medical milk stocks</p>
                      </div>
                    </div>

                    <div className="p-4">
                      <table className="w-full text-left text-xs">
                        <thead>
                          <tr className="text-gray-400 border-b pb-2 uppercase tracking-wider">
                            <th className="py-2.5">ID</th>
                            <th>Raw Material / Ingredient</th>
                            <th>Live Stock</th>
                            <th>Minimum Safeguard</th>
                            <th>Status Warn</th>
                            <th>Medical Vendor Source</th>
                            <th>Replenish Actions</th>
                          </tr>
                        </thead>
                        <tbody>
                          {inventory.map(item => {
                            const lowStock = item.stock <= item.minimumRequired;
                            return (
                              <tr key={item.id} className="border-b border-gray-100 hover:bg-gray-50/50">
                                <td className="py-3 font-mono text-gray-400">{item.id}</td>
                                <td className="py-3 font-bold text-gray-800">{item.name}</td>
                                <td className="py-3">
                                  <span className={`px-2 py-0.5 rounded font-black ${lowStock ? 'bg-red-100 text-red-700' : 'bg-green-100 text-green-700'}`}>
                                    {item.stock} {item.unit}
                                  </span>
                                </td>
                                <td className="py-3 text-gray-500 font-mono">{item.minimumRequired} {item.unit}</td>
                                <td className="py-3">
                                  {lowStock ? (
                                    <span className="text-red-500 font-bold flex items-center gap-1">
                                      <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                                      <span>Order Now</span>
                                    </span>
                                  ) : (
                                    <span className="text-green-600 font-bold">Safeguard OK</span>
                                  )}
                                </td>
                                <td className="py-3 text-gray-550 italic">{item.vendor}</td>
                                <td className="py-3">
                                  <div className="flex gap-1">
                                    <button onClick={() => handleReplenishInventory(item.id, 10)} className="px-2 py-1 bg-[#EAF6FF] text-[#0F4C81] border border-[#2A9DF4]/20 hover:bg-[#2A9DF4] hover:text-white rounded text-[10px] font-black">
                                      +10 Bulk
                                    </button>
                                    <button onClick={() => handleReplenishInventory(item.id, 50)} className="px-2 py-1 bg-[#0F4C81] text-white hover:bg-blue-800 rounded text-[10px] font-bold">
                                      +50 Urgent
                                    </button>
                                  </div>
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  </div>
                </div>
              )}

              {/* MODULE 4: CAFETERIA ACTIVE FOOD MENU FOR CLIENTS */}
              {activeTab === 'food-menu' && (
                <div className="space-y-6">
                  {/* Bed-side User constraints warning if logged in patient */}
                  {currentUser?.role === 'patient' && (
                    <div className="bg-amber-50 p-4 rounded-2xl border border-amber-200 flex items-start gap-3">
                      <ShieldAlert className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
                      <div>
                        <h4 className="font-bold text-xs text-amber-800">Bedside Clinical Screening Enabled for {currentUser.fullName}</h4>
                        <p className="text-[11px] text-amber-700 mt-0.5">
                          Patients are bound to customized food groups specified by clinical doctors. Foods flagged with <span className="font-mono bg-red-100 text-red-700 px-1 py-0.1 select-none font-bold rounded">RESTRICTED</span> are clinically blocked to prevent metabolic stress.
                        </p>
                      </div>
                    </div>
                  )}

                  {/* Staff Wallet/Cafeteria fast widget */}
                  {currentUser?.role === 'staff' && (
                    <div className="bg-emerald-50 p-4 rounded-2xl border border-emerald-200 flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <CreditCard className="w-5 h-5 text-emerald-600" />
                        <div>
                          <h4 className="font-bold text-xs text-emerald-800">Apollo staff Smart Wallet Connected</h4>
                          <p className="text-[11px] text-emerald-700">Quick scan QR enabled. Current Balance: <strong>₹{currentUser.walletBalance || 450}</strong></p>
                        </div>
                      </div>
                      <button 
                        onClick={() => {
                          const updated = { ...currentUser, walletBalance: (currentUser.walletBalance || 0) + 500 };
                          setCurrentUser(updated);
                          alert('Wallet loaded with ₹500 successfully!');
                        }}
                        className="py-1 px-3 bg-[#0F4C81] hover:bg-blue-800 text-white text-[10px] font-black rounded"
                      >
                        Recharge Wallet
                      </button>
                    </div>
                  )}

                  {/* Visitor/Companion/Outperson Dining Pass and Wallet */}
                  {currentUser?.role === 'visitor' && (
                    <div className="bg-blue-50 p-4 rounded-2xl border border-blue-200 flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
                      <div className="flex items-start gap-3">
                        <div className="p-2 bg-blue-150/40 rounded-xl">
                          <Ticket className="w-5 h-5 text-[#0F4C81]" />
                        </div>
                        <div>
                          <h4 className="font-extrabold text-xs text-[#0F4C81] flex items-center gap-1.5">
                            <span>Active Visitor Dining Pass Connected</span>
                            <span className="px-1.5 py-0.5 bg-blue-600 text-white text-[8px] font-black tracking-widest uppercase rounded">Visitor</span>
                          </h4>
                          <p className="text-[11px] text-gray-500 mt-0.5">
                            Seating/Lounge Location: <span className="font-bold text-gray-700">{currentUser.wardNumber}</span>
                          </p>
                          <p className="text-[11px] text-gray-500">
                            Available Demo Canteen Balance: <strong className="text-emerald-700 font-extrabold">₹{currentUser.walletBalance ?? 1000}</strong> (Complimentary allocation)
                          </p>
                        </div>
                      </div>
                      <div className="flex flex-wrap gap-2 w-full md:w-auto justify-end">
                        <button 
                          onClick={() => {
                            const updated = { ...currentUser, walletBalance: (currentUser.walletBalance ?? 1000) + 500 };
                            setCurrentUser(updated);
                            alert('🎟️ Wallet recharged successfully! Added ₹500 to companion pass.');
                          }}
                          className="py-1.5 px-3 bg-[#0F4C81] hover:bg-blue-800 text-white text-[10px] font-black rounded-lg cursor-pointer flex items-center gap-1 shadow-sm transition-all"
                        >
                          <Plus className="w-3.5 h-3.5" />
                          <span>Add ₹500 Credit</span>
                        </button>
                        
                        <button 
                          onClick={() => {
                            alert(`🎟️ Apollo Visitor Pass ID: ${currentUser.username}\nLocation: ${currentUser.wardNumber}\nUse our bedside scanner, hold this window up to log in on a separate station!`);
                          }}
                          className="py-1.5 px-3 bg-white border border-blue-200 text-[#0F4C81] hover:bg-blue-50 text-[10px] font-bold rounded-lg cursor-pointer flex items-center gap-1 shadow-sm"
                        >
                          <QrCode className="w-3.5 h-3.5" />
                          <span>View Digital QR Badge</span>
                        </button>
                      </div>
                    </div>
                  )}

                  {/* Food Category filters and search options */}
                  <div className="bg-white p-4 rounded-2xl shadow-sm border border-blue-50 flex flex-wrap gap-4 items-center justify-between">
                    <div className="flex flex-wrap gap-2">
                      {['All', 'Breakfast', 'Lunch', 'Dinner', 'Snacks', 'Beverages', 'Diet Meals', 'ICU Meals'].map(cat => (
                        <button 
                          key={cat}
                          onClick={() => setSelectedCategory(cat)}
                          className={`px-3 py-1.5 rounded-lg text-xs font-semibold ${selectedCategory === cat ? 'bg-[#0F4C81] text-white' : 'bg-gray-100 text-gray-500 hover:bg-gray-250 hover:text-gray-700'}`}
                        >
                          {cat}
                        </button>
                      ))}
                    </div>

                    <div className="flex items-center gap-2">
                      <div className="relative">
                        <Search className="w-3.5 h-3.5 text-gray-400 absolute left-2.5 top-2.5" />
                        <input 
                          type="text" 
                          placeholder="Search meals..." 
                          value={searchMealTerm}
                          onChange={e => setSearchMealTerm(e.target.value)}
                          className="bg-gray-50 border border-gray-205 rounded-lg pl-8 pr-3 py-1.5 text-xs focus:outline-none w-[200px]"
                        />
                      </div>

                      <label className="flex items-center gap-1.5 text-xs font-bold text-gray-600 cursor-pointer">
                        <input 
                          type="checkbox" 
                          checked={filterVegOnly} 
                          onChange={e => setFilterVegOnly(e.target.checked)} 
                          className="rounded text-[#0F4C81]"
                        />
                        <span>Veg Only 🌱</span>
                      </label>
                    </div>
                  </div>

                  {/* Dual Grid: Menu List & Side Cart */}
                  <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                    <div className="lg:col-span-2 space-y-4">
                      
                      {/* Interactive Voice Helper Assistant banner */}
                      <div className="bg-gradient-to-r from-blue-50 to-[#EAF6FF]/30 p-4 rounded-2xl border border-[#2A9DF4]/20 flex flex-col md:flex-row items-center gap-4 justify-between">
                        <div className="flex items-center gap-2">
                          <Mic className="text-[#0F4C81] w-4 h-4" />
                          <div>
                            <span className="text-[10px] font-black uppercase text-[#0F4C81] block">Try Simulation Speech Command Voice helper</span>
                            <span className="text-[11px] text-gray-500">Say "Order upma" or "Order green tea" in the input sandbox</span>
                          </div>
                        </div>
                        <div className="flex gap-2 w-full md:w-auto">
                          <input 
                            type="text" 
                            placeholder="e.g. order Idli Sambar and green tea" 
                            value={voiceInputText}
                            onChange={e => setVoiceInputText(e.target.value)}
                            className="bg-white border rounded-lg px-2 py-1 text-xs focus:outline-none w-full md:w-[240px]"
                          />
                          <button 
                            type="button"
                            onClick={triggerVoiceSimulation}
                            className="bg-[#0F4C81] hover:bg-blue-800 text-white text-xs font-bold py-1 px-3.5 rounded-lg flex items-center gap-1.5 shrink-0"
                          >
                            <Mic className="w-3.5 h-3.5" />
                            <span>{isVoiceSimulating ? 'Processing...' : 'Speak'}</span>
                          </button>
                        </div>
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        {filteredMeals.map(meal => {
                          // Perform patient restrictive screening highlight
                          let isPatientRestricted = false;
                          let isPatientApproved = false;
                          if (currentUser?.role === 'patient') {
                            const pProfile = patients.find(p => p.id === currentUser.patientId);
                            if (pProfile) {
                              isPatientRestricted = pProfile.restrictedMeals.includes(meal.id);
                              isPatientApproved = pProfile.approvedMeals.includes(meal.id);
                            }
                          }

                          return (
                            <div key={meal.id} className={`bg-white rounded-2xl p-4 border transition-all ${isPatientRestricted ? 'opacity-60 border-red-200 bg-red-50/20' : 'border-gray-100 hover:shadow-md'}`}>
                              <div className="flex justify-between items-start">
                                <div>
                                  <div className="flex items-center gap-1.5">
                                    <span className="text-[9px] font-black text-white bg-[#0F4C81]/70 px-1.5 py-0.2 rounded font-mono">{meal.id}</span>
                                    {meal.isVeg ? (
                                      <span className="w-2.5 h-2.5 rounded-full bg-green-500 inline-block border border-white" title="Veg"></span>
                                    ) : (
                                      <span className="w-2.5 h-2.5 rounded-full bg-red-600 inline-block border border-white" title="Non-Veg"></span>
                                    )}
                                    <h4 className="font-bold text-xs text-gray-800">{meal.name}</h4>
                                  </div>
                                  <p className="text-[10px] text-gray-400 mt-1 italic capitalize">{meal.category} Timing</p>
                                </div>
                                <span className="font-extrabold text-sm text-[#0F4C81]">₹{meal.price}</span>
                              </div>

                              <div className="grid grid-cols-5 gap-1.5 bg-gray-50/80 p-2 rounded-xl mt-3 text-[10px] text-gray-400 text-center">
                                <div>
                                  <span className="font-bold text-gray-700 block">{meal.calories}</span>
                                  <span>kcal</span>
                                </div>
                                <div>
                                  <span className="font-bold text-gray-700 block">{meal.protein}g</span>
                                  <span>Prot</span>
                                </div>
                                <div>
                                  <span className="font-bold text-gray-700 block">{meal.carbs}g</span>
                                  <span>Carb</span>
                                </div>
                                <div>
                                  <span className="font-bold text-gray-700 block">{meal.sodium}mg</span>
                                  <span>Na</span>
                                </div>
                                <div>
                                  <span className="font-bold text-gray-700 block">{meal.sugar}g</span>
                                  <span>Sugar</span>
                                </div>
                              </div>

                              {/* Clinical highlights info card */}
                              <div className="flex flex-wrap gap-1 mt-2.5">
                                {meal.typeTags.map(tag => (
                                  <span key={tag} className="text-[8px] bg-blue-50 text-[#0F4C81] border border-blue-100 px-1 py-0.1 font-bold rounded">
                                    {tag}
                                  </span>
                                ))}

                                {isPatientRestricted && (
                                  <span className="text-[8px] bg-red-100 text-red-700 border border-red-200 px-1.5 py-0.1 font-bold rounded animate-pulse">
                                    🔴 Doctor Banned/Sugar limit
                                  </span>
                                )}

                                {isPatientApproved && (
                                  <span className="text-[8px] bg-green-100 text-green-700 border border-green-200 px-1.5 py-0.1 font-bold rounded">
                                    🟢 Approved Choice
                                  </span>
                                )}
                              </div>

                              <div className="mt-4 pt-3 border-t border-gray-100 flex items-center justify-between">
                                <span className="text-[10px] text-[#2A9DF4] font-medium leading-none">Apollo Quality Certified</span>
                                {isPatientRestricted ? (
                                  <span className="text-red-500 font-bold text-[10px] flex items-center gap-1">
                                    <AlertTriangle className="w-3.5 h-3.5" />
                                    <span>Blocked item</span>
                                  </span>
                                ) : (
                                  <button 
                                    onClick={() => addToCart(meal)}
                                    className="px-3 py-1 bg-[#0F4C81] hover:bg-blue-800 text-white rounded-lg text-[10px] font-black flex items-center gap-1"
                                  >
                                    <Plus className="w-3 h-3" />
                                    <span>Add to Tray</span>
                                  </button>
                                )}
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>

                    {/* Check out Tray Order cart sidebar */}
                    <div className="space-y-4">
                      <div className="bg-white rounded-3xl p-5 border border-blue-50 shadow-sm flex flex-col min-h-[350px]">
                        <h3 className="font-black text-[#0F4C81] text-xs uppercase tracking-widest border-b pb-2 flex items-center gap-1.5">
                          <ShoppingCart className="w-4 h-4 text-[#2A9DF4]" />
                          <span>Selected Nutrition Tray</span>
                        </h3>

                        {cart.length === 0 ? (
                          <div className="flex-1 flex flex-col items-center justify-center text-center p-6 text-gray-400">
                            <ShoppingCart className="w-10 h-10 mb-2 opacity-50 text-gray-300" />
                            <p className="text-xs font-bold">Nutrition tray is empty.</p>
                            <p className="text-[10px] mt-1">Pick therapeutic menus or use voice simulation to auto-add items.</p>
                          </div>
                        ) : (
                          <>
                            <div className="flex-1 divide-y divide-gray-100 overflow-y-auto max-h-[220px] my-3">
                              {cart.map(item => (
                                <div key={item.food.id} className="py-2.5 flex items-center justify-between gap-2 text-xs">
                                  <div className="truncate">
                                    <h5 className="font-bold text-gray-800 truncate">{item.food.name}</h5>
                                    <span className="text-[10px] text-[#0F4C81]">₹{item.food.price} x {item.qty}</span>
                                  </div>

                                  <div className="flex items-center gap-2shrink-0">
                                    <button 
                                      onClick={() => removeFromCart(item.food.id)}
                                      className="text-gray-400 hover:text-red-500"
                                      title="Remove"
                                    >
                                      <Trash2 className="w-3.5 h-3.5" />
                                    </button>
                                  </div>
                                </div>
                              ))}
                            </div>

                            <div className="border-t border-gray-100 pt-3 space-y-2 text-xs">
                              {/* GST and totals block */}
                              <div className="flex justify-between text-gray-400">
                                <span>Subtotal</span>
                                <span>₹{calculateTotal()}</span>
                              </div>
                              <div className="flex justify-between text-gray-400">
                                <span>Apollo Healthcare GST (5%)</span>
                                <span>₹{(calculateTotal() * 0.05).toFixed(1)}</span>
                              </div>
                              <div className="flex justify-between font-extrabold text-sm text-[#0F4C81] border-t border-dashed pt-2">
                                <span>Total Price (Inc GST)</span>
                                <span>₹{(calculateTotal() * 1.05).toFixed(0)}</span>
                              </div>

                              <div className="space-y-1 mt-4">
                                <label className="block text-gray-500 font-bold text-[10px] uppercase">Payment method:</label>
                                <select 
                                  value={paymentMethod} 
                                  onChange={e => setPaymentMethod(e.target.value as any)}
                                  className="w-full bg-gray-50 border p-1 rounded text-xs"
                                >
                                  <option value="UPI">UPI / Digital QR scan</option>
                                  <option value="Card">Debit/Credit Apollo Care Card</option>
                                  <option value="Cash">Cash at counter/pickup</option>
                                  <option value="Hospital Wallet">Hospital Patient Smart Wallet</option>
                                </select>
                              </div>

                              <div className="space-y-1">
                                <label className="block text-gray-500 font-bold text-[10px] uppercase">Bedside / Cook special notes:</label>
                                <input 
                                  type="text" 
                                  value={orderNotes}
                                  onChange={e => setOrderNotes(e.target.value)}
                                  placeholder="e.g. blend smooth, low sodium broth"
                                  className="w-full bg-gray-50 border text-[11px] p-1 rounded"
                                />
                              </div>

                              <button 
                                onClick={handlePlaceOrder}
                                className="w-full py-2 bg-[#2A9DF4] hover:bg-blue-600 font-bold text-white uppercase tracking-wider rounded-xl text-xs mt-3 flex items-center justify-center gap-1"
                              >
                                <span>Confirm Delivery Order</span>
                                <ArrowUpRight className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* MODULE 5: WORKFLOW DETAILED ACTIVE ORDERS LISTS */}
              {activeTab === 'order-list' && (
                <div className="space-y-6">
                  <div className="bg-white rounded-3xl shadow-sm border border-blue-50 overflow-hidden">
                    <div className="p-6 bg-gray-55/40 border-b border-gray-150 flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
                      <div>
                        <h2 className="font-bold text-gray-800 text-sm">Patient Canteen Orders Queue</h2>
                        <p className="text-xs text-gray-400">Track cafeteria orders, kitchen updates, and bedside delivery agents</p>
                      </div>
                    </div>

                    <div className="divide-y divide-gray-100">
                      {orders.length === 0 ? (
                        <p className="p-8 text-center text-xs text-gray-400 font-bold">No registered active system orders found.</p>
                      ) : (
                        orders.map(order => {
                          const statusColors: any = {
                            'Pending': 'bg-red-50 text-red-700 border-red-200',
                            'Accepted': 'bg-blue-50 text-blue-700 border-blue-200',
                            'Preparing': 'bg-amber-50 text-amber-700 border-amber-200',
                            'Out for delivery': 'bg-indigo-50 text-indigo-700 border-indigo-200',
                            'Delivered': 'bg-emerald-50 text-emerald-700 border-emerald-200',
                            'Cancelled': 'bg-gray-100 text-gray-500 border-gray-300'
                          };

                          return (
                            <div key={order.id} className="p-6 flex flex-col md:flex-row justify-between gap-4">
                              <div>
                                <div className="flex items-center gap-2">
                                  <span className="font-mono font-black text-[#0F4C81] text-xs">{order.id}</span>
                                  <span className="text-[11px] text-gray-400">| Requested: {new Date(order.createdAt).toLocaleTimeString()}</span>
                                  <span className={`px-2 py-0.5 rounded-full text-[9.5px] font-black border uppercase tracking-wider ${statusColors[order.orderStatus] || ''}`}>
                                    {order.orderStatus}
                                  </span>
                                </div>

                                <h4 className="font-extrabold text-sm text-gray-800 mt-2">Prepared for: {order.fullName}</h4>
                                <p className="text-xs text-gray-500">
                                  {order.patientId ? `Patient ID: ${order.patientId} · Room ${order.roomNumber || 'Bedside'} (${order.wardNumber})` : 'Canteen Quick counter pickup'}
                                </p>

                                <div className="mt-2 text-xs space-y-1">
                                  <span className="font-bold text-gray-500 block">Items requested:</span>
                                  {order.items.map((item, i) => (
                                    <span key={i} className="block text-gray-650">• {item.name} (x{item.quantity})</span>
                                  ))}
                                </div>

                                {order.notes && (
                                  <p className="text-[11px] bg-blue-50 text-blue-800 p-2 rounded-lg mt-3 self-start italic">
                                    📝 Special Clinical Instruction: "{order.notes}"
                                  </p>
                                )}
                              </div>

                              <div className="flex flex-col gap-2 md:text-right shrink-0">
                                <span className="font-black text-base text-[#0F4C81]">₹{(order.totalPrice * 1.05).toFixed(0)}</span>
                                <span className="text-[10px] text-[#2A9DF4] font-bold uppercase tracking-wider leading-none">Active Token: {order.token}</span>
                                <span className="text-[11px] text-gray-400 font-bold">Est Wait: {order.estimatedDeliveryTime || '20 mins'}</span>
                                
                                {order.otpVerification && (
                                  <div className="bg-yellow-50 p-2 border rounded-lg text-left md:text-right">
                                    <span className="text-[9px] font-black text-yellow-800 tracking-wider block">Bedside Verification Code</span>
                                    <span className="font-mono font-black text-[#0F4C81] text-sm tracking-widest">{order.otpVerification}</span>
                                  </div>
                                )}
                              </div>
                            </div>
                          );
                        })
                      )}
                    </div>
                  </div>
                </div>
              )}

              {/* MODULE 6: DOCTOR WARD PRESCRIBER PLATFORM CHANNELS */}
              {activeTab === 'doctor-panel' && currentUser.role === 'doctor' && (
                <div className="space-y-6 animate-fade-in">
                  <div className="bg-gradient-to-r from-[#0F4C81] to-[#155a96] text-white p-6 rounded-3xl shadow-sm">
                    <h2 className="text-base font-extrabold flex items-center gap-2">
                      <Heart className="w-5 h-5 text-red-400" />
                      <span>Apollo Ward Doctor Prescription Command</span>
                    </h2>
                    <p className="text-xs text-blue-105 mt-1">Review live patients, crosscheck metabolism metrics, and toggle approved canteen foods instantly.</p>
                  </div>

                  <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                    {/* Patient list picker info */}
                    <div className="bg-white p-5 rounded-3xl border border-blue-50">
                      <h3 className="font-bold text-xs uppercase text-[#0F4C81] tracking-widest border-b pb-2 mb-3">Wards Under Duty</h3>
                      <div className="space-y-2">
                        {patients.map(p => (
                          <button 
                            key={p.id}
                            onClick={() => {
                              setDoctorSelectPatient(p.id);
                              setDocNotes('');
                              setAiAdvice(null);
                            }}
                            className={`w-full text-left p-3.5 rounded-xl border text-xs transition-all ${doctorSelectPatient === p.id ? 'bg-[#EAF6FF] border-[#2A9DF4]/30' : 'border-gray-100 hover:bg-gray-50'}`}
                          >
                            <span className="bg-[#0F4C81] text-white font-black text-[9px] px-1.5 py-0.2 rounded mr-2">{p.id}</span>
                            <span className="font-bold text-gray-800">{p.name}</span>
                            <div className="text-[10px] text-gray-400 mt-1">Room {p.room} · {p.diseaseType}</div>
                          </button>
                        ))}
                      </div>
                    </div>

                    {/* Prescriber logic settings */}
                    <div className="lg:col-span-2 bg-white p-6 rounded-3xl shadow-sm border border-blue-50">
                      {patients.find(p => p.id === doctorSelectPatient) && (() => {
                        const tgt = patients.find(p => p.id === doctorSelectPatient)!;
                        return (
                          <div className="space-y-6">
                            <div className="flex items-start justify-between border-b pb-3 border-gray-100">
                              <div>
                                <h3 className="text-base font-extrabold text-gray-800">Calibrating Diet Criterion: <span className="text-[#0F4C81]">{tgt.name}</span></h3>
                                <p className="text-xs text-gray-400">Admitted Ward: {tgt.ward} & Bed {tgt.room}</p>
                              </div>

                              <button 
                                onClick={() => executeAiAdvisor(tgt.id)}
                                className="px-3 py-1 bg-amber-400 text-black hover:bg-amber-300 font-extrabold text-xs rounded-xl flex items-center gap-1 animate-pulse"
                              >
                                <Sparkles className="w-3.5 h-3.5" />
                                <span>Get Gemini Intelligent Screening</span>
                              </button>
                            </div>

                            {/* Active restrictions selectors */}
                            <div>
                              <span className="block text-xs font-black text-gray-600 mb-2 uppercase tracking-wide">Diagnosis Metabolic Restrictions:</span>
                              <div className="flex flex-wrap gap-2">
                                {['Low Sodium', 'Diabetic', 'Jain', 'Liquid', 'ICU', 'Heart Healthy', 'High Protein'].map(res => {
                                  const active = tgt.dietRestrictions.includes(res);
                                  return (
                                    <button 
                                      key={res}
                                      onClick={() => toggleRestrictionTag(tgt.id, res)}
                                      className={`px-3 py-1.5 rounded-lg text-xs font-bold border transition-all ${active ? 'bg-red-50 text-red-650 border-red-200' : 'bg-gray-50 text-gray-400 border-gray-100 hover:bg-gray-100'}`}
                                    >
                                      {res}
                                    </button>
                                  );
                                })}
                              </div>
                            </div>

                            {/* Complete meal approval toggle layout */}
                            <div>
                              <div className="flex justify-between items-center mb-2">
                                <span className="text-xs font-black text-gray-600 uppercase tracking-wide">Interactive Meal Approvals / Restrictions:</span>
                                <span className="text-[10px] text-[#2A9DF4] italic font-semibold">Toggles automatically populate user options.</span>
                              </div>

                              <div className="border rounded-2xl overflow-hidden max-h-[220px] overflow-y-auto text-xs">
                                <div className="grid grid-cols-3 bg-gray-50 p-2.5 font-bold border-b text-gray-500">
                                  <span>ID / Meal Name</span>
                                  <span className="text-center">Status Clinician</span>
                                  <span className="text-right">Actions</span>
                                </div>
                                <div className="divide-y divide-gray-100">
                                  {foodItems.map(food => {
                                    const approved = tgt.approvedMeals.includes(food.id);
                                    const restricted = tgt.restrictedMeals.includes(food.id);
                                    return (
                                      <div key={food.id} className="grid grid-cols-3 p-2.5 items-center hover:bg-gray-50/50">
                                        <div className="truncate">
                                          <span className="font-mono text-[9px] font-black mr-1 background bg-gray-200 px-1 py-0.1 text-gray-700">{food.id}</span>
                                          <span className="font-bold text-gray-750">{food.name}</span>
                                        </div>
                                        <div className="text-center">
                                          {approved && <span className="bg-green-100 text-green-700 font-bold px-1.5 py-0.5 rounded text-[9.5px]">Approve Only</span>}
                                          {restricted && <span className="bg-red-100 text-red-700 font-bold px-1.5 py-0.5 rounded text-[9.5px]">Blocked</span>}
                                          {!approved && !restricted && <span className="text-gray-400">Regular Option</span>}
                                        </div>
                                        <div className="flex gap-2 justify-end">
                                          <button 
                                            onClick={() => toggleApprovedFood(tgt.id, food.id)}
                                            className={`px-1.5 py-0.5 rounded text-[10px] font-black ${approved ? 'bg-green-500 text-white' : 'bg-gray-100 hover:bg-green-50 text-green-600'}`}
                                          >
                                            Approve
                                          </button>
                                          <button 
                                            onClick={() => toggleRestrictedFood(tgt.id, food.id)}
                                            className={`px-1.5 py-0.5 rounded text-[10px] font-black ${restricted ? 'bg-red-500 text-white' : 'bg-gray-100 hover:bg-red-50 text-red-650'}`}
                                          >
                                            Restrict
                                          </button>
                                        </div>
                                      </div>
                                    );
                                  })}
                                </div>
                              </div>
                            </div>

                            <button 
                              onClick={handleDoctorSubmitDiet}
                              className="w-full py-2.5 bg-[#0F4C81] text-white hover:bg-[#1f5d96] font-bold rounded-2xl flex items-center justify-center gap-1.5 text-xs"
                            >
                              <CheckCircle2 className="w-4 h-4 text-emerald-300" />
                              <span>Enforce Diet Approved Prescription</span>
                            </button>
                          </div>
                        );
                      })()}
                    </div>
                  </div>
                </div>
              )}

              {/* MODULE 7: KITCHEN PREPARATION QUEUE STATION */}
              {activeTab === 'kitchen-panel' && currentUser.role === 'kitchen' && (
                <div className="space-y-6">
                  {/* Stock alerts and inventory alert banner for food prep */}
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                    <div className="bg-white p-4 rounded-2xl border border-blue-50 flex items-center gap-3">
                      <div className="w-10 h-10 rounded-full bg-red-100 flex items-center justify-center text-red-600 font-black shrink-0">!</div>
                      <div>
                        <h4 className="font-bold text-xs text-gray-800">Critical Stock Binders Low</h4>
                        <p className="text-[10px] text-gray-400">Sodium Iod Salt tata medical blocks under threshold limits.</p>
                      </div>
                    </div>

                    <div className="bg-[#0F4C81] text-white p-4 rounded-2xl flex items-center justify-between col-span-2">
                      <div className="flex items-center gap-3">
                        <Utensils className="text-orange-300" />
                        <div>
                          <h4 className="font-bold text-xs">Chef Kapoor Station Active</h4>
                          <p className="text-[11px] opacity-85">Prepare medical liquid mixes separately from attendant deep fries to prevent hygiene crossover.</p>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Cooking Queue Matrix Lists split */}
                  <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                    
                    {/* Column 1: Incoming orders */}
                    <div className="bg-white rounded-3xl p-5 border border-blue-100 shadow-sm flex flex-col min-h-[400px]">
                      <h3 className="font-bold text-red-600 text-xs uppercase tracking-widest border-b pb-2 mb-4 flex items-center gap-2">
                        <span className="w-2.5 h-2.5 bg-red-500 rounded-full animate-pulse"></span>
                        <span>Pending / Unaccepted ({orders.filter(o => o.orderStatus === 'Pending').length})</span>
                      </h3>

                      <div className="space-y-3 flex-1 overflow-y-auto max-h-[350px]">
                        {orders.filter(o => o.orderStatus === 'Pending').map(o => (
                          <div key={o.id} className="p-4 bg-gray-50 rounded-2xl border border-gray-100 space-y-2 text-xs">
                            <div className="flex justify-between font-bold">
                              <span className="text-[#0F4C81]">{o.id}</span>
                              <span className="text-gray-500">{new Date(o.createdAt).toLocaleTimeString()}</span>
                            </div>
                            <span className="block font-bold text-gray-700">For: {o.fullName} ({o.roomNumber})</span>
                            <div className="text-gray-600 mt-1 space-y-1">
                              {o.items.map((it, i) => <div key={i}>• {it.name} (x{it.quantity})</div>)}
                            </div>
                            <button 
                              onClick={() => handleUpdateOrderStatus(o.id, 'Accepted', '25 mins')}
                              className="w-full mt-3 py-1 bg-blue-500 hover:bg-blue-600 text-white text-[10px] font-bold rounded-lg"
                            >
                              Accept & Queue Order
                            </button>
                          </div>
                        ))}
                      </div>
                    </div>

                    {/* Column 2: Currently Cooking */}
                    <div className="bg-white rounded-3xl p-5 border border-blue-100 shadow-sm flex flex-col min-h-[400px]">
                      <h3 className="font-bold text-amber-500 text-xs uppercase tracking-widest border-b pb-2 mb-4 flex items-center gap-2">
                        <span className="w-2.5 h-2.5 bg-amber-500 rounded-full animate-pulse"></span>
                        <span>Preparing Cooking ({orders.filter(o => o.orderStatus === 'Accepted' || o.orderStatus === 'Preparing').length})</span>
                      </h3>

                      <div className="space-y-3 flex-1 overflow-y-auto max-h-[350px]">
                        {orders.filter(o => o.orderStatus === 'Accepted' || o.orderStatus === 'Preparing').map(o => (
                          <div key={o.id} className="p-4 bg-amber-50/20 rounded-2xl border border-amber-100 space-y-2 text-xs">
                            <div className="flex justify-between font-bold">
                              <span className="text-amber-800">{o.id}</span>
                              <span className="text-gray-500">Wait: {o.estimatedDeliveryTime}</span>
                            </div>
                            <span className="block font-bold text-gray-700">For: {o.fullName} ({o.roomNumber})</span>
                            <div className="text-gray-600 space-y-1">
                              {o.items.map((it, i) => <div key={i}>• {it.name} (x{it.quantity})</div>)}
                            </div>
                            
                            {o.notes && <p className="text-[10px] italic text-red-700">📌 Instruction: "{o.notes}"</p>}

                            <div className="flex gap-1.5 mt-2">
                              {o.orderStatus === 'Accepted' ? (
                                <button 
                                  onClick={() => handleUpdateOrderStatus(o.id, 'Preparing', '15 mins')}
                                  className="flex-1 py-1 bg-amber-500 hover:bg-amber-600 text-white text-[10px] font-bold rounded"
                                >
                                  Start Firing / Cooking
                                </button>
                              ) : (
                                <button 
                                  onClick={() => handleUpdateOrderStatus(o.id, 'Out for delivery', '10 mins')}
                                  className="flex-1 py-1 bg-indigo-500 hover:bg-indigo-600 text-white text-[10px] font-bold rounded"
                                >
                                  Ready & Dispatch Logistics
                                </button>
                              )}
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>

                    {/* Column 3: Delivered dispatches */}
                    <div className="bg-white rounded-3xl p-5 border border-blue-100 shadow-sm flex flex-col min-h-[400px]">
                      <h3 className="font-bold text-emerald-600 text-xs uppercase tracking-widest border-b pb-2 mb-4 flex items-center gap-2">
                        <span className="w-2.5 h-2.5 bg-emerald-500 rounded-full"></span>
                        <span>Delivered / Completed ({orders.filter(o => o.orderStatus === 'Delivered').length})</span>
                      </h3>

                      <div className="space-y-2 flex-1 overflow-y-auto max-h-[350px]">
                        {orders.filter(o => o.orderStatus === 'Delivered').map(o => (
                          <div key={o.id} className="p-3 bg-emerald-50/20 rounded-2xl border border-emerald-100 space-y-1 text-xs text-gray-500 opacity-80">
                            <div className="flex justify-between">
                              <span className="font-mono font-bold text-emerald-800">{o.id}</span>
                              <span>Completed</span>
                            </div>
                            <span className="block font-semibold text-gray-700">{o.fullName}</span>
                            <span className="text-[10px] block">Location Room {o.roomNumber}</span>
                          </div>
                        ))}
                      </div>
                    </div>

                  </div>
                </div>
              )}

              {/* MODULE 8: LOGISTICS WORK WARD DELIVERY Verification */}
              {activeTab === 'delivery-panel' && currentUser.role === 'delivery' && (
                <div className="space-y-6">
                  <div className="bg-[#0F4C81] text-white p-5 rounded-3xl">
                    <h3 className="font-bold text-base flex items-center gap-1.5">
                      <Truck className="w-5 h-5 text-[#2A9DF4]" />
                      <span>Sanjay Kumar Logistics Panel - Floor Dispatch Board</span>
                    </h3>
                    <p className="text-xs opacity-90 mt-1">Surgical and diabetic food deliveries must verify bracelet OTP security checks to ensure clinical alignment.</p>
                  </div>

                  <div className="bg-white rounded-3xl p-6 border border-blue-50 shadow-sm">
                    <h3 className="font-bold text-xs uppercase tracking-widest text-[#0F4C81] mb-4 border-b pb-2">Active Food Cart Bags for Dispatch</h3>
                    
                    <div className="space-y-4">
                      {orders.filter(o => o.orderStatus === 'Out for delivery' || o.orderStatus === 'Accepted' || o.orderStatus === 'Preparing').map(order => {
                        const otpValue = deliveryOtps[order.id] || '';
                        return (
                          <div key={order.id} className="p-4 bg-gray-50 rounded-2xl border border-gray-150 flex flex-col md:flex-row md:items-center justify-between gap-4 text-xs">
                            <div>
                              <div className="flex items-center gap-1.5">
                                <span className="font-mono bg-blue-105 border font-bold text-[#0F4C81] px-1.5 py-0.2 rounded">{order.id}</span>
                                <span className="px-2 py-0.5 bg-indigo-100 text-indigo-700 font-bold rounded uppercase text-[9px]">{order.orderStatus}</span>
                              </div>
                              <h4 className="font-bold text-sm text-gray-800 mt-2">Patient Room: <span className="text-red-700 font-extrabold">{order.roomNumber} ({order.wardNumber})</span></h4>
                              <p className="text-gray-500">Intake Target Client: {order.fullName}</p>
                              <div className="text-gray-600 mt-1 italic">Notes: "{order.notes || 'None Specified'}"</div>
                            </div>

                            <div className="shrink-0 flex flex-col gap-2 md:items-end">
                              {order.orderStatus === 'Out for delivery' ? (
                                <div className="space-y-2 bg-yellow-50 p-3 rounded-xl border border-yellow-200">
                                  <label className="block text-[10px] font-black text-yellow-800 uppercase">Input Bedside Wristband OTP:</label>
                                  <div className="flex gap-1.5">
                                    <input 
                                      type="text" 
                                      placeholder="OTP code" 
                                      value={otpValue}
                                      onChange={e => setDeliveryOtps(prev => ({ ...prev, [order.id]: e.target.value }))}
                                      className="bg-white border rounded p-1 w-[80px] font-bold text-center tracking-widest"
                                    />
                                    <button 
                                      onClick={() => {
                                        if (otpValue === order.otpVerification) {
                                          handleUpdateOrderStatus(order.id, 'Delivered');
                                          alert('✔️ Delivery Verification Success! Nurse ledger updated.');
                                        } else {
                                          alert(`❌ Verification Mismatch! Registered OTP: ${order.otpVerification}. (For prototype demo: user entered ${otpValue || 'empty'}).`);
                                        }
                                      }}
                                      className="bg-emerald-600 text-white rounded font-bold px-2 py-1 text-[10px] hover:bg-emerald-700"
                                    >
                                      Verify Handover
                                    </button>
                                  </div>
                                </div>
                              ) : (
                                <span className="text-gray-400 italic">Kitchen is still cooking this item.</span>
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </div>
              )}

              {/* MODULE 9: QUALITY ASSURANCE FEEDBACK LOGS & Complaints */}
              {activeTab === 'feedback-form' && (
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 text-xs">
                  {/* Submission form */}
                  <div className="bg-white p-6 rounded-3xl border border-blue-50">
                    <div className="border-b pb-3 mb-4">
                      <h3 className="font-bold text-[#0F4C81] text-sm flex items-center gap-1.5">
                        <MessageSquare className="text-[#2A9DF4]" />
                        <span>Launch Hospitality Satisfaction Ticket</span>
                      </h3>
                      <p className="text-xs text-gray-400">File complaints about tray temperatures, delivery delays, or dietary mismatch errors</p>
                    </div>

                    <form onSubmit={handleSubmitFeedback} className="space-y-4">
                      <div>
                        <label className="block text-gray-500 font-bold mb-1">Select Rating Star Rating (1-5):</label>
                        <select 
                          value={customerRating}
                          onChange={e => setCustomerRating(Number(e.target.value))}
                          className="w-full bg-gray-50 border p-2 rounded-lg"
                        >
                          <option value="5">⭐⭐⭐⭐⭐ Excellent Patient service</option>
                          <option value="4">⭐⭐⭐⭐ Satisfactory Nutrition</option>
                          <option value="3">⭐⭐⭐ Neutral</option>
                          <option value="2">⭐⭐ Underheated food</option>
                          <option value="1">⭐ Poor ward delivery coordination</option>
                        </select>
                      </div>

                      <div>
                        <label className="block text-gray-500 font-bold mb-1">Feedback Category:</label>
                        <select 
                          value={customerCat}
                          onChange={e => setCustomerCat(e.target.value as any)}
                          className="w-full bg-gray-50 border p-2 rounded-lg"
                        >
                          <option value="Food Quality">Food Quality & Nutrition Balance</option>
                          <option value="Delivery Speed">Delivery Speed & Ward Coordination</option>
                          <option value="Hygiene">Hygiene & Dietary Screens</option>
                          <option value="Diet Customization">Diet Customization Accuracy</option>
                          <option value="Other">Other Miscellaneous Items</option>
                        </select>
                      </div>

                      <div>
                        <label className="block text-gray-500 font-bold mb-1">Your Detailed Comments / Medical Notes:</label>
                        <textarea 
                          rows={4}
                          value={customerComment}
                          onChange={e => setCustomerComment(e.target.value)}
                          placeholder="Provide detailed description of food quality..."
                          className="w-full bg-gray-50 border p-2.5 rounded-lg focus:outline-none"
                          required
                        />
                      </div>

                      <button type="submit" className="w-full py-2 bg-[#0F4C81] text-white hover:bg-blue-800 font-bold rounded-xl text-xs">
                        File Complaint Ticket
                      </button>
                    </form>
                  </div>

                  {/* Feedbacks Directory Log list */}
                  <div className="bg-white p-6 rounded-3xl border border-blue-50 overflow-hidden flex flex-col">
                    <h3 className="font-bold text-gray-800 text-xs mb-3 border-b pb-1.5">Live Satisfaction Feeds</h3>
                    
                    <div className="flex-1 overflow-y-auto space-y-3 max-h-[350px]">
                      {feedbacks.map(f => (
                        <div key={f.id} className="p-3.5 bg-gray-50 rounded-xl border border-gray-100 flex flex-col gap-1.5">
                          <div className="flex justify-between items-center">
                            <span className="font-bold text-[#0F4C81]">{f.userName} ({f.userRole})</span>
                            <span className="text-amber-500 font-bold">{"★".repeat(f.rating)}</span>
                          </div>
                          <p className="text-gray-700 italic">"{f.comments}"</p>
                          <div className="flex items-center justify-between text-[10px] text-gray-400">
                            <span>Tag: {f.category}</span>
                            <span className="bg-emerald-100 text-emerald-800 font-bold px-1.5 py-0.1 select-none rounded text-[9px]">Resolved</span>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              )}

            </>
          )}

        </div>

        {/* QUICK STATIC ACTIONS / STATUS FOOTER BAR */}
        <footer id="canteen-footer" className="h-12 bg-white border-t border-blue-105 px-8 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-6 text-[10px] text-gray-500 font-black uppercase tracking-wider">
            <div className="flex items-center gap-1.5">
              <span className="w-2 h-2 bg-green-500 rounded-full animate-ping"></span>
              <span>Kitchen Active Online</span>
            </div>
            <div className="flex items-center gap-1.5">
              <span className="w-2 h-2 bg-emerald-500 rounded-full"></span>
              <span>12 Logistics Agents Active</span>
            </div>
          </div>
          <div>
            <span className="text-[10px] text-gray-400 italic">ApolloCare Canteen Software v2.9 · Powered by Antigravity Model AI</span>
          </div>
        </footer>
      </main>

    </div>
  );
}
