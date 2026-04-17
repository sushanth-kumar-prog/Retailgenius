import { GoogleGenAI, Type } from "@google/genai";
import { collection, getDocs, query, where } from "firebase/firestore";
import { db } from "../firebase";

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

export interface Product {
  id?: string;
  name: string;
  description: string;
  price: number;
  stock: number;
  category: string;
  imageUrl: string;
  tags: string[];
  carbonFootprint: number;
}

export const searchProducts = async (userQuery: string, budget?: number) => {
  const productsRef = collection(db, "products");
  let q = query(productsRef);
  
  const querySnapshot = await getDocs(q);
  const allProducts = querySnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Product));

  // Simulating AI filtering based on query
  // In a real app, this would be a more sophisticated vector search or Firestore query
  const filtered = allProducts.filter(p => {
    const queryLower = userQuery.toLowerCase();
    const matchesQuery = p.name.toLowerCase().includes(queryLower) || 
                         p.description.toLowerCase().includes(queryLower) ||
                         p.tags.some(t => t.toLowerCase().includes(queryLower));
    
    const matchesBudget = budget ? p.price <= budget : true;
    return matchesQuery && matchesBudget;
  });

  return filtered;
};

// Function definition for Gemini
const searchProductsTool = {
  name: "searchProducts",
  description: "Search for sustainable footwear based on user query and budget in INR.",
  parameters: {
    type: Type.OBJECT,
    properties: {
      query: { type: Type.STRING, description: "Search query (e.g., 'breathable runners')" },
      budget: { type: Type.NUMBER, description: "Maximum budget in INR" }
    },
    required: ["query"]
  }
};

export const getGeminiResponse = async (message: string, history: any[] = []) => {
  const response = await ai.models.generateContent({
    model: "gemini-3-flash-preview",
    contents: [
      ...history,
      { role: "user", parts: [{ text: message }] }
    ],
    config: {
      systemInstruction: "You are RetailGenius AI co-pilot. You help shoppers find sustainable footwear. You are friendly, helpful, and focused on Indian customers (INR prices, Chennai mentions). If asked about products, use the searchProducts tool.",
      tools: [{ functionDeclarations: [searchProductsTool] }]
    }
  });

  return response;
};

export const generateProductDescription = async (productName: string) => {
  const response = await ai.models.generateContent({
    model: "gemini-3-flash-preview",
    contents: `Generate a short sustainable SEO description for a shoe named: ${productName}. Mention materials like eucalyptus or wool and its carbon-neutral nature.`,
  });
  return response.text;
};

export const analyzeProductImage = async (base64Data: string) => {
  const response = await ai.models.generateContent({
    model: "gemini-3-flash-preview",
    contents: {
      parts: [
        { text: "What kind of shoe is this? Describe its style, color, and potential materials so I can find similar items in my catalog." },
        { inlineData: { data: base64Data, mimeType: "image/jpeg" } }
      ]
    }
  });
  return response.text;
};
