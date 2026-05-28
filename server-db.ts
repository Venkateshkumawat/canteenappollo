import fs from 'fs';
import path from 'path';
import { User, Patient, Doctor, FoodItem, Order, InventoryItem, Feedback, AuditLog, DietPlan, DeliveryTracking } from './src/types';

const STORE_PATH = path.join(process.cwd(), 'db-store.json');

// Interface for database structure
export interface DBStructure {
  users: User[];
  patients: Patient[];
  doctors: Doctor[];
  foodItems: FoodItem[];
  orders: Order[];
  inventory: InventoryItem[];
  feedbacks: Feedback[];
  auditLogs: AuditLog[];
  deliveryTracking: DeliveryTracking[];
}

export const initialDoctors: Doctor[] = [
  { id: 'doc01', name: 'Dr. Anand Sharma', specialization: 'Senior Cardiologist', department: 'Cardiology', phone: '+91 94140 12345', email: 'anand.sharma@apollojaipur.in' },
  { id: 'doc02', name: 'Dr. Meera Vasudev', specialization: 'Sub-Lead Clinical Dietician', department: 'Dietetics & Nutrition', phone: '+91 94140 67890', email: 'meera.vasudev@apollojaipur.in' },
  { id: 'doc03', name: 'Dr. Rajesh Khanna', specialization: 'Consultant Neurologist', department: 'Neurology', phone: '+91 94140 55555', email: 'rajesh.khanna@apollojaipur.in' },
  { id: 'doc04', name: 'Dr. Vikram Verma', specialization: 'General Physician & ICU Lead', department: 'Internal Medicine & ICU', phone: '+91 94140 44444', email: 'vikram.verma@apollo jaipur.in' }
];

