import express, { Request, Response, NextFunction } from 'express';
import path from 'path';
import fs from 'fs';
import { dbStore } from './server-db';
import { GoogleGenAI, Type } from '@google/genai';
import dotenv from 'dotenv';

// Load env vars
dotenv.config();

const app = express();
app.use(express.json());

const PORT = 3000;

// Set up Gemini AI Client
let aiClient: GoogleGenAI | null = null;
function getGeminiClient(): GoogleGenAI | null {
  if (!aiClient) {
    const key = process.env.GEMINI_API_KEY;
    if (key && key !== 'MY_GEMINI_API_KEY') {
      aiClient = new GoogleGenAI({
        apiKey: key,
        httpOptions: {
          headers: {
            'User-Agent': 'aistudio-build',
          }
        }
      });
    }
  }
  return aiClient;
}

// REST APIs

// 1. Authentication
app.post('/api/auth/login', (req: Request, res: Response) => {
  const { username } = req.body;
  
  if (!username) {
    res.status(400).json({ error: 'Username or Patient ID is required.' });
    return;
  }

  // Look for patient ID or specific usernames
  const users = dbStore.getUsers();
  let user = users.find(u => u.username.toLowerCase() === username.toLowerCase() || u.id.toLowerCase() === username.toLowerCase());

  if (!user) {
    // If it looks like a patient ID and we have them in patients, dynamically auto-create user session
    const pId = username.toUpperCase();
    const patientObj = dbStore.getPatients().find(p => p.id === pId);
    
    if (patientObj) {
      user = {
        id: `usr-${patientObj.id}`,
        username: patientObj.id,
        fullName: patientObj.name,
        role: 'patient',
        patientId: patientObj.id,
        wardNumber: patientObj.ward,
        roomNumber: patientObj.room,
        avatar: 'https://images.unsplash.com/photo-1544005313-94ddf0286df2?auto=format&fit=crop&q=80&w=120'
      };
      dbStore.saveUser(user);
    } else {
      // Dynamic fallback for demo
      res.status(404).json({ error: 'User/Patient Profile not found in directory. Try using default credentials: admin, doc01, doc02, P101, P102, P104, staff01, visitor01, kitchen01, delivery01.' });
      return;
    }
  }

  dbStore.addAudit(user.id, user.fullName, user.role, 'USER_LOGIN', `Logged in successfully as role [${user.role}]`);
  res.json({ success: true, user });
});

// 2. Users CRUD
app.get('/api/users', (req: Request, res: Response) => {
  res.json(dbStore.getUsers());
});

app.post('/api/users', (req: Request, res: Response) => {
  const user = req.body;
  if (!user.username || !user.role || !user.fullName) {
    res.status(400).json({ error: 'Missing required standard user fields.' });
    return;
  }
  const saved = dbStore.saveUser(user);
  res.json(saved);
});

// 3. Patients CRUD
app.get('/api/patients', (req: Request, res: Response) => {
  res.json(dbStore.getPatients());
});

app.post('/api/patients', (req: Request, res: Response) => {
  const patient = req.body;
  if (!patient.id || !patient.name || !patient.ward || !patient.room) {
    res.status(400).json({ error: 'Patient ID, Name, Ward, and Room are required.' });
    return;
  }
  const saved = dbStore.savePatient(patient);
  res.json(saved);
});

// 4. Doctors CRUD
app.get('/api/doctors', (req: Request, res: Response) => {
  res.json(dbStore.getDoctors());
});

app.post('/api/doctors', (req: Request, res: Response) => {
  const doctor = req.body;
  if (!doctor.id || !doctor.name || !doctor.specialization) {
    res.status(400).json({ error: 'Doctor ID, Name and specialization are required.' });
    return;
  }
  const saved = dbStore.saveDocker(doctor);
  res.json(saved);
});

// 5. FoodItems CRUD
app.get('/api/food', (req: Request, res: Response) => {
  res.json(dbStore.getFoodItems());
});

