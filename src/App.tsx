import React, { useState, useEffect, useRef } from 'react';
import { 
  Plus, 
  Upload, 
  X, 
  ShoppingBag, 
  Trash2, 
  ChevronRight,
  Sparkles,
  Smartphone,
  Search,
  Pencil,
  ShoppingCart,
  Settings,
  Minus,
  Package,
  RotateCcw
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { GoogleGenAI } from "@google/genai";

// Storage Keys
const PRODUCTS_KEY = 'mini_boutique_products';
const SALES_KEY = 'mini_boutique_sales';
const SETTINGS_KEY = 'mini_boutique_settings';

const SEED_PRODUCTS = [
  {
    id: 1,
    name: "Glitter Star Phone Case",
    price: 24.99,
    cost_price: 10.00,
    description: "A sparkling case with floating glitter stars for a magical look.",
    image: "https://picsum.photos/seed/stars/800/600",
    stock_quantity: 12
  },
  {
    id: 2,
    name: "Pastel Heart Grip Tok",
    price: 12.50,
    cost_price: 4.00,
    description: "Cute heart-shaped phone grip in soft pastel lavender.",
    image: "https://picsum.photos/seed/heart/800/600",
    stock_quantity: 25
  },
  {
    id: 3,
    name: "Holographic Camera Lens Protector",
    price: 15.99,
    cost_price: 6.50,
    description: "Protect your lenses with a touch of rainbow shimmer.",
    image: "https://picsum.photos/seed/lens/800/600",
    stock_quantity: 8
  },
  {
    id: 4,
    name: "Beaded Phone Charm - Candy",
    price: 18.00,
    cost_price: 5.00,
    description: "Handmade beaded strap with colorful candy-inspired charms.",
    image: "https://picsum.photos/seed/beads/800/600",
    stock_quantity: 15
  }
];

// Types
interface Product {
  id: number;
  name: string;
  price: number;
  cost_price: number;
  description: string;
  image: string;
  stock_quantity: number;
}

interface Sale {
  id: number;
  product_name: string;
  price: number;
  cost_price: number;
  quantity: number;
  sale_date: string;
}

export default function App() {
  const [products, setProducts] = useState<Product[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isHistoryOpen, setIsHistoryOpen] = useState(false);
  const [isStatsOpen, setIsStatsOpen] = useState(false);
  const [isInventoryOpen, setIsInventoryOpen] = useState(false);
  const [isDeleteConfirmOpen, setIsDeleteConfirmOpen] = useState(false);
  const [productToDelete, setProductToDelete] = useState<Product | null>(null);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [loading, setLoading] = useState(true);
  const [salesHistory, setSalesHistory] = useState<Sale[]>([]);
  const [defaultPrice, setDefaultPrice] = useState('29.99');
  const [defaultCostPrice, setDefaultCostPrice] = useState('15.00');
  const [defaultStock, setDefaultStock] = useState('10');
  const [lowStockThreshold, setLowStockThreshold] = useState('5');
  const [deferredPrompt, setDeferredPrompt] = useState<any>(null);

  // Form State
  const [newName, setNewName] = useState('');
  const [newPrice, setNewPrice] = useState('');
  const [newCostPrice, setNewCostPrice] = useState('');
  const [newDescription, setNewDescription] = useState('');
  const [newImage, setNewImage] = useState('');
  const [newStockQuantity, setNewStockQuantity] = useState('1');
  const [isGenerating, setIsGenerating] = useState(false);
  const [isRestocking, setIsRestocking] = useState(false);
  const [salesSearchQuery, setSalesSearchQuery] = useState('');
  const [inventorySort, setInventorySort] = useState<{ field: 'name' | 'price' | 'stock_quantity', direction: 'asc' | 'desc' }>({ field: 'name', direction: 'asc' });
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null); // For detail view

  // Storage Keys
  const STORAGE_KEYS = {
    PRODUCTS: 'mini_boutique_products',
    SALES: 'mini_boutique_sales',
    SETTINGS: 'mini_boutique_settings'
  };

  useEffect(() => {
    // Initial load from LocalStorage
    const localProducts = localStorage.getItem(STORAGE_KEYS.PRODUCTS);
    const localSales = localStorage.getItem(STORAGE_KEYS.SALES);
    const localSettings = localStorage.getItem(STORAGE_KEYS.SETTINGS);

    if (localProducts) {
      setProducts(JSON.parse(localProducts));
    } else {
      // Seed data if empty
      setProducts(SEED_PRODUCTS);
      localStorage.setItem(STORAGE_KEYS.PRODUCTS, JSON.stringify(SEED_PRODUCTS));
    }

    if (localSales) setSalesHistory(JSON.parse(localSales));
    
    if (localSettings) {
      const data = JSON.parse(localSettings);
      if (data.default_price) setDefaultPrice(data.default_price);
      if (data.default_cost_price) setDefaultCostPrice(data.default_cost_price);
      if (data.default_stock) setDefaultStock(data.default_stock);
      if (data.low_stock_threshold) setLowStockThreshold(data.low_stock_threshold);
    }

    setLoading(false);

    const handleBeforeInstallPrompt = (e: any) => {
      e.preventDefault();
      setDeferredPrompt(e);
    };

    window.addEventListener('beforeinstallprompt', handleBeforeInstallPrompt);

    return () => {
      window.removeEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
    };
  }, []);

  const handleInstallClick = async () => {
    if (!deferredPrompt) {
      alert('Installation prompt not available. The app might already be installed or your browser doesn\'t support it.');
      return;
    }
    deferredPrompt.prompt();
    const { outcome } = await deferredPrompt.userChoice;
    if (outcome === 'accepted') {
      setDeferredPrompt(null);
    }
  };

  const fetchProducts = async () => {
    // No-op, products are loaded from localStorage in useEffect
  };

  const fetchSales = async () => {
    // No-op, sales are loaded from localStorage in useEffect
  };

  const handleDeleteSale = (id: number) => {
    const newSales = salesHistory.filter(s => s.id !== id);
    setSalesHistory(newSales);
    localStorage.setItem(STORAGE_KEYS.SALES, JSON.stringify(newSales));
  };

  const fetchSettings = async () => {
    // No-op, settings are loaded from localStorage in useEffect
  };

  const updateSetting = (key: string, value: string) => {
    const localSettings = JSON.parse(localStorage.getItem(STORAGE_KEYS.SETTINGS) || '{}');
    localSettings[key] = value;
    localStorage.setItem(STORAGE_KEYS.SETTINGS, JSON.stringify(localSettings));
  };

  const handleRestock = (id: number, quantity: number) => {
    const newProducts = products.map(p => 
      p.id === id ? { ...p, stock_quantity: quantity } : p
    );
    setProducts(newProducts);
    localStorage.setItem(STORAGE_KEYS.PRODUCTS, JSON.stringify(newProducts));
  };

  const handleRestockAll = () => {
    const restockAmount = parseInt(defaultStock) || 10;
    const newProducts = products.map(p => 
      p.stock_quantity === 0 ? { ...p, stock_quantity: restockAmount } : p
    );
    setProducts(newProducts);
    localStorage.setItem(STORAGE_KEYS.PRODUCTS, JSON.stringify(newProducts));
  };

  const handleAddProduct = (e: React.FormEvent) => {
    e.preventDefault();
    const finalName = newName || 'Unnamed Accessory';
    const finalPrice = parseFloat(newPrice) || parseFloat(defaultPrice);
    const finalCostPrice = parseFloat(newCostPrice) || parseFloat(defaultCostPrice);
    const finalStock = parseInt(newStockQuantity) || parseInt(defaultStock);

    if (editingProduct) {
      const updatedProducts = products.map(p => 
        p.id === editingProduct.id 
          ? { ...p, name: finalName, price: finalPrice, cost_price: finalCostPrice, description: newDescription, image: newImage || p.image, stock_quantity: finalStock }
          : p
      );
      setProducts(updatedProducts);
      localStorage.setItem(STORAGE_KEYS.PRODUCTS, JSON.stringify(updatedProducts));
      resetForm();
      setIsModalOpen(false);
    } else {
      const newProduct = {
        id: Date.now(),
        name: finalName,
        price: finalPrice,
        cost_price: finalCostPrice,
        description: newDescription,
        image: newImage || 'https://picsum.photos/seed/accessory/800/600',
        stock_quantity: finalStock
      };
      const updatedProducts = [newProduct, ...products];
      setProducts(updatedProducts);
      localStorage.setItem(STORAGE_KEYS.PRODUCTS, JSON.stringify(updatedProducts));
      resetForm();
      setIsModalOpen(false);
    }
  };

  const handleEdit = (product: Product) => {
    setEditingProduct(product);
    setNewName(product.name);
    setNewPrice(product.price.toString());
    setNewCostPrice(product.cost_price.toString());
    setNewDescription(product.description || '');
    setNewImage(product.image);
    setNewStockQuantity(product.stock_quantity.toString());
    setIsModalOpen(true);
    setIsInventoryOpen(false);
  };

  const handleDelete = (id: number) => {
    const updatedProducts = products.filter(p => p.id !== id);
    setProducts(updatedProducts);
    localStorage.setItem(STORAGE_KEYS.PRODUCTS, JSON.stringify(updatedProducts));
  };

  const handleStockOut = (id: number, currentQuantity: number) => {
    if (currentQuantity <= 0) return;
    const product = products.find(p => p.id === id);
    if (!product) return;

    const newQuantity = currentQuantity - 1;
    const saleData = {
      product_name: product.name,
      price: product.price,
      cost_price: product.cost_price,
      quantity: 1
    };

    // Local Update
    const updatedProducts = products.map(p => 
      p.id === id ? { ...p, stock_quantity: newQuantity } : p
    );
    setProducts(updatedProducts);
    localStorage.setItem(STORAGE_KEYS.PRODUCTS, JSON.stringify(updatedProducts));

    const newSale = { 
      ...saleData, 
      id: Date.now(), 
      sale_date: new Date().toISOString() 
    };
    const updatedSales = [newSale, ...salesHistory];
    setSalesHistory(updatedSales);
    localStorage.setItem(STORAGE_KEYS.SALES, JSON.stringify(updatedSales));
  };

  const resetForm = () => {
    setNewName('');
    setNewPrice('');
    setNewCostPrice('');
    setNewDescription('');
    setNewImage('');
    setNewStockQuantity('1');
    setEditingProduct(null);
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setNewImage(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const generateDescription = async () => {
    if (!newName) return;
    setIsGenerating(true);
    try {
      const apiKey = process.env.GEMINI_API_KEY;
      if (!apiKey) throw new Error("Gemini API key not found. Please set GEMINI_API_KEY in your environment.");

      const ai = new GoogleGenAI({ apiKey });
      const response = await ai.models.generateContent({
        model: "gemini-3-flash-preview",
        contents: `Write a short, cute, and chic product description for a phone accessory named "${newName}". Keep it under 20 words.`,
      });
      
      if (response.text) {
        setNewDescription(response.text.trim());
      }
    } catch (err: any) {
      console.error('AI generation failed', err);
      alert(`AI generation failed: ${err.message}`);
    } finally {
      setIsGenerating(false);
    }
  };

  const filteredProducts = products.filter(product => 
    product.name.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div className="min-h-screen pb-32">
      {/* Header */}
      <header className="sticky top-0 z-40 glass px-4 sm:px-6 py-4 flex items-center justify-center relative">
        <h1 className="text-xl font-display font-bold text-pink-dark">Mini Accessories</h1>
      </header>

      {/* Bottom Navigation Bar */}
      <nav className="fixed bottom-0 left-0 right-0 z-50 px-4 pb-8 pt-2 pointer-events-none">
        <div className="max-w-md mx-auto glass rounded-3xl shadow-2xl border border-white/40 p-2 flex items-center justify-between pointer-events-auto">
          <button 
            onClick={() => {
              resetForm();
              setIsModalOpen(true);
            }}
            className="flex-1 flex flex-col items-center gap-1 py-2 text-pink-dark hover:bg-pink-light/10 rounded-2xl transition-all active:scale-90"
          >
            <Plus size={22} />
            <span className="text-[10px] font-bold uppercase tracking-tighter">Add</span>
          </button>
          
          <button 
            onClick={() => setIsInventoryOpen(true)}
            className="flex-1 flex flex-col items-center gap-1 py-2 text-pink-dark hover:bg-pink-light/10 rounded-2xl transition-all active:scale-90"
          >
            <Package size={22} />
            <span className="text-[10px] font-bold uppercase tracking-tighter">Stock</span>
          </button>

          <div className="px-2">
            <button 
              onClick={() => {
                // Quick refresh or scroll to top
                window.scrollTo({ top: 0, behavior: 'smooth' });
                fetchProducts();
              }}
              className="w-14 h-14 pink-gradient rounded-2xl flex items-center justify-center text-white shadow-lg shadow-pink-primary/40 active:scale-95 transition-all -mt-8 border-4 border-pink-bg"
            >
              <ShoppingBag size={24} />
            </button>
          </div>

          <button 
            onClick={() => setIsHistoryOpen(true)}
            className="flex-1 flex flex-col items-center gap-1 py-2 text-pink-dark hover:bg-pink-light/10 rounded-2xl transition-all active:scale-90"
          >
            <RotateCcw size={22} />
            <span className="text-[10px] font-bold uppercase tracking-tighter">History</span>
          </button>

          <button 
            onClick={() => setIsStatsOpen(true)}
            className="flex-1 flex flex-col items-center gap-1 py-2 text-pink-dark hover:bg-pink-light/10 rounded-2xl transition-all active:scale-90"
          >
            <Settings size={22} onClick={(e) => { e.stopPropagation(); setIsStatsOpen(true); }} />
            <span className="text-[10px] font-bold uppercase tracking-tighter">Settings</span>
          </button>
        </div>
      </nav>

      {/* Main Content */}
      <main className="px-4 sm:px-6 mt-6 max-w-[1600px] mx-auto">
        {/* Search Bar */}
        <div className="sticky top-20 z-30 mb-8">
          <div className="relative">
            <div className="absolute inset-y-0 left-4 flex items-center pointer-events-none text-gray-400">
              <Search size={18} />
            </div>
            <input 
              type="text" 
              placeholder="Search accessories..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-12 pr-4 py-4 rounded-2xl bg-white/90 backdrop-blur-md border-none shadow-lg focus:ring-2 focus:ring-pink-primary transition-all text-sm"
            />
            {searchQuery && (
              <button 
                onClick={() => setSearchQuery('')}
                className="absolute inset-y-0 right-4 flex items-center text-gray-400"
              >
                <X size={16} />
              </button>
            )}
          </div>
        </div>

        {loading ? (
          <div className="flex flex-col items-center justify-center py-20 gap-4">
            <div className="w-12 h-12 border-4 border-pink-light border-t-pink-primary rounded-full animate-spin" />
            <p className="text-pink-dark font-medium">Loading collection...</p>
          </div>
        ) : filteredProducts.length === 0 ? (
          <div className="text-center py-20 px-10 glass rounded-3xl">
            <div className="w-20 h-20 bg-pink-light/20 rounded-full flex items-center justify-center mx-auto mb-4">
              <Smartphone className="text-pink-primary" size={40} />
            </div>
            <h3 className="text-xl font-bold text-gray-800 mb-2">
              {searchQuery ? 'No Results Found' : 'Your Boutique is Empty'}
            </h3>
            <p className="text-gray-500 mb-6">
              {searchQuery 
                ? `We couldn't find anything matching "${searchQuery}"`
                : 'Your collection is currently empty. Add your first phone accessory or restore the default sample products from Settings.'}
            </p>
            {!searchQuery && (
              <button 
                onClick={() => setIsModalOpen(true)}
                className="px-6 py-3 pink-gradient text-white rounded-2xl font-bold shadow-lg shadow-pink-primary/30"
              >
                Add Product
              </button>
            )}
            {searchQuery && (
              <button 
                onClick={() => setSearchQuery('')}
                className="text-pink-dark font-bold text-sm underline"
              >
                Clear Search
              </button>
            )}
          </div>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-6">
            {filteredProducts.map((product) => (
              <motion.div 
                layout
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                whileHover={{ y: -4 }}
                whileTap={{ scale: 0.98 }}
                key={product.id}
                onClick={() => setSelectedProduct(product)}
                className="glass rounded-3xl overflow-hidden group relative cursor-pointer hover:shadow-xl transition-all"
              >
                <div className="aspect-[4/3] relative overflow-hidden group">
                  <img 
                    src={product.image || 'https://images.unsplash.com/photo-1586105251261-72a756657dec?auto=format&fit=crop&q=80&w=800'} 
                    alt={product.name}
                    className="w-full h-full object-cover"
                    referrerPolicy="no-referrer"
                    onError={(e) => {
                      (e.target as HTMLImageElement).src = 'https://images.unsplash.com/photo-1586105251261-72a756657dec?auto=format&fit=crop&q=80&w=800';
                    }}
                  />

                  {/* Low Stock Indicator */}
                  {product.stock_quantity > 0 && product.stock_quantity <= parseInt(lowStockThreshold) && (
                    <div className="absolute top-2 left-2 sm:top-3 sm:left-3 z-20">
                      <div className="flex items-center gap-1.5 px-2 py-1 bg-red-500 text-white rounded-full shadow-lg animate-pulse">
                        <div className="w-1.5 h-1.5 rounded-full bg-white" />
                        <span className="text-[10px] font-bold uppercase tracking-wider">Low Stock</span>
                      </div>
                    </div>
                  )}

                  {/* Out of Stock Overlay */}
                  {product.stock_quantity <= 0 && (
                    <div className="absolute inset-0 bg-white/60 backdrop-blur-[1px] flex items-center justify-center z-20">
                      <span className="px-4 py-2 bg-gray-800 text-white rounded-full font-bold text-xs uppercase tracking-widest shadow-xl">
                        Sold Out
                      </span>
                    </div>
                  )}
                  
                  {/* Price Tag */}
                  <div className="absolute bottom-2 left-2 sm:bottom-4 sm:left-4 z-10 flex flex-col gap-1">
                    <span className="px-2 py-0.5 sm:px-3 sm:py-1 bg-white/90 backdrop-blur-sm rounded-full text-pink-dark font-bold text-[10px] sm:text-sm shadow-sm">
                      ${product.price.toFixed(2)}
                    </span>
                    <span className="px-2 py-0.5 bg-emerald-500/90 backdrop-blur-sm rounded-full text-white font-bold text-[8px] sm:text-[10px] shadow-sm w-fit">
                      Profit: +${(product.price - (product.cost_price || 0)).toFixed(2)}
                    </span>
                  </div>
                </div>
                <div className="p-3 sm:p-5 relative">
                  <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-2 sm:gap-2 mb-2 sm:mb-2">
                    <div className="flex flex-col">
                      <h3 className={`text-xs sm:text-lg font-bold leading-tight ${product.stock_quantity > 0 ? 'text-gray-800' : 'text-gray-400'}`}>{product.name}</h3>
                      <span className={`text-[9px] sm:text-xs font-bold uppercase tracking-wider ${product.stock_quantity > 0 ? 'text-pink-dark' : 'text-gray-400'}`}>
                        Qty: {product.stock_quantity}
                      </span>
                    </div>
                    
                    <button 
                      onClick={(e) => {
                        e.stopPropagation();
                        handleStockOut(product.id, product.stock_quantity);
                      }}
                      disabled={product.stock_quantity <= 0}
                      className={`flex items-center gap-1 px-3 py-1.5 sm:px-4 sm:py-2 rounded-lg sm:rounded-xl font-bold text-[10px] sm:text-xs transition-all w-full sm:w-auto justify-center ${
                        product.stock_quantity > 0 
                          ? 'bg-pink-primary text-white shadow-md shadow-pink-primary/20 active:scale-95' 
                          : 'bg-gray-100 text-gray-400 cursor-not-allowed'
                      }`}
                    >
                      <ShoppingCart size={14} />
                      <span>Buy</span>
                    </button>
                  </div>
                  <p className="text-[10px] sm:text-sm text-gray-500 line-clamp-2 hidden sm:block">{product.description}</p>
                </div>
              </motion.div>
            ))}
          </div>
        )}
      </main>

      {/* Add Product Modal */}
      <AnimatePresence>
        {isModalOpen && (
          <div className="fixed inset-0 z-[60] flex items-center justify-center">
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsModalOpen(false)}
              className="absolute inset-0 bg-black/40 backdrop-blur-sm"
            />
            
            <motion.div 
              initial={{ y: "100%" }}
              animate={{ y: 0 }}
              exit={{ y: "100%" }}
              transition={{ type: "spring", damping: 25, stiffness: 200 }}
              className="relative w-full h-full bg-white overflow-hidden shadow-2xl"
            >
              <div className="p-6 h-full overflow-y-auto">
                <div className="flex justify-between items-center mb-4">
                  <h2 className="text-xl font-display font-bold text-gray-800">
                    {editingProduct ? 'Edit Accessory' : 'Add Accessory'}
                  </h2>
                  <button 
                    onClick={() => {
                      setIsModalOpen(false);
                      resetForm();
                    }}
                    className="w-8 h-8 rounded-full bg-gray-100 text-gray-500 flex items-center justify-center"
                  >
                    <X size={18} />
                  </button>
                </div>

                <form onSubmit={handleAddProduct} className="space-y-4">
                  {/* Image Selector */}
                  <div className="space-y-4">
                    <div className="relative aspect-video rounded-2xl bg-pink-light/10 border-2 border-dashed border-pink-light overflow-hidden flex flex-col items-center justify-center gap-2">
                      {newImage ? (
                        <>
                          <img src={newImage} className="w-full h-full object-cover" alt="Preview" />
                          <button 
                            type="button"
                            onClick={() => setNewImage('')}
                            className="absolute top-2 right-2 w-8 h-8 rounded-full bg-black/50 text-white flex items-center justify-center"
                          >
                            <X size={16} />
                          </button>
                        </>
                      ) : (
                        <div className="flex gap-3">
                          <label className="flex flex-col items-center gap-1.5 p-4 rounded-xl hover:bg-pink-light/20 transition-colors cursor-pointer">
                            <div className="w-10 h-10 rounded-full bg-pink-light text-pink-dark flex items-center justify-center">
                              <Upload size={20} />
                            </div>
                            <span className="text-[10px] font-bold text-pink-dark">Main Image</span>
                            <input type="file" accept="image/*" className="hidden" onChange={(e) => handleFileUpload(e)} />
                          </label>
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div className="col-span-2">
                      <label className="text-[10px] font-bold text-gray-400 uppercase tracking-wider mb-1 block">Product Name</label>
                      <input 
                        type="text" 
                        value={newName}
                        onChange={(e) => setNewName(e.target.value)}
                        placeholder="e.g. Glitter Phone Case"
                        className="w-full px-4 py-2.5 rounded-xl bg-gray-50 border-none text-sm focus:ring-2 focus:ring-pink-primary transition-all"
                      />
                    </div>

                    <div>
                      <label className="text-[10px] font-bold text-gray-400 uppercase tracking-wider mb-1 block">Buy In ($)</label>
                      <input 
                        type="number" 
                        step="0.01"
                        value={newCostPrice}
                        onChange={(e) => setNewCostPrice(e.target.value)}
                        placeholder={defaultCostPrice}
                        className="w-full px-4 py-2.5 rounded-xl bg-gray-50 border-none text-sm focus:ring-2 focus:ring-pink-primary transition-all"
                      />
                    </div>

                    <div>
                      <label className="text-[10px] font-bold text-gray-400 uppercase tracking-wider mb-1 block">Sale Out ($)</label>
                      <input 
                        type="number" 
                        step="0.01"
                        value={newPrice}
                        onChange={(e) => setNewPrice(e.target.value)}
                        placeholder={defaultPrice}
                        className="w-full px-4 py-2.5 rounded-xl bg-gray-50 border-none text-sm focus:ring-2 focus:ring-pink-primary transition-all"
                      />
                    </div>

                    <div className="col-span-2">
                      <label className="text-[10px] font-bold text-gray-400 uppercase tracking-wider mb-1 block">Initial Stock</label>
                      <input 
                        type="number" 
                        min="0"
                        value={newStockQuantity}
                        onChange={(e) => setNewStockQuantity(e.target.value)}
                        placeholder={defaultStock}
                        className="w-full px-4 py-2.5 rounded-xl bg-gray-50 border-none text-sm focus:ring-2 focus:ring-pink-primary transition-all"
                      />
                    </div>
                  </div>

                  <div>
                    <div className="flex justify-between items-center mb-1">
                      <label className="text-[10px] font-bold text-gray-400 uppercase tracking-wider block">Description</label>
                      <button 
                        type="button"
                        onClick={generateDescription}
                        disabled={isGenerating || !newName}
                        className="text-[10px] font-bold text-pink-dark flex items-center gap-1 hover:opacity-80 disabled:opacity-30"
                      >
                        {isGenerating ? 'Generating...' : <><Sparkles size={10} /> AI Write</>}
                      </button>
                    </div>
                    <textarea 
                      value={newDescription}
                      onChange={(e) => setNewDescription(e.target.value)}
                      placeholder="Tell us about this mini accessory..."
                      rows={2}
                      className="w-full px-4 py-2.5 rounded-xl bg-gray-50 border-none text-sm focus:ring-2 focus:ring-pink-primary transition-all resize-none"
                    />
                  </div>

                  <div className="flex flex-col gap-3">
                    <button 
                      type="submit"
                      className="w-full py-3.5 pink-gradient text-white rounded-xl font-bold text-base shadow-lg shadow-pink-primary/20 disabled:opacity-50 disabled:shadow-none transition-all active:scale-[0.98]"
                    >
                      {editingProduct ? 'Save Changes' : 'Publish to Store'}
                    </button>

                    {editingProduct && (
                      <button 
                        type="button"
                        onClick={() => {
                          setProductToDelete(editingProduct);
                          setIsDeleteConfirmOpen(true);
                        }}
                        className="w-full py-3.5 bg-red-50 text-red-500 rounded-xl font-bold text-sm hover:bg-red-100 transition-all flex items-center justify-center gap-2"
                      >
                        <Trash2 size={16} />
                        Delete Product
                      </button>
                    )}
                  </div>
                </form>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Stats Modal */}
      <AnimatePresence>
        {isStatsOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center">
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsStatsOpen(false)}
              className="absolute inset-0 bg-black/40 backdrop-blur-sm"
            />
            
            <motion.div 
              initial={{ y: "100%" }}
              animate={{ y: 0 }}
              exit={{ y: "100%" }}
              transition={{ type: "spring", damping: 25, stiffness: 200 }}
              className="relative w-full h-full bg-white overflow-hidden shadow-2xl flex flex-col"
            >
              <div className="p-8 flex-1 overflow-y-auto">
                <div className="flex justify-between items-center mb-8 sticky top-0 bg-white z-10 pb-4">
                  <h2 className="text-2xl font-display font-bold text-gray-800">Settings & Analytics</h2>
                  <button 
                    onClick={() => setIsStatsOpen(false)}
                    className="w-10 h-10 rounded-full bg-gray-100 text-gray-500 flex items-center justify-center"
                  >
                    <X size={20} />
                  </button>
                </div>

                <div className="space-y-8">
                  {/* App Management Section */}
                  <section>
                    <h3 className="text-sm font-bold text-gray-400 uppercase tracking-widest mb-4">App Management</h3>
                    <div className="space-y-4">
                      <div className="glass p-6 rounded-3xl border border-pink-light/20">
                        <div className="flex items-center justify-between gap-4">
                          <div>
                            <h4 className="font-bold text-gray-800 mb-1">Install to Device</h4>
                            <p className="text-xs text-gray-500">Add Mini Accessories to your home screen for quick access.</p>
                          </div>
                          <button 
                            onClick={handleInstallClick}
                            className="px-6 py-3 pink-gradient text-white rounded-2xl font-bold shadow-lg shadow-pink-primary/30 whitespace-nowrap flex items-center gap-2"
                          >
                            <Smartphone size={18} />
                            Install App
                          </button>
                        </div>
                      </div>
                    </div>
                  </section>

                  {/* Default Values Section */}
                  <section>
                    <h3 className="text-sm font-bold text-gray-400 uppercase tracking-widest mb-4">Default Values</h3>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                      <div className="space-y-2">
                        <label className="text-xs font-bold text-gray-500 ml-1">Default Price ($)</label>
                        <input 
                          type="number" 
                          step="0.01"
                          value={defaultPrice}
                          onChange={(e) => {
                            setDefaultPrice(e.target.value);
                            updateSetting('default_price', e.target.value);
                          }}
                          className="w-full px-4 py-3 rounded-2xl bg-gray-50 border-none text-sm focus:ring-2 focus:ring-pink-primary"
                        />
                      </div>
                      <div className="space-y-2">
                        <label className="text-xs font-bold text-gray-500 ml-1">Default Stock</label>
                        <input 
                          type="number" 
                          value={defaultStock}
                          onChange={(e) => {
                            setDefaultStock(e.target.value);
                            updateSetting('default_stock', e.target.value);
                          }}
                          className="w-full px-4 py-3 rounded-2xl bg-gray-50 border-none text-sm focus:ring-2 focus:ring-pink-primary"
                        />
                      </div>
                      <div className="space-y-2">
                        <label className="text-xs font-bold text-gray-500 ml-1">Low Stock Threshold</label>
                        <input 
                          type="number" 
                          value={lowStockThreshold}
                          onChange={(e) => {
                            setLowStockThreshold(e.target.value);
                            updateSetting('low_stock_threshold', e.target.value);
                          }}
                          className="w-full px-4 py-3 rounded-2xl bg-gray-50 border-none text-sm focus:ring-2 focus:ring-pink-primary"
                        />
                      </div>
                    </div>
                  </section>

                  {/* Analytics Section */}
                  <section className="space-y-6">
                    <h3 className="text-sm font-bold text-gray-400 uppercase tracking-widest mb-4">Store Analytics</h3>
                    
                    {/* Inventory Value */}
                    <div className="glass p-6 rounded-3xl border-pink-100 bg-pink-50/30">
                      <p className="text-xs font-bold text-pink-600 uppercase tracking-widest mb-2">Total Inventory Value</p>
                      <p className="text-4xl font-display font-bold text-pink-dark">
                        ${products.reduce((acc, p) => acc + (p.price * p.stock_quantity), 0).toFixed(2)}
                      </p>
                    </div>

                    {/* Sales Summary */}
                    <div className="glass p-6 rounded-3xl border-emerald-100 bg-emerald-50/30">
                      <p className="text-xs font-bold text-emerald-600 uppercase tracking-widest mb-2">Total Sales Revenue</p>
                      <p className="text-4xl font-display font-bold text-emerald-700">
                        ${salesHistory.reduce((acc, s) => acc + (s.price * s.quantity), 0).toFixed(2)}
                      </p>
                    </div>

                    {/* Stock Metrics */}
                    <div className="grid grid-cols-2 gap-4">
                      <div className="glass p-5 rounded-3xl border-blue-100 bg-blue-50/30">
                        <p className="text-[10px] font-bold text-blue-600 uppercase tracking-wider mb-1">Items In Stock</p>
                        <p className="text-2xl font-display font-bold text-blue-700">
                          {products.reduce((acc, p) => acc + p.stock_quantity, 0)}
                        </p>
                      </div>
                      <div className="glass p-5 rounded-3xl border-orange-100 bg-orange-50/30">
                        <p className="text-[10px] font-bold text-orange-600 uppercase tracking-wider mb-1">Out of Stock</p>
                        <p className="text-2xl font-display font-bold text-orange-700">
                          {products.filter(p => p.stock_quantity === 0).length}
                        </p>
                      </div>
                    </div>
                  </section>
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Inventory Modal */}
      <AnimatePresence>
        {isInventoryOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center">
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsInventoryOpen(false)}
              className="absolute inset-0 bg-black/40 backdrop-blur-sm"
            />
            
            <motion.div 
              initial={{ y: "100%" }}
              animate={{ y: 0 }}
              exit={{ y: "100%" }}
              transition={{ type: "spring", damping: 25, stiffness: 200 }}
              className="relative w-full h-full bg-white overflow-hidden shadow-2xl flex flex-col"
            >
              <div className="p-8 flex-1 overflow-y-auto">
                <div className="flex justify-between items-center mb-8 sticky top-0 bg-white z-10 pb-4">
                  <div className="flex flex-col">
                    <h2 className="text-2xl font-display font-bold text-gray-800">Inventory Management</h2>
                    <p className="text-xs text-gray-400">Manage your store's collection and stock</p>
                  </div>
                  <div className="flex items-center gap-3">
                    <button 
                      onClick={() => {
                        resetForm();
                        setIsModalOpen(true);
                        setIsInventoryOpen(false);
                      }}
                      className="flex items-center gap-2 px-4 py-2 bg-pink-primary text-white rounded-full font-bold text-xs shadow-lg shadow-pink-primary/30 hover:scale-[1.02] active:scale-95 transition-all"
                    >
                      <Plus size={16} />
                      <span>Add New</span>
                    </button>
                    <button 
                      onClick={() => setIsInventoryOpen(false)}
                      className="w-10 h-10 rounded-full bg-gray-100 text-gray-500 flex items-center justify-center hover:bg-gray-200 transition-colors"
                    >
                      <X size={20} />
                    </button>
                  </div>
                </div>

                <div className="space-y-8">
                  <section className="relative">
                    <div className="flex justify-between items-center mb-4">
                      <h3 className="text-sm font-bold text-gray-400 uppercase tracking-widest">Product Stock Control</h3>
                      {products.some(p => p.stock_quantity === 0) && (
                        <button 
                          onClick={handleRestockAll}
                          disabled={isRestocking}
                          className="text-[10px] font-bold text-emerald-600 bg-emerald-50 px-3 py-1 rounded-full hover:bg-emerald-100 transition-colors disabled:opacity-50"
                        >
                          {isRestocking ? 'Restocking...' : 'Restock All Sold Out'}
                        </button>
                      )}
                    </div>
                    
                    <div className="overflow-x-auto -mx-4 sm:mx-0">
                      <table className="w-full text-left border-collapse">
                        <thead>
                          <tr className="border-b border-gray-100">
                            <th className="pb-3 px-4 text-[10px] font-bold text-gray-400 uppercase tracking-widest cursor-pointer hover:text-pink-primary transition-colors"
                                onClick={() => setInventorySort({ field: 'name', direction: inventorySort.field === 'name' && inventorySort.direction === 'asc' ? 'desc' : 'asc' })}>
                              Product {inventorySort.field === 'name' && (inventorySort.direction === 'asc' ? '↑' : '↓')}
                            </th>
                            <th className="pb-3 px-4 text-[10px] font-bold text-gray-400 uppercase tracking-widest text-right">Buy In</th>
                            <th className="pb-3 px-4 text-[10px] font-bold text-gray-400 uppercase tracking-widest text-right">Sale Out</th>
                            <th className="pb-3 px-4 text-[10px] font-bold text-gray-400 uppercase tracking-widest text-right">Profit</th>
                            <th className="pb-3 px-4 text-[10px] font-bold text-gray-400 uppercase tracking-widest cursor-pointer hover:text-pink-primary transition-colors text-right"
                                onClick={() => setInventorySort({ field: 'stock_quantity', direction: inventorySort.field === 'stock_quantity' && inventorySort.direction === 'asc' ? 'desc' : 'asc' })}>
                              Stock {inventorySort.field === 'stock_quantity' && (inventorySort.direction === 'asc' ? '↑' : '↓')}
                            </th>
                            <th className="pb-3 px-4 text-[10px] font-bold text-gray-400 uppercase tracking-widest text-right">Actions</th>
                          </tr>
                        </thead>
                        <tbody className="relative">
                          {isRestocking && (
                            <tr className="absolute inset-0 z-10 bg-white/60 backdrop-blur-[1px] flex items-center justify-center">
                              <td colSpan={6} className="flex flex-col items-center gap-2 py-10">
                                <div className="w-6 h-6 border-2 border-emerald-500 border-t-transparent rounded-full animate-spin" />
                                <p className="text-[10px] font-bold text-emerald-600 uppercase tracking-widest">Updating...</p>
                              </td>
                            </tr>
                          )}
                          {[...products].sort((a, b) => {
                            const valA = a[inventorySort.field];
                            const valB = b[inventorySort.field];
                            if (typeof valA === 'string' && typeof valB === 'string') {
                              return inventorySort.direction === 'asc' ? valA.localeCompare(valB) : valB.localeCompare(valA);
                            }
                            return inventorySort.direction === 'asc' ? (valA as number) - (valB as number) : (valB as number) - (valA as number);
                          }).map(p => (
                            <tr key={p.id} className="border-b border-gray-50 last:border-0 group hover:bg-gray-50/50 transition-colors">
                              <td className="py-3 px-4">
                                <div className="flex items-center gap-3">
                                  <img src={p.image} className="w-8 h-8 rounded-lg object-cover" alt={p.name} />
                                  <span className="text-xs font-bold text-gray-800 line-clamp-1">{p.name}</span>
                                </div>
                              </td>
                              <td className="py-3 px-4 text-right text-xs font-medium text-gray-400">${p.cost_price?.toFixed(2) || '0.00'}</td>
                              <td className="py-3 px-4 text-right text-xs font-bold text-gray-800">${p.price.toFixed(2)}</td>
                              <td className="py-3 px-4 text-right">
                                <span className="text-xs font-bold text-emerald-600 bg-emerald-50 px-2 py-1 rounded-lg">
                                  +${(p.price - (p.cost_price || 0)).toFixed(2)}
                                </span>
                              </td>
                              <td className="py-3 px-4 text-right">
                                <span className={`text-xs font-bold ${p.stock_quantity === 0 ? 'text-red-500' : p.stock_quantity <= parseInt(lowStockThreshold) ? 'text-orange-500' : 'text-emerald-600'}`}>
                                  {p.stock_quantity}
                                </span>
                              </td>
                              <td className="py-3 px-4 text-right">
                                <div className="flex items-center justify-end gap-3">
                                  <button 
                                    onClick={() => handleRestock(p.id, p.stock_quantity + (parseInt(defaultStock) || 10))}
                                    disabled={isRestocking}
                                    className="text-[10px] font-bold text-emerald-600 hover:underline disabled:opacity-50"
                                    title="Restock"
                                  >
                                    +{defaultStock}
                                  </button>
                                  <button 
                                    onClick={() => handleEdit(p)}
                                    className="w-8 h-8 rounded-full bg-blue-50 text-blue-600 hover:bg-blue-100 flex items-center justify-center transition-all"
                                    title="Edit Product"
                                  >
                                    <Pencil size={14} />
                                  </button>
                                  <button 
                                    onClick={() => {
                                      setProductToDelete(p);
                                      setIsDeleteConfirmOpen(true);
                                    }}
                                    className="w-8 h-8 rounded-full bg-red-50 text-red-500 hover:bg-red-100 flex items-center justify-center transition-all"
                                    title="Delete Product"
                                  >
                                    <Trash2 size={14} />
                                  </button>
                                </div>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </section>
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Product Detail Modal */}
      <AnimatePresence>
        {selectedProduct && (
          <div className="fixed inset-0 z-50 flex items-center justify-center">
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setSelectedProduct(null)}
              className="absolute inset-0 bg-black/40 backdrop-blur-sm"
            />
            
            <motion.div 
              initial={{ y: "100%" }}
              animate={{ y: 0 }}
              exit={{ y: "100%" }}
              transition={{ type: "spring", damping: 25, stiffness: 200 }}
              className="relative w-full h-full bg-white overflow-hidden shadow-2xl flex flex-col sm:flex-row"
            >
              <button 
                onClick={() => setSelectedProduct(null)}
                className="absolute top-4 right-4 z-20 w-10 h-10 rounded-full bg-white/80 backdrop-blur-sm text-gray-500 flex items-center justify-center shadow-lg"
              >
                <X size={20} />
              </button>

              {/* Image Section */}
              <div className="w-full sm:w-1/2 aspect-square sm:aspect-auto bg-gray-100 relative group/gallery">
                <img 
                  src={selectedProduct.image} 
                  className="w-full h-full object-cover" 
                  alt={selectedProduct.name}
                  referrerPolicy="no-referrer"
                />
              </div>

              {/* Info Section */}
              <div className="flex-1 p-8 sm:p-10 flex flex-col overflow-y-auto">
                <div className="mb-6">
                  <span className="text-[10px] font-bold text-pink-primary uppercase tracking-widest mb-2 block">Premium Accessory</span>
                  <h2 className="text-3xl font-display font-bold text-gray-800 mb-2">{selectedProduct.name}</h2>
                  <p className="text-2xl font-bold text-pink-dark">${selectedProduct.price.toFixed(2)}</p>
                </div>

                <div className="flex-1 space-y-6">
                  <div>
                    <h4 className="text-xs font-bold text-gray-400 uppercase tracking-widest mb-2">Description</h4>
                    <p className="text-gray-600 leading-relaxed">{selectedProduct.description || "No description available for this chic accessory."}</p>
                  </div>

                  <div className="flex items-center gap-4 p-4 rounded-2xl bg-gray-50">
                    <div className={`w-3 h-3 rounded-full ${selectedProduct.stock_quantity > 0 ? 'bg-emerald-500' : 'bg-red-500'}`} />
                    <div>
                      <p className="text-xs font-bold text-gray-800">
                        {selectedProduct.stock_quantity > 0 ? `${selectedProduct.stock_quantity} Items Available` : 'Currently Out of Stock'}
                      </p>
                      <p className="text-[10px] text-gray-400 uppercase tracking-widest">Inventory Status</p>
                    </div>
                  </div>
                </div>

                <div className="mt-8">
                  <button 
                    onClick={() => {
                      handleStockOut(selectedProduct.id, selectedProduct.stock_quantity);
                      setSelectedProduct(null);
                    }}
                    disabled={selectedProduct.stock_quantity <= 0}
                    className={`w-full py-4 rounded-2xl font-bold text-sm transition-all flex items-center justify-center gap-2 ${
                      selectedProduct.stock_quantity > 0 
                        ? 'bg-pink-primary text-white shadow-xl shadow-pink-primary/30 hover:scale-[1.02] active:scale-95' 
                        : 'bg-gray-100 text-gray-400 cursor-not-allowed'
                    }`}
                  >
                    <ShoppingCart size={18} />
                    <span>{selectedProduct.stock_quantity > 0 ? 'Buy Now' : 'Sold Out'}</span>
                  </button>
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Sales History Modal */}
      <AnimatePresence>
        {isHistoryOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center">
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsHistoryOpen(false)}
              className="absolute inset-0 bg-black/40 backdrop-blur-sm"
            />
            
            <motion.div 
              initial={{ y: "100%" }}
              animate={{ y: 0 }}
              exit={{ y: "100%" }}
              transition={{ type: "spring", damping: 25, stiffness: 200 }}
              className="relative w-full h-full bg-white overflow-hidden shadow-2xl flex flex-col"
            >
              <div className="p-8 flex-1 overflow-y-auto">
                <div className="flex flex-col gap-4 mb-8 sticky top-0 bg-white z-10 pb-4">
                  <div className="flex justify-between items-center">
                    <h2 className="text-2xl font-display font-bold text-gray-800">Stock History</h2>
                    <button 
                      onClick={() => setIsHistoryOpen(false)}
                      className="w-10 h-10 rounded-full bg-gray-100 text-gray-500 flex items-center justify-center"
                    >
                      <X size={20} />
                    </button>
                  </div>
                  <div className="relative">
                    <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
                    <input 
                      type="text"
                      placeholder="Search product name..."
                      value={salesSearchQuery}
                      onChange={(e) => setSalesSearchQuery(e.target.value)}
                      className="w-full pl-12 pr-4 py-3 rounded-2xl bg-gray-50 border-none text-sm focus:ring-2 focus:ring-pink-primary transition-all"
                    />
                  </div>
                </div>

                {salesHistory.filter(s => s.product_name.toLowerCase().includes(salesSearchQuery.toLowerCase())).length === 0 ? (
                  <div className="text-center py-20">
                    <p className="text-gray-400 italic">No matching stock history found.</p>
                  </div>
                ) : (
                  <div className="space-y-4">
                    {salesHistory
                      .filter(s => s.product_name.toLowerCase().includes(salesSearchQuery.toLowerCase()))
                      .map((sale) => (
                      <div key={sale.id} className="glass p-4 rounded-2xl border-gray-100 relative group/sale">
                        <button 
                          onClick={() => handleDeleteSale(sale.id)}
                          className="absolute -top-2 -right-2 w-7 h-7 bg-white rounded-full shadow-lg flex items-center justify-center text-gray-400 hover:text-red-500 transition-all z-10 border border-gray-100"
                        >
                          <X size={14} />
                        </button>
                        <div className="flex justify-between items-start mb-2">
                          <div>
                            <h4 className="font-bold text-gray-800">{sale.product_name}</h4>
                            <p className="text-xs text-gray-400">
                              {new Date(sale.sale_date).toLocaleDateString()} at {new Date(sale.sale_date).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                            </p>
                          </div>
                          <div className="text-right">
                            <p className="font-bold text-pink-dark">-${(sale.price * sale.quantity).toFixed(2)}</p>
                            <p className="text-[10px] font-bold text-emerald-600 uppercase tracking-widest">
                              Profit: +${((sale.price - (sale.cost_price || 0)) * sale.quantity).toFixed(2)}
                            </p>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
      {/* Delete Confirmation Modal */}
      <AnimatePresence>
        {isDeleteConfirmOpen && productToDelete && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsDeleteConfirmOpen(false)}
              className="absolute inset-0 bg-black/60 backdrop-blur-sm"
            />
            <motion.div 
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              className="relative w-full max-w-sm bg-white rounded-3xl p-8 shadow-2xl text-center"
            >
              <div className="w-20 h-20 bg-red-50 text-red-500 rounded-full flex items-center justify-center mx-auto mb-6">
                <Trash2 size={40} />
              </div>
              <h3 className="text-xl font-bold text-gray-800 mb-2">Delete Product?</h3>
              <p className="text-gray-500 mb-8">
                Are you sure you want to delete <span className="font-bold text-gray-800">"{productToDelete.name}"</span>? This action cannot be undone.
              </p>
              <div className="flex gap-3">
                <button 
                  onClick={() => setIsDeleteConfirmOpen(false)}
                  className="flex-1 py-3.5 bg-gray-100 text-gray-600 rounded-2xl font-bold text-sm transition-all active:scale-95"
                >
                  No, Keep it
                </button>
                <button 
                  onClick={() => {
                    handleDelete(productToDelete.id);
                    setIsDeleteConfirmOpen(false);
                    setProductToDelete(null);
                    if (editingProduct?.id === productToDelete.id) {
                      setIsModalOpen(false);
                      resetForm();
                    }
                  }}
                  className="flex-1 py-3.5 bg-red-500 text-white rounded-2xl font-bold text-sm shadow-lg shadow-red-500/30 transition-all active:scale-95"
                >
                  Yes, Delete
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