export const initialPatients: Patient[] = [
  { id: 'P101', name: 'Ramesh Kumawat', age: 58, gender: 'Male', ward: 'Cardiology Special', room: 'C-302', admissionDate: '2026-05-20', diseaseType: 'Cardiac & High BP', dietRestrictions: ['Low Sodium', 'Heart Healthy'], approvedMeals: ['M1', 'M2', 'M4', 'M5', 'M10', 'M30', 'M31', 'M33'], restrictedMeals: ['M6', 'M12', 'M13', 'M15', 'M24'] },
  { id: 'P102', name: 'Savitri Devi', age: 64, gender: 'Female', ward: 'Diabetic Care Unit', room: 'D-104', admissionDate: '2026-05-22', diseaseType: 'Severe Diabetes Type-2', dietRestrictions: ['Diabetic', 'Jain'], approvedMeals: ['M1', 'M2', 'M10', 'M30', 'M31', 'M35'], restrictedMeals: ['M6', 'M14', 'M25', 'M40', 'M33', 'M15'] },
  { id: 'P103', name: 'Kabir Mehta', age: 41, gender: 'Male', ward: 'General Medicine', room: 'G-211-A', admissionDate: '2026-05-24', diseaseType: 'Gastroenteritis', dietRestrictions: ['Liquid', 'Diabetic'], approvedMeals: ['M4', 'M32', 'M36', 'M38'], restrictedMeals: ['M6', 'M7', 'M8', 'M20', 'M11'] },
  { id: 'P104', name: 'Geeta Johri', age: 72, gender: 'Female', ward: 'ICU Critical Block', room: 'ICU-02-B', admissionDate: '2026-05-25', diseaseType: 'Post-Stroke ICU Recovery', dietRestrictions: ['ICU', 'Liquid'], approvedMeals: ['M32', 'M35', 'M36', 'M38'], restrictedMeals: [] },
  { id: 'P105', name: 'Rohan Malhotra', age: 29, gender: 'Male', ward: 'Orthopedics Ward', room: 'O-201', admissionDate: '2026-05-26', diseaseType: 'Femur Fracture Post-Op', dietRestrictions: ['General', 'High Protein'], approvedMeals: ['M1', 'M3', 'M5', 'M6', 'M7', 'M11', 'M12', 'M13', 'M20', 'M22'], restrictedMeals: [] },
  { id: 'P106', name: 'Amrit Pritam', age: 67, gender: 'Female', ward: 'Neurology Rehab', room: 'N-405', admissionDate: '2026-05-18', diseaseType: 'Parkinsonism', dietRestrictions: ['General', 'Diabetic'], approvedMeals: ['M1', 'M2', 'M10', 'M30'], restrictedMeals: [] },
  { id: 'P107', name: 'Baldev Singh', age: 52, gender: 'Male', ward: 'Cardiology General', room: 'C-215', admissionDate: '2026-05-19', diseaseType: 'Myocardial Infarction', dietRestrictions: ['Low Sodium', 'Heart Healthy'], approvedMeals: ['M1', 'M5', 'M10', 'M30'], restrictedMeals: ['M6', 'M12'] },
  { id: 'P108', name: 'Anita Saxena', age: 45, gender: 'Female', ward: 'Oncology Unit', room: 'ON-108', admissionDate: '2026-05-15', diseaseType: 'Chemotherapy Rest', dietRestrictions: ['High Protein', 'Jain'], approvedMeals: ['M1', 'M2', 'M10', 'M30', 'M31'], restrictedMeals: [] },
  { id: 'P109', name: 'Zia Ahmed', age: 34, gender: 'Male', ward: 'General Medicine', room: 'G-214-B', admissionDate: '2026-05-26', diseaseType: 'Pneumonia Support', dietRestrictions: ['General'], approvedMeals: ['M1', 'M3', 'M5', 'M6', 'M7', 'M11'], restrictedMeals: [] },
  { id: 'P110', name: 'Chaman Lal', age: 81, gender: 'Male', ward: 'ICU Critical Block', room: 'ICU-08', admissionDate: '2026-05-27', diseaseType: 'Chronic Kidney Disease (ESRD)', dietRestrictions: ['Liquid', 'Low Sodium'], approvedMeals: ['M32', 'M36', 'M38'], restrictedMeals: ['M6', 'M25'] },
  { id: 'P111', name: 'Megha Vyas', age: 31, gender: 'Female', ward: 'Pediatrics Attendant Boarderer', room: 'P-112', admissionDate: '2026-05-27', diseaseType: 'Maternity Care Recovery', dietRestrictions: ['General', 'High Protein'], approvedMeals: ['M1', 'M3', 'M5', 'M6', 'M12', 'M13'], restrictedMeals: [] },
  { id: 'P112', name: 'Harshit Shah', age: 48, gender: 'Male', ward: 'Diabetic Care Unit', room: 'D-111', admissionDate: '2026-05-25', diseaseType: 'Diabetic Foot Ulcer Recovery', dietRestrictions: ['Diabetic', 'Low Sodium'], approvedMeals: ['M1', 'M2', 'M10', 'M30'], restrictedMeals: [] },
  { id: 'P113', name: 'Vimala Bhandari', age: 69, gender: 'Female', ward: 'Geriatic Ward', room: 'G-305', admissionDate: '2026-05-23', diseaseType: 'Osteoarthritis & Hypertension', dietRestrictions: ['Low Sodium', 'Jain'], approvedMeals: ['M1', 'M2', 'M10', 'M31'], restrictedMeals: [] },
  { id: 'P114', name: 'Devendra Joshi', age: 59, gender: 'Male', ward: 'Cardiology Special', room: 'C-311', admissionDate: '2026-05-26', diseaseType: 'Coronary Angioplasty Rec', dietRestrictions: ['Low Sodium', 'Heart Healthy'], approvedMeals: ['M1', 'M4', 'M5', 'M10'], restrictedMeals: [] },
  { id: 'P115', name: 'Naveen Goyal', age: 38, gender: 'Male', ward: 'General Medicine', room: 'G-218', admissionDate: '2026-05-27', diseaseType: 'Acute Pancreatitis Status Post', dietRestrictions: ['Liquid'], approvedMeals: ['M32', 'M36', 'M38'], restrictedMeals: ['M6'] }
];