app.post('/api/food', (req: Request, res: Response) => {
  const food = req.body;
  if (!food.id || !food.name || !food.price || !food.category) {
    res.status(400).json({ error: 'Meal ID, Name, Price and Category is required.' });
    return;
  }
  const saved = dbStore.addFood(food);
  res.json(saved);
});

app.delete('/api/food/:id', (req: Request, res: Response) => {
  const { id } = req.params;
  dbStore.deleteFood(id);
  res.json({ success: true, message: `Food item ${id} deleted.` });
});

// 6. Orders CRM & Operations
app.get('/api/orders', (req: Request, res: Response) => {
  res.json(dbStore.getOrders());
});

app.post('/api/orders', (req: Request, res: Response) => {
  const orderData = req.body;
  if (!orderData.items || orderData.items.length === 0 || !orderData.userId) {
    res.status(400).json({ error: 'Order must contain items and a valid user/patient owner.' });
    return;
  }
  
  // Create randomized fields for real logistics simulation
  const randomId = 'ORD' + Math.floor(100 + Math.random() * 900);
  const otp = String(Math.floor(1000 + Math.random() * 9000));
  
  // Handle bedside / room deliveries token if it has bedside context
  let token = 'T-' + String(Math.floor(1000 + Math.random() * 9000));
  if (orderData.roomNumber) {
    const cleanWardCode = (orderData.wardNumber || 'WARD').split(' ')[0].toUpperCase();
    token = `T-${cleanWardCode}-${orderData.roomNumber}`;
  }

  const order = {
    id: randomId,
    createdAt: new Date().toISOString(),
    estimatedDeliveryTime: '20-30 mins',
    otpVerification: otp,
    token,
    orderStatus: 'Pending',
    ...orderData
  };

  // Deduct inventory ingredients dynamically if matching ingredients exist in our lists
  const currentInventory = dbStore.getInventory();
  order.items.forEach((item: any) => {
    // Look for similarity match for subtraction demo
    const keyword = item.name.split(' ')[0].toLowerCase();
    const match = currentInventory.find(inv => inv.name.toLowerCase().includes(keyword));
    if (match) {
      match.stock = Math.max(0, match.stock - (item.quantity * 2)); // Subtract sample weight
      match.lastUpdated = new Date().toISOString();
      dbStore.saveInventory(match);
    }
  });

  const saved = dbStore.saveOrder(order);
  res.json(saved);
});

app.put('/api/orders/:id/status', (req: Request, res: Response) => {
  const { id } = req.params;
  const { status, estimatedDeliveryTime } = req.body;
  
  const orders = dbStore.getOrders();
  const order = orders.find(o => o.id === id);
  
  if (!order) {
    res.status(404).json({ error: 'Order not found' });
    return;
  }

  order.orderStatus = status;
  if (estimatedDeliveryTime !== undefined) {
    order.estimatedDeliveryTime = estimatedDeliveryTime;
  } else if (status === 'Delivered') {
    order.estimatedDeliveryTime = 'Completed';
  }

  const saved = dbStore.saveOrder(order);
  res.json(saved);
});

// 7. Inventory CRUD
app.get('/api/inventory', (req: Request, res: Response) => {
  res.json(dbStore.getInventory());
});

app.post('/api/inventory', (req: Request, res: Response) => {
  const item = req.body;
  if (!item.id || !item.name || item.stock === undefined) {
    res.status(400).json({ error: 'Inventory Item ID, Name and Stock are required.' });
    return;
  }
  item.lastUpdated = new Date().toISOString();
  const saved = dbStore.saveInventory(item);
  res.json(saved);
});

app.delete('/api/inventory/:id', (req: Request, res: Response) => {
  const { id } = req.params;
  dbStore.deleteInventory(id);
  res.json({ success: true });
});

// 8. Feedbacks
app.get('/api/feedback', (req: Request, res: Response) => {
  res.json(dbStore.getFeedbacks());
});

