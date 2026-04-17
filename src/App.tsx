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
import { getGeminiResponse, searchProducts, Product, analyzeProductImage } from "./services/geminiService";
import { seedMockData, addToCart, ForecastData } from "./services/storeService";

// --- Components ---

const Navbar = ({ onDashboardToggle, showDashboard, cartCount, onCartOpen }: { onDashboardToggle: () => void, showDashboard: boolean, cartCount: number, onCartOpen: () => void }) => {
  return (
    <motion.header 
      initial={{ y: -100 }}
      animate={{ y: 0 }}
      className="bg-background/80 backdrop-blur-xl fixed top-0 w-full z-50 border-b border-outline-variant/10"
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
                          <div className="w-16 h-16 bg-surface-container rounded-xl"></div>
                          <div>
                             <p className="font-headline font-bold">Aether Runner v1</p>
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
              <button disabled={cartCount === 0} className="w-full bg-primary text-white py-6 rounded-full font-headline font-bold text-sm uppercase tracking-widest hover:opacity-90 disabled:opacity-30 transition-all flex items-center justify-center gap-3">
                 Secure Checkout <ArrowUpRight size={18} />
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
        <img src={user.photoURL || ""} alt={user.displayName || ""} className="w-8 h-8 rounded-full border border-outline-variant" />
      ) : (
        <User className="w-6 h-6" />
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

  return (
    <motion.div 
      layout
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, scale: 0.9 }}
      className="group relative bg-surface-container-lowest editorial-shadow overflow-hidden flex flex-col"
    >
      <div className="aspect-[4/5] overflow-hidden bg-surface-container-low relative">
        <img src={product.imageUrl} className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-110" alt={product.name} />
        <div className="absolute top-4 right-4">
           {isOut ? (
             <span className="bg-error text-white px-3 py-1 rounded-full text-[10px] uppercase font-bold tracking-widest">Out of Stock</span>
           ) : isLowStock ? (
             <span className="bg-amber-500 text-white px-3 py-1 rounded-full text-[10px] uppercase font-bold tracking-widest">Low Stock ({product.stock})</span>
           ) : (
             <span className="bg-emerald-500 text-white px-3 py-1 rounded-full text-[10px] uppercase font-bold tracking-widest">In Stock</span>
           )}
        </div>
      </div>
      <div className="p-6 flex-1 flex flex-col gap-4">
        <div>
           <div className="flex justify-between items-start">
             <h3 className="font-headline text-xl font-bold tracking-tight">{product.name}</h3>
             <span className="font-label font-bold text-primary">₹{product.price.toLocaleString('en-IN')}</span>
           </div>
           <p className="text-on-surface-variant text-sm mt-1 line-clamp-2">{product.description}</p>
        </div>
        <div className="mt-auto flex gap-2">
           <button 
             onClick={() => addToCart(product)}
             disabled={isOut}
             className="flex-1 bg-primary text-white py-3 rounded-md font-headline font-bold text-xs uppercase tracking-widest hover:opacity-90 transition-opacity disabled:opacity-50"
           >
             {isOut ? "Notify Me" : "Add to Bag"}
           </button>
        </div>
      </div>
    </motion.div>
  );
};

