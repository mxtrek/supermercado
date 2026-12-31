import React, { useState, useMemo, useEffect, useCallback, useRef } from 'react';
import {
  Search,
  X,
  Plus,
  ShoppingBasket,
  ListChecks,
  FileText,
  FileSpreadsheet,
  FileUp,
  Scale,
  CheckCircle2,
  AlertCircle,
} from 'lucide-react';
import { INITIAL_PRODUCTS, CATEGORIES } from './data/products';
import {
  CatalogProduct,
  CartEntry,
  ExportFormat,
  MobileTab,
  SupermarketPriceEntry,
} from './types';
import {
  buildExportItems,
  buildWhatsAppText,
  getWhatsAppUrl,
  createPdfFile,
  createExcelFile,
  shareOrDownloadForWhatsApp,
  triggerFileDownload,
  formatQty,
} from './utils/exportUtils';
import { parsePdfShoppingList, ParsedPdfResult } from './utils/pdfImport';
import { ProductRow } from './components/ProductRow';
import { SummaryPanel } from './components/SummaryPanel';
import { AddProductSheet } from './components/AddProductSheet';
import { ExportWhatsAppSheet } from './components/ExportWhatsAppSheet';
import { PdfPreviewSheet } from './components/PdfPreviewSheet';
import { ImportPdfSheet } from './components/ImportPdfSheet';
import { PriceCompareSheet } from './components/PriceCompareSheet';
import { PrintSheet } from './components/PrintSheet';

const STORAGE_KEY_ENTRIES = 'misuper_entries_v1';
const STORAGE_KEY_CUSTOM = 'misuper_custom_products_v1';
const STORAGE_KEY_TITLE = 'misuper_list_title_v1';
const STORAGE_KEY_PRICES = 'misuper_prices_v1';

function normalizeText(value: string): string {
  return value
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');
}

function loadFromStorage<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

interface ExportModalState {
  isOpen: boolean;
  format: ExportFormat;
  filename: string;
  whatsappUrl: string;
  whatsappText: string;
  file: File | null;
}

interface ToastState {
  type: 'info' | 'success' | 'warning';
  message: string;
}