app.post('/api/feedback', (req: Request, res: Response) => {
  const item = req.body;
  if (!item.userId || !item.rating || !item.comments) {
    res.status(400).json({ error: 'Feedback rating and comments are required.' });
    return;
  }
  const feedback = {
    id: 'F' + String(Date.now()).slice(-3),
    createdAt: new Date().toISOString(),
    ticketStatus: 'Open',
    ...item
  };
  const saved = dbStore.addFeedback(feedback);
  res.json(saved);
});

// 9. Audit Logs
app.get('/api/audit-logs', (req: Request, res: Response) => {
  res.json(dbStore.getAuditLogs());
});

// 10. AI Smart Clinical Dietitian Recommendation API
app.post('/api/ai/recommend', async (req: Request, res: Response) => {
  const { patientId } = req.body;

  if (!patientId) {
    res.status(400).json({ error: 'Patient ID is required for smart clinical matching' });
    return;
  }

  const patient = dbStore.getPatients().find(p => p.id === patientId);
  if (!patient) {
    res.status(404).json({ error: 'Patient profile not found in directory.' });
    return;
  }

  const menu = dbStore.getFoodItems();

  // Create prompt with deep contextual lists of items
  const menuStr = menu.map(m => `ID: ${m.id} - ${m.name} [Category: ${m.category}] [Calories: ${m.calories}kcal, Protein: ${m.protein}g, Carb: ${m.carbs}g, Sodium: ${m.sodium}mg, Sugar: ${m.sugar}g] Veg: ${m.isVeg}`).join('\n');
  
  const prompt = `You are the lead AI Clinical Nutritonist at Apollo Hospital Jaipur.
Analyze the following patient profile:
Name: ${patient.name}
Ward/Room: Ward ${patient.ward}, Room ${patient.room}
Diagnosis: ${patient.diseaseType}
Dietary/Medical Restrictions: ${patient.dietRestrictions.join(', ')}

Here is the current active clinical canteen menu available today:
${menuStr}

Based strictly on the patient's medical restrictions:
1. Identify the 4-5 best matching foods that are highly therapeutic and safe. Return their exact "ID" and a brief 1-sentence medical reason why.
2. Identify 3 foods that must be strictly banned/restricted for this patient due to clinical safety (e.g. no sugar for diabetes, low sodium for high BP, no solid food for ICU liquid diet). Provide their actual "ID" and direct clinical risk.
3. Write a reassuring, professional 2-sentence clinical nutrition advice message addressed to the patient and doctor.

You MUST respond strictly in the following JSON structure (do not include markdown block ticks outside of the json itself if returning json mime, but just output valid parsing JSON string):
{
  "recommendedMealIds": ["MealID1", "MealID2"], 
  "recommendationsReasoning": {
    "MealID1": "Brief rationale...",
    "MealID2": "Brief rationale..."
  },
  "restrictedMealIds": ["MealID3", "MealID4"],
  "restrictionsReasoning": {
    "MealID3": "Brief rationale...",
    "MealID4": "Brief rationale..."
  },
  "clinicalAdvice": "Reassuring, professional statement..."
}`;

  try {
    const ai = getGeminiClient();
    if (!ai) {
      // Offline fallback recommendation engine in case API key is missing or not configured
      const recommended: string[] = [];
      const restricted: string[] = [];
      const reasonRec: Record<string, string> = {};
      const reasonRest: Record<string, string> = {};

      // Deterministic fallback based on patient restricts
      const isLiquid = patient.dietRestrictions.some(r => r === 'Liquid' || r === 'ICU');
      const isDiabetic = patient.dietRestrictions.some(r => r === 'Diabetic');
      const isLowSodium = patient.dietRestrictions.some(r => r === 'Low Sodium' || r === 'Heart Healthy');

      menu.forEach(item => {
        if (isLiquid) {
          if (item.typeTags.includes('Liquid')) {
            recommended.push(item.id);
            reasonRec[item.id] = "Meets the strict guidelines for double-strained pure liquid nutritional feeds.";
          } else {
            restricted.push(item.id);
            reasonRest[item.id] = "Prohibited due to solid-state texture which presents a hazard post-surgery.";
          }
        } else if (isDiabetic) {
          if (item.typeTags.includes('Diabetic')) {
            recommended.push(item.id);
            reasonRec[item.id] = "Formulated with alternative complex dietary starches to maintain stable glycemia.";
          } else if (item.sugar > 4 || item.calories > 350) {
            restricted.push(item.id);
            reasonRest[item.id] = "High glycemic load of sugar/fat presents direct risk of diabetic ketoacidosis.";
          }
        } else if (isLowSodium) {
          if (item.typeTags.includes('Low Sodium')) {
            recommended.push(item.id);
            reasonRec[item.id] = "Reduced sodium profile prevents hypervolemia and maintains optimal vascular tension.";
          } else if (item.sodium > 350) {
            restricted.push(item.id);
            reasonRest[item.id] = "Elevated sodium contents would load kidneys and increase myocardial strain.";
          }
        }
      });

      // Slice array logs
      const finalRecIds = recommended.slice(0, 4);
      const finalRestIds = restricted.slice(0, 3);
      
      const clinicalAdvice = `Patient displays traits matching the ${patient.dietRestrictions.join(' & ')} medical program. We have configured the canteen interface to screen all choices to safeguard the heart, vascular loops, and kidney buffers. Contact internal clinical dietitian team if active feeding changes.`;

      const responseJSON = {
        recommendedMealIds: finalRecIds,
        recommendationsReasoning: Object.fromEntries(finalRecIds.map(id => [id, reasonRec[id]])),
        restrictedMealIds: finalRestIds,
        restrictionsReasoning: Object.fromEntries(finalRestIds.map(id => [id, reasonRest[id]])),
        clinicalAdvice
      };

      res.json(responseJSON);
      return;
    }

    const response = await ai.models.generateContent({
      model: 'gemini-3.5-flash',
      contents: prompt,
      config: {
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            recommendedMealIds: {
              type: Type.ARRAY,
              items: { type: Type.STRING },
              description: "Array of safe, healthy food IDs from ApolloCare menu.",
            },
            recommendationsReasoning: {
              type: Type.OBJECT,
              description: "Mapping of food ID to the reason it is recommended",
            },
            restrictedMealIds: {
              type: Type.ARRAY,
              items: { type: Type.STRING },
              description: "Array of restricted or highly dangerous food IDs for this patient."
            },
            restrictionsReasoning: {
              type: Type.OBJECT,
              description: "Mapping of restricted food ID to the reason it is banned",
            },
            clinicalAdvice: {
              type: Type.STRING,
              description: "A professional, empathetic advisory note"
            }
          },
          required: ["recommendedMealIds", "restrictedMealIds", "clinicalAdvice"]
        }
      }
    });

    const parsed = JSON.parse(response.text || '{}');
    dbStore.addAudit('GEMINI_AI', 'ApolloCare AI Clinical Advisor', 'admin', 'AI_RECOMMENDATION', `Generated nutritional screening for ${patient.name}`);
    res.json(parsed);
  } catch (error: any) {
    console.error('Gemini AI dietary recommendation query failed:', error);
    res.status(500).json({ error: 'AI processing failed. Please make sure GEMINI_API_KEY is configured in Secrets.' });
  }
});

// Configure Vite integration for Single-Server Full Stack Port 3000
async function startServer() {
  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa'
    });
    
    // Mount Vite dev server middleware
    app.use(vite.middlewares);
    console.log('Vite loaded in Development middleware mode.');
  } else {
    // Serve static frontend files in production
    const distPath = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req: Request, res: Response) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
    console.log('Express serving static production files from /dist.');
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`ApolloCare Canteen Software is running on http://localhost:${PORT}`);
  });
}

startServer().catch(err => {
  console.error('Fatal failure launching ApolloCare backend:', err);
});
