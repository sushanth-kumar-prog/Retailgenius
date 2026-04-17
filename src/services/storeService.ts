import { 
  collection, 
  getDocs, 
  addDoc, 
  updateDoc, 
  doc, 
  query, 
  where,
  onSnapshot,
  setDoc,
  serverTimestamp
} from "firebase/firestore";
import { db, auth } from "../firebase";
import { Product } from "./geminiService";

export interface ForecastData {
  id?: string;
  productId: string;
  productName: string;
  riskScore: number;
  actualData: { date: string, sales: number }[];
  forecastData: { date: string, sales: number }[];
}

export const seedMockData = async () => {
  const productsSnapshot = await getDocs(collection(db, "products"));
  if (!productsSnapshot.empty) return; // Already seeded

  const mockProducts: Product[] = [
    {
      name: "Aether Runner v1",
      description: "Breathable eucalyptus fiber runner, designed for the tropical Chennai heat.",
      price: 4499,
      stock: 45,
      category: "Men",
      imageUrl: "https://picsum.photos/seed/shoe1/800/800",
      tags: ["breathable", "runner", "eucalyptus", "chennai"],
      carbonFootprint: 8.4
    },
    {
      name: "Breeze Slip-on",
      description: "Ultra-lightweight slip-on with sugar-based foam soles.",
      price: 2999,
      stock: 12,
      category: "Women",
      imageUrl: "https://picsum.photos/seed/shoe2/800/800",
      tags: ["light", "slip-on", "summer"],
      carbonFootprint: 6.2
    },
    {
      name: "Cloud Wool Dasher",
      description: "Premium merino wool runner for ultimate comfort and temperature regulation.",
      price: 5999,
      stock: 3,
      category: "Men",
      imageUrl: "https://picsum.photos/seed/shoe3/800/800",
      tags: ["wool", "comfortable", "premium"],
      carbonFootprint: 10.1
    },
    {
      name: "Eco-Canvas Low",
      description: "Recycled canvas sneaker for everyday sustainable style.",
      price: 3299,
      stock: 80,
      category: "Women",
      imageUrl: "https://picsum.photos/seed/shoe4/800/800",
      tags: ["canvas", "everyday", "recycled"],
      carbonFootprint: 4.5
    }
  ];

  for (const p of mockProducts) {
    const docRef = await addDoc(collection(db, "products"), p);
    
    // Seed related forecast
    await setDoc(doc(db, "forecasts", docRef.id), {
      productId: docRef.id,
      productName: p.name,
      riskScore: p.stock < 15 ? 85 : 12,
      actualData: [
        { date: "Mon", sales: 12 },
        { date: "Tue", sales: 15 },
        { date: "Wed", sales: 10 },
        { date: "Thu", sales: 18 },
        { date: "Fri", sales: 22 },
        { date: "Sat", sales: 30 },
        { date: "Sun", sales: 28 }
      ],
      forecastData: [
        { date: "Mon", sales: 25 },
        { date: "Tue", sales: 28 },
        { date: "Wed", sales: 32 },
        { date: "Thu", sales: 35 },
        { date: "Fri", sales: 40 },
        { date: "Sat", sales: 45 },
        { date: "Sun", sales: 50 }
      ]
    });
  }
};

export const addToCart = async (product: Product) => {
  const user = auth.currentUser;
  if (!user) return;

  const cartRef = doc(db, "carts", user.uid);
  const cartSnap = await getDocs(query(collection(db, "carts"), where("uid", "==", user.uid)));
  
  if (cartSnap.empty) {
    await setDoc(cartRef, {
      uid: user.uid,
      items: [{ productId: product.id, quantity: 1, ...product }],
      updatedAt: serverTimestamp()
    });
  } else {
    const cartData = cartSnap.docs[0].data();
    const existingItem = cartData.items.find((item: any) => item.productId === product.id);
    
    if (existingItem) {
      existingItem.quantity += 1;
    } else {
      cartData.items.push({ productId: product.id, quantity: 1, ...product });
    }
    
    await updateDoc(cartRef, {
      items: cartData.items,
      updatedAt: serverTimestamp()
    });
  }
};
