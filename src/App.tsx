import React, { useState, useEffect, useRef } from "react";
import { motion, AnimatePresence } from "motion/react";
import { 
  ShoppingBag, 
  User, 
  Leaf, 
  CheckCircle, 
  ArrowUpRight, 
  Send, 
  Camera, 
  X, 
  TrendingDown, 
  AlertCircle,
  LayoutDashboard,
  ShoppingCart,
  Bot
} from "lucide-react";
import { 
  LineChart, 
  Line, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer,
  AreaChart,
  Area
} from "recharts";
import { onSnapshot, collection, query, where, doc, getDoc } from "firebase/firestore";
import { auth, db } from "./firebase";
import { signInWithPopup, GoogleAuthProvider, onAuthStateChanged, User as FirebaseUser } from "firebase/auth";
import { 
  getGeminiResponse, 
  searchProducts, 
  Product, 
  analyzeProductImage,
  generateProductDescription 
} from "./services/geminiService";
import { 
  seedMockData, 
  addToCart, 
  ForecastData,
  checkout,
  createFlashSale,
  Promotion
} from "./services/storeService";

// --- Components ---

const PromotionBanner = ({ promotion }: { promotion: Promotion | null }) => {
  if (!promotion || !promotion.isActive) return null;
  return (
    <motion.div 
      initial={{ height: 0 }}
      animate={{ height: "auto" }}
      className="bg-primary text-white py-2 px-8 text-center text-[10px] font-black tracking-[0.3em] uppercase relative z-[60]"
    >
      ⚡ FLASH SALE: {promotion.title} — {promotion.discountPercent}% OFF WITH CODE "GENIUS" ⚡
    </motion.div>
  );
};

const Navbar = ({ onDashboardToggle, showDashboard, cartCount, onCartOpen, promotion }: { onDashboardToggle: () => void, showDashboard: boolean, cartCount: number, onCartOpen: () => void, promotion: Promotion | null }) => {
  return (
    <motion.header 
      initial={{ y: -100 }}
      animate={{ y: 0 }}
      className={`bg-background/80 backdrop-blur-xl fixed w-full z-50 border-b border-outline-variant/10 ${promotion ? 'top-8' : 'top-0'}`}
    >
      <nav className="flex justify-between items-center px-8 py-6 max-w-[1920px] mx-auto font-headline tracking-tight">
        <div className="flex items-center gap-12">
          <a className="text-2xl font-black tracking-tighter text-primary" href="/">RETAILGENIUS</a>
          <div className="hidden md:flex items-center gap-8">
            <button onClick={() => onDashboardToggle()} className={`font-medium transition-all duration-300 ease-in-out cursor-pointer flex items-center gap-2 ${showDashboard ? 'text-primary' : 'text-on-background/60 hover:text-primary'}`}>
              <LayoutDashboard size={18} />
              {showDashboard ? "Exit Dashboard" : "Retailer Dashboard"}
            </button>
            <a className="text-on-background/60 font-medium hover:text-primary transition-all duration-300 ease-in-out cursor-pointer" href="#">Shop</a>
            <a className="text-on-background/60 font-medium hover:text-primary transition-all duration-300 ease-in-out cursor-pointer" href="#">Our Mission</a>
          </div>
        </div>
        <div className="flex items-center gap-6">
          <button onClick={onCartOpen} className="relative cursor-pointer transition-opacity duration-300 hover:opacity-70 text-primary">
            <ShoppingBag className="w-6 h-6" />
            {cartCount > 0 && <span className="absolute -top-2 -right-2 bg-primary text-white text-[10px] w-4 h-4 rounded-full flex items-center justify-center font-bold">{cartCount}</span>}
          </button>
          <AuthBtn />
        </div>
      </nav>
    </motion.header>
  );
};