export const initialFoodItems: FoodItem[] = [
  // Breakfast Items (M1 to M9)
  { id: 'M1', name: 'Oats Vegetable Upma', displayName: 'Oats Vegetable Upma', calories: 210, protein: 6, carbs: 36, fat: 4, sodium: 180, sugar: 2, price: 90, category: 'Breakfast', timings: ['Breakfast', 'All'], isVeg: true, typeTags: ['Heart Healthy', 'Low Sodium', 'General'], available: true },
  { id: 'M2', name: 'Idli Shambar (Double-Steamed No Soda)', displayName: 'High-Digestive Idli Sambar', calories: 180, protein: 5, carbs: 32, fat: 1, sodium: 220, sugar: 1, price: 80, category: 'Breakfast', timings: ['Breakfast', 'All'], isVeg: true, typeTags: ['Diabetic', 'Low Sodium', 'Jain', 'General'], available: true },
  { id: 'M3', name: 'Paneer Stuffed Whole-Wheat Paratha', displayName: 'High-Protein Paneer Paratha', calories: 340, protein: 14, carbs: 42, fat: 12, sodium: 380, sugar: 3, price: 110, category: 'Breakfast', timings: ['Breakfast'], isVeg: true, typeTags: ['High Protein', 'General'], available: true },
  { id: 'M4', name: 'Sugar-Free Oats Porridge in Double Toned Milk', displayName: 'Sugar-Free Milky Oats Porridge', calories: 230, protein: 9, carbs: 29, fat: 5, sodium: 110, sugar: 0, price: 100, category: 'Breakfast', timings: ['Breakfast'], isVeg: true, typeTags: ['Diabetic', 'Heart Healthy', 'Low Sodium', 'General'], available: true },
  { id: 'M5', name: 'Organic Eggwhite Omelette with Sprouts', displayName: 'Boiled Sprouts & Eggwhites Dual Omelette', calories: 160, protein: 18, carbs: 8, fat: 3, sodium: 190, sugar: 1, price: 120, category: 'Breakfast', timings: ['Breakfast'], isVeg: false, typeTags: ['High Protein', 'Heart Healthy', 'Low Sodium'], available: true },
  { id: 'M6', name: 'Spicy Loaded Masala Poori with Aloo Sabji', displayName: 'Masala Poori Attendant Special', calories: 520, protein: 8, carbs: 64, fat: 26, sodium: 620, sugar: 4, price: 100, category: 'Breakfast', timings: ['Breakfast'], isVeg: true, typeTags: ['General'], available: true },
  { id: 'M7', name: 'Moong Dal Chilla with Mint Chutney', displayName: 'Protein Rich Moong Dal Chilla', calories: 190, protein: 10, carbs: 28, fat: 3, sodium: 210, sugar: 2, price: 90, category: 'Breakfast', timings: ['Breakfast', 'All'], isVeg: true, typeTags: ['Jain', 'Diabetic', 'Low Sodium', 'General'], available: true },
  { id: 'M9', name: 'High Protein Almond Shake (Sugar-Free)', displayName: 'Almond Shake (Maternity Recovery Pack)', calories: 220, protein: 12, carbs: 12, fat: 14, sodium: 80, sugar: 0, price: 150, category: 'Breakfast', timings: ['Breakfast', 'All'], isVeg: true, typeTags: ['High Protein', 'Diabetic', 'General'], available: true },

  // Lunch Items (M10 to M19)
  { id: 'M10', name: 'Sugar-Free Medical Diabetic Thali', displayName: 'Apollo Care Diabetic Thali', calories: 420, protein: 18, carbs: 54, fat: 10, sodium: 290, sugar: 0, price: 180, category: 'Diet Meals', timings: ['Lunch', 'Dinner'], isVeg: true, typeTags: ['Diabetic', 'Low Sodium', 'Heart Healthy'], available: true },
  { id: 'M11', name: 'Homely Dal Tadka & Jeera Rice Thali', displayName: 'Homely Dal & Jeera Rice Platter', calories: 390, protein: 12, carbs: 62, fat: 8, sodium: 450, sugar: 1, price: 140, category: 'Lunch', timings: ['Lunch', 'Dinner'], isVeg: true, typeTags: ['General'], available: true },
  { id: 'M12', name: 'Jaipuri Specialty Kadhi-Khichdi Combo', displayName: 'Jaipuri Kadhi & Khichdi Platter', calories: 350, protein: 9, carbs: 58, fat: 6, sodium: 490, sugar: 2, price: 130, category: 'Lunch', timings: ['Lunch', 'Dinner'], isVeg: true, typeTags: ['General'], available: true },
  { id: 'M13', name: 'Multigrain Phulka (Wheat + Ragi + Oats)', displayName: 'Tri-Grain High-Fiber Multigrain Phulka', calories: 85, protein: 3, carbs: 16, fat: 1, sodium: 20, sugar: 0, price: 15, category: 'Lunch', timings: ['Lunch', 'Dinner'], isVeg: true, typeTags: ['Diabetic', 'Heart Healthy', 'Low Sodium', 'Jain', 'General'], available: true },
  { id: 'M14', name: 'Shahi Paneer Butter Masala (Attendant Plate)', displayName: 'Rich Shahi Paneer Butter Masala', calories: 490, protein: 16, carbs: 18, fat: 38, sodium: 590, sugar: 6, price: 210, category: 'Lunch', timings: ['Lunch', 'Dinner'], isVeg: true, typeTags: ['General'], available: true },
  { id: 'M15', name: 'Apollo Spicy Biryani with Raita (Attendant Special)', displayName: 'Aromatic Chicken Biryani Platter', calories: 680, protein: 26, carbs: 80, fat: 22, sodium: 780, sugar: 3, price: 250, category: 'Lunch', timings: ['Lunch', 'Dinner'], isVeg: false, typeTags: ['General'], available: true },
  { id: 'M16', name: 'Methi Moong Dal & Brown Rice Combo', displayName: 'High-Iron Methi Dal & Brown Rice Bowl', calories: 310, protein: 11, carbs: 48, fat: 4, sodium: 240, sugar: 1, price: 130, category: 'Diet Meals', timings: ['Lunch', 'Dinner'], isVeg: true, typeTags: ['Heart Healthy', 'Low Sodium', 'Diabetic', 'Jain'], available: true },
  { id: 'M17', name: 'High Fiber Barley Salad Bowl', displayName: 'High-Fiber Fresh Barley Salad Bowl', calories: 150, protein: 5, carbs: 26, fat: 2, sodium: 110, sugar: 2, price: 120, category: 'Diet Meals', timings: ['Lunch', 'Snacks'], isVeg: true, typeTags: ['Heart Healthy', 'Low Sodium'], available: true },

  // Dinner & Light Meals (M20 to M29)
  { id: 'M20', name: 'Light Moong Dal Khichdi (Extremely Soft)', displayName: 'Convalescent Light Moong Dal Khichdi', calories: 240, protein: 8, carbs: 42, fat: 3, sodium: 190, sugar: 1, price: 110, category: 'Diet Meals', timings: ['Lunch', 'Dinner'], isVeg: true, typeTags: ['Low Sodium', 'Heart Healthy', 'Diabetic', 'General', 'Jain'], available: true },
  { id: 'M21', name: 'Sautéed Broccoli & Tofu cubes', displayName: 'High-Antioxidant Sautéed Broccoli & Tofu', calories: 180, protein: 14, carbs: 10, fat: 8, sodium: 140, sugar: 2, price: 170, category: 'Diet Meals', timings: ['Lunch', 'Dinner'], isVeg: true, typeTags: ['High Protein', 'Diabetic', 'Heart Healthy', 'Low Sodium'], available: true },
  { id: 'M22', name: 'Grilled Herb Chicken Breast & Steamed Beans', displayName: 'High Energy Grilled Chicken Breast Pack', calories: 290, protein: 32, carbs: 8, fat: 9, sodium: 320, sugar: 1, price: 240, category: 'Dinner', timings: ['Dinner'], isVeg: false, typeTags: ['High Protein'], available: true },
  { id: 'M23', name: 'Paneer Bhurji & Multigrain Rotis', displayName: 'Paneer Bhurji & Multigrain Roti Pack', calories: 410, protein: 22, carbs: 36, fat: 16, sodium: 340, sugar: 3, price: 160, category: 'Dinner', timings: ['Lunch', 'Dinner'], isVeg: true, typeTags: ['High Protein', 'General'], available: true },
  { id: 'M24', name: 'Special Paneer Tikka Tandoor Platter', displayName: 'Paneer Tikka Platter Visitor Special', calories: 380, protein: 18, carbs: 14, fat: 26, sodium: 510, sugar: 4, price: 190, category: 'Snacks', timings: ['Snacks', 'Dinner'], isVeg: true, typeTags: ['General'], available: true },
  { id: 'M25', name: 'Palak Paneer (Low Salt) & Bajra Roti Thali', displayName: 'Low-Salt Palak Paneer & Bajra Platter', calories: 390, protein: 17, carbs: 44, fat: 12, sodium: 180, sugar: 2, price: 170, category: 'Diet Meals', timings: ['Lunch', 'Dinner'], isVeg: true, typeTags: ['Low Sodium', 'Heart Healthy', 'Diabetic'], available: true },

  // Beverages & Snacks (M30 to M34)
  { id: 'M30', name: 'Therapeutic Warm Vegetable Broth', displayName: 'Clear Therapeutic Veg Soup/Broth', calories: 45, protein: 1, carbs: 8, fat: 0, sodium: 90, sugar: 1, price: 70, category: 'Beverages', timings: ['Snacks', 'All'], isVeg: true, typeTags: ['Liquid', 'Low Sodium', 'Heart Healthy', 'Diabetic', 'Jain'], available: true },
  { id: 'M31', name: 'Fresh Coconut Water (No Added Sugar)', displayName: 'Raw Electrolyte Fresh Coconut Water', calories: 40, protein: 0, carbs: 9, fat: 0, sodium: 25, sugar: 4, price: 60, category: 'Beverages', timings: ['Breakfast', 'Snacks', 'All'], isVeg: true, typeTags: ['Liquid', 'Low Sodium', 'Jain', 'General'], available: true },
  { id: 'M32', name: 'Medical High Protein Whey Shake', displayName: 'Clinical High Protein Whey Supplement', calories: 150, protein: 25, carbs: 2, fat: 2, sodium: 85, sugar: 0, price: 180, category: 'Beverages', timings: ['All'], isVeg: true, typeTags: ['Liquid', 'High Protein', 'ICU'], available: true },
  { id: 'M33', name: 'Warm Cow Milk (Haldi Ginger Infused)', displayName: 'Healing Haldi Ginger Warm Cow Milk', calories: 120, protein: 6, carbs: 10, fat: 4, sodium: 110, sugar: 4, price: 50, category: 'Beverages', timings: ['Dinner', 'All'], isVeg: true, typeTags: ['Liquid', 'Low Sodium', 'General'], available: true },
  { id: 'M34', name: 'Zesty Herbal Green Tea', displayName: 'Antioxidant Organic Green Tea', calories: 5, protein: 0, carbs: 1, fat: 0, sodium: 5, sugar: 0, price: 40, category: 'Beverages', timings: ['All'], isVeg: true, typeTags: ['Liquid', 'Low Sodium', 'Diabetic', 'Jain', 'General'], available: true },

  // ICU / Liquid Specialized Diets (M35 to M40)
  { id: 'M35', name: 'Sieved Double-Strained Moong Dal Soup', displayName: 'ICU Sieved Moong Dal Clear Soup', calories: 80, protein: 4, carbs: 14, fat: 0.5, sodium: 80, sugar: 0.5, price: 80, category: 'ICU Meals', timings: ['All'], isVeg: true, typeTags: ['ICU', 'Liquid', 'Low Sodium', 'Jain'], available: true },
  { id: 'M36', name: 'Barley Strain Starch Water (Rice-Substitute)', displayName: 'Pure Barley Strain Dextran Starch Water', calories: 95, protein: 1, carbs: 22, fat: 0.2, sodium: 40, sugar: 0.2, price: 70, category: 'ICU Meals', timings: ['All'], isVeg: true, typeTags: ['ICU', 'Liquid', 'Low Sodium', 'Jain'], available: true },
  { id: 'M38', name: 'Clinical Electrolyte Solution (Sip Feed)', displayName: 'Isotonic Clinical Electrolyte Solution', calories: 60, protein: 0, carbs: 15, fat: 0, sodium: 120, sugar: 8, price: 50, category: 'ICU Meals', timings: ['All'], isVeg: true, typeTags: ['ICU', 'Liquid'], available: true },
  { id: 'M40', name: 'Fresh Squeezed Beetroot Pomegranate Juice (Strained)', displayName: 'High RBC Beetroot & Pomegranate Juice', calories: 130, protein: 2, carbs: 28, fat: 0.5, sodium: 50, sugar: 18, price: 110, category: 'Beverages', timings: ['All'], isVeg: true, typeTags: ['Liquid', 'Low Sodium', 'Heart Healthy'], available: true }
];

