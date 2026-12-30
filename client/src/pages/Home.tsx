import { ChangeEvent, DragEvent, FormEvent, lazy, Suspense, useEffect, useMemo, useRef, useState } from "react";
import type * as THREE from "three";
import {
  ArrowDown, ArrowRight, BadgeCheck, Box, Check, ChevronDown, ChevronLeft, ChevronRight,
  CircleHelp, CloudUpload, CreditCard, Cuboid, FileCheck2, Gem, Gift, Globe2,
  Menu, Minus, Palette, PackageCheck, Plus, Printer, Rotate3D, Search, ShieldCheck,
  ShoppingCart, Sparkles, Trash2, UserCircle2, WandSparkles, X, Zap,
} from "lucide-react";
import type { ModelReport } from "@/lib/model";
import { formatUsd, getInitialLocale, localeOptions, localeStorageKey, t, type Locale } from "@/lib/i18n";
const ModelViewer = lazy(() => import("@/components/ModelViewer"));

type CartItem = {
  id: string;
  name: string;
  price: number;
  quantity: number;
  technology: string;
  material: string;
  finishing: string;
  size: number;
  dimensions: string;
};

const isCartItem = (value: unknown): value is CartItem => {
  if (typeof value !== "object" || value === null) return false;
  const item = value as Record<string, unknown>;
  return typeof item.id === "string" && typeof item.name === "string" &&
    typeof item.technology === "string" && typeof item.material === "string" &&
    typeof item.finishing === "string" && typeof item.dimensions === "string" &&
    typeof item.price === "number" && Number.isFinite(item.price) && item.price >= 0 &&
    typeof item.quantity === "number" && Number.isInteger(item.quantity) && item.quantity > 0 && item.quantity <= 99 &&
    typeof item.size === "number" && Number.isFinite(item.size);
};

type CheckoutDetails = { name: string; email: string; phone: string; address: string };

const technologies = [
  { id: "fdm", label: "FDM 熱熔積層", factor: 1, sub: "耐用、日常首選" },
  { id: "sla", label: "SLA 光固化", factor: 1.58, sub: "細節銳利平滑" },
  { id: "sls", label: "SLS 尼龍燒結", factor: 2.28, sub: "強度與複雜結構" },
  { id: "polyjet", label: "PolyJet 多噴頭", factor: 2.85, sub: "高精細全彩表現" },
];
const materials = [
  { id: "pla", label: "PLA 標準", factor: 1 },
  { id: "petg", label: "PETG 耐衝擊", factor: 1.16 },
  { id: "abs", label: "ABS 工程料", factor: 1.2 },
  { id: "nylon", label: "Nylon 尼龍", factor: 1.82 },
  { id: "resin", label: "樹脂 Resin", factor: 1.56 },
];
const finishingOptions = [
  { id: "none", label: "不需後處理", factor: 1 },
  { id: "sanding", label: "打磨拋光", factor: 1.19 },
  { id: "paint", label: "手工上色", factor: 1.52 },
];
const sizeChoices = [70, 100, 150];
const categories = [
  { title: "工程與製造", detail: "零件打樣 · 治具", image: "/images/category-engineering.jpg" },
  { title: "建築與設計", detail: "建築模型 · 空間設計", image: "/images/category-architecture.jpg" },
  { title: "公仔與收藏", detail: "原創角色 · 收藏公仔", image: "/images/category-figures.jpg" },
  { title: "醫療與牙科", detail: "齒模 · 教學模型", image: "/images/category-medical.jpg" },
  { title: "產品原型", detail: "外殼模型 · 快速驗證", image: "/images/category-prototype.jpg" },
  { title: "創意禮品", detail: "客製贈禮 · 紀念品", image: "/images/category-gifts.jpg" },
];
const processSteps = [
  { icon: Cuboid, label: "上傳模型", detail: "支援多種格式" },
  { icon: FileCheck2, label: "選擇規格", detail: "取得即時報價" },
  { icon: CreditCard, label: "預覽流程", detail: "示範不會扣款" },
  { icon: Printer, label: "需求確認", detail: "需人工確認" },
  { icon: PackageCheck, label: "交付安排", detail: "方式另行確認" },
];
const featureItems = [
  { icon: Gem, title: "多種列印技術", detail: "FDM / SLA / SLS / PolyJet" },
  { icon: Palette, title: "豐富材質選擇", detail: "PLA / PETG / ABS / Nylon…" },
  { icon: ShieldCheck, title: "網格初步檢查", detail: "本機檢核 · 非製造保證" },
  { icon: Zap, title: "彈性交付", detail: "時程與物流另行確認" },
];
const formatSize = (n: number) => (Number.isFinite(n) ? n.toFixed(1) : "0.0");
const initialReport: ModelReport = {
  triangles: 0, meshCount: 0, dimensions: { x: 84, y: 92.4, z: 82.6 }, volumeCm3: 641.3,
  degenerateTriangles: 0, openEdges: 0, nonManifoldEdges: 0, checkedTopology: true, warnings: [], printable: true,
};

