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
  getDoc,
  serverTimestamp,
  increment,
  writeBatch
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

export interface Promotion {
  id?: string;
  title: string;
  discountPercent: number;
  isActive: boolean;
  endsAt: any;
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
    },
    {
      name: "Urban Trail Mid",
      description: "All-terrain shoe with recycled rubber grip for urban explorers.",
      price: 7499,
      stock: 25,
      category: "Men",
      imageUrl: "https://picsum.photos/seed/shoe5/800/800",
      tags: ["trail", "rugged", "urban"],
      carbonFootprint: 12.2
    },
    {
      name: "Zen Flat",
      description: "Minimalist flat made from FSC certified forest trees.",
      price: 3899,
      stock: 18,
      category: "Women",
      imageUrl: "https://picsum.photos/seed/shoe6/800/800",
      tags: ["flat", "minimalist", "office"],
      carbonFootprint: 5.1
    }
  ];

  for (const p of mockProducts) {
    const docRef = await addDoc(collection(db, "products"), p);
    
    // Seed related forecast
    await setDoc(doc(db, "forecasts", docRef.id), {
      productId: docRef.id,
      productName: p.name,
      riskScore: p.stock < 15 ? 85 : Math.floor(Math.random() * 40),
      actualData: Array.from({ length: 7 }, (_, i) => ({
        date: ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"][i],
        sales: Math.floor(Math.random() * 30) + 10
      })),
      forecastData: Array.from({ length: 7 }, (_, i) => ({
        date: ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"][i],
        sales: Math.floor(Math.random() * 50) + 20
      }))
    });
  }

  // Seed a mock promotion
  await setDoc(doc(db, "promotions", "flash-sale-1"), {
    title: "Chennai Summer Flash Sale",
    discountPercent: 15,
    isActive: true,
    endsAt: new Date(Date.now() + 3 * 24 * 60 * 60 * 1000)
  });
};

export const addToCart = async (product: Product) => {
  const user = auth.currentUser;
  if (!user) return;

  const cartRef = doc(db, "carts", user.uid);
  const cartSnap = await getDoc(cartRef);
  
  if (!cartSnap.exists()) {
    await setDoc(cartRef, {
      uid: user.uid,
      items: [{ productId: product.id, quantity: 1, ...product }],
      updatedAt: serverTimestamp()
    });
  } else {
    const items = cartSnap.data().items || [];
    const existingItem = items.find((item: any) => item.productId === product.id);
    
    if (existingItem) {
      existingItem.quantity += 1;
    } else {
      items.push({ productId: product.id, quantity: 1, ...product });
    }
    
    await updateDoc(cartRef, {
      items: items,
      updatedAt: serverTimestamp()
    });
  }
};

export const checkout = async () => {
  const user = auth.currentUser;
  if (!user) return;

  const cartRef = doc(db, "carts", user.uid);
  const cartSnap = await getDoc(cartRef);
  if (!cartSnap.exists()) return;

  const items = cartSnap.data().items || [];
  const batch = writeBatch(db);

  for (const item of items) {
    const productRef = doc(db, "products", item.productId);
    batch.update(productRef, {
      stock: increment(-item.quantity)
    });
  }

  // Clear cart
  batch.delete(cartRef);
  await batch.commit();
};

export const createFlashSale = async () => {
  await setDoc(doc(db, "promotions", "flash-sale-live"), {
    title: "Limited Edition Drop",
    discountPercent: 20,
    isActive: true,
    endsAt: new Date(Date.now() + 1 * 24 * 60 * 60 * 1000)
  });
};