export const initialInventory: InventoryItem[] = [
  { id: 'I101', name: 'Organic Rolled Oats', stock: 120, unit: 'kg', minimumRequired: 30, expiryDate: '2026-10-30', vendor: 'Heritage Grains Ltd', lastUpdated: '2026-05-26T14:22:00Z' },
  { id: 'I102', name: 'Isolate Whey Protein Sacks', stock: 45, unit: 'kg', minimumRequired: 15, expiryDate: '2027-02-15', vendor: 'BioNutra Medical Labs', lastUpdated: '2026-05-25T09:12:00Z' },
  { id: 'I103', name: 'Whole Wheat Atta (Stone-Ground)', stock: 240, unit: 'kg', minimumRequired: 50, expiryDate: '2026-09-12', vendor: 'Rajasthan Agro Cooperatives', lastUpdated: '2026-05-26T18:40:00Z' },
  { id: 'I104', name: 'Low Sodium Iodine Salt Extra Fine', stock: 12, unit: 'kg', minimumRequired: 20, expiryDate: '2028-05-01', vendor: 'Tata Salt Medical Div', lastUpdated: '2026-05-24T11:05:00Z' }, // Below limit! Trigger stock alert.
  { id: 'I105', name: 'Premium Low-Fat Paneer blocks', stock: 8, unit: 'kg', minimumRequired: 10, expiryDate: '2026-06-03', vendor: 'Saras Dairy Coop', lastUpdated: '2026-05-27T06:00:00Z' }, // Below limit + near-term expiry!
  { id: 'I106', name: 'Organic Basmati Rice (De-starched)', stock: 180, unit: 'kg', minimumRequired: 40, expiryDate: '2027-01-20', vendor: 'Heritage Grains Ltd', lastUpdated: '2026-05-26T14:22:00Z' },
  { id: 'I107', name: 'Fresh Green Broccoli & Lettuce', stock: 4, unit: 'kg', minimumRequired: 8, expiryDate: '2026-05-30', vendor: 'Jaipur Farmers Market', lastUpdated: '2026-05-27T04:10:00Z' }, // Alert
  { id: 'I108', name: 'Isotonic Electrolyte Salts Mix', stock: 350, unit: 'pouches', minimumRequired: 100, expiryDate: '2027-08-11', vendor: 'Abbott Healthcare Supply', lastUpdated: '2026-05-20T10:00:00Z' },
  { id: 'I109', name: 'Moong Dal (Washed & Husked)', stock: 150, unit: 'kg', minimumRequired: 30, expiryDate: '2026-12-01', vendor: 'Rajasthan Agro Cooperatives', lastUpdated: '2026-05-26T18:40:00Z' },
  { id: 'I110', name: 'Dextrose Medical-Grade Liquid Sugar', stock: 18, unit: 'Liters', minimumRequired: 5, expiryDate: '2026-11-15', vendor: 'Alkem Pharmacy Jaipur', lastUpdated: '2026-05-25T09:12:00Z' }
];