export default function App() {
  const [entries, setEntries] = useState<Record<string, CartEntry>>(() =>
    loadFromStorage<Record<string, CartEntry>>(STORAGE_KEY_ENTRIES, {})
  );
  const [customProducts, setCustomProducts] = useState<CatalogProduct[]>(() =>
    loadFromStorage<CatalogProduct[]>(STORAGE_KEY_CUSTOM, [])
  );
  const [listTitle, setListTitle] = useState<string>(() =>
    loadFromStorage<string>(STORAGE_KEY_TITLE, 'Lista de Supermercado')
  );
  const [prices, setPrices] = useState<Record<string, SupermarketPriceEntry>>(
    () =>
      loadFromStorage<Record<string, SupermarketPriceEntry>>(
        STORAGE_KEY_PRICES,
        {}
      )
  );

  const [searchQuery, setSearchQuery] = useState('');
  const [activeCategory, setActiveCategory] = useState<string>('Todas');
  const [statusFilter, setStatusFilter] = useState<'all' | 'buy' | 'skip'>('all');
  const [mobileTab, setMobileTab] = useState<MobileTab>('catalog');
  const [excelIncludeAll, setExcelIncludeAll] = useState(false);
  const [isAddSheetOpen, setIsAddSheetOpen] = useState(false);
  const [isCompareOpen, setIsCompareOpen] = useState(false);
  const [isExporting, setIsExporting] = useState(false);
  const [toast, setToast] = useState<ToastState | null>(null);
  const [exportModal, setExportModal] = useState<ExportModalState>({
    isOpen: false,
    format: 'pdf',
    filename: '',
    whatsappUrl: '',
    whatsappText: '',
    file: null,
  });
  const [pdfPreview, setPdfPreview] = useState<{
    isOpen: boolean;
    file: File | null;
    items: ReturnType<typeof buildExportItems>;
    whatsappUrl: string;
    whatsappText: string;
  }>({
    isOpen: false,
    file: null,
    items: [],
    whatsappUrl: '',
    whatsappText: '',
  });
  const [importModal, setImportModal] = useState<{
    isOpen: boolean;
    filename: string;
    parsed: ParsedPdfResult | null;
  }>({
    isOpen: false,
    filename: '',
    parsed: null,
  });
  const pdfFileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY_PRICES, JSON.stringify(prices));
    } catch {
      // Ignore storage quota errors
    }
  }, [prices]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY_ENTRIES, JSON.stringify(entries));
    } catch {
      // Ignore storage quota errors
    }
  }, [entries]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY_CUSTOM, JSON.stringify(customProducts));
    } catch {
      // Ignore storage quota errors
    }
  }, [customProducts]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY_TITLE, JSON.stringify(listTitle));
    } catch {
      // Ignore storage quota errors
    }
  }, [listTitle]);

  const showToast = useCallback((message: string, type: ToastState['type'] = 'info') => {
    setToast({ message, type });
  }, []);

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(null), 3200);
    return () => clearTimeout(timer);
  }, [toast]);

  const allProducts = useMemo(
    () => [...INITIAL_PRODUCTS, ...customProducts],
    [customProducts]
  );

  const productsById = useMemo(() => {
    const map: Record<string, CatalogProduct> = {};
    for (const p of allProducts) {
      map[p.id] = p;
    }
    return map;
  }, [allProducts]);

  const availableCategories = useMemo(() => {
    const extra = new Set<string>();
    for (const p of customProducts) {
      if (!CATEGORIES.includes(p.category)) {
        extra.add(p.category);
      }
    }
    return [...CATEGORIES, ...Array.from(extra)];
  }, [customProducts]);

  const selectedItems = useMemo(
    () => buildExportItems(allProducts, entries, false),
    [allProducts, entries]
  );

  const doNotBuyCount = useMemo(
    () => allProducts.filter((p) => Boolean(entries[p.id]?.doNotBuy)).length,
    [allProducts, entries]
  );

  const selectedCountByCategory = useMemo(() => {
    const counts: Record<string, number> = {};
    for (const item of selectedItems) {
      counts[item.category] = (counts[item.category] ?? 0) + 1;
    }
    return counts;
  }, [selectedItems]);

  const filteredProducts = useMemo(() => {
    const normQuery = normalizeText(searchQuery.trim());
    return allProducts.filter((product) => {
      if (activeCategory !== 'Todas' && product.category !== activeCategory) {
        return false;
      }
      const entry = entries[product.id];
      const isBuy = !entry?.doNotBuy && (entry?.quantity ?? 0) > 0;
      const isSkip = Boolean(entry?.doNotBuy);

      if (statusFilter === 'buy' && !isBuy) {
        return false;
      }
      if (statusFilter === 'skip' && !isSkip) {
        return false;
      }
      if (!normQuery) return true;

      const haystack = normalizeText(
        `${product.id} ${product.name} ${product.category} ${product.defaultBrand} ${
          entry?.customBrand ?? ''
        } ${entry?.selectedBrand ?? ''} ${product.format}`
      );
      return haystack.includes(normQuery);
    });
  }, [allProducts, activeCategory, statusFilter, searchQuery, entries]);

  const groupedFiltered = useMemo(() => {
    const map = new Map<string, CatalogProduct[]>();
    for (const p of filteredProducts) {
      const bucket = map.get(p.category) ?? [];
      bucket.push(p);
      map.set(p.category, bucket);
    }
    return map;
  }, [filteredProducts]);

  const ensureEntry = (
    prev: Record<string, CartEntry>,
    productId: string
  ): CartEntry => {
    const existing = prev[productId];
    if (existing) return existing;
    const product = productsById[productId];
    return {
      productId,
      quantity: 0,
      selectedBrand: product?.defaultBrand ?? 'Genérico',
      customBrand: '',
      useCustomBrand: false,
      note: '',
    };
  };

  const handleQuantityChange = useCallback(
    (productId: string, nextQty: number) => {
      const safeQty = Math.max(0, nextQty);
      setEntries((prev) => {
        const current = ensureEntry(prev, productId);
        return {
          ...prev,
          [productId]: {
            ...current,
            quantity: safeQty,
            doNotBuy: safeQty > 0 ? false : current.doNotBuy,
          },
        };
      });
    },
    [productsById]
  );

  const handleToggleDoNotBuy = useCallback(
    (productId: string) => {
      setEntries((prev) => {
        const current = ensureEntry(prev, productId);
        const nextDoNotBuy = !current.doNotBuy;
        return {
          ...prev,
          [productId]: {
            ...current,
            doNotBuy: nextDoNotBuy,
            quantity: nextDoNotBuy ? 0 : current.quantity,
          },
        };
      });
    },
    [productsById]
  );

  const handleSelectBrand = useCallback(
    (productId: string, brand: string) => {
      setEntries((prev) => {
        const current = ensureEntry(prev, productId);
        return {
          ...prev,
          [productId]: {
            ...current,
            selectedBrand: brand,
            useCustomBrand: false,
          },
        };
      });
    },
    [productsById]
  );

  const handleCustomBrandChange = useCallback(
    (productId: string, customBrand: string) => {
      setEntries((prev) => {
        const current = ensureEntry(prev, productId);
        return {
          ...prev,
          [productId]: {
            ...current,
            customBrand,
            useCustomBrand: true,
          },
        };
      });
    },
    [productsById]
  );

  const handleToggleCustomBrand = useCallback(
    (productId: string, useCustom: boolean) => {
      setEntries((prev) => {
        const current = ensureEntry(prev, productId);
        return {
          ...prev,
          [productId]: {
            ...current,
            useCustomBrand: useCustom,
          },
        };
      });
    },
    [productsById]
  );

  const handleNoteChange = useCallback(
    (productId: string, note: string) => {
      setEntries((prev) => {
        const current = ensureEntry(prev, productId);
        return {
          ...prev,
          [productId]: {
            ...current,
            note,
          },
        };
      });
    },
    [productsById]
  );

  const handleAddCustomProduct = useCallback(
    (data: {
      name: string;
      category: string;
      brand: string;
      format: string;
      quantity: number;
    }) => {
      const nextNum = INITIAL_PRODUCTS.length + customProducts.length + 1;
      const id = String(nextNum);
      const brandOptions = data.brand
        .split('/')
        .map((s) => s.trim())
        .filter(Boolean);

      const newProduct: CatalogProduct = {
        id,
        category: data.category,
        name: data.name,
        defaultBrand: data.brand,
        brandOptions: brandOptions.length > 0 ? brandOptions : ['Genérico'],
        format: data.format,
        isCustom: true,
      };

      setCustomProducts((prev) => [...prev, newProduct]);
      setEntries((prev) => ({
        ...prev,
        [id]: {
          productId: id,
          quantity: data.quantity,
          selectedBrand: data.brand,
          customBrand: '',
          useCustomBrand: false,
          note: '',
        },
      }));
      showToast(`"${data.name}" agregado a tu lista`, 'success');
    },
    [customProducts.length, showToast]
  );

  const handleDeleteCustomProduct = useCallback(
    (productId: string) => {
      setCustomProducts((prev) => prev.filter((p) => p.id !== productId));
      setEntries((prev) => {
        const next = { ...prev };
        delete next[productId];
        return next;
      });
      showToast('Producto eliminado', 'info');
    },
    [showToast]
  );

  const handleClearList = useCallback(() => {
    setEntries((prev) => {
      const next: Record<string, CartEntry> = {};
      for (const [key, entry] of Object.entries(prev)) {
        next[key] = { ...entry, quantity: 0, doNotBuy: false };
      }
      return next;
    });
    showToast('Se reinició la lista de compras', 'info');
  }, [showToast]);

  const handleExport = useCallback(
    async (format: ExportFormat) => {
      const includeEmpty = format === 'excel' && excelIncludeAll;
      const exportItems = buildExportItems(allProducts, entries, includeEmpty);

      if (exportItems.length === 0) {
        showToast(
          'Agrega al menos un producto con cantidad mayor a 0',
          'warning'
        );
        return;
      }

      setIsExporting(true);
      try {
        if (format === 'pdf') {
          const { file } = createPdfFile(exportItems, listTitle, {
            entries,
            customProducts,
          });
          const whatsappText = buildWhatsAppText(
            exportItems,
            listTitle,
            file.name
          );
          const whatsappUrl = getWhatsAppUrl(whatsappText);
          setPdfPreview({
            isOpen: true,
            file,
            items: exportItems,
            whatsappUrl,
            whatsappText,
          });
          return;
        }

        const { file } = createExcelFile(exportItems, listTitle);
        const summaryItems =
          selectedItems.length > 0 ? selectedItems : exportItems;

        const result = await shareOrDownloadForWhatsApp(
          file,
          listTitle,
          summaryItems
        );

        if (result.mode === 'shared') {
          showToast('Excel compartido correctamente', 'success');
        } else if (result.mode === 'downloaded') {
          setExportModal({
            isOpen: true,
            format: 'excel',
            filename: result.filename,
            whatsappUrl: result.whatsappUrl,
            whatsappText: result.whatsappText,
            file,
          });
        }
      } catch {
        showToast('No se pudo generar el archivo. Intenta nuevamente.', 'warning');
      } finally {
        setIsExporting(false);
      }
    },
    [
      allProducts,
      customProducts,
      entries,
      excelIncludeAll,
      listTitle,
      selectedItems,
      showToast,
    ]
  );

  const handleOpenPdfPicker = useCallback(() => {
    pdfFileInputRef.current?.click();
  }, []);

  const handlePdfFileSelected = useCallback(
    async (event: React.ChangeEvent<HTMLInputElement>) => {
      const file = event.target.files?.[0];
      event.target.value = '';
      if (!file) return;

      try {
        const parsed = await parsePdfShoppingList(file, INITIAL_PRODUCTS);
        if (!parsed || (parsed.buyItems.length === 0 && parsed.doNotBuyIds.length === 0)) {
          showToast(
            'No se encontraron productos de Mi Super en ese PDF',
            'warning'
          );
          return;
        }

        setImportModal({
          isOpen: true,
          filename: file.name,
          parsed,
        });
      } catch {
        showToast('No se pudo leer el archivo PDF seleccionado', 'warning');
      }
    },
    [showToast]
  );

  const handleConfirmPdfImport = useCallback(
    (markRestAsDoNotBuy: boolean) => {
      const parsed = importModal.parsed;
      if (!parsed) return;

      if (parsed.listTitle) {
        setListTitle(parsed.listTitle);
      }

      // Merge any custom products from the PDF into customProducts
      const nextCustomProducts = [...customProducts];
      const existingCustomIds = new Set(customProducts.map((p) => p.id));
      for (const cp of parsed.customProducts) {
        if (!existingCustomIds.has(cp.id)) {
          nextCustomProducts.push(cp);
          existingCustomIds.add(cp.id);
        }
      }
      setCustomProducts(nextCustomProducts);

      const mergedCatalog = [...INITIAL_PRODUCTS, ...nextCustomProducts];
      const catalogMap = new Map<string, CatalogProduct>();
      for (const p of mergedCatalog) {
        catalogMap.set(p.id, p);
      }

      const buyIdSet = new Set(parsed.buyItems.map((b) => b.productId));
      const savedSkipSet = new Set(parsed.doNotBuyIds);
      const nextEntries: Record<string, CartEntry> = {};

      for (const item of parsed.buyItems) {
        const product = catalogMap.get(item.productId);
        if (!product) continue;
        nextEntries[item.productId] = {
          productId: item.productId,
          quantity: item.quantity,
          selectedBrand: item.selectedBrand ?? product.defaultBrand,
          customBrand: item.customBrand ?? '',
          useCustomBrand: Boolean(item.useCustomBrand),
          note: item.note ?? '',
          doNotBuy: false,
        };
      }

      for (const product of mergedCatalog) {
        if (buyIdSet.has(product.id)) continue;
        if (markRestAsDoNotBuy || savedSkipSet.has(product.id)) {
          nextEntries[product.id] = {
            productId: product.id,
            quantity: 0,
            selectedBrand: product.defaultBrand,
            customBrand: '',
            useCustomBrand: false,
            note: '',
            doNotBuy: true,
          };
        }
      }

      setEntries(nextEntries);
      setImportModal({ isOpen: false, filename: '', parsed: null });
      setStatusFilter('all');
      setActiveCategory('Todas');
      setMobileTab('catalog');

      const redCount = markRestAsDoNotBuy
        ? Math.max(0, mergedCatalog.length - parsed.buyItems.length)
        : parsed.doNotBuyIds.length;

      showToast(
        `Lista cargada: ${parsed.buyItems.length} para comprar y ${redCount} en no comprar`,
        'success'
      );
    },
    [importModal.parsed, customProducts, showToast]
  );

  const handleSharePreviewedPdf = useCallback(async () => {
    if (!pdfPreview.file) return 'cancelled' as const;
    const result = await shareOrDownloadForWhatsApp(
      pdfPreview.file,
      listTitle,
      pdfPreview.items
    );
    if (result.mode === 'shared') {
      showToast('PDF compartido correctamente', 'success');
    }
    return result.mode;
  }, [pdfPreview.file, pdfPreview.items, listTitle, showToast]);

  const handlePrint = useCallback(() => {
    if (selectedItems.length === 0) {
      showToast('Agrega al menos un producto antes de imprimir', 'warning');
      return;
    }
    window.print();
  }, [selectedItems.length, showToast]);

  const handleOpenCompare = useCallback(() => {
    if (selectedItems.length === 0) {
      showToast(
        'Agrega al menos un producto para comparar precios',
        'warning'
      );
      return;
    }
    setIsCompareOpen(true);
  }, [selectedItems.length, showToast]);

  const handleUpdatePrice = useCallback(
    (
      productId: string,
      store: 'lider' | 'santaIsabel',
      value: number | null,
      note?: string
    ) => {
      setPrices((prev) => {
        const current = prev[productId] ?? {
          liderPrice: null,
          santaIsabelPrice: null,
        };
        return {
          ...prev,
          [productId]: {
            ...current,
            ...(store === 'lider'
              ? {
                  liderPrice: value,
                  ...(note !== undefined ? { liderNote: note } : {}),
                }
              : {
                  santaIsabelPrice: value,
                  ...(note !== undefined ? { santaIsabelNote: note } : {}),
                }),
            updatedAt: new Date().toISOString(),
          },
        };
      });
    },
    []
  );

  const handleBatchUpdatePrices = useCallback(
    (
      updates: Array<{
        id: string;
        liderPrice: number | null;
        santaIsabelPrice: number | null;
        liderNote?: string;
        santaIsabelNote?: string;
      }>
    ) => {
      setPrices((prev) => {
        const next = { ...prev };
        const now = new Date().toISOString();
        for (const u of updates) {
          const current = next[u.id] ?? {
            liderPrice: null,
            santaIsabelPrice: null,
          };
          next[u.id] = {
            liderPrice: u.liderPrice ?? current.liderPrice,
            santaIsabelPrice: u.santaIsabelPrice ?? current.santaIsabelPrice,
            liderNote: u.liderNote ?? current.liderNote,
            santaIsabelNote: u.santaIsabelNote ?? current.santaIsabelNote,
            updatedAt: now,
          };
        }
        return next;
      });
    },
    []
  );

  const handleClearPrices = useCallback(() => {
    setPrices({});
    showToast('Se borraron los precios guardados', 'info');
  }, [showToast]);

  const totalUnits = useMemo(
    () => selectedItems.reduce((sum, item) => sum + item.quantity, 0),
    [selectedItems]
  );

  return (
    <>
      <div className="min-h-dvh flex flex-col bg-[#F7F8F6] text-[#141916] no-print">
        {/* Compact Top Bar (52px on mobile, 3-zone on desktop) */}
        <header className="sticky top-0 z-30 h-[52px] sm:h-[58px] bg-white/92 backdrop-blur-md border-b border-[#E5E8E3]">
          <div className="max-w-7xl mx-auto h-full px-4 sm:px-6 flex items-center justify-between gap-8">
            <a
              href="#top"
              onClick={(e) => {
                e.preventDefault();
                setMobileTab('catalog');
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              className="font-display text-lg font-bold tracking-tight text-[#141916] whitespace-nowrap shrink-0"
            >
              Mi Super
            </a>

            <nav className="hidden lg:flex items-center gap-6 text-sm font-medium text-[#5A655E]">
              <button
                type="button"
                onClick={() => {
                  setStatusFilter('all');
                  setActiveCategory('Todas');
                }}
                className="hover:text-[#141916] transition-colors whitespace-nowrap shrink-0"
              >
                Catálogo ({allProducts.length})
              </button>
              <button
                type="button"
                onClick={() =>
                  setStatusFilter((prev) => (prev === 'buy' ? 'all' : 'buy'))
                }
                className={`transition-colors whitespace-nowrap shrink-0 ${
                  statusFilter === 'buy'
                    ? 'text-[#157A4C] font-semibold'
                    : 'hover:text-[#141916]'
                }`}
              >
                En mi lista ({selectedItems.length})
              </button>
              <button
                type="button"
                onClick={() => handleExport('pdf')}
                className="hover:text-[#141916] transition-colors whitespace-nowrap shrink-0"
              >
                PDF WhatsApp
              </button>
              <button
                type="button"
                onClick={() => handleExport('excel')}
                className="hover:text-[#141916] transition-colors whitespace-nowrap shrink-0"
              >
                Excel WhatsApp
              </button>
            </nav>

            <button
              type="button"
              onClick={() => setIsAddSheetOpen(true)}
              className="min-h-[38px] px-3.5 rounded-xl bg-[#141916] text-white text-xs font-semibold inline-flex items-center gap-1.5 hover:bg-[#26302A] active:scale-[0.98] transition-all whitespace-nowrap shrink-0"
            >
              <Plus className="w-4 h-4 shrink-0" />
              <span>Nuevo producto</span>
            </button>
          </div>
        </header>

        {/* Main Responsive Workspace */}
        <main
          id="top"
          className="flex-1 w-full max-w-7xl mx-auto px-3.5 sm:px-6 pt-4 pb-24 lg:pb-12"
        >
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* Left / Main Column: Product Catalog */}
            <section
              className={`lg:col-span-7 xl:col-span-8 space-y-4 ${
                mobileTab === 'list' ? 'hidden lg:block' : 'block'
              }`}
              aria-label="Catálogo de productos"
            >
              {/* Search & Quick Filter Bar */}
              <div className="bg-white rounded-2xl border border-[#E5E8E3] p-3.5 sm:p-4 space-y-3">
                <div className="flex flex-col sm:flex-row sm:items-center gap-2.5">
                  <div className="relative flex-1">
                    <Search className="w-4 h-4 text-[#6E7A72] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      type="search"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder="Buscar producto, marca o categoría..."
                      aria-label="Buscar producto o marca"
                      className="w-full min-h-[44px] pl-10 pr-10 rounded-xl bg-[#F7F8F6] border border-[#E2E6E0] text-sm text-[#141916] placeholder:text-[#7D8880] focus:bg-white focus:outline-none focus:border-[#157A4C]"
                    />
                    {searchQuery && (
                      <button
                        type="button"
                        onClick={() => setSearchQuery('')}
                        className="absolute right-1.5 top-1/2 -translate-y-1/2 min-w-[36px] min-h-[36px] flex items-center justify-center rounded-lg text-[#5A655E] hover:bg-black/5"
                        aria-label="Limpiar búsqueda"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    )}
                  </div>

                  {/* Quick Filter Toggle */}
                  <div className="flex items-center p-1 rounded-xl bg-[#F0F2EF] shrink-0">
                    <button
                      type="button"
                      onClick={() => setStatusFilter('all')}
                      className={`flex-1 sm:flex-none min-h-[36px] px-2.5 sm:px-3 rounded-lg text-xs font-medium transition-colors whitespace-nowrap ${
                        statusFilter === 'all'
                          ? 'bg-white text-[#141916] shadow-2xs'
                          : 'text-[#5A655E]'
                      }`}
                    >
                      Todos ({allProducts.length})
                    </button>
                    <button
                      type="button"
                      onClick={() => setStatusFilter('buy')}
                      className={`flex-1 sm:flex-none min-h-[36px] px-2.5 sm:px-3 rounded-lg text-xs font-medium transition-colors whitespace-nowrap ${
                        statusFilter === 'buy'
                          ? 'bg-white text-[#157A4C] font-semibold shadow-2xs'
                          : 'text-[#5A655E]'
                      }`}
                    >
                      Comprar ({selectedItems.length})
                    </button>
                    <button
                      type="button"
                      onClick={() => setStatusFilter('skip')}
                      className={`flex-1 sm:flex-none min-h-[36px] px-2.5 sm:px-3 rounded-lg text-xs font-medium transition-colors whitespace-nowrap ${
                        statusFilter === 'skip'
                          ? 'bg-white text-[#B91C1C] font-semibold shadow-2xs'
                          : 'text-[#5A655E]'
                      }`}
                    >
                      No ({doNotBuyCount})
                    </button>
                  </div>
                </div>

                {/* Horizontal Category Selector */}
                <div
                  className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5 -mx-0.5 px-0.5"
                  role="tablist"
                  aria-label="Filtrar por categoría"
                >
                  <button
                    type="button"
                    role="tab"
                    aria-selected={activeCategory === 'Todas'}
                    onClick={() => setActiveCategory('Todas')}
                    className={`min-h-[38px] px-3.5 rounded-xl text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                      activeCategory === 'Todas'
                        ? 'bg-[#141916] text-white'
                        : 'bg-[#F2F4F1] text-[#3C4740] hover:bg-[#E6EAE4]'
                    }`}
                  >
                    Todas
                  </button>

                  {availableCategories.map((cat) => {
                    const isActive = activeCategory === cat;
                    const countInCart = selectedCountByCategory[cat] ?? 0;
                    return (
                      <button
                        key={cat}
                        type="button"
                        role="tab"
                        aria-selected={isActive}
                        onClick={() => setActiveCategory(cat)}
                        className={`min-h-[38px] px-3.5 rounded-xl text-xs font-medium transition-colors whitespace-nowrap shrink-0 inline-flex items-center gap-1.5 ${
                          isActive
                            ? 'bg-[#157A4C] text-white'
                            : 'bg-[#F2F4F1] text-[#3C4740] hover:bg-[#E6EAE4]'
                        }`}
                      >
                        <span>{cat}</span>
                        {countInCart > 0 && (
                          <span
                            className={`font-mono text-[11px] tabular-nums ${
                              isActive ? 'text-white/90' : 'text-[#157A4C] font-semibold'
                            }`}
                          >
                            ({countInCart})
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Mobile Quiet Summary Strip + Cargar PDF */}
              <div className="flex items-center justify-between gap-2 px-1 text-xs text-[#5A655E]">
                <div className="flex items-center gap-2 min-w-0">
                  <span>
                    Mostrando{' '}
                    <strong className="font-mono text-[#141916] tabular-nums">
                      {filteredProducts.length}
                    </strong>
                  </span>
                  <span className="lg:hidden" aria-hidden="true">·</span>
                  <span className="lg:hidden truncate">
                    Lista:{' '}
                    <strong className="font-mono text-[#157A4C] tabular-nums">
                      {selectedItems.length}
                    </strong>{' '}
                    ({formatQty(totalUnits)} u.)
                  </span>
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={handleOpenCompare}
                    className="min-h-[36px] px-2.5 rounded-lg bg-white border border-[#DCE1DC] text-xs font-semibold text-[#0057B8] hover:bg-[#EFF5FC] inline-flex items-center gap-1.5 transition-colors whitespace-nowrap"
                  >
                    <Scale className="w-3.5 h-3.5 shrink-0" />
                    <span>Comparar $</span>
                  </button>

                  <button
                    type="button"
                    onClick={handleOpenPdfPicker}
                    className="min-h-[36px] px-2.5 rounded-lg bg-white border border-[#DCE1DC] text-xs font-semibold text-[#157A4C] hover:bg-[#F2F9F5] inline-flex items-center gap-1.5 transition-colors whitespace-nowrap"
                  >
                    <FileUp className="w-3.5 h-3.5 shrink-0" />
                    <span>Cargar PDF</span>
                  </button>
                </div>
              </div>

              {/* Grouped Product List */}
              {groupedFiltered.size === 0 ? (
                <div className="bg-white rounded-2xl border border-[#E5E8E3] p-8 text-center">
                  <p className="text-sm font-semibold text-[#141916]">
                    No se encontraron productos
                  </p>
                  <p className="mt-1 text-xs text-[#5A655E]">
                    Prueba con otra palabra o agrega un producto personalizado.
                  </p>
                  <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setSearchQuery('');
                        setActiveCategory('Todas');
                        setStatusFilter('all');
                      }}
                      className="min-h-[42px] px-4 rounded-xl border border-[#DCE1DC] text-xs font-semibold text-[#26302A]"
                    >
                      Mostrar todo
                    </button>
                    <button
                      type="button"
                      onClick={() => setIsAddSheetOpen(true)}
                      className="min-h-[42px] px-4 rounded-xl bg-[#157A4C] text-white text-xs font-semibold inline-flex items-center gap-1.5"
                    >
                      <Plus className="w-4 h-4" />
                      Crear producto
                    </button>
                  </div>
                </div>
              ) : (
                <div className="space-y-6">
                  {Array.from(groupedFiltered.entries()).map(
                    ([category, items]) => {
                      const pickedInCat = selectedCountByCategory[category] ?? 0;
                      return (
                        <div key={category} className="space-y-2.5">
                          <div className="flex items-baseline justify-between px-1">
                            <h2 className="font-display text-base font-bold text-[#141916]">
                              {category}
                            </h2>
                            <span className="text-xs text-[#5A655E] tabular-nums">
                              {items.length}{' '}
                              {items.length === 1 ? 'ítem' : 'ítems'}
                              {pickedInCat > 0
                                ? ` · ${pickedInCat} en lista`
                                : ''}
                            </span>
                          </div>

                          <div className="space-y-2">
                            {items.map((product) => (
                              <ProductRow
                                key={product.id}
                                product={product}
                                entry={entries[product.id]}
                                onQuantityChange={handleQuantityChange}
                                onToggleDoNotBuy={handleToggleDoNotBuy}
                                onSelectBrand={handleSelectBrand}
                                onCustomBrandChange={handleCustomBrandChange}
                                onToggleCustomBrand={handleToggleCustomBrand}
                                onNoteChange={handleNoteChange}
                                onDeleteCustomProduct={handleDeleteCustomProduct}
                              />
                            ))}
                          </div>
                        </div>
                      );
                    }
                  )}
                </div>
              )}
            </section>

            {/* Right Column (Desktop Sticky) / Mobile "Mi Lista" View */}
            <aside
              className={`lg:col-span-5 xl:col-span-4 lg:sticky lg:top-[74px] ${
                mobileTab === 'list' ? 'block' : 'hidden lg:block'
              }`}
              aria-label="Resumen de mi lista y exportación"
            >
              <SummaryPanel
                listTitle={listTitle}
                onListTitleChange={setListTitle}
                selectedItems={selectedItems}
                productsById={productsById}
                entries={entries}
                excelIncludeAll={excelIncludeAll}
                onToggleExcelIncludeAll={setExcelIncludeAll}
                onQuantityChange={handleQuantityChange}
                onExportPdf={() => handleExport('pdf')}
                onExportExcel={() => handleExport('excel')}
                onImportPdf={handleOpenPdfPicker}
                onOpenCompare={handleOpenCompare}
                onPrint={handlePrint}
                onClearList={handleClearList}
                onGoToCatalog={() => setMobileTab('catalog')}
                isExporting={isExporting}
              />
            </aside>
          </div>
        </main>

        {/* Mobile Fixed Bottom Thumb Bar (60px height — under 15% sticky cap with top bar) */}
        <nav
          className="lg:hidden fixed bottom-0 left-0 right-0 z-40 bg-white/95 backdrop-blur-md border-t border-[#E2E6E0] pb-safe"
          aria-label="Navegación principal móvil"
        >
          <div className="grid grid-cols-4 h-[60px]">
            <button
              type="button"
              onClick={() => setMobileTab('catalog')}
              className={`flex flex-col items-center justify-center gap-0.5 transition-colors ${
                mobileTab === 'catalog'
                  ? 'text-[#157A4C] font-semibold'
                  : 'text-[#5A655E]'
              }`}
            >
              <ShoppingBasket className="w-[21px] h-[21px]" />
              <span className="text-[11px] leading-none whitespace-nowrap">
                Catálogo
              </span>
            </button>

            <button
              type="button"
              onClick={() => setMobileTab('list')}
              className={`flex flex-col items-center justify-center gap-0.5 transition-colors ${
                mobileTab === 'list'
                  ? 'text-[#157A4C] font-semibold'
                  : 'text-[#5A655E]'
              }`}
            >
              <div className="relative flex items-center justify-center">
                <ListChecks className="w-[21px] h-[21px]" />
                {selectedItems.length > 0 && (
                  <span className="absolute -top-1.5 -right-3 min-w-[18px] h-[18px] px-1 rounded-full bg-[#157A4C] text-white font-mono text-[10px] font-bold flex items-center justify-center tabular-nums">
                    {selectedItems.length}
                  </span>
                )}
              </div>
              <span className="text-[11px] leading-none whitespace-nowrap">
                Mi Lista
              </span>
            </button>

            <button
              type="button"
              disabled={isExporting}
              onClick={() => handleExport('pdf')}
              className="flex flex-col items-center justify-center gap-0.5 text-[#B91C1C] active:bg-[#FEF2F2] transition-colors disabled:opacity-50"
            >
              <FileText className="w-[21px] h-[21px]" />
              <span className="text-[11px] font-semibold leading-none whitespace-nowrap">
                PDF · WA
              </span>
            </button>

            <button
              type="button"
              disabled={isExporting}
              onClick={() => handleExport('excel')}
              className="flex flex-col items-center justify-center gap-0.5 text-[#157A4C] active:bg-[#F2F9F5] transition-colors disabled:opacity-50"
            >
              <FileSpreadsheet className="w-[21px] h-[21px]" />
              <span className="text-[11px] font-semibold leading-none whitespace-nowrap">
                Excel · WA
              </span>
            </button>
          </div>
        </nav>

        {/* Non-blocking Toast Feedback */}
        {toast && (
          <div
            role="status"
            aria-live="polite"
            className="fixed bottom-[72px] lg:bottom-6 left-1/2 -translate-x-1/2 z-50 max-w-[92vw] sm:max-w-md px-4 py-2.5 rounded-xl bg-[#141916] text-white text-xs font-medium shadow-lg flex items-center gap-2"
          >
            {toast.type === 'success' ? (
              <CheckCircle2 className="w-4 h-4 text-[#4ADE80] shrink-0" />
            ) : (
              <AlertCircle className="w-4 h-4 text-[#FBBF24] shrink-0" />
            )}
            <span>{toast.message}</span>
          </div>
        )}

        {/* Custom Product Bottom Sheet */}
        <AddProductSheet
          isOpen={isAddSheetOpen}
          onClose={() => setIsAddSheetOpen(false)}
          onAdd={handleAddCustomProduct}
        />

        {/* PDF Preview Sheet (shown before sharing/downloading) */}
        <PdfPreviewSheet
          isOpen={pdfPreview.isOpen}
          listTitle={listTitle}
          items={pdfPreview.items}
          file={pdfPreview.file}
          whatsappUrl={pdfPreview.whatsappUrl}
          whatsappText={pdfPreview.whatsappText}
          onShareWhatsApp={handleSharePreviewedPdf}
          onPrint={handlePrint}
          onClose={() =>
            setPdfPreview((prev) => ({ ...prev, isOpen: false }))
          }
        />

        {/* Hidden PDF File Input */}
        <input
          ref={pdfFileInputRef}
          type="file"
          accept="application/pdf,.pdf"
          onChange={handlePdfFileSelected}
          className="hidden"
          aria-hidden="true"
        />

        {/* Import PDF Confirmation Sheet */}
        <ImportPdfSheet
          isOpen={importModal.isOpen}
          filename={importModal.filename}
          parsed={importModal.parsed}
          totalCatalogCount={INITIAL_PRODUCTS.length}
          onConfirm={handleConfirmPdfImport}
          onClose={() =>
            setImportModal({ isOpen: false, filename: '', parsed: null })
          }
        />

        {/* Lider vs Santa Isabel Price Comparison Sheet */}
        <PriceCompareSheet
          isOpen={isCompareOpen}
          listTitle={listTitle}
          items={selectedItems}
          prices={prices}
          onUpdatePrice={handleUpdatePrice}
          onBatchUpdatePrices={handleBatchUpdatePrices}
          onClearPrices={handleClearPrices}
          onClose={() => setIsCompareOpen(false)}
        />

        {/* WhatsApp Export Handoff Sheet (for Excel fallback) */}
        <ExportWhatsAppSheet
          isOpen={exportModal.isOpen}
          format={exportModal.format}
          filename={exportModal.filename}
          whatsappUrl={exportModal.whatsappUrl}
          whatsappText={exportModal.whatsappText}
          onDownloadAgain={() => {
            if (exportModal.file) {
              triggerFileDownload(exportModal.file);
            }
          }}
          onPrint={handlePrint}
          onClose={() =>
            setExportModal((prev) => ({ ...prev, isOpen: false }))
          }
        />
      </div>

      {/* Printable Table (only visible when printing via window.print) */}
      <PrintSheet listTitle={listTitle} items={selectedItems} />
    </>
  );
}