const CartDrawer = ({ isOpen, onClose, cartCount }: { isOpen: boolean, onClose: () => void, cartCount: number }) => {
  const [isCheckingOut, setIsCheckingOut] = useState(false);

  const handleCheckout = async () => {
    setIsCheckingOut(true);
    try {
      await checkout();
      onClose();
    } catch (e) {
      console.error(e);
    } finally {
      setIsCheckingOut(false);
    }
  };

  return (
    <AnimatePresence mode="wait">
      {isOpen && (
        <motion.div className="fixed inset-0 z-[100]">
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="absolute inset-0 bg-black/40 backdrop-blur-sm"
          />
          <motion.div 
            initial={{ x: "100%" }}
            animate={{ x: 0 }}
            exit={{ x: "100%" }}
            transition={{ type: "spring", damping: 25, stiffness: 200 }}
            className="absolute right-0 top-0 h-full w-full max-w-md bg-white shadow-2xl p-8 flex flex-col"
          >
            <div className="flex justify-between items-center mb-12">
               <h2 className="font-headline text-4xl font-black tracking-tighter">BAG</h2>
               <button onClick={onClose} className="p-2 hover:bg-surface-container-low rounded-full"><X size={32} /></button>
            </div>
            
            <div className="flex-1 overflow-y-auto pr-2">
               {cartCount === 0 ? (
                 <div className="h-full flex flex-col items-center justify-center text-on-surface-variant gap-4 opacity-40">
                    <ShoppingBag size={80} />
                    <p className="font-label uppercase tracking-widest text-xs font-bold text-center">Your bag is currently empty <br/>Explore our Chennai summer collection</p>
                 </div>
               ) : (
                 <div className="space-y-8">
                    <motion.div 
                      initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}
                      className="bg-primary text-white p-6 rounded-3xl flex items-center gap-4 editorial-shadow"
                    >
                       <div className="bg-white/20 p-3 rounded-full"><Bot size={20} /></div>
                       <div>
                          <p className="text-[10px] font-bold uppercase tracking-widest opacity-60">Genius Recommendation</p>
                          <p className="text-sm">Pair with our sustainable copper socks for ₹499? Recommended for Chennai moisture management.</p>
                       </div>
                    </motion.div>
                    
                    <div className="py-6 border-b border-outline-variant/30 flex justify-between items-center">
                       <div className="flex gap-4 items-center">
                          <div className="w-16 h-16 bg-surface-container rounded-xl overflow-hidden">
                             <img src="https://picsum.photos/seed/shoe1/100/100" className="w-full h-full object-cover" />
                          </div>
                          <div>
                             <p className="font-headline font-bold">Items in Bag</p>
                             <p className="text-xs text-on-surface-variant">Sustainable Eucalyptus • Qty: {cartCount}</p>
                          </div>
                       </div>
                       <p className="font-label font-black">₹{(4499 * cartCount).toLocaleString('en-IN')}</p>
                    </div>
                 </div>
               )}
            </div>

            <div className="pt-8 border-t border-outline-variant/30 space-y-6">
              <div className="flex justify-between items-end">
                 <span className="font-label uppercase tracking-widest text-xs opacity-60 font-bold">Estimated Total</span>
                 <span className="font-headline text-3xl font-black">₹{(4499 * cartCount).toLocaleString('en-IN')}</span>
              </div>
              <button 
                onClick={handleCheckout}
                disabled={cartCount === 0 || isCheckingOut}
                className="w-full bg-primary text-white py-6 rounded-full font-headline font-bold text-sm uppercase tracking-widest hover:opacity-90 disabled:opacity-30 transition-all flex items-center justify-center gap-3"
              >
                 {isCheckingOut ? "Processing..." : "Secure Checkout"} <ArrowUpRight size={18} />
              </button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};

const AuthBtn = () => {
  const [user, setUser] = useState<FirebaseUser | null>(null);

  useEffect(() => {
    return onAuthStateChanged(auth, (u) => setUser(u));
  }, []);

  const login = () => signInWithPopup(auth, new GoogleAuthProvider());

  return (
    <button onClick={user ? () => auth.signOut() : login} className="cursor-pointer transition-opacity duration-300 hover:opacity-70 text-primary flex items-center gap-2">
      {user ? (
        <div className="flex items-center gap-3">
           <span className="hidden lg:block text-[10px] font-black tracking-widest uppercase opacity-40">Hi, {user.displayName?.split(' ')[0]}</span>
           <img src={user.photoURL || ""} alt={user.displayName || ""} className="w-10 h-10 rounded-full border-2 border-primary/10 p-0.5" />
        </div>
      ) : (
        <div className="bg-primary/5 p-3 rounded-full"><User className="w-5 h-5" /></div>
      )}
    </button>
  );
};

const HeroChat = ({ onSearch }: { onSearch: (results: Product[]) => void }) => {
  const [input, setInput] = useState("");
  const [isTyping, setIsTyping] = useState(false);
  const [imagePending, setImagePending] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleSend = async () => {
    if (!input && !imagePending) return;
    setIsTyping(true);
    
    try {
      let aiResponseText = "";
      if (imagePending) {
        aiResponseText = await analyzeProductImage(imagePending.split(',')[1]);
        setImagePending(null);
      } else {
        const response = await getGeminiResponse(input);
        
        // Handle function calls manually for demo purposes if library doesn't auto-resolve
        const functionCalls = (response as any).functionCalls;
        if (functionCalls) {
          for (const call of functionCalls) {
            if (call.name === "searchProducts") {
              const results = await searchProducts(call.args.query, call.args.budget);
              onSearch(results);
              aiResponseText = `I found ${results.length} products matching your request!`;
            }
          }
        } else {
          aiResponseText = response.text || "";
          // If no tool call, do a basic search for demo
          const results = await searchProducts(input);
          if (results.length > 0) onSearch(results);
        }
      }
      setInput("");
    } catch (e) {
      console.error(e);
    } finally {
      setIsTyping(false);
    }
  };

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setImagePending(reader.result as string);
        setInput("Find shoes similar to this image");
      };
      reader.readAsDataURL(file);
    }
  };

  return (
    <section className="relative h-[80vh] flex items-center overflow-hidden pt-20">
      <div className="absolute inset-0 z-0">
        <img 
          className="w-full h-full object-cover" 
          src="https://images.unsplash.com/photo-1595950653106-6c9ebd614d3a?auto=format&fit=crop&q=80&w=2000"
          alt="Streetwear sneakers"
          referrerPolicy="no-referrer"
        />
        <div className="absolute inset-0 bg-black/40"></div>
      </div>
      <div className="relative z-10 px-8 md:px-20 w-full max-w-5xl mx-auto text-center md:text-left">
        <motion.h1 
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          className="font-headline text-5xl md:text-8xl font-black text-white leading-tight tracking-tighter mb-8"
        >
          Your AI Co-Pilot <br/>for Every Step.
        </motion.h1>
        
        <motion.div 
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ delay: 0.2 }}
          className="relative max-w-2xl mx-auto md:mx-0"
        >
          <div className="flex bg-white rounded-full p-2 editorial-shadow items-center">
            <input 
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyPress={(e) => e.key === 'Enter' && handleSend()}
              placeholder="Chennai runners under ₹4000?" 
              className="flex-1 px-6 py-4 outline-none text-primary font-body text-lg" 
            />
            <input type="file" ref={fileInputRef} onChange={handleImageUpload} className="hidden" accept="image/*" />
            <button onClick={() => fileInputRef.current?.click()} className="p-4 hover:bg-surface-container-low rounded-full transition-colors text-on-surface-variant">
              <Camera size={24} />
            </button>
            <button onClick={handleSend} disabled={isTyping} className="bg-primary text-white p-4 rounded-full hover:opacity-90 transition-opacity">
              {isTyping ? <motion.div animate={{ rotate: 360 }} transition={{ repeat: Infinity, duration: 1 }}><Bot size={24} /></motion.div> : <Send size={24} />}
            </button>
          </div>
          {imagePending && (
             <div className="absolute -top-24 left-0 bg-white p-2 rounded-lg shadow-xl flex items-center gap-2">
                <img src={imagePending} className="w-16 h-16 object-cover rounded" alt="pending" />
                <button onClick={() => {setImagePending(null); setInput("");}} className="text-error"><X size={16} /></button>
             </div>
          )}
        </motion.div>
      </div>
    </section>
  );
};