export const initialOrders: Order[] = [
  {
    id: 'ORD001',
    userRole: 'patient',
    userId: 'P101',
    fullName: 'Ramesh Kumawat',
    patientId: 'P101',
    patientName: 'Ramesh Kumawat',
    wardNumber: 'Cardiology Special',
    roomNumber: 'C-302',
    items: [
      { foodId: 'M1', name: 'Oats Vegetable Upma', quantity: 1, price: 90 },
      { foodId: 'M30', name: 'Therapeutic Warm Vegetable Broth', quantity: 1, price: 70 }
    ],
    totalPrice: 160,
    paymentMethod: 'Hospital Wallet',
    paymentStatus: 'Paid',
    orderStatus: 'Delivered',
    estimatedDeliveryTime: 'Completed',
    createdAt: '2026-05-27T06:15:00Z',
    notes: 'Serve warm. Low sodium instruction.',
    otpVerification: '8219',
    token: 'T-CARDI-302'
  },
  {
    id: 'ORD002',
    userRole: 'doctor',
    userId: 'doc02',
    fullName: 'Dr. Meera Vasudev',
    items: [
      { foodId: 'M2', name: 'Idli Sambar (Double-Steamed No Soda)', quantity: 1, price: 80 },
      { foodId: 'M34', name: 'Zesty Herbal Green Tea', quantity: 1, price: 40 }
    ],
    totalPrice: 120,
    paymentMethod: 'UPI',
    paymentStatus: 'Paid',
    orderStatus: 'Preparing',
    estimatedDeliveryTime: '30 mins',
    createdAt: '2026-05-27T07:18:00Z',
    token: 'T-KITCH-DOC02'
  },
  {
    id: 'ORD003',
    userRole: 'patient',
    userId: 'P104',
    fullName: 'Geeta Johri',
    patientId: 'P104',
    patientName: 'Geeta Johri',
    wardNumber: 'ICU Critical Block',
    roomNumber: 'ICU-02-B',
    items: [
      { foodId: 'M32', name: 'Medical High Protein Whey Shake', quantity: 1, price: 180 },
      { foodId: 'M35', name: 'Sieved Double-Strained Moong Dal Soup', quantity: 1, price: 80 }
    ],
    totalPrice: 260,
    paymentMethod: 'Hospital Wallet',
    paymentStatus: 'Paid',
    orderStatus: 'Accepted',
    estimatedDeliveryTime: '20 mins',
    createdAt: '2026-05-27T07:22:00Z',
    notes: 'ICU urgent. Must be fully sieved.',
    otpVerification: '9420',
    token: 'T-ICU-02B'
  },
  {
    id: 'ORD004',
    userRole: 'visitor',
    userId: 'visitor01',
    fullName: 'Mohit Sharma (Visitor of P105)',
    items: [
      { foodId: 'M14', name: 'Shahi Paneer Butter Masala (Attendant Plate)', quantity: 1, price: 210 },
      { foodId: 'M13', name: 'Multigrain Phulka (Wheat + Ragi + Oats)', quantity: 3, price: 15 }
    ],
    totalPrice: 255,
    paymentMethod: 'Card',
    paymentStatus: 'Paid',
    orderStatus: 'Pending',
    estimatedDeliveryTime: '25 mins',
    createdAt: '2026-05-27T07:32:00Z',
    notes: 'Counter Pickup',
    token: 'T-VISIT-9102'
  },
  {
    id: 'ORD005',
    userRole: 'staff',
    userId: 'staff01',
    fullName: 'Rajendra Joshi (Lab Assistant)',
    items: [
      { foodId: 'M11', name: 'Homely Dal Tadka & Jeera Rice Thali', quantity: 1, price: 140 }
    ],
    totalPrice: 140,
    paymentMethod: 'Hospital Wallet',
    paymentStatus: 'Paid',
    orderStatus: 'Out for delivery',
    estimatedDeliveryTime: '10 mins',
    createdAt: '2026-05-27T07:05:00Z',
    otpVerification: '4112',
    token: 'T-STAFF-994'
  }
];