const Dashboard = ({ forecasts }: { forecasts: ForecastData[] }) => {
  return (
    <section className="py-20 px-8 bg-surface-container-low">
      <div className="max-w-7xl mx-auto space-y-12">
        <div className="flex justify-between items-end">
          <div className="space-y-2">
            <span className="font-label text-xs font-bold tracking-[0.2em] text-primary uppercase">Analytics</span>
            <h2 className="font-headline text-5xl font-black tracking-tighter">Retail Operations</h2>
          </div>
          <div className="flex gap-4">
             <div className="bg-white p-4 rounded-xl editorial-shadow flex items-center gap-4">
                <div className="p-3 bg-error-container text-error rounded-full"><TrendingDown /></div>
                <div>
                   <span className="text-xs text-on-surface-variant block">Avg. Risk Score</span>
                   <span className="font-headline font-bold text-xl">42.5%</span>
                </div>
             </div>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
           <div className="bg-white p-8 rounded-3xl editorial-shadow space-y-6">
              <h3 className="font-headline text-xl font-bold">Sales Predictions (7-Day Forecast)</h3>
              <div className="h-[300px]">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={forecasts[0]?.actualData || []}>
                    <defs>
                      <linearGradient id="colorSales" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#0a0a0a" stopOpacity={0.1}/>
                        <stop offset="95%" stopColor="#0a0a0a" stopOpacity={0}/>
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#eee" />
                    <XAxis dataKey="date" />
                    <YAxis />
                    <Tooltip />
                    <Area type="monotone" dataKey="sales" stroke="#0a0a0a" fillOpacity={1} fill="url(#colorSales)" />
                    <Line type="monotone" dataKey="sales" stroke="#0a0a0a" strokeWidth={2} dot={{ r: 4 }} />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
           </div>
           
           <div className="bg-white p-8 rounded-3xl editorial-shadow space-y-6">
              <h3 className="font-headline text-xl font-bold">Stockout Risk Alerts</h3>
              <div className="space-y-4">
                {forecasts.filter(f => f.riskScore > 50).map((f, i) => (
                   <motion.div 
                     key={i}
                     initial={{ x: -20, opacity: 0 }}
                     animate={{ x: 0, opacity: 1 }}
                     transition={{ delay: i * 0.1 }}
                     className="flex items-center gap-4 p-4 bg-error-container/20 rounded-xl border border-error/10"
                   >
                     <AlertCircle className="text-error" />
                     <div className="flex-1">
                        <span className="font-bold text-sm block">{f.productName}</span>
                        <span className="text-xs text-on-surface-variant">Predicted stockout in <span className="text-error font-bold">3 days</span></span>
                     </div>
                     <span className="text-error font-black text-xl">{f.riskScore}%</span>
                   </motion.div>
                ))}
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

    // Listen for auth/cart
    const unsubAuth = onAuthStateChanged(auth, (user) => {
      setIsAuthReady(true);
      if (user) {
        onSnapshot(doc(db, "carts", user.uid), (doc) => {
          if (doc.exists()) {
            setCartCount(doc.data().items.reduce((acc: number, item: any) => acc + item.quantity, 0));
          }
        }, (error) => console.error(error));
      } else {
        setCartCount(0);
      }
    });

    return () => {
      unsubProducts();
      unsubForecasts();
      unsubAuth();
    };
  }, []);

  return (
    <div className="bg-background text-on-background font-body selection:bg-tertiary-container selection:text-white min-h-screen">
      <Navbar 
        onDashboardToggle={() => setShowDashboard(!showDashboard)} 
        showDashboard={showDashboard}
        cartCount={cartCount}
        onCartOpen={() => setIsCartOpen(true)}
      />
      
      <CartDrawer 
        isOpen={isCartOpen}
        onClose={() => setIsCartOpen(false)}
        cartCount={cartCount}
      />
      
      <main className="transition-all duration-500">
        {!showDashboard ? (
          <>
            <HeroChat onSearch={(results) => setProducts(results)} />
            
            <section className="py-20 px-8 bg-surface">
              <div className="max-w-7xl mx-auto space-y-12">
                <div className="flex justify-between items-end">
                  <div className="space-y-2">
                    <span className="font-label text-xs font-bold tracking-[0.2em] text-on-surface-variant uppercase">Today's Recs</span>
                    <h2 className="font-headline text-5xl font-black tracking-tighter">AI Curated Picks</h2>
                  </div>
                  <button onClick={() => {
                        const productsRef = collection(db, "products");
                        onSnapshot(productsRef, (snap) => {
                            setProducts(snap.docs.map(doc => ({ id: doc.id, ...doc.data() } as Product)));
                        });
                  }} className="text-primary font-bold border-b-2 border-primary pb-1">Reset Filters</button>
                </div>
                
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
                  <AnimatePresence mode="popLayout">
                    {products.map((p, idx) => (
                      <ProductCard key={p.id || idx} product={p} />
                    ))}
                  </AnimatePresence>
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