const ProductCard: React.FC<{ product: Product }> = ({ product }) => {
  const isLowStock = product.stock > 0 && product.stock < 15;
  const isOut = product.stock <= 0;
  const [aiDescription, setAiDescription] = useState<string | null>(null);
  const [loadingAi, setLoadingAi] = useState(false);

  const handleAiHover = async () => {
    if (aiDescription || loadingAi) return;
    setLoadingAi(true);
    try {
      const desc = await generateProductDescription(product.name);
      setAiDescription(desc || null);
    } catch (e) {
      console.error(e);
    } finally {
      setLoadingAi(false);
    }
  };

  return (
    <motion.div 
      layout
      initial={{ opacity: 0, scale: 0.9 }}
      animate={{ opacity: 1, scale: 1 }}
      exit={{ opacity: 0, scale: 0.9 }}
      className="group relative bg-white editorial-shadow overflow-hidden flex flex-col rounded-[2rem] border border-outline-variant/5"
    >
      <div className="aspect-[4/5] overflow-hidden bg-surface-container-low relative cursor-pointer" onMouseEnter={handleAiHover}>
        <img src={product.imageUrl} className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105" alt={product.name} />
        <div className="absolute top-4 right-4">
           {isOut ? (
             <span className="bg-error text-white px-3 py-1 rounded-full text-[10px] uppercase font-bold tracking-widest shadow-lg">Sold Out</span>
           ) : isLowStock ? (
             <span className="bg-amber-500 text-white px-3 py-1 rounded-full text-[10px] uppercase font-bold tracking-widest shadow-lg">Only {product.stock} Left</span>
           ) : (
             <span className="bg-primary text-white px-3 py-1 rounded-full text-[10px] uppercase font-bold tracking-widest shadow-lg italic font-serif">Eco-Choice</span>
           )}
        </div>
        
        <AnimatePresence>
           {aiDescription && (
             <motion.div 
               initial={{ opacity: 0, y: 20 }}
               animate={{ opacity: 1, y: 0 }}
               exit={{ opacity: 0, y: 10 }}
               className="absolute inset-0 bg-primary/90 p-8 flex flex-col justify-center text-white backdrop-blur-md"
             >
                <div className="flex items-center gap-2 mb-4">
                   <Bot size={16} className="text-emerald-400" />
                   <span className="text-[10px] font-black tracking-[0.3em] uppercase opacity-70">AI Insight</span>
                </div>
                <p className="text-sm italic leading-relaxed font-label">{aiDescription}</p>
                <div className="mt-8 flex items-center gap-2 text-[10px] font-bold text-emerald-400">
                   <Leaf size={12} /> {product.carbonFootprint}kg CO2e Offset
                </div>
             </motion.div>
           )}
        </AnimatePresence>
      </div>
      <div className="p-8 flex-1 flex flex-col gap-6">
        <div>
           <div className="flex justify-between items-start mb-2">
             <h3 className="font-headline text-2xl font-black tracking-tighter">{product.name}</h3>
             <span className="font-label font-black text-primary text-xl">₹{product.price.toLocaleString('en-IN')}</span>
           </div>
           <p className="text-on-surface-variant text-sm font-medium leading-relaxed">{product.description}</p>
        </div>
        <div className="mt-auto">
           <button 
             onClick={() => addToCart(product)}
             disabled={isOut}
             className="w-full bg-primary text-white py-4 rounded-full font-headline font-bold text-xs uppercase tracking-[0.2em] hover:opacity-95 active:scale-[0.98] transition-all disabled:opacity-30 disabled:scale-100 flex items-center justify-center gap-2"
           >
             {isOut ? "Notify Hub" : "Add to Bag"} {!isOut && <ShoppingBag size={14} />}
           </button>
        </div>
      </div>
    </motion.div>
  );
};