export default function Home() {
  const [locale, setLocale] = useState<Locale>(() => getInitialLocale());
  const [model, setModel] = useState<THREE.Object3D | null>(null);
  const [report, setReport] = useState<ModelReport>(initialReport);
  const [modelName, setModelName] = useState(() => t(locale, "MORPH3D 示範雕像"));
  const [isSample, setIsSample] = useState(true);
  const [fileInfo, setFileInfo] = useState("");
  const [uploadState, setUploadState] = useState<"idle" | "loading" | "success" | "error">("idle");
  const [uploadError, setUploadError] = useState("");
  const [technology, setTechnology] = useState("fdm");
  const [material, setMaterial] = useState("pla");
  const [finishing, setFinishing] = useState("none");
  const [size, setSize] = useState(100);
  const [quantity, setQuantity] = useState(1);
  const [cartItems, setCartItems] = useState<CartItem[]>([]);
  const [cartReady, setCartReady] = useState(false);
  const [cartOpen, setCartOpen] = useState(false);
  const [checkoutOpen, setCheckoutOpen] = useState(false);
  const [orderPlaced, setOrderPlaced] = useState(false);
  const [checkoutDetails, setCheckoutDetails] = useState<CheckoutDetails>({ name: "", email: "", phone: "", address: "" });
  const [toast, setToast] = useState("");
  const [menuOpen, setMenuOpen] = useState(false);
  const [testimonial, setTestimonial] = useState(0);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const modelRequestRef = useRef(0);
  const explicitModelActionRef = useRef(false);
  const [dragging, setDragging] = useState(false);
  const currentTech = technologies.find((option) => option.id === technology) ?? technologies[0];
  const currentMaterial = materials.find((option) => option.id === material) ?? materials[0];
  const currentFinish = finishingOptions.find((option) => option.id === finishing) ?? finishingOptions[0];

  const money = (amount: number) => formatUsd(locale, amount);

  useEffect(() => {
    try { window.localStorage.setItem(localeStorageKey, locale); } catch { /* storage may be disabled */ }
    document.documentElement.lang = locale;
    document.title = t(locale, "MORPH3D Digital to Reality");
    if (isSample) setModelName(t(locale, "MORPH3D 示範雕像"));
  }, [locale, isSample]);

  useEffect(() => {
    let active = true;
    const requestId = ++modelRequestRef.current;
    const timer = window.setTimeout(() => {
      void import("@/lib/model").then(({ createSampleBust, inspectModel }) => {
        if (!active || explicitModelActionRef.current || modelRequestRef.current !== requestId) return;
        const demoModel = createSampleBust();
        setModel(demoModel);
        setReport(inspectModel(demoModel, "mm", locale));
      }).catch(() => { if (active && !explicitModelActionRef.current) setToast("3D 預覽載入中，仍可先選擇列印規格。"); });
    }, 220);
    return () => { active = false; window.clearTimeout(timer); };
  }, []);

  useEffect(() => {
    try {
      const saved = localStorage.getItem("morph3d-cart-usd-v1");
      if (saved) {
        const restored = JSON.parse(saved) as unknown;
        if (Array.isArray(restored)) setCartItems(restored.filter(isCartItem));
      }
    } catch {
      try { localStorage.removeItem("morph3d-cart-usd-v1"); } catch { /* storage may be disabled */ }
    } finally {
      setCartReady(true);
    }
  }, []);
  useEffect(() => {
    if (!cartReady) return;
    try {
      localStorage.setItem("morph3d-cart-usd-v1", JSON.stringify(cartItems));
    } catch { /* the cart remains usable for this page session */ }
  }, [cartItems, cartReady]);
  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(""), 3200);
    return () => window.clearTimeout(timer);
  }, [toast]);
  useEffect(() => {
    document.body.style.overflow = cartOpen || checkoutOpen ? "hidden" : "";
    return () => { document.body.style.overflow = ""; };
  }, [cartOpen, checkoutOpen]);

  const unitPrice = useMemo(() => {
    const extent = report.volumeCm3 || 280;
    const volumePrice = Math.min(extent, 1600) * 0.54;
    const complexityPrice = Math.min(950, Math.sqrt(Math.max(0, report.triangles)) * 0.11);
    const scaleFactor = Math.pow(size / 100, 3);
    const estimate = (19 + volumePrice + complexityPrice) * currentTech.factor * currentMaterial.factor * currentFinish.factor * scaleFactor;
    return Math.max(22, Math.round(estimate));
  }, [report, currentTech.factor, currentMaterial.factor, currentFinish.factor, size]);
  const cartSubtotal = cartItems.reduce((sum, item) => sum + item.price * item.quantity, 0);
  const cartQuantity = cartItems.reduce((sum, item) => sum + item.quantity, 0);
  const shipping = cartSubtotal >= 100 || cartSubtotal === 0 ? 0 : 10;
  const taxEstimate = Math.round((cartSubtotal + shipping) * 0.05);
  const cartTotal = cartSubtotal + shipping + taxEstimate;

  const showMessage = (message: string) => setToast(message);
  const resetSample = async () => {
    explicitModelActionRef.current = true;
    const requestId = ++modelRequestRef.current;
    try {
      const { createSampleBust, inspectModel } = await import("@/lib/model");
      if (requestId !== modelRequestRef.current) return;
      const demoModel = createSampleBust();
      setModel(demoModel);
      setReport(inspectModel(demoModel, "mm", locale));
      setModelName(t(locale, "MORPH3D 示範雕像"));
      setIsSample(true);
      setFileInfo("");
      setUploadState("idle");
      setUploadError("");
    } catch {
      showMessage(t(locale, "示範模型載入失敗，請重新整理頁面後再試。 "));
    }
  };

  const handleFile = async (file?: File) => {
    if (!file) return;
    const extension = file.name.split(".").pop()?.toLowerCase();
    const allowed = ["stl", "obj", "glb", "3mf", "fbx"];
    if (!extension || !allowed.includes(extension)) {
      setUploadState("error");
      setUploadError(t(locale, "檔案格式不支援。請選擇 STL、OBJ、GLB、3MF 或 FBX。"));
      return;
    }
    if (file.size > 100 * 1024 * 1024) {
      setUploadState("error");
      setUploadError(t(locale, "檔案超過 100 MB 上限，請壓縮模型或匯出較小檔案。"));
      return;
    }
    explicitModelActionRef.current = true;
    const requestId = ++modelRequestRef.current;
    setUploadState("loading");
    setUploadError("");
    try {
      const { inspectModel, parseModelFile } = await import("@/lib/model");
      const nextModel = await parseModelFile(file, locale);
      if (requestId !== modelRequestRef.current) return;
      const nextReport = inspectModel(nextModel, extension, locale);
      setModel(nextModel);
      setReport(nextReport);
      setModelName(file.name);
      setFileInfo(`${(file.size / (1024 * 1024)).toFixed(2)} MB · ${extension.toUpperCase()}`);
      setIsSample(false);
      setUploadState("success");
      showMessage(!nextReport.printable
        ? t(locale, "模型已載入預覽，但網格檢查未通過；修復前無法加入報價。")
        : nextReport.warnings.length
          ? t(locale, "模型已載入；請查看 Mesh Validation 注意事項。")
          : t(locale, "模型初步檢核完成，已更新即時報價。 "));
    } catch (error) {
      if (requestId !== modelRequestRef.current) return;
      setUploadState("error");
      setUploadError(error instanceof Error ? error.message : t(locale, "模型解析失敗。請檢查檔案內容後再試一次。"));
    }
  };
  const onFileInput = (event: ChangeEvent<HTMLInputElement>) => {
    void handleFile(event.target.files?.[0]);
    event.target.value = "";
  };
  const onDrop = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    setDragging(false);
    void handleFile(event.dataTransfer.files?.[0]);
  };

  const addToCart = () => {
    if (!cartReady) {
      showMessage(t(locale, "購物車資料載入中，請稍後再試。 "));
      return;
    }
    if (!report.printable) {
      showMessage(t(locale, "請先上傳可列印的 3D 模型。"));
      return;
    }
    const dimensions = `${formatSize(report.dimensions.x)} × ${formatSize(report.dimensions.y)} × ${formatSize(report.dimensions.z)} mm`;
    const line: CartItem = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      name: isSample ? t(locale, "MORPH3D 示範雕像") : modelName,
      price: unitPrice,
      quantity,
      technology: currentTech.label,
      material: currentMaterial.label,
      finishing: currentFinish.label,
      size,
      dimensions,
    };
    setCartItems((items) => [...items, line]);
    setCartOpen(true);
    showMessage(t(locale, "已加入購物車，規格與報價已一併保存。"));
  };
  const changeCartQuantity = (id: string, delta: number) => {
    setCartItems((items) => items.map((item) => item.id === id ? { ...item, quantity: Math.max(1, item.quantity + delta) } : item));
  };
  const removeCartItem = (id: string) => setCartItems((items) => items.filter((item) => item.id !== id));
  const goToUpload = () => {
    document.getElementById("quote-workbench")?.scrollIntoView({ behavior: "smooth", block: "center" });
    window.setTimeout(() => fileInputRef.current?.click(), 360);
  };
  const submitCheckout = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setOrderPlaced(true);
  };
  const testimonials = [
    { quote: "MORPH3D 的線上 3D 列印服務非常專業，從上傳到出貨都很順利，品質也超乎預期！", name: "張先生", role: "創客設計師" },
    { quote: "即時估價和模型檢核節省了好多來回溝通的時間，細節表現非常好，下次打樣還會再來。", name: "林小姐", role: "產品設計師" },
    { quote: "材料選擇清楚、交期可靠，第一次嘗試客製列印就有很棒的體驗。推薦給設計團隊！", name: "陳先生", role: "工程開發" },
  ];

  return (
    <div className="site-shell" id="top">
      <header className="site-header">
        <div className="header-inner">
          <a href="#top" className="brand" aria-label={t(locale, "MORPH3D 首頁")}>
            <span className="brand-mark"><img src="/images/morph3d-logo.jpg" alt="" /></span>
            <span className="brand-word"><strong>MORPH3D</strong><small>{t(locale, "Digital to Reality")}</small></span>
          </a>
          <button className="mobile-menu-toggle" onClick={() => setMenuOpen((open) => !open)} aria-label={t(locale, "開啟導覽選單")}>{menuOpen ? <X size={22} /> : <Menu size={22} />}</button>
          <nav className={`primary-nav ${menuOpen ? "is-open" : ""}`}>
            <a className="active" href="#top" onClick={() => setMenuOpen(false)}>{t(locale, "首頁")}</a>
            <a href="#quote-workbench" onClick={() => setMenuOpen(false)}>{t(locale, "3D 列印")}<ChevronDown size={12} /></a>
            <a href="#categories" onClick={() => setMenuOpen(false)}>{t(locale, "材質與工藝")}<ChevronDown size={12} /></a>
            <a href="#how-it-works" onClick={() => setMenuOpen(false)}>{t(locale, "如何運作")}<ChevronDown size={12} /></a>
            <a href="#testimonials" onClick={() => setMenuOpen(false)}>{t(locale, "成功案例")}</a>
            <a href="#footer" onClick={() => setMenuOpen(false)}>{t(locale, "支援中心")}<ChevronDown size={12} /></a>
          </nav>
          <div className="header-actions">
            <button className="icon-action search-action" aria-label={t(locale, "搜尋應用類別")} onClick={() => document.getElementById("categories")?.scrollIntoView({ behavior: "smooth" })}><Search size={20} /></button>
            <label className="locale-switch"><Globe2 size={15} /><span className="sr-only">{t(locale, "選擇語言")}</span><select aria-label={t(locale, "選擇語言")} value={locale} onChange={(event) => setLocale(event.target.value as Locale)}>{localeOptions.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}</select></label>
            <button className="login-action" onClick={() => showMessage(t(locale, "會員功能即將推出；目前可直接體驗模型估價與購物車。"))}><UserCircle2 size={18} /><span>{t(locale, "會員登入")}</span></button>
            <button className="cart-action" onClick={() => setCartOpen(true)}><ShoppingCart size={16} /><span>{t(locale, "購物車")}</span><b>{cartQuantity}</b></button>
          </div>
        </div>
      </header>

      <main>
        <section className="hero-section">
          <div className="hero-photo"><img src="/images/hero-dragon.jpg" alt={t(locale, "參考視覺稿中的白色龍形 3D 列印展示")} /></div>
          <div className="hero-glow" />
          <div className="hero-content page-width">
            <div className="hero-copy">
              <div className="eyebrow"><span /> {t(locale, "DIGITAL TO REALITY")}</div>
              <h1>{t(locale, "From Digital 3D Model")}<br /><em>{t(locale, "to Physical Product")}</em></h1>
              <p className="hero-chinese">{t(locale, "上傳您的 3D 模型，立即報價，")}<br className="desktop-break" />{t(locale, "輕鬆實現創意！")}</p>
              <div className="hero-points"><span><Check size={13} />{t(locale, "即時報價")}</span><span><Check size={13} />{t(locale, "高品質列印")}</span><span><Check size={13} />{t(locale, "快速交付")}</span></div>
              <button className="button button-amber hero-cta" onClick={goToUpload}>{t(locale, "立即上傳 3D 模型")}<ArrowRight size={18} /></button>
            </div>
          </div>
          <div className="hero-orbit orbit-one" /><div className="hero-orbit orbit-two" />
        </section>

        <section className="quote-section page-width" id="quote-workbench">
          <div className="quote-workbench">
            <div className="upload-column">
              <div className="workbench-title"><span className="section-icon cloud-icon"><CloudUpload size={28} /></span><div><h2>{t(locale, "上傳 3D 模型 · 獲得即時報價")}</h2><p>{t(locale, "支援 STL、OBJ、GLB、3MF、FBX 格式")}</p></div></div>
              <input ref={fileInputRef} id="model-upload" className="visually-hidden-file" type="file" accept=".stl,.obj,.glb,.3mf,.fbx" onChange={onFileInput} />
              <div className={`drop-zone ${dragging ? "dragging" : ""} ${uploadState === "error" ? "has-error" : ""}`} role="button" tabIndex={0}
                onClick={() => fileInputRef.current?.click()}
                onKeyDown={(event) => { if (event.key === "Enter" || event.key === " ") fileInputRef.current?.click(); }}
                onDragOver={(event) => { event.preventDefault(); setDragging(true); }}
                onDragLeave={() => setDragging(false)} onDrop={onDrop}>
                <div className={`drop-cloud ${uploadState === "loading" ? "is-loading" : ""}`}>{uploadState === "loading" ? <Rotate3D size={39} /> : uploadState === "success" ? <FileCheck2 size={40} /> : <CloudUpload size={42} />}</div>
                <strong>{uploadState === "loading" ? t(locale, "正在載入與檢核模型…") : uploadState === "success" ? modelName : t(locale, "拖放檔案到這裡，或點擊上傳")}</strong>
                <span>{uploadState === "loading" ? t(locale, "正在解析網格幾何與尺寸") : uploadState === "success" ? fileInfo : t(locale, "支援 STL / OBJ / GLB / 3MF / FBX · 最大 100 MB")}</span>
                {uploadState === "success" && <button type="button" className="text-button" onClick={(event) => { event.stopPropagation(); resetSample(); }}>{t(locale, "重設示範模型")}</button>}
              </div>
              {uploadState === "error" && <p className="upload-error" role="alert"><CircleHelp size={14} /> {t(locale, uploadError)}</p>}
              {uploadState === "success" && <div className="validation-mini"><BadgeCheck size={15} /><span>Mesh Validation {report.printable ? t(locale, "已完成") : t(locale, "待修復")}</span><b className={!report.printable || report.warnings.length ? "warning-label" : "ok-label"}>{!report.printable ? t(locale, "不可列印") : report.warnings.length ? t(locale, "{count} 項提醒", { count: report.warnings.length }) : t(locale, "初步通過")}</b></div>}
              <button className="demo-model-link" type="button" onClick={resetSample}><Sparkles size={14} />{t(locale, "先試試示範模型")}<ArrowRight size={13} /></button>
            </div>

            <div className="config-column">
              <div className="config-heading"><span className="mini-signal" />{t(locale, "列印設定規格")}</div>
              <label className="config-row"><span className="config-label"><Printer size={17} />{t(locale, "列印技術")}</span><select value={technology} onChange={(event) => setTechnology(event.target.value)}>{technologies.map((option) => <option value={option.id} key={option.id}>{t(locale, option.label)}</option>)}</select></label>
              <label className="config-row"><span className="config-label"><Palette size={17} />{t(locale, "材料")}</span><select value={material} onChange={(event) => setMaterial(event.target.value)}>{materials.map((option) => <option value={option.id} key={option.id}>{t(locale, option.label)}</option>)}</select></label>
              <label className="config-row"><span className="config-label"><WandSparkles size={17} />{t(locale, "後處理")}</span><select value={finishing} onChange={(event) => setFinishing(event.target.value)}>{finishingOptions.map((option) => <option value={option.id} key={option.id}>{t(locale, option.label)}</option>)}</select></label>
              <div className="size-quantity-row">
                <label className="compact-setting">{t(locale, "尺寸")}<span><select value={size} onChange={(event) => setSize(Number(event.target.value))}>{sizeChoices.map((n) => <option key={n} value={n}>{n}%</option>)}</select></span></label>
                <label className="compact-setting">{t(locale, "數量")}<span className="quantity-control"><button type="button" aria-label={t(locale, "減少數量")} onClick={() => setQuantity((n) => Math.max(1, n - 1))}><Minus size={12} /></button><b>{quantity}</b><button type="button" aria-label={t(locale, "增加數量")} onClick={() => setQuantity((n) => Math.min(99, n + 1))}><Plus size={12} /></button></span></label>
              </div>
              <div className="price-line"><span>{t(locale, "即時預估單價")} · USD</span><strong>{money(unitPrice)}</strong></div>
              <button className="button button-primary add-cart-button" onClick={addToCart} disabled={!cartReady || !report.printable}>{t(locale, "加入購物車")}<ArrowRight size={18} /></button>
              <p className="estimate-footnote">{t(locale, "依網格尺寸與所選規格估算 · 最終價格以人工確認為準")}</p>
            </div>

          <div className="viewer-column"><Suspense fallback={<div className="viewer-card viewer-loading"><img src="/images/preview-bust.jpg" alt={t(locale, "視覺稿中的藍色 3D 雕像預覽")} /><span>{t(locale, "正在載入 Three.js 互動預覽…")}</span></div>}><ModelViewer model={model} modelName={modelName} onPickModel={() => fileInputRef.current?.click()} locale={locale} /></Suspense></div>
          </div>
          <div className="mesh-summary">
            <div className="mesh-summary-head"><span className="summary-check"><ShieldCheck size={17} /></span><div><strong>Mesh Validation</strong><small>{isSample ? t(locale, "示範模型已通過基本檢查 · 非製造保證") : t(locale, "本機幾何初檢 · 下單前請用切片軟體確認")}</small></div><span className={`validation-pill ${report.warnings.length || !report.printable ? "has-warning" : ""}`}>{!report.printable ? t(locale, "不可列印") : report.warnings.length ? t(locale, "需要留意") : t(locale, "初步檢核通過")}</span></div>
            <div className="mesh-stats"><div><span>{t(locale, "模型尺寸")}</span><b>{formatSize(report.dimensions.x)} × {formatSize(report.dimensions.y)} × {formatSize(report.dimensions.z)}<small> mm</small></b></div><div><span>{t(locale, "三角面")}</span><b>{report.triangles.toLocaleString()}<small> {t(locale, "faces")}</small></b></div><div><span>{t(locale, "網格物件")}</span><b>{report.meshCount}<small> {t(locale, "meshes")}</small></b></div><div><span>{t(locale, "估算包圍體積")}</span><b>{report.volumeCm3.toFixed(1)}<small>{t(locale, "cm³*")}</small></b></div></div>
            {report.warnings.length > 0 && <div className="mesh-warnings" role="status">{report.warnings.slice(0, 2).map((warning) => <span key={warning}>⚠ {t(locale, warning)}</span>)}</div>}
          </div>
        </section>

        <section className="feature-ribbon"><div className="page-width feature-ribbon-inner">{featureItems.map(({ icon: Icon, title, detail }) => <div className="feature-item" key={title}><span className="feature-icon"><Icon size={29} strokeWidth={1.6} /></span><div><strong>{t(locale, title)}</strong><small>{t(locale, detail)}</small></div></div>)}</div></section>

        <section id="how-it-works" className="steps-section page-width">
          <div className="section-title"><span /><h2>{t(locale, "簡單 5 步驟 · 規劃您的 3D 列印委託")}</h2><span /></div>
          <div className="steps-row">{processSteps.map(({ icon: Icon, label, detail }, index) => <div className="step-wrap" key={label}><div className="step-item"><span className="step-number">{index + 1}</span><span className="step-icon"><Icon size={29} strokeWidth={1.7} /></span><strong>{t(locale, label)}</strong><small>{t(locale, detail)}</small></div>{index < processSteps.length - 1 && <ArrowRight className="step-arrow" size={22} />}</div>)}</div>
        </section>

        <section id="categories" className="categories-section page-width">
          <div className="section-title"><span /><h2>{t(locale, "廣泛應用 · 滿足多元需求")}</h2><span /></div>
          <div className="category-row">{categories.map((category) => <a href="#quote-workbench" className="category-card" key={category.title}><img src={category.image} alt={t(locale, category.title)} loading="lazy" /><span className="category-overlay"><strong>{t(locale, category.title)}</strong><small>{t(locale, category.detail)}</small></span></a>)}</div>
        </section>

        <section className="trust-section page-width">
          <div className="trust-card"><div className="trust-glow" /><div className="trust-copy"><span className="trust-kicker">{t(locale, "報價介面示範")}</span><h2>{t(locale, "為什麼選擇 MORPH3D？")}</h2><ul><li><Check size={15} />{t(locale, "精準報價 · 透明價格")}</li><li><Check size={15} />{t(locale, "規格估算 · 品質須確認")}</li><li><Check size={15} />{t(locale, "線上估價 · 需求評估")}</li><li><Check size={15} />{t(locale, "人工確認 · 交付另議")}</li></ul><a href="#quote-workbench" className="outline-button">{t(locale, "了解更多")}<ArrowRight size={15} /></a></div><div className="trust-cube"><span className="cube-outline"><span /><span /><span /></span><div className="trust-ring" /></div></div>
          <article className="testimonial-card" id="testimonials"><div className="testimonial-title"><h2>{t(locale, "客戶見證（示意）")}</h2><span /></div><div className="testimonial-content"><img src="/images/testimonial-avatar.jpg" alt={t(locale, "客戶頭像")} loading="lazy" /><p>“{t(locale, testimonials[testimonial].quote)}”</p></div><div className="testimonial-byline"><strong>{t(locale, testimonials[testimonial].name)}</strong><span>|</span><small>{t(locale, testimonials[testimonial].role)}</small></div><div className="testimonial-controls"><div className="dots">{testimonials.map((_, index) => <button key={index} aria-label={t(locale, "查看第 {index} 則客戶見證", { index: index + 1 })} className={testimonial === index ? "selected" : ""} onClick={() => setTestimonial(index)} />)}</div><div className="testimonial-arrows"><button aria-label={t(locale, "查看上一則")} onClick={() => setTestimonial((testimonial + testimonials.length - 1) % testimonials.length)}><ChevronLeft size={16} /></button><button aria-label={t(locale, "查看下一則")} onClick={() => setTestimonial((testimonial + 1) % testimonials.length)}><ChevronRight size={16} /></button></div></div></article>
          <aside className="newsletter-card"><img className="gift-image" src="/images/gift-box.jpg" alt={t(locale, "藍色創意禮盒")} loading="lazy" /><span className="newsletter-kicker">MAKER COMMUNITY</span><h2>{t(locale, "加入我們的")}<br />{t(locale, "創意社群")}</h2><p>{t(locale, "掌握最新技術與優惠消息")}</p><div className="social-row"><a href="#footer" aria-label="YouTube">{t(locale, "▶")}</a><a href="#footer" aria-label="Facebook">f</a><a href="#footer" aria-label="Instagram">{t(locale, "◎")}</a><a href="#footer" aria-label="Line">L</a></div><form className="newsletter-form" onSubmit={(event) => { event.preventDefault(); showMessage(t(locale, "電子報表單示範：目前尚未儲存或寄送資料。")); }}><input aria-label={t(locale, "電子郵件")} type="email" placeholder={t(locale, "輸入電子郵件")} required /><button type="submit" aria-label={t(locale, "訂閱電子報")}><ArrowRight size={17} /></button></form></aside>
        </section>
      </main>

      <footer id="footer" className="site-footer"><div className="footer-top page-width"><a href="#top" className="brand footer-brand"><span className="brand-mark"><img src="/images/morph3d-logo.jpg" alt="" /></span><span className="brand-word"><strong>MORPH3D</strong><small>{t(locale, "Digital to Reality")}</small></span></a><nav className="footer-links"><a href="#top">{t(locale, "關於我們")}</a><a href="#how-it-works">{t(locale, "常見問題")}</a><a href="#footer">{t(locale, "運送政策")}</a><a href="#footer">{t(locale, "服務條款")}</a><a href="#footer">{t(locale, "聯絡我們")}</a></nav><div className="payment-logos footer-demo-note"><strong>{t(locale, "DEMO")}</strong><small>{t(locale, "未串接 Shopify／付款")}</small><Globe2 size={16} /><small>{t(locale, "物流條件另行確認")}</small></div></div><div className="footer-bottom page-width"><span>Upload. Customize. Print. Deliver.</span><span>{t(locale, "© 2026 MORPH3D. All Rights Reserved.")}</span></div><button className="back-to-top" aria-label={t(locale, "回到頁首")} onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}><ArrowDown size={17} /></button></footer>

      {toast && <div className="toast-message" role="status"><BadgeCheck size={18} /> {toast}<button onClick={() => setToast("")} aria-label={t(locale, "關閉")}><X size={14} /></button></div>}
      {cartOpen && <div className="overlay" onMouseDown={(event) => { if (event.target === event.currentTarget) setCartOpen(false); }}><aside className="cart-drawer" aria-label={t(locale, "購物車")}><div className="drawer-header"><div><span className="drawer-kicker">{t(locale, "YOUR SELECTION")}</span><h2>{t(locale, "購物車")}<small>({cartQuantity})</small></h2></div><button className="close-button" onClick={() => setCartOpen(false)} aria-label={t(locale, "關閉購物車")}><X /></button></div>
        <div className="cart-list">{cartItems.length === 0 ? <div className="empty-cart"><span><ShoppingCart size={32} /></span><strong>{t(locale, "購物車還是空的")}</strong><p>{t(locale, "上傳模型並選擇列印規格，")}<br />{t(locale, "就能將客製作品加入購物車。")}</p><button className="button button-primary" onClick={() => { setCartOpen(false); goToUpload(); }}>{t(locale, "開始估價")}<ArrowRight size={16} /></button></div> : cartItems.map((item) => <article className="cart-line" key={item.id}><div className="cart-model-icon"><Box size={20} /></div><div className="cart-line-info"><strong>{item.name}</strong><small>{t(locale, item.technology)} · {t(locale, item.material)}</small><small>{t(locale, item.finishing)} · {item.size}% {t(locale, "尺寸")}</small><small>{item.dimensions}</small><div className="cart-qty"><button onClick={() => changeCartQuantity(item.id, -1)} aria-label={t(locale, "減少項目數量")}><Minus size={12} /></button><b>{item.quantity}</b><button onClick={() => changeCartQuantity(item.id, 1)} aria-label={t(locale, "增加項目數量")}><Plus size={12} /></button><button className="remove-line" onClick={() => removeCartItem(item.id)} aria-label={t(locale, "移除項目")}><Trash2 size={14} /></button></div></div><strong className="cart-line-price">{money(item.price * item.quantity)}</strong></article>)}</div>
        {cartItems.length > 0 && <div className="cart-summary"><div><span>{t(locale, "商品小計")}</span><b>{money(cartSubtotal)}</b></div><div><span>{t(locale, "預估運費")}</span><b>{shipping ? money(shipping) : t(locale, "免運")}</b></div><div><span>{t(locale, "預估稅額 (5%)")}</span><b>{money(taxEstimate)}</b></div><p className="free-shipping-note"><Gift size={14} /> {cartSubtotal >= 100 ? t(locale, "已達免運門檻") : t(locale, "滿 USD 100 即享免運 · 還差 {amount}", { amount: money(Math.max(0, 100 - cartSubtotal)) })}</p><div className="cart-total"><span>{t(locale, "預估總額")}</span><strong>{money(cartTotal)}</strong></div><button className="button button-primary checkout-button" onClick={() => { setCartOpen(false); setCheckoutOpen(true); setOrderPlaced(false); }}>{t(locale, "前往結帳")}<ArrowRight size={18} /></button><p className="cart-disclaimer">{t(locale, "此為報價試用流程；未串接正式商店或付款服務。")}</p></div>}
      </aside></div>}

      {checkoutOpen && <div className="overlay modal-overlay" onMouseDown={(event) => { if (event.target === event.currentTarget) setCheckoutOpen(false); }}><section className="checkout-modal" aria-label={t(locale, "結帳資訊")}>{orderPlaced ? <div className="checkout-success"><span className="success-mark"><Check size={30} /></span><span className="drawer-kicker">DEMO CHECKOUT</span><h2>{t(locale, "報價流程完成")}</h2><p>感謝 {checkoutDetails.name}！已完成本機示範流程。</p><div className="demo-notice"><ShieldCheck size={17} /><span>{t(locale, "尚未建立正式訂單、連接 Shopify 或進行任何付款。")}</span></div><button className="button button-primary" onClick={() => { setCheckoutOpen(false); setOrderPlaced(false); }}>{t(locale, "回到 MORPH3D")}</button></div> : <><div className="drawer-header"><div><span className="drawer-kicker">{t(locale, "CHECKOUT · DEMO")}</span><h2>{t(locale, "確認聯絡資訊")}</h2></div><button className="close-button" onClick={() => setCheckoutOpen(false)} aria-label={t(locale, "關閉結帳")}><X /></button></div><p className="checkout-intro">{t(locale, "填寫聯絡資訊以預覽訂單流程。這是互動示範，不會真的扣款或送出訂單。")}</p><form onSubmit={submitCheckout} className="checkout-form"><label>{t(locale, "姓名")}<input required autoComplete="name" value={checkoutDetails.name} onChange={(event) => setCheckoutDetails({ ...checkoutDetails, name: event.target.value })} placeholder={t(locale, "您的姓名")} /></label><label>{t(locale, "電子郵件")}<input required type="email" autoComplete="email" value={checkoutDetails.email} onChange={(event) => setCheckoutDetails({ ...checkoutDetails, email: event.target.value })} placeholder="you@example.com" /></label><label>{t(locale, "電話")}<input required type="tel" autoComplete="tel" value={checkoutDetails.phone} onChange={(event) => setCheckoutDetails({ ...checkoutDetails, phone: event.target.value })} placeholder="000 000 0000" /></label><label>{t(locale, "收件地址")}<input required autoComplete="street-address" value={checkoutDetails.address} onChange={(event) => setCheckoutDetails({ ...checkoutDetails, address: event.target.value })} placeholder={t(locale, "縣市／區域／地址")} /></label><div className="checkout-total"><span>{t(locale, "預估總額（含稅與運費）")}</span><strong>{money(cartTotal)}</strong></div><button className="button button-primary checkout-button" type="submit">{t(locale, "確認示範結帳")}<ArrowRight size={17} /></button><p className="checkout-legal">{t(locale, "測試流程 · 不會扣款 · 不會建立正式訂單")}</p></form></>}</section></div>}
    </div>
  );
}