export const initialFeedbacks: Feedback[] = [
  { id: 'F001', userId: 'P101', userName: 'Ramesh Kumawat', userRole: 'patient', rating: 5, comments: 'Extremely soft oats upma, fits my salt-restricted diet perfectly. The delivery person verified my wristband before handing over!', category: 'Diet Customization', ticketStatus: 'Resolved', createdAt: '2026-05-27T06:50:00Z' },
  { id: 'F002', userId: 'doctor01', userName: 'Dr. Anand Sharma', userRole: 'doctor', rating: 4, comments: 'The liquid diet protocol for critical stroke patient Geeta was double-screened perfectly. Smart and secure care.', category: 'Food Quality', ticketStatus: 'Resolved', createdAt: '2026-05-26T18:30:00Z' },
  { id: 'F003', userId: 'visitor01', userName: 'Mohit Sharma', userRole: 'visitor', rating: 3, comments: 'Food is really good, but waiting time for visitor quick orders at peak lunch hour is slightly long. A separate QR queue is needed.', category: 'Delivery Speed', ticketStatus: 'Open', createdAt: '2026-05-27T07:35:00Z' }
];

export const initialAuditLogs: AuditLog[] = [
  { id: 'LOG001', timestamp: '2026-05-27T06:00:00Z', userId: 'doc02', userName: 'Dr. Meera Vasudev', userRole: 'doctor', action: 'DIET_PLAN_APPROVED', details: 'Approved diabetic-safe meal templates for Ramesh Kumawat (P101)' },
  { id: 'LOG002', timestamp: '2026-05-27T06:05:00Z', userId: 'admin', userName: 'Admin ApolloCare', userRole: 'admin', action: 'INVENTORY_REPLENISHED', details: 'Added 50kg Stone-Ground Atta stock' },
  { id: 'LOG003', timestamp: '2026-05-27T06:15:00Z', userId: 'P101', userName: 'Ramesh Kumawat', userRole: 'patient', action: 'ORDER_PLACED', details: 'Placed order ORD001 containing Oats Upma & broth' },
  { id: 'LOG004', timestamp: '2026-05-27T07:18:00Z', userId: 'doc02', userName: 'Dr. Meera Vasudev', userRole: 'doctor', action: 'EMERGENCY_RESTRICTION', details: 'Flagged sugar and high-sodium items for Geeta Johri (P104)' }
];