const Dashboard = ({ forecasts }: { forecasts: ForecastData[] }) => {
  return (
    <section className="py-32 px-8 bg-surface-container-lowest min-h-screen">
      <div className="max-w-7xl mx-auto space-y-16">
        <div className="flex flex-col md:flex-row justify-between items-start md:items-end gap-12">
          <div className="space-y-4">
            <div className="flex items-center gap-3">
               <Bot className="text-emerald-500" />
               <span className="font-label text-[10px] font-black tracking-[0.4em] text-primary uppercase opacity-40">Intelligence Center</span>
            </div>
            <h2 className="font-headline text-6xl md:text-8xl font-black tracking-tighter leading-none">RETAILER <br/>OPERATIONS</h2>
          </div>
          <div className="grid grid-cols-2 gap-4 w-full md:w-auto">
             <div className="bg-white p-6 rounded-3xl editorial-shadow border border-outline-variant/10">
                <span className="text-[10px] uppercase font-bold opacity-40 mb-2 block">Stock Risk</span>
                <p className="text-3xl font-black text-error">High</p>
             </div>
             <div className="bg-white p-6 rounded-3xl editorial-shadow border border-outline-variant/10">
                <span className="text-[10px] uppercase font-bold opacity-40 mb-2 block">Sales Velocity</span>
                <p className="text-3xl font-black">+12.4%</p>
             </div>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
           <div className="lg:col-span-2 bg-white p-10 rounded-[3rem] editorial-shadow space-y-10 border border-outline-variant/5">
              <div className="flex justify-between items-center">
                 <h3 className="font-headline text-2xl font-black tracking-tighter">BigQuery ML: Sales Predictions</h3>
                 <div className="flex items-center gap-2 text-[10px] font-bold text-emerald-600">
                    <TrendingDown size={14} className="rotate-180" /> Projected Uptick
                 </div>
              </div>
              <div className="h-[400px]">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={forecasts[0]?.actualData || []}>
                    <defs>
                      <linearGradient id="colorSales" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#0a0a0a" stopOpacity={0.1}/>
                        <stop offset="95%" stopColor="#0a0a0a" stopOpacity={0}/>
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f0f0f0" />
                    <XAxis dataKey="date" axisLine={false} tickLine={false} tick={{ fontSize: 10, fontWeight: 700 }} />
                    <YAxis axisLine={false} tickLine={false} tick={{ fontSize: 10, fontWeight: 700 }} />
                    <Tooltip contentStyle={{ borderRadius: '20px', border: 'none', boxShadow: '0 10px 40px rgba(0,0,0,0.1)' }} />
                    <Area type="monotone" dataKey="sales" stroke="#0a0a0a" fillOpacity={1} fill="url(#colorSales)" />
                    <Line type="monotone" dataKey="sales" stroke="#0a0a0a" strokeWidth={4} dot={{ r: 4, strokeWidth: 2, fill: '#fff' }} />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
           </div>
           
           <div className="bg-primary text-white p-10 rounded-[3rem] editorial-shadow space-y-10">
              <div className="space-y-2">
                 <h3 className="font-headline text-2xl font-black tracking-tighter">Inventory Risk Alerts</h3>
                 <p className="text-white/60 text-sm font-medium">Real-time stockout predictions from Gemini Hub.</p>
              </div>
              <div className="space-y-6">
                {forecasts.filter(f => f.riskScore > 40).sort((a,b) => b.riskScore - a.riskScore).map((f, i) => (
                   <motion.div 
                     key={i}
                     initial={{ x: 20, opacity: 0 }}
                     animate={{ x: 0, opacity: 1 }}
                     transition={{ delay: i * 0.1 }}
                     className="flex items-center gap-5 p-6 bg-white/5 rounded-3xl border border-white/10"
                   >
                     <div className="bg-error/20 p-3 rounded-full text-error"><AlertCircle size={20} /></div>
                     <div className="flex-1">
                        <span className="font-headline font-bold text-lg block leading-none mb-1">{f.productName}</span>
                        <span className="text-[10px] font-bold uppercase tracking-widest text-white/40">Critical in 2 days</span>
                     </div>
                     <span className="font-headline font-black text-2xl text-error">{f.riskScore}%</span>
                   </motion.div>
                ))}
                {forecasts.filter(f => f.riskScore > 40).length === 0 && (
                   <p className="text-white/40 italic font-medium py-10 text-center">No high-risk segments detected.</p>
                )}
              </div>
              <div className="pt-6 border-t border-white/10">
                 <button className="w-full bg-white text-primary py-5 rounded-full font-headline font-bold text-xs uppercase tracking-widest hover:bg-white/90 transition-all">
                    Generate Logistics Plan
                 </button>
              </div>
           </div>
        </div>
      </div>
    </section>
  );
};