export const initialUsers: User[] = [
  { id: 'usr-admin', username: 'admin', fullName: 'Canteen Chief Admin', role: 'admin', avatar: 'https://images.unsplash.com/photo-1519085360753-af0119f7cbe7?auto=format&fit=crop&q=80&w=120' },
  { id: 'usr-doc01', username: 'doc01', fullName: 'Dr. Anand Sharma', role: 'doctor', avatar: 'https://images.unsplash.com/photo-1622253692010-333f2da6031d?auto=format&fit=crop&q=80&w=120' },
  { id: 'usr-doc02', username: 'doc02', fullName: 'Dr. Meera Vasudev', role: 'doctor', avatar: 'https://images.unsplash.com/photo-1559839734-2b71ea197ec2?auto=format&fit=crop&q=80&w=120' },
  { id: 'usr-P101', username: 'P101', fullName: 'Ramesh Kumawat', role: 'patient', patientId: 'P101', wardNumber: 'Cardiology Special', roomNumber: 'C-302', avatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&q=80&w=120' },
  { id: 'usr-P102', username: 'P102', fullName: 'Savitri Devi', role: 'patient', patientId: 'P102', wardNumber: 'Diabetic Care Unit', roomNumber: 'D-104', avatar: 'https://images.unsplash.com/photo-1544005313-94ddf0286df2?auto=format&fit=crop&q=80&w=120' },
  { id: 'usr-P104', username: 'P104', fullName: 'Geeta Johri', role: 'patient', patientId: 'P104', wardNumber: 'ICU Critical Block', roomNumber: 'ICU-02-B', avatar: 'https://images.unsplash.com/photo-1551836022-d5d88e9218df?auto=format&fit=crop&q=80&w=120' },
  { id: 'usr-staff01', username: 'staff01', fullName: 'Rajendra Joshi', role: 'staff', walletBalance: 450, avatar: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&q=80&w=120' },
  { id: 'usr-visitor01', username: 'visitor01', fullName: 'Mohit Sharma', role: 'visitor', avatar: 'https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?auto=format&fit=crop&q=80&w=120' },
  { id: 'usr-kitchen01', username: 'kitchen01', fullName: 'Master Chef Kapoor', role: 'kitchen', avatar: 'https://images.unsplash.com/photo-1577219491135-ce391730fb2c?auto=format&fit=crop&q=80&w=120' },
  { id: 'usr-delivery01', username: 'delivery01', fullName: 'Sanjay Kumar (Delivery Agent)', role: 'delivery', avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&q=80&w=120' }
];

export class DBController {
  private data: DBStructure;

  constructor() {
    this.data = {
      users: [...initialUsers],
      patients: [...initialPatients],
      doctors: [...initialDoctors],
      foodItems: [...initialFoodItems],
      orders: [...initialOrders],
      inventory: [...initialInventory],
      feedbacks: [...initialFeedbacks],
      auditLogs: [...initialAuditLogs],
      deliveryTracking: []
    };
    this.load();
  }

  private load() {
    if (fs.existsSync(STORE_PATH)) {
      try {
        const fileContent = fs.readFileSync(STORE_PATH, 'utf-8');
        const parsed = JSON.parse(fileContent);
        this.data = { ...this.data, ...parsed };
      } catch (e) {
        console.error('Error reading DBStore, using default seed data:', e);
      }
    } else {
      this.save();
    }
  }

  private save() {
    fs.writeFileSync(STORE_PATH, JSON.stringify(this.data, null, 2), 'utf-8');
  }

  getUsers() { return this.data.users; }
  getPatients() { return this.data.patients; }
  getDoctors() { return this.data.doctors; }
  getFoodItems() { return this.data.foodItems; }
  getOrders() { return this.data.orders; }
  getInventory() { return this.data.inventory; }
  getFeedbacks() { return this.data.feedbacks; }
  getAuditLogs() { return this.data.auditLogs; }

  saveUser(user: User) {
    const idx = this.data.users.findIndex(u => u.username === user.username || u.id === user.id);
    if (idx >= 0) this.data.users[idx] = user;
    else this.data.users.push(user);
    this.save();
    return user;
  }

  savePatient(p: Patient) {
    const idx = this.data.patients.findIndex(item => item.id === p.id);
    if (idx >= 0) this.data.patients[idx] = p;
    else this.data.patients.push(p);
    this.addAudit('SYSTEM', 'Admin', 'admin', 'PATIENT_SAVED', `Patient ${p.name} (${p.id}) record updated/created.`);
    this.save();
    return p;
  }

  saveDocker(d: Doctor) {
    const idx = this.data.doctors.findIndex(item => item.id === d.id);
    if (idx >= 0) this.data.doctors[idx] = d;
    else this.data.doctors.push(d);
    this.save();
    return d;
  }

  addFood(meal: FoodItem) {
    const idx = this.data.foodItems.findIndex(m => m.id === meal.id);
    if (idx >= 0) this.data.foodItems[idx] = meal;
    else this.data.foodItems.push(meal);
    this.addAudit('SYSTEM', 'Admin', 'admin', 'FOOD_SAVED', `Added/Modified food ${meal.name}`);
    this.save();
    return meal;
  }

  deleteFood(id: string) {
    this.data.foodItems = this.data.foodItems.filter(m => m.id !== id);
    this.save();
  }

  saveOrder(order: Order) {
    const idx = this.data.orders.findIndex(o => o.id === order.id);
    if (idx >= 0) {
      this.data.orders[idx] = order;
      this.addAudit('SYSTEM', 'Admin', 'admin', 'ORDER_UPDATED', `Order ${order.id} updated to status ${order.orderStatus}`);
    } else {
      this.data.orders.unshift(order); // New orders at start
      this.addAudit(order.userId, order.fullName, order.userRole, 'ORDER_PLACED', `Placed order ${order.id} totaling ₹${order.totalPrice}`);
    }
    this.save();
    return order;
  }

  saveInventory(item: InventoryItem) {
    const idx = this.data.inventory.findIndex(inv => inv.id === item.id);
    if (idx >= 0) this.data.inventory[idx] = item;
    else this.data.inventory.push(item);
    this.addAudit('SYSTEM', 'Admin', 'admin', 'INVENTORY_SAVED', `Updated inventory item ${item.name}. Stock is now ${item.stock} ${item.unit}.`);
    this.save();
    return item;
  }

  deleteInventory(id: string) {
    this.data.inventory = this.data.inventory.filter(i => i.id !== id);
    this.save();
  }

  addFeedback(item: Feedback) {
    this.data.feedbacks.unshift(item);
    this.addAudit(item.userId, item.userName, item.userRole, 'FEEDBACK_SUBMITTED', `Submitted rating ${item.rating} for category ${item.category}`);
    this.save();
    return item;
  }

  addAudit(userId: string, userName: string, userRole: string, action: string, details: string) {
    const log: AuditLog = {
      id: `LOG${String(Date.now()).slice(-6)}`,
      timestamp: new Date().toISOString(),
      userId,
      userName,
      userRole: userRole as any,
      action,
      details
    };
    this.data.auditLogs.unshift(log);
    // Keep last 100 audit logs
    if (this.data.auditLogs.length > 100) {
      this.data.auditLogs = this.data.auditLogs.slice(0, 100);
    }
    this.save();
  }
}

export const dbStore = new DBController();