export default function App() {
  const [products, setProducts] = useState<Product[]>([]);
  const [forecasts, setForecasts] = useState<ForecastData[]>([]);
  const [promotions, setPromotions] = useState<Promotion[]>([]);
  const [showDashboard, setShowDashboard] = useState(false);
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [cartCount, setCartCount] = useState(0);
  const [isAuthReady, setIsAuthReady] = useState(false);

  useEffect(() => {
    seedMockData();
    
    // Listen for products
    const unsubProducts = onSnapshot(collection(db, "products"), (snap) => {
      setProducts(snap.docs.map(doc => ({ id: doc.id, ...doc.data() } as Product)));
    });

    // Listen for forecasts
    const unsubForecasts = onSnapshot(collection(db, "forecasts"), (snap) => {
      setForecasts(snap.docs.map(doc => ({ id: doc.id, ...doc.data() } as ForecastData)));
    });

    // Listen for promotions
    const unsubPromos = onSnapshot(collection(db, "promotions"), (snap) => {
      setPromotions(snap.docs.map(doc => ({ id: doc.id, ...doc.data() } as Promotion)));
    });

    // Listen for auth/cart
    const unsubAuth = onAuthStateChanged(auth, (user) => {
      setIsAuthReady(true);
      if (user) {
        onSnapshot(doc(db, "carts", user.uid), (doc) => {
          if (doc.exists()) {
            setCartCount(doc.data().items.reduce((acc: number, item: any) => acc + item.quantity, 0));
          } else {
            setCartCount(0);
          }
        }, (error) => console.error(error));
      } else {
        setCartCount(0);
      }
    });

    return () => {
      unsubProducts();
      unsubForecasts();
      unsubPromos();
      unsubAuth();
    };
  }, []);

  const activePromo = promotions.find(p => p.isActive) || null;

  return (
    <div className="bg-background text-on-background font-body selection:bg-tertiary-container selection:text-white min-h-screen">
      <PromotionBanner promotion={activePromo} />
      <Navbar 
        onDashboardToggle={() => setShowDashboard(!showDashboard)} 
        showDashboard={showDashboard}
        cartCount={cartCount}
        onCartOpen={() => setIsCartOpen(true)}
        promotion={activePromo}
      />
      
      <CartDrawer 
        isOpen={isCartOpen}
        onClose={() => setIsCartOpen(false)}
        cartCount={cartCount}
      />
      
      <main className={`transition-all duration-500 ${activePromo ? 'pt-8' : 'pt-0'}`}>
        {!showDashboard ? (
          <>
            <HeroChat onSearch={(results) => setProducts(results)} />
            
            <section className="py-24 px-8 bg-surface">
              <div className="max-w-7xl mx-auto space-y-16">
                <div className="flex flex-col md:flex-row justify-between items-start md:items-end gap-6">
                  <div className="space-y-3">
                    <span className="font-label text-xs font-bold tracking-[0.3em] text-primary/40 uppercase">Gemini Curation</span>
                    <h2 className="font-headline text-5xl md:text-7xl font-black tracking-tighter leading-none">THE SUMMER <br/>COLLECTION</h2>
                  </div>
                  <button onClick={() => {
                        onSnapshot(collection(db, "products"), (snap) => {
                            setProducts(snap.docs.map(doc => ({ id: doc.id, ...doc.data() } as Product)));
                        });
                  }} className="group flex items-center gap-2 text-primary font-black text-xs uppercase tracking-widest border-b-2 border-primary/20 hover:border-primary pb-2 transition-all">
                    View All Styles <ArrowUpRight size={14} className="group-hover:translate-x-1 group-hover:-translate-y-1 transition-transform" />
                  </button>
                </div>
                
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-12">
                  <AnimatePresence mode="popLayout">
                    {products.map((p, idx) => (
                      <ProductCard key={p.id || idx} product={p} />
                    ))}
                  </AnimatePresence>
                </div>
              </div>
            </section>

            {/* Mission Section with Flash Sale Trigger */}
            <section id="mission" className="py-32 px-8 bg-white overflow-hidden">
               <div className="max-w-7xl mx-auto flex flex-col lg:flex-row items-center gap-20">
                  <div className="w-full lg:w-1/2 space-y-12">
                     <div className="space-y-4">
                        <Leaf className="text-emerald-600 w-12 h-12" />
                        <h2 className="font-headline text-5xl md:text-7xl font-black tracking-tighter leading-[0.9]">OUR CARBON <br/>NEUTRAL <br/>PROMISE.</h2>
                     </div>
                     <p className="text-xl text-on-surface-variant leading-relaxed max-w-lg">
                        We don't just sell shoes; we craft ecosystems. From eucalyptus fibers in Chennai to sugarcane soles, every step is a vote for the planet. 
                     </p>
                     <div className="flex flex-wrap gap-8">
                        <div className="space-y-1">
                           <span className="font-headline text-4xl font-black">0%</span>
                           <p className="font-label text-[10px] uppercase font-bold tracking-widest opacity-40">Plastic Packaging</p>
                        </div>
                        <div className="space-y-1">
                           <span className="font-headline text-4xl font-black">100%</span>
                           <p className="font-label text-[10px] uppercase font-bold tracking-widest opacity-40">Renewable Energy</p>
                        </div>
                     </div>
                     <button 
                        onClick={() => createFlashSale()}
                        className="bg-emerald-600 text-white px-10 py-5 rounded-full font-headline font-bold text-xs uppercase tracking-[0.2em] shadow-xl shadow-emerald-200 hover:scale-105 active:scale-95 transition-all"
                     >
                        Launch Flash Sale Drop
                     </button>
                  </div>
                  <div className="w-full lg:w-1/2 relative">
                     <div className="aspect-square bg-surface-container-low rounded-[4rem] rotate-3 overflow-hidden editorial-shadow">
                        <img src="https://images.unsplash.com/photo-1542291026-7eec264c27ff?auto=format&fit=crop&q=80&w=1000" className="w-full h-full object-cover -rotate-3 scale-110" />
                     </div>
                     <div className="absolute -bottom-10 -left-10 bg-white p-8 rounded-3xl editorial-shadow max-w-xs space-y-4">
                        <div className="flex items-center gap-3">
                           <div className="w-3 h-3 bg-emerald-500 rounded-full animate-pulse"></div>
                           <span className="text-[10px] font-black tracking-widest uppercase opacity-40">Live Monitoring</span>
                        </div>
                        <p className="font-headline text-lg font-bold">Chennai Hub: Carbon Neutral for 42 consecutive days.</p>
                     </div>
                  </div>
               </div>
            </section>

            {/* Editorial Tile Overlay for Risk */}
            <section className="py-20 bg-surface-container-low">
               <div className="max-w-7xl mx-auto px-8">
                  <motion.div 
                    initial={{ scale: 0.9, opacity: 0 }}
                    whileInView={{ scale: 1, opacity: 1 }}
                    className="bg-tertiary-container rounded-[2rem] p-12 text-white flex flex-col md:flex-row items-center gap-12 editorial-shadow relative overflow-hidden"
                  >
                     <div className="absolute top-0 right-0 p-8 opacity-10"><Bot size={300} /></div>
                     <div className="relative z-10 w-full md:w-1/2">
                        <span className="font-label text-xs tracking-widest uppercase mb-4 block">Intelligent Alerts</span>
                        <h2 className="font-headline text-4xl md:text-6xl font-black tracking-tighter leading-none mb-6">RETAIL OPS CO-PILOT</h2>
                        <p className="font-body text-background/60 text-lg max-w-md">Gemini predicts stockouts 3 days faster than manual logs. Our Chennai hubs are currently at optimal capacity with 9.2% risk on premium wool.</p>
                     </div>
                     <div className="relative z-10 w-full md:w-1/2 grid grid-cols-2 gap-4">
                        <div className="bg-white/10 backdrop-blur-md p-6 rounded-2xl border border-white/10">
                           <span className="text-[10px] uppercase block mb-1">ARIMA Forecast</span>
                           <span className="text-2xl font-black">+24.5%</span>
                        </div>
                        <div className="bg-error/20 backdrop-blur-md p-6 rounded-2xl border border-error/50">
                           <span className="text-[10px] uppercase block mb-1">Stockout Risk</span>
                           <span className="text-2xl font-black">Medium</span>
                        </div>
                     </div>
                  </motion.div>
               </div>
            </section>
          </>
        ) : (
          <Dashboard forecasts={forecasts} />
        )}
      </main>

      <footer className="bg-surface-container-low dark:bg-primary w-full py-20 px-8 border-t border-outline-variant/10">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-12 max-w-7xl mx-auto">
          <div className="space-y-8">
            <div className="font-headline text-xl font-bold text-primary dark:text-background flex items-center gap-2">
              <Bot className="text-emerald-500" /> RETAILGENIUS
            </div>
            <p className="font-label uppercase tracking-widest text-xs text-on-background/40 dark:text-background/40 leading-relaxed max-w-xs">
              Powered by Google Gemini & BigQuery ML. <br/>© 2024 RetailGenius. Echelon of AI Retail.
            </p>
          </div>
          <div className="grid grid-cols-2 gap-8">
            <div className="space-y-4">
              <span className="font-label uppercase tracking-widest text-xs font-bold text-primary dark:text-background">Intelligence</span>
              <ul className="space-y-3">
                {["Recommendations", "Voice Search", "Vision Discovery"].map((item) => (
                  <li key={item}>
                    <a className="font-label uppercase tracking-widest text-xs text-on-background/40 dark:text-background/40 hover:text-primary dark:hover:text-white transition-colors duration-300" href="#">{item}</a>
                  </li>
                ))}
              </ul>
            </div>
            <div className="space-y-4">
              <span className="font-label uppercase tracking-widest text-xs font-bold text-primary dark:text-background">Operations</span>
              <ul className="space-y-3">
                {["Forecasts", "Inventory", "Chennai Warehouse"].map((item) => (
                  <li key={item}>
                    <a className="font-label uppercase tracking-widest text-xs text-on-background/40 dark:text-background/40 hover:text-primary dark:hover:text-white transition-colors duration-300" href="#">{item}</a>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}
