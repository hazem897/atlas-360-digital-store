"use client";

import Image from "next/image";
import Link from "next/link";
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  Award,
  Banknote,
  Bell,
  Camera,
  Check,
  CheckCheck,
  ChevronDown,
  Clock,
  CreditCard,
  Eye,
  EyeOff,
  Gift,
  Heart,
  History,
  Instagram,
  Lock,
  LogOut,
  Mail,
  Menu,
  Minus,
  PackageCheck,
  Pencil,
  Plus,
  RotateCcw,
  Search,
  ShieldCheck,
  ShoppingBag,
  SlidersHorizontal,
  Smartphone,
  Sparkles,
  Star,
  Tag,
  User,
  Wallet,
  X,
  XCircle,
} from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import type { FormEvent } from "react";
import type { Product, SportFamily } from "@/lib/catalog";
import {
  HERO_SLIDE_INTERVAL_MS,
  OUTDOOR_SLIDE_INTERVAL_MS,
  heroActionSlides,
  outdoorAdventureSlides,
} from "@/lib/slides";

type CatalogResponse = {
  products: Product[];
  families: SportFamily[];
  currency: string;
};

type UserAccount = {
  name: string;
  email: string;
  avatar?: string;
  phone?: string;
  address?: string;
  postalCode?: string;
  city?: string;
};

type PaymentMethodId = "paypal" | "card" | "apple_pay" | "google_pay" | "cash_on_delivery";

type CheckoutStep = "cart" | "auth" | "validate" | "payment" | "confirmed";

type OrderItemSummary = {
  id: string;
  name: string;
  image?: string;
  price: number;
  quantity: number;
};

type ConfirmedOrder = {
  id: string;
  customerName: string;
  customerEmail: string;
  phone?: string;
  address: string;
  postalCode?: string;
  city: string;
  deliveryMethod?: "standard" | "express";
  maxDeliveryHours?: number;
  paymentMethod: PaymentMethodId;
  deliveryStatus?: "in_transit" | "delivered" | "not_delivered" | "cancelled";
  status?: string;
  total: number;
  itemsCount: number;
  items?: OrderItemSummary[];
  createdAt: string;
  emailConfirmation?: {
    sent: boolean;
    mode?: "smtp" | "resend" | "ethereal" | "not_configured" | "error";
    previewUrl?: string;
    error?: string;
    to: string;
    subject: string;
    body: string;
  };
};

type StoredAccount = {
  name: string;
  email: string;
  password: string;
  avatar?: string;
  phone?: string;
  address?: string;
  postalCode?: string;
  city?: string;
};

type ReminderStage = "72h" | "48h" | "24h" | "delivered" | "not_delivered";

type UserNotification = {
  id: string;
  userEmail: string;
  orderId?: string;
  stage: ReminderStage | "loyalty";
  title: string;
  message: string;
  phone?: string;
  address?: string;
  city?: string;
  createdAt: string;
  read: boolean;
};

const PAYMENT_METHODS: {
  id: PaymentMethodId;
  label: string;
  description: string;
  badge?: string;
}[] = [
    {
      id: "paypal",
      label: "PayPal",
      description: "Paiement rapide et protégé via votre compte PayPal",
      badge: "Populaire",
    },
    {
      id: "card",
      label: "Carte bancaire",
      description: "Visa, Mastercard, CB — Paiement sécurisé 3D Secure",
    },
    {
      id: "apple_pay",
      label: "Apple Pay",
      description: "Validation instantanée depuis votre appareil Apple",
    },
    {
      id: "google_pay",
      label: "Google Pay",
      description: "Réglez en un clic avec votre portefeuille Google",
    },
    {
      id: "cash_on_delivery",
      label: "Paiement à la livraison",
      description: "Réglez en espèces ou par TPE mobile à la réception",
    },
  ];

const audiences = ["Tous les publics", "Homme", "Femme", "Homme et femme", "Enfant", "Unisexe"];
const emptyProducts: Product[] = [];
const emptyFamilies: SportFamily[] = [];

function getPaymentMethodLabel(id: PaymentMethodId) {
  return PAYMENT_METHODS.find((method) => method.id === id)?.label ?? id;
}

function getLoyaltyCardNumber(email: string) {
  let hash = 0;
  for (let i = 0; i < email.length; i += 1) {
    hash = (hash * 31 + email.charCodeAt(i)) % 900000;
  }
  const suffix = String(100000 + Math.abs(hash)).slice(-6);
  return `ATL-VIP-${suffix.slice(0, 3)}-${suffix.slice(3)}`;
}

function getLoyaltyInfo(email: string, orders: ConfirmedOrder[]) {
  const validOrders = orders.filter((order) => order.deliveryStatus !== "cancelled");
  const spent = validOrders.reduce((sum, order) => sum + order.total, 0);
  const points = 100 + Math.round(spent * 10);
  const chequesUnlocked = Math.floor(points / 10000);
  const pointsToCheque = Math.max(0, 10000 - points);
  const chequeProgress = Math.min(100, Math.round((points / 10000) * 100));

  if (points >= 2500) {
    return {
      cardNumber: getLoyaltyCardNumber(email),
      tier: "Or" as const,
      points,
      discountRate: 0.1,
      nextTier: null,
      pointsToNext: 0,
      progress: 100,
      chequesUnlocked,
      pointsToCheque,
      chequeProgress,
      benefit: "-10% sur chaque commande + Livraison Express offerte",
    };
  }
  if (points >= 1000) {
    return {
      cardNumber: getLoyaltyCardNumber(email),
      tier: "Argent" as const,
      points,
      discountRate: 0.05,
      nextTier: "Or" as const,
      pointsToNext: 2500 - points,
      progress: Math.min(100, Math.round(((points - 1000) / 1500) * 100)),
      chequesUnlocked,
      pointsToCheque,
      chequeProgress,
      benefit: "-5% de remise fidélité immédiate sur votre panier",
    };
  }
  return {
    cardNumber: getLoyaltyCardNumber(email),
    tier: "Bronze" as const,
    points,
    discountRate: 0,
    nextTier: "Argent" as const,
    pointsToNext: 1000 - points,
    progress: Math.min(100, Math.round((points / 1000) * 100)),
    chequesUnlocked,
    pointsToCheque,
    chequeProgress,
    benefit: "1 € dépensé = 10 pts · Chèque 100 € à 10 000 pts",
  };
}

function normalizeSearchText(value: string) {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLocaleLowerCase("fr");
}

function formatPrice(price: number) {
  return new Intl.NumberFormat("fr-FR", {
    style: "currency",
    currency: "EUR",
    maximumFractionDigits: 2,
  }).format(price);
}

export default function Home() {
  const [catalog, setCatalog] = useState<CatalogResponse | null>(null);
  const [loadError, setLoadError] = useState("");
  const [search, setSearch] = useState("");
  const [familyFilter, setFamilyFilter] = useState("Tous");
  const [audienceFilter, setAudienceFilter] = useState("Tous les publics");
  const [brandFilter, setBrandFilter] = useState("Toutes les marques");
  const [categoryFilter, setCategoryFilter] = useState("Toutes les catégories");
  const [priceFilter, setPriceFilter] = useState("Tous les prix");
  const [stockOnly, setStockOnly] = useState(false);
  const [showFavorites, setShowFavorites] = useState(false);
  const [promotionsOnly, setPromotionsOnly] = useState(false);
  const [nouveautesOnly, setNouveautesOnly] = useState(false);
  const [sortOrder, setSortOrder] = useState("featured");
  const [visibleCount, setVisibleCount] = useState(24);
  const [cart, setCart] = useState<Record<string, number>>({});
  const [favorites, setFavorites] = useState<string[]>([]);
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const sentAutoStagesRef = useRef<Set<string>>(new Set());
  const [storageReady, setStorageReady] = useState(false);
  const [cartOpen, setCartOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [checkoutStep, setCheckoutStep] = useState<CheckoutStep>("cart");
  const [confirmedOrder, setConfirmedOrder] = useState<ConfirmedOrder | null>(null);
  const [currentUser, setCurrentUser] = useState<UserAccount | null>(null);
  const [accountModalOpen, setAccountModalOpen] = useState(false);
  const [editingProfile, setEditingProfile] = useState(false);
  const [profileName, setProfileName] = useState("");
  const [profileEmail, setProfileEmail] = useState("");
  const [profilePhone, setProfilePhone] = useState("");
  const [profileAddress, setProfileAddress] = useState("");
  const [profilePostalCode, setProfilePostalCode] = useState("");
  const [profileCity, setProfileCity] = useState("");
  const [profileAvatar, setProfileAvatar] = useState("");
  const [profileSaveMessage, setProfileSaveMessage] = useState("");
  const [chequeRecipientEmail, setChequeRecipientEmail] = useState("");
  const [chequeSending, setChequeSending] = useState(false);
  const [chequeFeedback, setChequeFeedback] = useState<{ type: "success" | "error"; text: string } | null>(null);
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [notifications, setNotifications] = useState<UserNotification[]>([]);
  const [notificationSending, setNotificationSending] = useState(false);
  const [notificationFeedback, setNotificationFeedback] = useState<{
    type: "success" | "error";
    text: string;
    smsText?: string;
  } | null>(null);
  const [authMode, setAuthMode] = useState<"login" | "register">("login");
  const [authName, setAuthName] = useState("");
  const [authEmail, setAuthEmail] = useState("");
  const [authPassword, setAuthPassword] = useState("");
  const [showAuthPassword, setShowAuthPassword] = useState(false);
  const [authError, setAuthError] = useState("");
  const [orderHistory, setOrderHistory] = useState<ConfirmedOrder[]>([]);
  const [shippingAddress, setShippingAddress] = useState("");
  const [shippingPostalCode, setShippingPostalCode] = useState("");
  const [shippingCity, setShippingCity] = useState("");
  const [shippingPhone, setShippingPhone] = useState("");
  const [deliveryMethod, setDeliveryMethod] = useState<"standard" | "express">("standard");
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethodId>("paypal");
  const [paypalEmail, setPaypalEmail] = useState("");
  const [cardHolder, setCardHolder] = useState("");
  const [cardNumber, setCardNumber] = useState("");
  const [cardExpiry, setCardExpiry] = useState("");
  const [cardCvv, setCardCvv] = useState("");
  const [walletAccount, setWalletAccount] = useState("");
  const [codConfirmed, setCodConfirmed] = useState(true);
  const [showEmailPreview, setShowEmailPreview] = useState(false);
  const [checkoutError, setCheckoutError] = useState("");
  const [checkoutSubmitting, setCheckoutSubmitting] = useState(false);
  const [searchSuggestionsOpen, setSearchSuggestionsOpen] = useState(false);
  const [activeSuggestionIndex, setActiveSuggestionIndex] = useState(-1);
  const [newsletterEmail, setNewsletterEmail] = useState("");
  const [newsletterStatus, setNewsletterStatus] = useState<{ type: "success" | "error"; text: string } | null>(null);
  const [newsletterSubmitting, setNewsletterSubmitting] = useState(false);
  const [activeHeroIndex, setActiveHeroIndex] = useState(0);
  const [heroPaused] = useState(false);
  const [activeOutdoorIndex, setActiveOutdoorIndex] = useState(0);
  const [outdoorPaused] = useState(false);
  const searchInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    let active = true;
    fetch("/api/products")
      .then(async (response) => {
        if (!response.ok) {
          throw new Error("Le catalogue est momentanément indisponible.");
        }
        return (await response.json()) as CatalogResponse;
      })
      .then((data) => {
        if (active) setCatalog(data);
      })
      .catch(() => {
        if (active) setLoadError("Impossible de charger le catalogue. Réessayez dans un instant.");
      });

    try {
      const savedCart = localStorage.getItem("atlas-cart");
      const savedFavorites = localStorage.getItem("atlas-favorites");
      const savedUser = localStorage.getItem("atlas-user");
      const savedOrders = localStorage.getItem("atlas-orders");
      const savedNotifications = localStorage.getItem("atlas-notifications");
      const savedAutoStages = localStorage.getItem("atlas-auto-sent-stages");
      if (savedCart) setCart(JSON.parse(savedCart) as Record<string, number>);
      if (savedFavorites) setFavorites(JSON.parse(savedFavorites) as string[]);
      if (savedOrders) setOrderHistory(JSON.parse(savedOrders) as ConfirmedOrder[]);
      if (savedNotifications) setNotifications(JSON.parse(savedNotifications) as UserNotification[]);
      if (savedAutoStages) {
        sentAutoStagesRef.current = new Set(JSON.parse(savedAutoStages) as string[]);
      }
      if (savedUser) {
        const parsedUser = JSON.parse(savedUser) as UserAccount;
        if (parsedUser?.email) {
          setCurrentUser(parsedUser);
          setPaypalEmail(parsedUser.email);
        }
      }
    } catch {
      setLoadError("Les données locales de votre boutique n'ont pas pu être lues.");
    } finally {
      setStorageReady(true);
    }

    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    function focusSearch(event: KeyboardEvent) {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        document.querySelector(".site-header")?.scrollIntoView({
          behavior: "smooth",
          block: "start",
        });
        searchInputRef.current?.focus({ preventScroll: true });
        setSearchSuggestionsOpen(true);
        setActiveSuggestionIndex(-1);
      }
    }

    window.addEventListener("keydown", focusSearch);
    return () => window.removeEventListener("keydown", focusSearch);
  }, []);

  useEffect(() => {
    if (storageReady) localStorage.setItem("atlas-cart", JSON.stringify(cart));
  }, [cart, storageReady]);

  useEffect(() => {
    if (storageReady) localStorage.setItem("atlas-favorites", JSON.stringify(favorites));
  }, [favorites, storageReady]);

  const products = catalog?.products ?? emptyProducts;
  const families = catalog?.families ?? emptyFamilies;
  const heroSlides = heroActionSlides;
  const outdoorSlides = outdoorAdventureSlides;
  const brands = useMemo(
    () => [...new Set(products.map((product) => product.brand))].sort((a, b) => a.localeCompare(b, "fr")),
    [products],
  );
  const availableBrands = useMemo(() => {
    const scope = familyFilter === "Tous" ? products : products.filter((p) => p.familyId === familyFilter);
    return [...new Set(scope.map((product) => product.brand))].sort((a, b) => a.localeCompare(b, "fr"));
  }, [familyFilter, products]);
  const availableCategories = useMemo(() => {
    const scope = products.filter(
      (p) =>
        (familyFilter === "Tous" || p.familyId === familyFilter) &&
        (brandFilter === "Toutes les marques" || p.brand === brandFilter),
    );
    return [...new Set(scope.map((product) => product.category))].sort((a, b) => a.localeCompare(b, "fr"));
  }, [brandFilter, familyFilter, products]);

  useEffect(() => {
    setVisibleCount(24);
  }, [
    audienceFilter,
    brandFilter,
    categoryFilter,
    familyFilter,
    nouveautesOnly,
    priceFilter,
    promotionsOnly,
    search,
    showFavorites,
    stockOnly,
  ]);
  const filteredProducts = useMemo(() => {
    const query = normalizeSearchText(search.trim());
    const results = products.filter((product) => {
      const family = families.find((entry) => entry.id === product.familyId);
      const searchableText = [
        product.name,
        product.brand,
        product.category,
        product.audience,
        product.description,
        product.badge,
        product.color,
        product.features.join(" "),
        family?.shortName,
        family?.name,
      ].filter(Boolean).join(" ");
      const matchesSearch = !query || normalizeSearchText(searchableText).includes(query);
      const matchesFamily = familyFilter === "Tous" || product.familyId === familyFilter;
      const matchesAudience =
        audienceFilter === "Tous les publics" ||
        (audienceFilter === "Homme et femme"
          ? product.audience === "Homme" || product.audience === "Femme"
          : product.audience === audienceFilter);
      const matchesBrand = brandFilter === "Toutes les marques" || product.brand === brandFilter;
      const matchesCategory =
        categoryFilter === "Toutes les catégories" || product.category === categoryFilter;
      const matchesPrice =
        priceFilter === "Tous les prix" ||
        (priceFilter === "Moins de 50 €" && product.price < 50) ||
        (priceFilter === "50–150 €" && product.price >= 50 && product.price <= 150) ||
        (priceFilter === "Plus de 150 €" && product.price > 150);
      const matchesStock = !stockOnly || product.stock > 0;
      const matchesFavorite = !showFavorites || favorites.includes(product.id);
      const matchesPromotion = !promotionsOnly || product.previousPrice !== undefined;
      const matchesNouveaute = !nouveautesOnly || product.badge === "NOUVEAU";
      return (
        matchesSearch &&
        matchesFamily &&
        matchesAudience &&
        matchesBrand &&
        matchesCategory &&
        matchesPrice &&
        matchesStock &&
        matchesFavorite &&
        matchesPromotion &&
        matchesNouveaute
      );
    });

    if (sortOrder === "price-asc") return results.sort((a, b) => a.price - b.price);
    if (sortOrder === "price-desc") return results.sort((a, b) => b.price - a.price);
    if (sortOrder === "rating") return results.sort((a, b) => b.rating - a.rating);
    return results;
  }, [
    audienceFilter,
    brandFilter,
    categoryFilter,
    favorites,
    families,
    familyFilter,
    nouveautesOnly,
    priceFilter,
    products,
    search,
    showFavorites,
    promotionsOnly,
    sortOrder,
    stockOnly,
  ]);
  const searchSuggestions = useMemo(() => {
    const terms = normalizeSearchText(search.trim()).split(/\s+/).filter(Boolean);
    if (!terms.length) return [];

    const matches = products
      .filter((product) => {
        const family = families.find((entry) => entry.id === product.familyId);
        const searchableTerms = normalizeSearchText([
          product.name,
          product.brand,
          product.category,
          product.audience,
          family?.shortName,
          family?.name,
        ].filter(Boolean).join(" ")).split(/[^a-z0-9]+/).filter(Boolean);
        return terms.every((term) => searchableTerms.some((word) => word.startsWith(term)));
      });

    return matches
      .sort((first, second) => {
        const firstStartsWithQuery = normalizeSearchText(first.name).startsWith(terms.join(" "));
        const secondStartsWithQuery = normalizeSearchText(second.name).startsWith(terms.join(" "));
        return Number(secondStartsWithQuery) - Number(firstStartsWithQuery);
      })
      .slice(0, 6);
  }, [families, products, search]);

  const userOrders = useMemo(() => {
    if (!currentUser) return [];
    const email = currentUser.email.toLowerCase();
    return orderHistory.filter((order) => order.customerEmail.toLowerCase() === email);
  }, [currentUser, orderHistory]);

  const loyaltyInfo = useMemo(() => {
    if (!currentUser) return null;
    return getLoyaltyInfo(currentUser.email, userOrders);
  }, [currentUser, userOrders]);

  const userNotifications = useMemo(() => {
    if (!currentUser) return [];
    const email = currentUser.email.toLowerCase();
    const stored = notifications.filter((item) => item.userEmail.toLowerCase() === email);
    const existingKeys = new Set(stored.map((item) => `${item.orderId ?? ""}-${item.stage}`));
    const derived: UserNotification[] = [];

    userOrders.forEach((order) => {
      const elapsedHours = (Date.now() - new Date(order.createdAt).getTime()) / (1000 * 60 * 60);
      if (!existingKeys.has(`${order.id}-72h`)) {
        derived.push({
          id: `auto-${order.id}-72h`,
          userEmail: email,
          orderId: order.id,
          stage: "72h",
          title: `Commande ${order.id} confirmée (délai max 72h)`,
          message: `Livraison prévue sous 72h maximum à ${order.address}, ${order.city}.`,
          phone: order.phone,
          address: order.address,
          city: order.city,
          createdAt: order.createdAt,
          read: false,
        });
      }
      if (elapsedHours >= 24 && !existingKeys.has(`${order.id}-48h`)) {
        derived.push({
          id: `auto-${order.id}-48h`,
          userEmail: email,
          orderId: order.id,
          stage: "48h",
          title: `Il reste seulement 48h — ${order.id}`,
          message: `Votre colis est en route ! Il reste 48h avant la livraison à ${order.city}.`,
          phone: order.phone,
          address: order.address,
          city: order.city,
          createdAt: order.createdAt,
          read: false,
        });
      }
      if (elapsedHours >= 48 && !existingKeys.has(`${order.id}-24h`)) {
        derived.push({
          id: `auto-${order.id}-24h`,
          userEmail: email,
          orderId: order.id,
          stage: "24h",
          title: `Urgent : il reste seulement 24h — ${order.id}`,
          message: `Livraison imminente dans moins de 24h. Gardez votre téléphone (${order.phone ?? "—"}) à portée.`,
          phone: order.phone,
          address: order.address,
          city: order.city,
          createdAt: order.createdAt,
          read: false,
        });
      }
    });

    return [...stored, ...derived].sort(
      (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
    );
  }, [currentUser, notifications, userOrders]);

  const unreadNotificationsCount = userNotifications.filter((item) => !item.read).length;

  const cartEntries = products.filter((product) => cart[product.id]);
  const cartCount = Object.values(cart).reduce((total, quantity) => total + quantity, 0);
  const cartTotal = cartEntries.reduce((total, product) => total + product.price * (cart[product.id] ?? 0), 0);
  const loyaltyDiscountRate = loyaltyInfo?.discountRate ?? 0;
  const loyaltyDiscountAmount = Number((cartTotal * loyaltyDiscountRate).toFixed(2));
  const discountedCartTotal = Math.max(0, cartTotal - loyaltyDiscountAmount);
  const shippingFee =
    cartEntries.length === 0
      ? 0
      : loyaltyInfo?.tier === "Or"
        ? 0
        : deliveryMethod === "express"
          ? 9.9
          : discountedCartTotal >= 80
            ? 0
            : 5.9;
  const orderTotal = discountedCartTotal + shippingFee;
  const earnedLoyaltyPoints = Math.round(orderTotal * 10);
  const newestProduct = products.find((product) => product.badge === "NOUVEAU");
  const saleProducts = products.filter((product) => product.previousPrice !== undefined);

  useEffect(() => {
    if (
      heroPaused ||
      heroSlides.length < 2 ||
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
    ) {
      return;
    }

    const interval = window.setInterval(() => {
      setActiveHeroIndex((index) => (index + 1) % heroSlides.length);
    }, HERO_SLIDE_INTERVAL_MS);
    return () => window.clearInterval(interval);
  }, [heroPaused, heroSlides.length]);

  useEffect(() => {
    if (
      outdoorPaused ||
      outdoorSlides.length < 2 ||
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
    ) {
      return;
    }

    const interval = window.setInterval(() => {
      setActiveOutdoorIndex((index) => (index + 1) % outdoorSlides.length);
    }, OUTDOOR_SLIDE_INTERVAL_MS);
    return () => window.clearInterval(interval);
  }, [outdoorPaused, outdoorSlides.length]);

  function addToCart(productId: string) {
    const product = products.find((entry) => entry.id === productId);
    if (!product || product.stock < 1) return;
    setConfirmedOrder(null);
    setCheckoutStep("cart");
    setCheckoutError("");
    setCart((current) => {
      const quantity = current[productId] ?? 0;
      return quantity >= product.stock
        ? current
        : { ...current, [productId]: quantity + 1 };
    });
    setCartOpen(true);
  }

  function submitSearch(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!search.trim()) {
      searchInputRef.current?.focus();
      return;
    }
    setSearchSuggestionsOpen(false);
    setActiveSuggestionIndex(-1);
    setMobileMenuOpen(false);
    document.getElementById("catalogue")?.scrollIntoView({ behavior: "smooth" });
  }

  function selectSearchSuggestion(product: Product) {
    setSearch(product.name);
    setSearchSuggestionsOpen(false);
    setActiveSuggestionIndex(-1);
    setMobileMenuOpen(false);
    document.getElementById("catalogue")?.scrollIntoView({ behavior: "smooth" });
  }

  function handleSearchKeyDown(event: React.KeyboardEvent<HTMLInputElement>) {
    if (event.key === "ArrowDown" && searchSuggestions.length) {
      event.preventDefault();
      setSearchSuggestionsOpen(true);
      setActiveSuggestionIndex((index) => (index + 1) % searchSuggestions.length);
    } else if (event.key === "ArrowUp" && searchSuggestions.length) {
      event.preventDefault();
      setSearchSuggestionsOpen(true);
      setActiveSuggestionIndex((index) =>
        index <= 0 ? searchSuggestions.length - 1 : index - 1,
      );
    } else if (event.key === "Enter" && activeSuggestionIndex >= 0) {
      event.preventDefault();
      const suggestion = searchSuggestions[activeSuggestionIndex];
      if (suggestion) selectSearchSuggestion(suggestion);
    } else if (event.key === "Escape") {
      setSearchSuggestionsOpen(false);
      setActiveSuggestionIndex(-1);
    }
  }

  function selectAudience(audience: string) {
    resetCatalogFilters(audience);
  }

  function showNewProducts() {
    resetCatalogFilters();
    setNouveautesOnly(true);
    setMobileMenuOpen(false);
    document.getElementById("catalogue")?.scrollIntoView({ behavior: "smooth" });
  }

  function showPromotions() {
    resetCatalogFilters();
    setPromotionsOnly(true);
    setMobileMenuOpen(false);
    document.getElementById("catalogue")?.scrollIntoView({ behavior: "smooth" });
  }

  function handleAuthSubmit(event: FormEvent<HTMLFormElement>, advanceToCheckout = false) {
    event.preventDefault();
    setAuthError("");
    const email = authEmail.trim().toLowerCase();
    const password = authPassword.trim();
    const fallbackName = email.split("@")[0]?.replace(/[._-]+/g, " ") || "Client ATLAS 360";

    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) {
      setAuthError("Veuillez saisir une adresse e-mail valide.");
      return;
    }
    if (password.length < 4) {
      setAuthError("Le mot de passe doit contenir au moins 4 caractères.");
      return;
    }

    let resolvedName = fallbackName;
    try {
      const accounts = JSON.parse(localStorage.getItem("atlas-accounts") ?? "{}") as Record<string, StoredAccount>;
      const existing = accounts[email];

      if (authMode === "register") {
        const chosenName = (authName.trim() || fallbackName).replace(/\b\w/g, (char) => char.toUpperCase());
        accounts[email] = { name: chosenName, email, password };
        localStorage.setItem("atlas-accounts", JSON.stringify(accounts));
        resolvedName = chosenName;
      } else if (existing) {
        if (existing.password !== password) {
          setAuthError("Mot de passe incorrect pour ce compte.");
          return;
        }
        resolvedName = existing.name;
      } else {
        const autoName = fallbackName.replace(/\b\w/g, (char) => char.toUpperCase());
        accounts[email] = { name: autoName, email, password };
        localStorage.setItem("atlas-accounts", JSON.stringify(accounts));
        resolvedName = autoName;
      }
    } catch {
      resolvedName = (authName.trim() || fallbackName).replace(/\b\w/g, (char) => char.toUpperCase());
    }

    const user: UserAccount = {
      name: resolvedName.replace(/\b\w/g, (char) => char.toUpperCase()),
      email,
    };
    setCurrentUser(user);
    setPaypalEmail(email);
    setAuthPassword("");
    setShowAuthPassword(false);
    try {
      localStorage.setItem("atlas-user", JSON.stringify(user));
    } catch {
      // Ignore storage quota errors
    }

    if (advanceToCheckout) {
      setCheckoutError("");
      setCheckoutStep("validate");
    } else if (!advanceToCheckout) {
      // Keep modal open so user sees their profile & purchase history, or close on login if desired
      setAuthName("");
    }
  }

  function openEditProfile() {
    if (!currentUser) return;
    setProfileName(currentUser.name);
    setProfileEmail(currentUser.email);
    setProfilePhone(currentUser.phone ?? shippingPhone);
    setProfileAddress(currentUser.address ?? shippingAddress);
    setProfilePostalCode(currentUser.postalCode ?? shippingPostalCode);
    setProfileCity(currentUser.city ?? shippingCity);
    setProfileAvatar(currentUser.avatar ?? "");
    setProfileSaveMessage("");
    setEditingProfile(true);
  }

  function handleProfileAvatarChange(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        setProfileAvatar(reader.result);
      }
    };
    reader.readAsDataURL(file);
  }

  function handleProfileSave(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!currentUser) return;
    const nextName = profileName.trim();
    const nextEmail = profileEmail.trim().toLowerCase();
    if (!nextName) {
      setProfileSaveMessage("Veuillez saisir votre nom complet.");
      return;
    }
    if (!nextEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(nextEmail)) {
      setProfileSaveMessage("Veuillez saisir une adresse e-mail valide.");
      return;
    }

    const oldEmail = currentUser.email.toLowerCase();
    const updatedUser: UserAccount = {
      name: nextName,
      email: nextEmail,
      avatar: profileAvatar || undefined,
      phone: profilePhone.trim() || undefined,
      address: profileAddress.trim() || undefined,
      postalCode: profilePostalCode.trim() || undefined,
      city: profileCity.trim() || undefined,
    };

    setCurrentUser(updatedUser);
    setPaypalEmail(nextEmail);
    if (updatedUser.phone) setShippingPhone(updatedUser.phone);
    if (updatedUser.address) setShippingAddress(updatedUser.address);
    if (updatedUser.postalCode) setShippingPostalCode(updatedUser.postalCode);
    if (updatedUser.city) setShippingCity(updatedUser.city);

    try {
      localStorage.setItem("atlas-user", JSON.stringify(updatedUser));
      const accounts = JSON.parse(localStorage.getItem("atlas-accounts") ?? "{}") as Record<string, StoredAccount>;
      const existingAcc = accounts[oldEmail];
      if (existingAcc) {
        delete accounts[oldEmail];
        accounts[nextEmail] = {
          ...existingAcc,
          ...updatedUser,
        };
        localStorage.setItem("atlas-accounts", JSON.stringify(accounts));
      }
      if (oldEmail !== nextEmail) {
        setOrderHistory((prev) => {
          const migrated = prev.map((order) =>
            order.customerEmail.toLowerCase() === oldEmail
              ? { ...order, customerEmail: nextEmail, customerName: nextName }
              : order,
          );
          localStorage.setItem("atlas-orders", JSON.stringify(migrated));
          return migrated;
        });
      }
    } catch {
      // Ignore storage errors
    }

    setEditingProfile(false);
    setProfileSaveMessage("Profil mis à jour avec succès !");
  }

  async function sendLoyaltyCheque(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!currentUser || !loyaltyInfo) return;
    const recipient = (chequeRecipientEmail.trim() || currentUser.email).toLowerCase();
    setChequeSending(true);
    setChequeFeedback(null);
    try {
      const response = await fetch("/api/loyalty/cheque", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          recipientEmail: recipient,
          senderName: currentUser.name,
          senderEmail: currentUser.email,
          points: loyaltyInfo.points,
        }),
      });
      const data = (await response.json()) as {
        ok?: boolean;
        message?: string;
        error?: string;
      };
      if (!response.ok || !data.ok) {
        setChequeFeedback({
          type: "error",
          text: data.error ?? "Impossible d’envoyer le chèque cadeau.",
        });
        return;
      }
      setChequeFeedback({
        type: "success",
        text: data.message ?? `Chèque cadeau 100 € envoyé à ${recipient} !`,
      });
    } catch {
      setChequeFeedback({
        type: "error",
        text: "Erreur réseau lors de l’envoi du chèque cadeau.",
      });
    } finally {
      setChequeSending(false);
    }
  }

  function cancelOrderFromHistory(order: ConfirmedOrder) {
    setOrderHistory((previous) => {
      const updated = previous.map((entry) =>
        entry.id === order.id
          ? { ...entry, deliveryStatus: "cancelled" as const, status: "Annulée" }
          : entry,
      );
      try {
        localStorage.setItem("atlas-orders", JSON.stringify(updated));
      } catch {
        // Ignore storage errors
      }
      return updated;
    });

    if (currentUser) {
      const cancelNotif: UserNotification = {
        id: `cancel-${order.id}-${Date.now()}`,
        userEmail: currentUser.email,
        orderId: order.id,
        stage: "not_delivered",
        title: `Commande annulée — ${order.id}`,
        message: `Votre commande ${order.id} (${formatPrice(order.total)}) a été annulée à votre demande.`,
        createdAt: new Date().toISOString(),
        read: false,
      };
      setNotifications((previous) => {
        const updated = [cancelNotif, ...previous].slice(0, 60);
        try {
          localStorage.setItem("atlas-notifications", JSON.stringify(updated));
        } catch {
          // Ignore storage errors
        }
        return updated;
      });
    }
  }

  function reorderFromHistory(order: ConfirmedOrder) {
    if (!order.items?.length) return;
    setCart((current) => {
      const next = { ...current };
      order.items?.forEach((item) => {
        const product = products.find((entry) => entry.id === item.id);
        if (product && product.stock > 0) {
          next[item.id] = Math.min(product.stock, (next[item.id] ?? 0) + item.quantity);
        }
      });
      return next;
    });
    setAccountModalOpen(false);
    setCheckoutStep("cart");
    setCartOpen(true);
  }

  function handleLogout() {
    setCurrentUser(null);
    try {
      localStorage.removeItem("atlas-user");
    } catch {
      // Ignore storage errors
    }
    if (checkoutStep === "validate" || checkoutStep === "payment") {
      setCheckoutStep("auth");
    }
  }

  function startCheckout() {
    setCheckoutError("");
    if (!currentUser) {
      setAuthError("");
      setCheckoutStep("auth");
      return;
    }
    setCheckoutStep("validate");
  }

  function formatCardNumberInput(value: string) {
    const digits = value.replace(/\D/g, "").slice(0, 16);
    return digits.replace(/(\d{4})(?=\d)/g, "$1 ");
  }

  function formatCardExpiryInput(value: string) {
    const digits = value.replace(/\D/g, "").slice(0, 4);
    if (digits.length <= 2) return digits;
    return `${digits.slice(0, 2)}/${digits.slice(2)}`;
  }

  function validateOrderAndContinue(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setCheckoutError("");
    if (
      !shippingAddress.trim() ||
      !shippingPostalCode.trim() ||
      !shippingCity.trim() ||
      !shippingPhone.trim()
    ) {
      setCheckoutError(
        "Tous les champs de livraison (adresse, code postal, ville et téléphone) sont obligatoires.",
      );
      return;
    }
    if (shippingPhone.replace(/\D/g, "").length < 8) {
      setCheckoutError("Veuillez saisir un numéro de téléphone valide (au moins 8 chiffres).");
      return;
    }
    setCheckoutStep("payment");
  }

  async function submitOrderPayment(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setCheckoutError("");

    if (!currentUser) {
      setCheckoutStep("auth");
      return;
    }

    if (
      !shippingAddress.trim() ||
      !shippingPostalCode.trim() ||
      !shippingCity.trim() ||
      !shippingPhone.trim()
    ) {
      setCheckoutError("Des informations de livraison sont manquantes. Veuillez revenir à l’étape précédente pour vérifier.");
      return;
    }

    if (paymentMethod === "paypal" && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(paypalEmail.trim())) {
      setCheckoutError("Veuillez saisir une adresse e-mail PayPal valide.");
      return;
    }

    if (paymentMethod === "card") {
      const digits = cardNumber.replace(/\s+/g, "");
      if (!cardHolder.trim()) {
        setCheckoutError("Veuillez saisir le nom du titulaire de la carte.");
        return;
      }
      if (digits.length < 16) {
        setCheckoutError("Le numéro de carte doit contenir 16 chiffres.");
        return;
      }
      const expiryMatch = /^(\d{2})\/(\d{2})$/.exec(cardExpiry.trim());
      if (!expiryMatch || Number(expiryMatch[1]) < 1 || Number(expiryMatch[1]) > 12) {
        setCheckoutError("Veuillez saisir une date d’expiration valide au format MM/AA.");
        return;
      }
      if (cardCvv.replace(/\D/g, "").length < 3) {
        setCheckoutError("Le code de sécurité CVV doit contenir 3 ou 4 chiffres.");
        return;
      }
    }

    if ((paymentMethod === "apple_pay" || paymentMethod === "google_pay") && !walletAccount.trim()) {
      setCheckoutError(
        `Veuillez renseigner votre identifiant ou e-mail ${getPaymentMethodLabel(paymentMethod)}.`,
      );
      return;
    }

    if (paymentMethod === "cash_on_delivery" && !codConfirmed) {
      setCheckoutError("Veuillez confirmer le règlement à la livraison.");
      return;
    }

    setCheckoutSubmitting(true);
    try {
      const cardDigits = cardNumber.replace(/\s+/g, "");
      const response = await fetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          customer: {
            name: currentUser.name,
            email: currentUser.email,
            phone: shippingPhone.trim(),
            address: shippingAddress.trim(),
            postalCode: shippingPostalCode.trim(),
            city: shippingCity.trim(),
          },
          deliveryMethod,
          paymentMethod,
          paymentDetails: {
            paypalEmail: paypalEmail.trim(),
            cardHolder: cardHolder.trim(),
            cardLast4: cardDigits.slice(-4),
            walletAccount: walletAccount.trim(),
          },
          items: cartEntries.map((product) => ({
            id: product.id,
            name: product.name,
            price: product.price,
            quantity: cart[product.id] ?? 1,
          })),
          total: orderTotal,
        }),
      });

      const data = (await response.json()) as {
        ok?: boolean;
        error?: string;
        order?: ConfirmedOrder;
      };

      if (!response.ok || !data.ok || !data.order) {
        setCheckoutError(data.error ?? "Impossible de valider le paiement pour le moment.");
        return;
      }

      const orderedItems: OrderItemSummary[] = cartEntries.map((product) => ({
        id: product.id,
        name: product.name,
        image: product.image,
        price: product.price,
        quantity: cart[product.id] ?? 1,
      }));
      const savedOrder: ConfirmedOrder = {
        ...data.order,
        items: orderedItems,
      };

      setConfirmedOrder(savedOrder);
      setShowEmailPreview(false);
      setCheckoutStep("confirmed");
      setCart({});
      setOrderHistory((previous) => {
        const updated = [savedOrder, ...previous].slice(0, 50);
        try {
          localStorage.setItem("atlas-orders", JSON.stringify(updated));
        } catch {
          // Ignore storage errors
        }
        return updated;
      });

      const newNotif: UserNotification = {
        id: `notif-${savedOrder.id}-${Date.now()}`,
        userEmail: currentUser.email,
        orderId: savedOrder.id,
        stage: "72h",
        title: `Commande ${savedOrder.id} confirmée · Délai 72h`,
        message: `Votre commande de ${formatPrice(savedOrder.total)} est en préparation. Livraison max 72h à ${savedOrder.city}.`,
        phone: savedOrder.phone,
        address: savedOrder.address,
        city: savedOrder.city,
        createdAt: savedOrder.createdAt,
        read: false,
      };
      setNotifications((previous) => {
        const updated = [newNotif, ...previous].slice(0, 60);
        try {
          localStorage.setItem("atlas-notifications", JSON.stringify(updated));
        } catch {
          // Ignore storage errors
        }
        return updated;
      });
    } catch {
      setCheckoutError("Erreur réseau lors de la validation de la commande.");
    } finally {
      setCheckoutSubmitting(false);
    }
  }

  function markNotificationRead(notif: UserNotification) {
    setNotifications((previous) => {
      const exists = previous.some((item) => item.id === notif.id);
      const updated = exists
        ? previous.map((item) => (item.id === notif.id ? { ...item, read: true } : item))
        : [{ ...notif, read: true }, ...previous];
      try {
        localStorage.setItem("atlas-notifications", JSON.stringify(updated));
      } catch {
        // Ignore storage errors
      }
      return updated;
    });
  }

  function markAllNotificationsRead() {
    if (!currentUser) return;
    setNotifications((previous) => {
      const existingIds = new Set(previous.map((item) => item.id));
      const merged = [
        ...previous.map((item) =>
          item.userEmail.toLowerCase() === currentUser.email.toLowerCase()
            ? { ...item, read: true }
            : item,
        ),
        ...userNotifications
          .filter((item) => !existingIds.has(item.id))
          .map((item) => ({ ...item, read: true })),
      ];
      try {
        localStorage.setItem("atlas-notifications", JSON.stringify(merged));
      } catch {
        // Ignore storage errors
      }
      return merged;
    });
  }

  async function triggerAutoDeliveryNotification(
    targetStage: ReminderStage,
    chosenOrder: ConfirmedOrder,
  ) {
    if (!currentUser) return;
    const phoneToUse = chosenOrder.phone || shippingPhone.trim() || "";
    try {
      const response = await fetch("/api/notifications/send", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: currentUser.email,
          name: currentUser.name,
          phone: phoneToUse,
          orderId: chosenOrder.id,
          address: chosenOrder.address,
          city: chosenOrder.city,
          stage: targetStage,
        }),
      });
      const data = (await response.json()) as {
        ok?: boolean;
        message?: string;
        smsText?: string;
      };
      if (!response.ok || !data.ok) return;

      const stageTitles: Record<ReminderStage, string> = {
        "72h": `Suivi automatique 72h — ${chosenOrder.id}`,
        "48h": `Rappel automatique 48h restantes — ${chosenOrder.id}`,
        "24h": `Alerte automatique 24h restantes — ${chosenOrder.id}`,
        delivered: `Commande bien livrée — ${chosenOrder.id}`,
        not_delivered: `Commande non livrée — ${chosenOrder.id}`,
      };
      const stageMessages: Record<ReminderStage, string> = {
        "72h": `Notification de suivi (délai max 72h) envoyée automatiquement à ${currentUser.email}.`,
        "48h": `Rappel automatique (24h écoulées) : il reste 48h avant la livraison. Envoyé à ${currentUser.email}.`,
        "24h": `Alerte automatique (48h écoulées) : il reste seulement 24h avant la livraison ! Envoyé à ${currentUser.email}.`,
        delivered: `Votre commande ${chosenOrder.id} a bien été livrée à ${chosenOrder.city}. E-mail de confirmation envoyé.`,
        not_delivered: `Votre commande ${chosenOrder.id} n'a pas encore été livrée. Alerte envoyée à ${currentUser.email} et au support.`,
      };

      const logNotif: UserNotification = {
        id: `auto-sent-${chosenOrder.id}-${targetStage}`,
        userEmail: currentUser.email,
        orderId: chosenOrder.id,
        stage: targetStage,
        title: stageTitles[targetStage],
        message: stageMessages[targetStage],
        phone: phoneToUse || undefined,
        address: chosenOrder.address,
        city: chosenOrder.city,
        createdAt: new Date().toISOString(),
        read: false,
      };
      setNotifications((previous) => {
        if (previous.some((item) => item.id === logNotif.id)) return previous;
        const updated = [logNotif, ...previous].slice(0, 60);
        try {
          localStorage.setItem("atlas-notifications", JSON.stringify(updated));
        } catch {
          // Ignore storage errors
        }
        return updated;
      });
    } catch {
      // Ignore transient background errors
    }
  }

  async function updateOrderDeliveryStatus(
    order: ConfirmedOrder,
    status: "delivered" | "not_delivered",
  ) {
    if (!currentUser) return;
    setNotificationSending(true);
    setNotificationFeedback(null);

    setOrderHistory((previous) => {
      const updated = previous.map((entry) =>
        entry.id === order.id ? { ...entry, deliveryStatus: status } : entry,
      );
      try {
        localStorage.setItem("atlas-orders", JSON.stringify(updated));
      } catch {
        // Ignore storage errors
      }
      return updated;
    });

    await triggerAutoDeliveryNotification(status, { ...order, deliveryStatus: status });
    setNotificationFeedback({
      type: "success",
      text:
        status === "delivered"
          ? `Statut "Bien livrée" confirmé pour ${order.id} — e-mail automatique envoyé à ${currentUser.email}.`
          : `Statut "Non livrée" signalé pour ${order.id} — alerte automatique envoyée à ${currentUser.email}.`,
    });
    setNotificationSending(false);
  }

  useEffect(() => {
    if (!currentUser || userOrders.length === 0) return;

    function markStageSent(stageKey: string) {
      sentAutoStagesRef.current.add(stageKey);
      try {
        localStorage.setItem("atlas-auto-sent-stages", JSON.stringify([...sentAutoStagesRef.current]));
      } catch {
        // Ignore storage errors
      }
    }

    function runAutoCycle() {
      const now = Date.now();
      userOrders.forEach((order) => {
        const elapsedHours = (now - new Date(order.createdAt).getTime()) / (1000 * 60 * 60);
        const status = order.deliveryStatus ?? "in_transit";
        if (status !== "in_transit") return;

        const key48 = `${order.id}-48h`;
        if (elapsedHours >= 24 && !sentAutoStagesRef.current.has(key48)) {
          markStageSent(key48);
          void triggerAutoDeliveryNotification("48h", order);
        }

        const key24 = `${order.id}-24h`;
        if (elapsedHours >= 48 && !sentAutoStagesRef.current.has(key24)) {
          markStageSent(key24);
          void triggerAutoDeliveryNotification("24h", order);
        }

        const keyDelivered = `${order.id}-delivered`;
        if (elapsedHours >= 72 && !sentAutoStagesRef.current.has(keyDelivered)) {
          markStageSent(keyDelivered);
          void updateOrderDeliveryStatus(order, "delivered");
        }
      });
    }

    runAutoCycle();
    const timer = window.setInterval(runAutoCycle, 60 * 60 * 1000);
    return () => window.clearInterval(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentUser?.email, userOrders.length]);

  async function requestNewsletterSubscription(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const email = newsletterEmail.trim();
    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) {
      setNewsletterStatus({
        type: "error",
        text: "Veuillez saisir une adresse e-mail valide (ex. nom@domaine.com).",
      });
      return;
    }

    setNewsletterSubmitting(true);
    setNewsletterStatus(null);
    try {
      const response = await fetch("/api/newsletter", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
      });
      const data = (await response.json()) as { ok?: boolean; message?: string; error?: string };

      if (!response.ok || !data.ok) {
        setNewsletterStatus({
          type: "error",
          text: data.error ?? "Impossible de finaliser l’inscription.",
        });
        return;
      }

      try {
        const savedEmails = JSON.parse(localStorage.getItem("atlas-newsletter") ?? "[]") as string[];
        if (!savedEmails.includes(email.toLowerCase())) {
          localStorage.setItem("atlas-newsletter", JSON.stringify([...savedEmails, email.toLowerCase()]));
        }
      } catch {
        // Ignore storage errors
      }

      setNewsletterStatus({
        type: "success",
        text: data.message ?? `Inscription confirmée pour ${email}.`,
      });
      setNewsletterEmail("");
    } catch {
      setNewsletterStatus({
        type: "error",
        text: "Une erreur est survenue. Veuillez réessayer dans un instant.",
      });
    } finally {
      setNewsletterSubmitting(false);
    }
  }

  function resetCatalogFilters(audience = "Tous les publics") {
    setSearch("");
    setFamilyFilter("Tous");
    setAudienceFilter(audience);
    setBrandFilter("Toutes les marques");
    setCategoryFilter("Toutes les catégories");
    setPriceFilter("Tous les prix");
    setStockOnly(false);
    setShowFavorites(false);
    setPromotionsOnly(false);
    setNouveautesOnly(false);
    setSortOrder("featured");
  }

  function changeQuantity(productId: string, change: number) {
    setCart((current) => {
      const product = products.find((entry) => entry.id === productId);
      const quantity = Math.min(product?.stock ?? 0, (current[productId] ?? 0) + change);
      if (quantity <= 0) {
        const next = { ...current };
        delete next[productId];
        return next;
      }
      return { ...current, [productId]: quantity };
    });
  }

  function toggleFavorite(productId: string) {
    setFavorites((current) =>
      current.includes(productId)
        ? current.filter((id) => id !== productId)
        : [...current, productId],
    );
  }

  return (
    <main>
      <div className="announcement">
        <span>Équipements sportifs pour toute la famille</span>
        <span className="announcement-divider">·</span>
        <span>Six univers, une même énergie</span>
        <ArrowRight size={14} aria-hidden="true" />
      </div>

      <header className="site-header">
        <Link className="brand-logo" href="/" aria-label="ATLAS 360, accueil">
          <Image
            className="brand-logo-image"
            src="/atlas-retail-360-logo.png"
            alt=""
            width={44}
            height={44}
          />
          <span className="brand-copy">
            <span className="brand-name">ATLAS RETAIL <b>360</b></span>
            <span className="brand-tagline">SPORT. PLUS LOIN ENSEMBLE.</span>
          </span>
        </Link>
        <button
          className="mobile-menu-button icon-button"
          type="button"
          aria-label={mobileMenuOpen ? "Fermer le menu" : "Ouvrir le menu"}
          onClick={() => setMobileMenuOpen((open) => !open)}
        >
          {mobileMenuOpen ? <X size={21} /> : <Menu size={21} />}
        </button>
        <nav className={`main-nav ${mobileMenuOpen ? "is-open" : ""}`} aria-label="Navigation principale">
          <a href="#disciplines" onClick={() => setMobileMenuOpen(false)}>Notre univers</a>
          <a href="#catalogue" onClick={showNewProducts}>Nouveautés</a>
          <a href="#catalogue" onClick={() => { selectAudience("Homme"); setMobileMenuOpen(false); }}>Homme</a>
          <a href="#catalogue" onClick={() => { selectAudience("Femme"); setMobileMenuOpen(false); }}>Femme</a>
          <a href="#catalogue" onClick={() => { selectAudience("Enfant"); setMobileMenuOpen(false); }}>Enfants</a>
          <a className="nav-promo" href="#catalogue" onClick={showPromotions}>Promotions</a>
        </nav>
        <div className="header-actions">
          <div
            className="search-control"
            onBlur={(event) => {
              const nextTarget = event.relatedTarget;
              if (!(nextTarget instanceof HTMLElement) || !event.currentTarget.contains(nextTarget)) {
                setSearchSuggestionsOpen(false);
                setActiveSuggestionIndex(-1);
              }
            }}
          >
            <form className="header-search" role="search" onSubmit={submitSearch}>
              <input
                ref={searchInputRef}
                role="combobox"
                aria-label="Rechercher un produit (Ctrl+K)"
                aria-autocomplete="list"
                aria-controls="search-suggestions"
                aria-expanded={searchSuggestionsOpen && Boolean(search.trim())}
                aria-activedescendant={
                  activeSuggestionIndex >= 0
                    ? `search-suggestion-${searchSuggestions[activeSuggestionIndex]?.id}`
                    : undefined
                }
                placeholder="Que recherchez-vous ?"
                value={search}
                onChange={(event) => {
                  setSearch(event.target.value);
                  setSearchSuggestionsOpen(Boolean(event.target.value.trim()));
                  setActiveSuggestionIndex(-1);
                }}
                onFocus={() => {
                  if (search.trim()) setSearchSuggestionsOpen(true);
                }}
                onKeyDown={handleSearchKeyDown}
              />
              {search ? (
                <button
                  type="button"
                  className="search-clear-btn"
                  aria-label="Effacer la recherche"
                  onClick={() => {
                    setSearch("");
                    setSearchSuggestionsOpen(false);
                    setActiveSuggestionIndex(-1);
                    searchInputRef.current?.focus();
                  }}
                >
                  <X size={14} aria-hidden="true" />
                </button>
              ) : (
                <kbd className="search-shortcut" aria-hidden="true">Ctrl K</kbd>
              )}
              <button type="submit" className="search-submit-btn" aria-label="Lancer la recherche" title="Rechercher (Ctrl+K)">
                <Search size={15} aria-hidden="true" />
              </button>
            </form>
            {searchSuggestionsOpen && search.trim() && catalog && (
              <div
                className="search-suggestions"
                id="search-suggestions"
                role="listbox"
                aria-label="Suggestions de produits"
              >
                <p className="search-suggestions-heading">Suggestions</p>
                {searchSuggestions.length ? (
                  searchSuggestions.map((product, index) => (
                    <button
                      className="search-suggestion"
                      id={`search-suggestion-${product.id}`}
                      key={product.id}
                      type="button"
                      role="option"
                      aria-selected={activeSuggestionIndex === index}
                      onClick={() => selectSearchSuggestion(product)}
                    >
                      <span className="search-suggestion-thumb">
                        <Image src={product.image} alt="" width={36} height={36} />
                      </span>
                      <span className="search-suggestion-copy">
                        <span>{product.name}</span>
                        <small>{product.brand} · {product.category} · <b>{formatPrice(product.price)}</b></small>
                      </span>
                      <ArrowUpRight size={15} aria-hidden="true" />
                    </button>
                  ))
                ) : (
                  <p className="search-suggestions-empty">Aucune suggestion de produit.</p>
                )}
              </div>
            )}
          </div>
          <button
            type="button"
            className={`icon-button favorite-header ${showFavorites ? "is-active" : ""}`}
            aria-label={`Favoris, ${favorites.length} article${favorites.length === 1 ? "" : "s"}`}
            aria-pressed={showFavorites}
            onClick={() => {
              setShowFavorites((current) => !current);
              document.getElementById("catalogue")?.scrollIntoView({ behavior: "smooth" });
            }}
          >
            <Heart size={20} />
            {favorites.length > 0 && <span className="header-count">{favorites.length}</span>}
          </button>
          <button
            type="button"
            className={`icon-button account-header ${currentUser ? "is-connected" : ""}`}
            aria-label={currentUser ? `Compte connecté : ${currentUser.name}` : "Se connecter"}
            title={currentUser ? `Connecté : ${currentUser.name}` : "Se connecter"}
            onClick={() => {
              setAuthError("");
              setAccountModalOpen(true);
            }}
          >
            <User size={20} />
            {currentUser && <span className="account-dot" aria-hidden="true" />}
          </button>
          <button
            type="button"
            className={`icon-button notification-header ${unreadNotificationsCount > 0 ? "has-unread" : ""}`}
            aria-label={`Notifications, ${unreadNotificationsCount} non lue${unreadNotificationsCount === 1 ? "" : "s"}`}
            title="Notifications de livraison"
            onClick={() => {
              setNotificationFeedback(null);
              setNotificationsOpen(true);
            }}
          >
            <Bell size={20} />
            {unreadNotificationsCount > 0 && (
              <span className="header-count notification-badge-count">{unreadNotificationsCount}</span>
            )}
          </button>
          <button
            type="button"
            className="icon-button cart-header"
            aria-label={`Ouvrir le panier, ${cartCount} article${cartCount === 1 ? "" : "s"}`}
            onClick={() => setCartOpen(true)}
          >
            <ShoppingBag size={20} />
            <span className="header-count">{cartCount}</span>
          </button>
        </div>
      </header>

      <section className="hero" aria-labelledby="hero-title">
        {heroSlides.map((slide, index) => {
          const isCurrent = index === activeHeroIndex;
          const isNext = index === (activeHeroIndex + 1) % heroSlides.length;
          if (!isCurrent && !isNext) return null;
          return (
            <Image
              key={slide.src}
              className={`hero-image ${isCurrent ? "is-active" : "is-preload"}`}
              src={slide.src}
              alt={isCurrent ? slide.alt : ""}
              fill
              priority={index === 0}
              loading="eager"
              sizes="100vw"
            />
          );
        })}
        <div className="hero-shade" />
        <div className="hero-content">
          <div className="eyebrow hero-eyebrow"><span /> L&apos;ÉNERGIE DU MOUVEMENT</div>
          <h1 id="hero-title">Le sport,<br />sans <em>limites.</em></h1>
          <p>Les bons équipements changent tout.<br className="desktop-break" /> À vous d&apos;écrire la suite.</p>
          <a className="button button-orange" href="#catalogue" onClick={() => resetCatalogFilters()}>
            Explorer la collection <ArrowRight size={17} />
          </a>
        </div>
        <div className="hero-side-note">BOUGEZ À VOTRE FAÇON — DEPUIS 2012</div>
        {!heroPaused && (
          <span key={`hero-bar-${activeHeroIndex}`} className="slide-progress-bar" aria-hidden="true" />
        )}
      </section>

      <section className="benefit-strip" aria-label="Nos engagements">
        <div><ArrowRight size={20} /><span><b>Six univers sportifs</b><small>60+ équipements de qualité</small></span></div>
        <div><Tag size={20} /><span><b>Promotions en direct</b><small>Remises jusqu&apos;à -25%</small></span></div>
        <div><Award size={20} /><span><b>Carte de fidélité VIP</b><small>Points &amp; remises automatiques</small></span></div>
        <div><ShoppingBag size={20} /><span><b>Livraison 72h max</b><small>Suivi &amp; confirmation e-mail</small></span></div>
      </section>

      {catalog && saleProducts.length > 0 && (
        <section className="section top-promos-section" id="promotions-top" aria-labelledby="top-promos-title">
          <div className="section-heading">
            <div>
              <div className="eyebrow"><span /> OFFRES FLASH &amp; PROMOTIONS</div>
              <h2 id="top-promos-title">Les promotions <em>en vedette.</em></h2>
            </div>
            <button type="button" className="text-link promo-see-all" onClick={showPromotions}>
              Voir les {saleProducts.length} promotions <ArrowRight size={16} />
            </button>
          </div>
          <div className="top-promos-grid">
            {saleProducts.slice(0, 8).map((product) => {
              const discountPct = product.previousPrice
                ? Math.round((1 - product.price / product.previousPrice) * 100)
                : 0;
              return (
                <article className={`product-card promo-card ${product.stock < 1 ? "is-out-of-stock" : ""}`} key={`promo-${product.id}`}>
                  <button
                    className="product-image-wrap"
                    type="button"
                    onClick={() => setSelectedProduct(product)}
                    aria-label={`Découvrir ${product.name}`}
                  >
                    <Image
                      src={product.image}
                      alt={product.name}
                      fill
                      sizes="(max-width: 520px) 47vw, (max-width: 800px) 42vw, 25vw"
                    />
                    <span className="discount-badge">-{discountPct}%</span>
                    <span className={`availability-badge ${product.stock > 0 ? "is-available" : "is-unavailable"}`}>
                      {product.stock > 0 ? "Disponible" : "Indisponible"}
                    </span>
                  </button>
                  <div className="product-info">
                    <div className="product-brand">{product.brand}<span>{product.audience} · {product.category}</span></div>
                    <h3>{product.name}</h3>
                    <p className="product-color">{product.color}</p>
                    <div className="product-bottom">
                      <div className="product-price">
                        <b>{formatPrice(product.price)}</b>
                        {product.previousPrice && <del>{formatPrice(product.previousPrice)}</del>}
                      </div>
                      <div className="product-rating"><Star size={13} fill="currentColor" /> {product.rating}</div>
                    </div>
                    <button
                      type="button"
                      className="add-button"
                      onClick={() => addToCart(product.id)}
                      disabled={product.stock < 1 || (cart[product.id] ?? 0) >= product.stock}
                    >
                      <Plus size={16} /> {product.stock < 1 ? "Indisponible" : "Profiter de l’offre"}
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        </section>
      )}

      <section className="section family-section" id="disciplines">
        <div className="section-heading">
          <div>
            <div className="eyebrow"><span /> À CHACUN SON TERRAIN</div>
            <h2>Quel est votre <em>prochain défi ?</em></h2>
          </div>
          <a className="text-link" href="#catalogue" onClick={() => resetCatalogFilters()}>Tout explorer <ArrowRight size={16} /></a>
        </div>
        <div className="family-grid">
          {families.map((family, index) => (
            <button
              className={`family-card family-card-${index + 1}`}
              key={family.id}
              type="button"
              onClick={() => {
                resetCatalogFilters();
                setFamilyFilter(family.id);
                document.getElementById("catalogue")?.scrollIntoView({ behavior: "smooth" });
              }}
            >
              <Image src={family.image} alt="" fill sizes="(max-width: 800px) 50vw, 30vw" />
              <span className="family-overlay" />
              <span className="family-index">{family.id}</span>
              <span className="family-info">
                <b>{family.shortName}</b>
                <small>{family.description}</small>
              </span>
              <span className="family-arrow"><ArrowUpRight size={18} /></span>
            </button>
          ))}
        </div>
      </section>

      <section className="featured-banner">
        <div className="featured-copy">
          <div className="eyebrow"><span /> COLLECTION DU MOMENT</div>
          <h2>Prêt·e pour<br />le <em>grand air ?</em></h2>
          <p>Du premier pas au sommet, équipez-vous pour les aventures qui comptent.</p>
          <button
            className="button button-light"
            type="button"
            onClick={() => {
              resetCatalogFilters();
              setFamilyFilter("F06");
              document.getElementById("catalogue")?.scrollIntoView({ behavior: "smooth" });
            }}
          >
            Découvrir l&apos;outdoor <ArrowRight size={17} />
          </button>
        </div>
        {outdoorSlides.map((slide, index) => {
          const isCurrent = index === activeOutdoorIndex;
          const isNext = index === (activeOutdoorIndex + 1) % outdoorSlides.length;
          if (!isCurrent && !isNext) return null;
          return (
            <Image
              key={slide.src}
              className={`featured-image ${isCurrent ? "is-active" : "is-preload"}`}
              src={slide.src}
              alt={isCurrent ? slide.alt : ""}
              fill
              loading="eager"
              sizes="(max-width: 520px) 100vw, 60vw"
            />
          );
        })}
        <span className="featured-stamp">VOTRE<br />PROCHAINE<br /><b>AVENTURE</b></span>
        {!outdoorPaused && (
          <span key={`outdoor-bar-${activeOutdoorIndex}`} className="slide-progress-bar" aria-hidden="true" />
        )}
      </section>

      {catalog && (
        <section className="section collection-section" id="collections" aria-labelledby="collections-title">
          <div className="section-heading">
            <div>
              <div className="eyebrow"><span /> À CHACUN SON ÉQUIPEMENT</div>
              <h2 id="collections-title">Les collections <em>ATLAS 360.</em></h2>
            </div>
            <a className="text-link" href="#catalogue" onClick={() => resetCatalogFilters()}>
              Tout le catalogue <ArrowRight size={16} />
            </a>
          </div>
          <div className="collection-grid">
            {[
              { label: "Homme", audience: "Homme" },
              { label: "Femme", audience: "Femme" },
              { label: "Enfants", audience: "Enfant" },
              { label: "Famille", audience: "Tous les publics" },
            ].map(({ label, audience }) => {
              const collectionProducts = products.filter(
                (product) =>
                  audience === "Tous les publics" ||
                  (audience === "Homme et femme"
                    ? product.audience === "Homme" || product.audience === "Femme"
                    : product.audience === audience),
              );
              const imageProduct =
                collectionProducts.find((product) => product.stock > 0) ?? collectionProducts[0];
              if (!imageProduct) return null;

              return (
                <button
                  className="collection-card"
                  key={label}
                  type="button"
                  aria-label={`Explorer la collection ${label}, ${collectionProducts.length} produits`}
                  onClick={() => {
                    if (audience === "Tous les publics") resetCatalogFilters();
                    else selectAudience(audience);
                    document.getElementById("catalogue")?.scrollIntoView({ behavior: "smooth" });
                  }}
                >
                  <Image
                    src={imageProduct.image}
                    alt=""
                    fill
                    sizes="(max-width: 600px) 90vw, (max-width: 900px) 44vw, 25vw"
                  />
                  <span className="collection-shade" />
                  <span className="collection-copy">
                    <small>{collectionProducts.length} produits</small>
                    <b>{label}</b>
                  </span>
                  <span className="collection-arrow"><ArrowUpRight size={18} /></span>
                </button>
              );
            })}
          </div>
        </section>
      )}

      {catalog && (newestProduct || saleProducts.length > 0) && (
        <section className="section discovery-section" aria-label="Nouveautés et promotions">
          {newestProduct && (
            <article className="discovery-card discovery-new">
              <Image src={newestProduct.image} alt="" fill sizes="(max-width: 700px) 100vw, 50vw" />
              <span className="discovery-shade" />
              <div className="discovery-copy">
                <span className="discovery-label">NOUVEAUTÉ DU CATALOGUE</span>
                <h2>{newestProduct.name}</h2>
                <button className="button button-light" type="button" onClick={showNewProducts}>
                  Découvrir les nouveautés <ArrowRight size={16} />
                </button>
              </div>
            </article>
          )}
          {saleProducts.length > 0 && (
            <article className="discovery-card discovery-sale">
              <Image src={saleProducts[0].image} alt="" fill sizes="(max-width: 700px) 100vw, 50vw" />
              <span className="discovery-shade" />
              <div className="discovery-copy">
                <span className="discovery-label">{saleProducts.length} produits avec prix remisé</span>
                <h2>Les promotions en cours.</h2>
                <button className="button button-orange" type="button" onClick={showPromotions}>
                  Voir les promotions <ArrowRight size={16} />
                </button>
              </div>
            </article>
          )}
        </section>
      )}

      <section className="section catalog-section" id="catalogue">
        <div className="section-heading catalog-heading">
          <div>
            <div className="eyebrow"><span /> SÉLECTION ATLAS 360</div>
            <h2>Les essentiels <em>du moment.</em></h2>
          </div>
          <a className="text-link" href="#catalogue" onClick={() => resetCatalogFilters()}>Tout réinitialiser <ArrowRight size={16} /></a>
        </div>

        <div className="catalog-quick-tabs" role="tablist" aria-label="Classement rapide des produits">
          {[
            {
              label: "Tous les produits",
              active:
                audienceFilter === "Tous les publics" &&
                categoryFilter === "Toutes les catégories" &&
                !nouveautesOnly &&
                !promotionsOnly &&
                !showFavorites,
              onClick: () => resetCatalogFilters(),
            },
            {
              label: "Homme",
              active: audienceFilter === "Homme" && !nouveautesOnly && !promotionsOnly,
              onClick: () => {
                resetCatalogFilters("Homme");
              },
            },
            {
              label: "Femme",
              active: audienceFilter === "Femme" && !nouveautesOnly && !promotionsOnly,
              onClick: () => {
                resetCatalogFilters("Femme");
              },
            },
            {
              label: "Enfant",
              active: audienceFilter === "Enfant" && !nouveautesOnly && !promotionsOnly,
              onClick: () => {
                resetCatalogFilters("Enfant");
              },
            },
            {
              label: "Accessoires",
              active: categoryFilter === "Accessoires" && !nouveautesOnly && !promotionsOnly,
              onClick: () => {
                resetCatalogFilters();
                setCategoryFilter("Accessoires");
              },
            },
            {
              label: "Nouveautés",
              active: nouveautesOnly,
              onClick: () => {
                resetCatalogFilters();
                setNouveautesOnly(true);
              },
            },
            {
              label: "Promotions",
              active: promotionsOnly,
              onClick: () => {
                resetCatalogFilters();
                setPromotionsOnly(true);
              },
            },
          ].map((tab) => (
            <button
              key={tab.label}
              type="button"
              role="tab"
              aria-selected={tab.active}
              className={`catalog-quick-tab ${tab.active ? "is-active" : ""}`}
              onClick={tab.onClick}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {catalog && (
          <div className="catalog-brand-pills" aria-label="Filtrer par marque">
            <button
              type="button"
              className={brandFilter === "Toutes les marques" ? "is-active" : ""}
              onClick={() => setBrandFilter("Toutes les marques")}
            >
              Toutes les marques ({products.length})
            </button>
            {brands.map((brand) => {
              const count = products.filter((p) => p.brand === brand).length;
              return (
                <button
                  type="button"
                  key={`pill-${brand}`}
                  className={brandFilter === brand ? "is-active" : ""}
                  onClick={() => setBrandFilter(brand)}
                >
                  {brand} ({count})
                </button>
              );
            })}
          </div>
        )}
        <div className="catalog-controls">
          <div className="filter-label"><SlidersHorizontal size={17} /><span>Filtrer par</span></div>
          <label className="select-control">
            <span className="visually-hidden">Discipline</span>
            <select
              value={familyFilter}
              onChange={(event) => {
                const nextFamily = event.target.value;
                setFamilyFilter(nextFamily);
                if (nextFamily !== "Tous") {
                  const scope = products.filter((p) => p.familyId === nextFamily);
                  if (brandFilter !== "Toutes les marques" && !scope.some((p) => p.brand === brandFilter)) {
                    setBrandFilter("Toutes les marques");
                  }
                  if (categoryFilter !== "Toutes les catégories" && !scope.some((p) => p.category === categoryFilter)) {
                    setCategoryFilter("Toutes les catégories");
                  }
                }
              }}
            >
              <option value="Tous">Toutes les disciplines</option>
              {families.map((family) => <option key={family.id} value={family.id}>{family.shortName}</option>)}
            </select>
            <ChevronDown size={15} aria-hidden="true" />
          </label>
          <label className="select-control">
            <span className="visually-hidden">Public</span>
            <select value={audienceFilter} onChange={(event) => setAudienceFilter(event.target.value)}>
              {audiences.map((audience) => <option key={audience}>{audience}</option>)}
            </select>
            <ChevronDown size={15} aria-hidden="true" />
          </label>
          <label className="select-control">
            <span className="visually-hidden">Marque</span>
            <select value={brandFilter} onChange={(event) => setBrandFilter(event.target.value)}>
              <option>Toutes les marques</option>
              {availableBrands.map((brand) => <option key={brand}>{brand}</option>)}
            </select>
            <ChevronDown size={15} aria-hidden="true" />
          </label>
          <label className="select-control">
            <span className="visually-hidden">Catégorie</span>
            <select value={categoryFilter} onChange={(event) => setCategoryFilter(event.target.value)}>
              <option>Toutes les catégories</option>
              {availableCategories.map((category) => <option key={category}>{category}</option>)}
            </select>
            <ChevronDown size={15} aria-hidden="true" />
          </label>
          <label className="select-control price-filter">
            <span className="visually-hidden">Prix</span>
            <select value={priceFilter} onChange={(event) => setPriceFilter(event.target.value)}>
              <option>Tous les prix</option>
              <option>Moins de 50 €</option>
              <option>50–150 €</option>
              <option>Plus de 150 €</option>
            </select>
            <ChevronDown size={15} aria-hidden="true" />
          </label>
          <label className="stock-filter">
            <input type="checkbox" checked={stockOnly} onChange={(event) => setStockOnly(event.target.checked)} />
            <span>En stock</span>
          </label>
          <label className="sort-control">
            <span>Trier par</span>
            <select value={sortOrder} onChange={(event) => setSortOrder(event.target.value)}>
              <option value="featured">Notre sélection</option>
              <option value="price-asc">Prix croissant</option>
              <option value="price-desc">Prix décroissant</option>
              <option value="rating">Meilleures notes</option>
            </select>
            {sortOrder === "price-asc" ? <ArrowUpRight size={14} /> : <ArrowDown size={14} />}
          </label>
        </div>

        {(familyFilter !== "Tous" ||
          audienceFilter !== "Tous les publics" ||
          brandFilter !== "Toutes les marques" ||
          categoryFilter !== "Toutes les catégories" ||
          priceFilter !== "Tous les prix" ||
          stockOnly ||
          nouveautesOnly ||
          promotionsOnly ||
          Boolean(search.trim())) && (
          <div className="active-filter-chips" aria-label="Filtres actifs">
            {familyFilter !== "Tous" && (
              <button type="button" onClick={() => setFamilyFilter("Tous")}>
                Discipline : {families.find((f) => f.id === familyFilter)?.shortName ?? familyFilter} <X size={12} />
              </button>
            )}
            {audienceFilter !== "Tous les publics" && (
              <button type="button" onClick={() => setAudienceFilter("Tous les publics")}>
                Public : {audienceFilter} <X size={12} />
              </button>
            )}
            {brandFilter !== "Toutes les marques" && (
              <button type="button" onClick={() => setBrandFilter("Toutes les marques")}>
                Marque : {brandFilter} <X size={12} />
              </button>
            )}
            {categoryFilter !== "Toutes les catégories" && (
              <button type="button" onClick={() => setCategoryFilter("Toutes les catégories")}>
                Catégorie : {categoryFilter} <X size={12} />
              </button>
            )}
            {priceFilter !== "Tous les prix" && (
              <button type="button" onClick={() => setPriceFilter("Tous les prix")}>
                Prix : {priceFilter} <X size={12} />
              </button>
            )}
            {nouveautesOnly && (
              <button type="button" onClick={() => setNouveautesOnly(false)}>
                Nouveautés <X size={12} />
              </button>
            )}
            {promotionsOnly && (
              <button type="button" onClick={() => setPromotionsOnly(false)}>
                Promotions <X size={12} />
              </button>
            )}
            {stockOnly && (
              <button type="button" onClick={() => setStockOnly(false)}>
                En stock uniquement <X size={12} />
              </button>
            )}
            {search.trim() && (
              <button type="button" onClick={() => setSearch("")}>
                Recherche : &laquo; {search.trim()} &raquo; <X size={12} />
              </button>
            )}
            <button type="button" className="clear-all-chips" onClick={() => resetCatalogFilters()}>
              Tout effacer
            </button>
          </div>
        )}

        {loadError && <p className="load-error" role="alert">{loadError}</p>}
        {!catalog && !loadError && <p className="catalog-status">Chargement de la sélection…</p>}
        {catalog && (
          <>
            <p className="result-count" aria-live="polite">
              {showFavorites ? "Vos favoris · " : nouveautesOnly ? "Nouveautés · " : promotionsOnly ? "Promotions · " : ""}
              {filteredProducts.length} article{filteredProducts.length === 1 ? "" : "s"} à découvrir
              {showFavorites && <button className="clear-favorites" type="button" onClick={() => setShowFavorites(false)}>Tout le catalogue</button>}
            </p>
            {filteredProducts.length > 0 ? (
              <>
                <div className="product-grid">
                  {filteredProducts.slice(0, visibleCount).map((product) => (
                    <article className={`product-card ${product.stock < 1 ? "is-out-of-stock" : ""}`} key={product.id}>
                      <button className="product-image-wrap" type="button" onClick={() => setSelectedProduct(product)} aria-label={`Découvrir ${product.name}`}>
                        <Image
                          src={product.image}
                          alt={product.name}
                          fill
                          sizes="(max-width: 520px) 47vw, (max-width: 800px) 42vw, 25vw"
                        />
                        {product.badge && <span className="product-badge">{product.badge}</span>}
                        {product.previousPrice && <span className="discount-badge">-{Math.round((1 - product.price / product.previousPrice) * 100)}%</span>}
                        <span className={`availability-badge ${product.stock > 0 ? "is-available" : "is-unavailable"}`}>
                          {product.stock > 0 ? "Disponible" : "Indisponible"}
                        </span>
                      </button>
                      <button
                        type="button"
                        className={`favorite-button ${favorites.includes(product.id) ? "is-favorite" : ""}`}
                        aria-label={favorites.includes(product.id) ? `Retirer ${product.name} des favoris` : `Ajouter ${product.name} aux favoris`}
                        aria-pressed={favorites.includes(product.id)}
                        onClick={() => toggleFavorite(product.id)}
                      >
                        <Heart size={18} fill={favorites.includes(product.id) ? "currentColor" : "none"} />
                      </button>
                      <div className="product-info">
                        <div className="product-brand">{product.brand}<span>{product.category}</span></div>
                        <h3>{product.name}</h3>
                        <p className="product-color">{product.color}</p>
                        <div className="product-bottom">
                          <div className="product-price">
                            <b>{formatPrice(product.price)}</b>
                            {product.previousPrice && <del>{formatPrice(product.previousPrice)}</del>}
                          </div>
                          <div className="product-rating"><Star size={13} fill="currentColor" /> {product.rating} <span>({product.reviews})</span></div>
                        </div>
                        <button className="product-detail-link" type="button" onClick={() => setSelectedProduct(product)}>
                          Voir la fiche produit <ArrowUpRight size={13} />
                        </button>
                        <button
                          type="button"
                          className="add-button"
                          onClick={() => addToCart(product.id)}
                          disabled={product.stock < 1 || (cart[product.id] ?? 0) >= product.stock}
                        >
                          <Plus size={16} /> {product.stock < 1 ? "Indisponible" : (cart[product.id] ?? 0) >= product.stock ? "Stock maximum atteint" : "Ajouter au panier"}
                        </button>
                      </div>
                    </article>
                  ))}
                </div>
                {filteredProducts.length > visibleCount && (
                  <div className="catalog-load-more">
                    <button
                      type="button"
                      className="button button-navy"
                      onClick={() => setVisibleCount((count) => count + 24)}
                    >
                      Voir plus de produits ({filteredProducts.length - visibleCount} restants) <ArrowDown size={16} />
                    </button>
                  </div>
                )}
              </>
            ) : (
              <div className="empty-results">
                <Search size={25} />
                <h3>Aucun article pour ces filtres.</h3>
                <button type="button" onClick={() => {
                  resetCatalogFilters();
                }}>Effacer les filtres</button>
              </div>
            )}
          </>
        )}
      </section>

      {catalog && (
        <section className="brand-strip section" aria-label="Marques du catalogue">
          <p>MARQUES DU CATALOGUE</p>
          <div className="brand-list">
            {brands.map((brand) => (
              <button
                type="button"
                key={brand}
                onClick={() => {
                  resetCatalogFilters();
                  setBrandFilter(brand);
                  document.getElementById("catalogue")?.scrollIntoView({ behavior: "smooth" });
                }}
              >
                {brand}
              </button>
            ))}
          </div>
        </section>
      )}

      <section className="inspiration" aria-labelledby="inspiration-title">
        <Image
          className="inspiration-image"
          src="https://images.unsplash.com/photo-1461896836934-ffe607ba8211?auto=format&fit=crop&w=2200&q=90"
          alt=""
          fill
          sizes="100vw"
        />
        <div className="inspiration-copy">
          <div className="eyebrow"><span /> À VOUS DE JOUER</div>
          <h2 id="inspiration-title">Le bon équipement,<br />pour votre <em>prochain défi.</em></h2>
          <p>Choisissez votre discipline et explorez une sélection pensée pour bouger à votre façon.</p>
        </div>
        <div className="inspiration-actions">
          <a className="button button-orange" href="#catalogue" onClick={() => resetCatalogFilters()}>
            Explorer les produits <ArrowRight size={17} />
          </a>
          <a className="button button-outline" href="#disciplines">
            Nos disciplines <ArrowRight size={17} />
          </a>
        </div>
      </section>

      <footer className="site-footer">
        <div className="footer-main">
          <div className="footer-brand">
            <Link className="brand-logo footer-logo" href="/" aria-label="ATLAS RETAIL 360, accueil">
              <Image
                className="brand-logo-image"
                src="/atlas-retail-360-logo.png"
                alt=""
                width={48}
                height={48}
              />
              <span className="brand-copy">
                <span className="brand-name">ATLAS RETAIL <b>360</b></span>
                <span className="brand-tagline">SPORT. PLUS LOIN ENSEMBLE.</span>
              </span>
            </Link>
            <p>Le mouvement vous appartient.<br />À vous de jouer.</p>
            <div className="footer-socials" aria-label="Réseaux sociaux">
              <a
                href="https://www.instagram.com/atlasretail360/"
                target="_blank"
                rel="noreferrer"
                aria-label="ATLAS RETAIL 360 sur Instagram (nouvel onglet)"
              >
                <Instagram size={17} aria-hidden="true" />
              </a>
            </div>
          </div>
          <div>
            <h3>La boutique</h3>
            <a href="#catalogue" onClick={showNewProducts}>Nouveautés</a>
            <a href="#disciplines">Nos disciplines</a>
            <a href="#catalogue" onClick={showPromotions}>Promotions</a>
          </div>
          <div>
            <h3>Collections</h3>
            <a href="#catalogue" onClick={() => { selectAudience("Homme"); document.getElementById("catalogue")?.scrollIntoView({ behavior: "smooth" }); }}>Homme</a>
            <a href="#catalogue" onClick={() => { selectAudience("Femme"); document.getElementById("catalogue")?.scrollIntoView({ behavior: "smooth" }); }}>Femme</a>
            <a href="#catalogue" onClick={() => selectAudience("Enfant")}>Enfants</a>
            <a href="#catalogue" onClick={() => { resetCatalogFilters(); document.getElementById("catalogue")?.scrollIntoView({ behavior: "smooth" }); }}>Famille</a>
          </div>
          <div className="footer-contact">
            <h3>Contact & aide</h3>
            <a href="mailto:support@atlasretail360.com"><Mail size={15} /> Nous contacter</a>
            <Link href="/informations#faq">FAQ · en préparation</Link>
            <Link href="/informations#livraison">Livraison · à définir</Link>
            <Link href="/informations#retours">Retours · à définir</Link>
          </div>
        </div>
        <div className="footer-newsletter">
          <div>
            <span className="footer-newsletter-label">NEWSLETTER ATLAS 360</span>
            <h2>Restez dans le mouvement.</h2>
            <p>Recevez nos nouveautés, offres exclusives et conseils d&apos;entraînement directement par e-mail.</p>
          </div>
          <form className="newsletter-form" onSubmit={requestNewsletterSubscription} noValidate>
            <label className="visually-hidden" htmlFor="newsletter-email">Votre adresse e-mail</label>
            <div className="newsletter-form-row">
              <input
                id="newsletter-email"
                type="email"
                autoComplete="email"
                maxLength={254}
                placeholder="Votre adresse e-mail"
                required
                value={newsletterEmail}
                onChange={(event) => {
                  setNewsletterEmail(event.target.value);
                  setNewsletterStatus(null);
                }}
              />
              <button type="submit" disabled={newsletterSubmitting}>
                {newsletterSubmitting ? "Inscription…" : "S’inscrire"} <ArrowRight size={16} />
              </button>
            </div>
            {newsletterStatus && (
              <p
                className={`newsletter-status ${newsletterStatus.type === "error" ? "is-error" : "is-success"}`}
                role="status"
              >
                {newsletterStatus.text}
              </p>
            )}
            <small>Inscription instantanée et sécurisée. Désinscription possible à tout moment.</small>
          </form>
        </div>
        <div className="footer-bottom" id="footer">
          <span>© {new Date().getFullYear()} ATLAS 360. Tous droits réservés.</span>
          <nav className="footer-legal-links" aria-label="Informations légales">
            <Link href="/legal#mentions">Mentions légales</Link>
            <Link href="/legal#confidentialite">Confidentialité</Link>
            <Link href="/legal#conditions">Conditions générales</Link>
          </nav>
          <span>Paiement sécurisé · PayPal, Carte bancaire &amp; Apple Pay</span>
        </div>
      </footer>

      {selectedProduct && (
        <div className="detail-backdrop" onMouseDown={(event) => {
          if (event.target === event.currentTarget) setSelectedProduct(null);
        }}>
          <section className="product-detail" role="dialog" aria-modal="true" aria-labelledby="detail-title">
            <button type="button" className="detail-close icon-button" aria-label="Fermer la fiche produit" onClick={() => setSelectedProduct(null)}><X size={21} /></button>
            <div className="detail-image">
              <Image
                src={selectedProduct.image}
                alt={selectedProduct.name}
                fill
                sizes="(max-width: 520px) 100vw, 50vw"
              />
              {selectedProduct.badge && <span className="product-badge">{selectedProduct.badge}</span>}
              <span className={`availability-badge ${selectedProduct.stock > 0 ? "is-available" : "is-unavailable"}`}>
                {selectedProduct.stock > 0 ? "Disponible" : "Indisponible"}
              </span>
            </div>
            <div className="detail-content">
              <span className="eyebrow"><span /> {selectedProduct.brand} · {families.find((family) => family.id === selectedProduct.familyId)?.shortName}</span>
              <h2 id="detail-title">{selectedProduct.name}</h2>
              <div className="detail-rating"><Star size={15} fill="currentColor" /> {selectedProduct.rating} <span>({selectedProduct.reviews} avis)</span></div>
              <p className="detail-description">{selectedProduct.description}</p>
              <p className="detail-spec-label">LES DÉTAILS</p>
              <ul className="detail-features">
                {selectedProduct.features.map((feature) => <li key={feature}><Check size={15} />{feature}</li>)}
              </ul>
              <div className="detail-meta"><span>Public</span><b>{selectedProduct.audience}</b></div>
              <div className="detail-meta"><span>Couleur</span><b>{selectedProduct.color}</b></div>
              <div className="detail-meta"><span>Disponibilité</span><b>{selectedProduct.stock > 0 ? "Disponible" : "Indisponible"}</b></div>
              <div className="detail-purchase">
                <div className="product-price"><b>{formatPrice(selectedProduct.price)}</b>{selectedProduct.previousPrice && <del>{formatPrice(selectedProduct.previousPrice)}</del>}</div>
                <button type="button" className="button button-navy" disabled={selectedProduct.stock < 1} onClick={() => {
                  addToCart(selectedProduct.id);
                  setSelectedProduct(null);
                }}><ShoppingBag size={16} /> Ajouter au panier</button>
              </div>
            </div>
          </section>
        </div>
      )}

      {cartOpen && (
        <div className="drawer-backdrop" onMouseDown={(event) => {
          if (event.target === event.currentTarget) setCartOpen(false);
        }}>
          <aside className="cart-drawer" role="dialog" aria-modal="true" aria-labelledby="cart-title">
            <div className="drawer-heading">
              <div>
                <span className="eyebrow">
                  <span />{" "}
                  {checkoutStep === "auth"
                    ? "CONNEXION REQUISE"
                    : checkoutStep === "validate"
                      ? "ÉTAPE 1/2 · VALIDATION"
                      : checkoutStep === "payment"
                        ? "ÉTAPE 2/2 · PAIEMENT"
                        : checkoutStep === "confirmed"
                          ? "COMMANDE CONFIRMÉE"
                          : "VOTRE SÉLECTION"}
                </span>
                <h2 id="cart-title">
                  {checkoutStep === "auth"
                    ? "Connectez-vous"
                    : checkoutStep === "validate"
                      ? "Valider la commande"
                      : checkoutStep === "payment"
                        ? "Mode de paiement"
                        : checkoutStep === "confirmed"
                          ? "Merci pour votre achat"
                          : <>Votre panier <span>({cartCount})</span></>}
                </h2>
              </div>
              <button type="button" className="icon-button" aria-label="Fermer le panier" onClick={() => setCartOpen(false)}><X size={21} /></button>
            </div>

            {checkoutStep === "confirmed" && confirmedOrder ? (
              <div className="checkout-confirmation" role="status">
                <div className="confirmation-badge"><Check size={30} /></div>
                <h3>Commande validée avec succès !</h3>
                <p>Merci <b>{confirmedOrder.customerName}</b>, votre commande est enregistrée.</p>
                <div className={`confirmation-email-banner ${confirmedOrder.emailConfirmation?.sent ? "" : "is-pending"}`}>
                  <Mail size={16} />
                  <span>
                    {confirmedOrder.emailConfirmation?.sent ? (
                      <>E-mail de confirmation envoyé à <b>{confirmedOrder.emailConfirmation.to}</b></>
                    ) : confirmedOrder.emailConfirmation?.mode === "error" ? (
                      <>Échec d&apos;envoi automatique ({confirmedOrder.emailConfirmation.error})</>
                    ) : confirmedOrder.emailConfirmation?.mode === "ethereal" ? (
                      <>E-mail généré pour <b>{confirmedOrder.customerEmail}</b> (boîte de test SMTP prête)</>
                    ) : (
                      <>Reçu de confirmation prêt pour <b>{confirmedOrder.customerEmail}</b></>
                    )}
                  </span>
                </div>
                {confirmedOrder.emailConfirmation?.previewUrl && (
                  <a
                    className="email-mailto-link"
                    href={confirmedOrder.emailConfirmation.previewUrl}
                    target="_blank"
                    rel="noreferrer"
                  >
                    <Mail size={14} /> Ouvrir l&apos;e-mail SMTP généré (nouvel onglet)
                  </a>
                )}
                {!confirmedOrder.emailConfirmation?.sent && confirmedOrder.emailConfirmation && (
                  <a
                    className="email-mailto-link"
                    href={`mailto:${encodeURIComponent(confirmedOrder.emailConfirmation.to)}?subject=${encodeURIComponent(confirmedOrder.emailConfirmation.subject)}&body=${encodeURIComponent(confirmedOrder.emailConfirmation.body)}`}
                  >
                    <Mail size={14} /> Envoyer le reçu par e-mail maintenant
                  </a>
                )}
                <div className="confirmation-receipt">
                  <div><span>Référence</span><b>{confirmedOrder.id}</b></div>
                  <div><span>Mode de paiement</span><b>{getPaymentMethodLabel(confirmedOrder.paymentMethod)}</b></div>
                  <div><span>Adresse</span><b>{confirmedOrder.address}{confirmedOrder.postalCode ? `, ${confirmedOrder.postalCode}` : ""} {confirmedOrder.city}</b></div>
                  <div><span>Délai de livraison</span><b>72 heures maximum</b></div>
                  <div><span>Total payé</span><b>{formatPrice(confirmedOrder.total)}</b></div>
                </div>
                {confirmedOrder.emailConfirmation && (
                  <div className="email-preview-wrap">
                    <button
                      type="button"
                      className="email-preview-toggle"
                      onClick={() => setShowEmailPreview((visible) => !visible)}
                    >
                      {showEmailPreview ? "Masquer l’e-mail de confirmation" : "Voir le détail de l’e-mail envoyé"}
                    </button>
                    {showEmailPreview && (
                      <div className="email-preview-box">
                        <small><b>À :</b> {confirmedOrder.emailConfirmation.to}</small>
                        <small><b>Objet :</b> {confirmedOrder.emailConfirmation.subject}</small>
                        <pre>{confirmedOrder.emailConfirmation.body}</pre>
                      </div>
                    )}
                  </div>
                )}
                <button type="button" className="button button-navy checkout-button" onClick={() => {
                  setConfirmedOrder(null);
                  setShowEmailPreview(false);
                  setCheckoutStep("cart");
                  setCartOpen(false);
                }}>Continuer mes achats <ArrowRight size={16} /></button>
              </div>
            ) : cartEntries.length === 0 ? (
              <div className="empty-cart">
                <ShoppingBag size={32} />
                <h3>Votre panier attend son premier défi.</h3>
                <p>Découvrez notre sélection et trouvez votre prochain essentiel.</p>
                <button
                  type="button"
                  className="button button-navy"
                  onClick={() => {
                    setCartOpen(false);
                    resetCatalogFilters();
                    document.getElementById("catalogue")?.scrollIntoView({ behavior: "smooth" });
                  }}
                >
                  Continuer mes achats <ArrowRight size={16} />
                </button>
              </div>
            ) : checkoutStep === "auth" ? (
              <div className="checkout-step-body">
                <button type="button" className="checkout-back" onClick={() => setCheckoutStep("cart")}>
                  <ArrowLeft size={15} /> Retour au panier
                </button>
                <div className="checkout-notice">
                  <Lock size={16} />
                  <span>Veuillez vous connecter ou créer un compte avant de finaliser votre achat.</span>
                </div>
                <div className="auth-tabs" role="tablist">
                  <button
                    type="button"
                    role="tab"
                    aria-selected={authMode === "login"}
                    className={authMode === "login" ? "is-active" : ""}
                    onClick={() => { setAuthMode("login"); setAuthError(""); }}
                  >
                    Se connecter
                  </button>
                  <button
                    type="button"
                    role="tab"
                    aria-selected={authMode === "register"}
                    className={authMode === "register" ? "is-active" : ""}
                    onClick={() => { setAuthMode("register"); setAuthError(""); }}
                  >
                    Créer un compte
                  </button>
                </div>
                <form className="checkout-form" onSubmit={(event) => handleAuthSubmit(event, true)}>
                  {authMode === "register" && (
                    <label className="checkout-field">
                      <span>Nom complet</span>
                      <input
                        type="text"
                        required
                        placeholder="Ex. Hazem Ben Ali"
                        value={authName}
                        onChange={(event) => setAuthName(event.target.value)}
                      />
                    </label>
                  )}
                  <label className="checkout-field">
                    <span>Adresse e-mail</span>
                    <input
                      type="email"
                      required
                      placeholder="nom@exemple.com"
                      value={authEmail}
                      onChange={(event) => setAuthEmail(event.target.value)}
                    />
                  </label>
                  <label className="checkout-field">
                    <span>Mot de passe</span>
                    <input
                      type="password"
                      required
                      minLength={4}
                      placeholder="••••••••"
                      value={authPassword}
                      onChange={(event) => setAuthPassword(event.target.value)}
                    />
                  </label>
                  {authError && <p className="checkout-error" role="alert">{authError}</p>}
                  <button type="submit" className="button button-navy checkout-button">
                    {authMode === "login" ? "Se connecter et continuer" : "Créer mon compte et continuer"}
                    <ArrowRight size={16} />
                  </button>
                </form>
              </div>
            ) : checkoutStep === "validate" ? (
              <form className="checkout-step-body" onSubmit={validateOrderAndContinue} noValidate>
                <button type="button" className="checkout-back" onClick={() => { setCheckoutError(""); setCheckoutStep("cart"); }}>
                  <ArrowLeft size={15} /> Retour au panier
                </button>
                {currentUser && (
                  <div className="connected-user-bar">
                    <div>
                      <User size={15} />
                      <span>Connecté : <b>{currentUser.name}</b> ({currentUser.email})</span>
                    </div>
                    <button type="button" onClick={handleLogout}>Changer</button>
                  </div>
                )}
                <p className="required-fields-hint">* Tous les champs ci-dessous sont obligatoires pour valider votre commande.</p>
                <div className="checkout-fields-scroll">
                  <label className="checkout-field">
                    <span>Adresse de livraison *</span>
                    <input
                      type="text"
                      required
                      placeholder="Numéro, rue, avenue..."
                      value={shippingAddress}
                      onChange={(event) => {
                        setShippingAddress(event.target.value);
                        setCheckoutError("");
                      }}
                    />
                  </label>
                  <div className="checkout-row-2">
                    <label className="checkout-field">
                      <span>Code postal *</span>
                      <input
                        type="text"
                        required
                        placeholder="Ex. 1000 / 75001"
                        value={shippingPostalCode}
                        onChange={(event) => {
                          setShippingPostalCode(event.target.value);
                          setCheckoutError("");
                        }}
                      />
                    </label>
                    <label className="checkout-field">
                      <span>Ville *</span>
                      <input
                        type="text"
                        required
                        placeholder="Tunis, Paris, Lyon..."
                        value={shippingCity}
                        onChange={(event) => {
                          setShippingCity(event.target.value);
                          setCheckoutError("");
                        }}
                      />
                    </label>
                  </div>
                  <label className="checkout-field">
                    <span>Téléphone *</span>
                    <input
                      type="tel"
                      required
                      placeholder="+216 / +33 ..."
                      value={shippingPhone}
                      onChange={(event) => {
                        setShippingPhone(event.target.value);
                        setCheckoutError("");
                      }}
                    />
                  </label>
                  <div className="delivery-options">
                    <span className="checkout-section-label">Mode de livraison (délai max 72h) *</span>
                    <label className={`delivery-option ${deliveryMethod === "standard" ? "is-selected" : ""}`}>
                      <input
                        type="radio"
                        name="deliveryMethod"
                        checked={deliveryMethod === "standard"}
                        onChange={() => setDeliveryMethod("standard")}
                      />
                      <span>
                        <b>Livraison Standard (48h–72h max)</b>
                        <small>{cartTotal >= 80 ? "Offerte dès 80 €" : "5,90 €"}</small>
                      </span>
                    </label>
                    <label className={`delivery-option ${deliveryMethod === "express" ? "is-selected" : ""}`}>
                      <input
                        type="radio"
                        name="deliveryMethod"
                        checked={deliveryMethod === "express"}
                        onChange={() => setDeliveryMethod("express")}
                      />
                      <span>
                        <b>Livraison Express (24h–48h max)</b>
                        <small>9,90 €</small>
                      </span>
                    </label>
                  </div>
                </div>
                {checkoutError && <p className="checkout-error" role="alert">{checkoutError}</p>}
                <div className="cart-summary">
                  <div><span>Sous-total ({cartCount} art.)</span><b>{formatPrice(cartTotal)}</b></div>
                  <div className="summary-subrow"><span>Livraison</span><b>{shippingFee === 0 ? "Gratuite" : formatPrice(shippingFee)}</b></div>
                  <div className="summary-total"><span>Total à payer</span><b>{formatPrice(orderTotal)}</b></div>
                  <div className="checkout-actions-row">
                    <button type="button" className="button button-outline-dark checkout-back-btn" onClick={() => { setCheckoutError(""); setCheckoutStep("cart"); }}>
                      <ArrowLeft size={15} /> Retour
                    </button>
                    <button type="submit" className="button button-navy checkout-button">
                      Valider et choisir le paiement <ArrowRight size={16} />
                    </button>
                  </div>
                </div>
              </form>
            ) : checkoutStep === "payment" ? (
              <form className="checkout-step-body" onSubmit={submitOrderPayment} noValidate>
                <button type="button" className="checkout-back" onClick={() => { setCheckoutError(""); setCheckoutStep("validate"); }}>
                  <ArrowLeft size={15} /> Retour à la livraison pour vérifier
                </button>
                <p className="required-fields-hint">* Sélectionnez un mode de paiement et remplissez tous les champs obligatoires.</p>
                <div className="checkout-fields-scroll">
                  <span className="checkout-section-label">Choisissez votre mode de paiement *</span>
                  <div className="payment-methods">
                    {PAYMENT_METHODS.map((method) => {
                      const isSelected = paymentMethod === method.id;
                      return (
                        <div className={`payment-option-wrap ${isSelected ? "is-selected" : ""}`} key={method.id}>
                          <label className={`payment-option ${isSelected ? "is-selected" : ""}`}>
                            <input
                              type="radio"
                              name="paymentMethod"
                              value={method.id}
                              checked={isSelected}
                              onChange={() => {
                                setPaymentMethod(method.id);
                                setCheckoutError("");
                              }}
                            />
                            <span className="payment-icon">
                              {method.id === "paypal" && <Wallet size={18} />}
                              {method.id === "card" && <CreditCard size={18} />}
                              {(method.id === "apple_pay" || method.id === "google_pay") && <Smartphone size={18} />}
                              {method.id === "cash_on_delivery" && <Banknote size={18} />}
                            </span>
                            <span className="payment-copy">
                              <b>
                                {method.label}
                                {method.badge && <em className="payment-badge">{method.badge}</em>}
                              </b>
                              <small>{method.description}</small>
                            </span>
                          </label>

                          {isSelected && method.id === "paypal" && (
                            <div className="payment-subform">
                              <label className="checkout-field">
                                <span>E-mail du compte PayPal *</span>
                                <input
                                  type="email"
                                  required
                                  placeholder="votre-email@paypal.com"
                                  value={paypalEmail}
                                  onChange={(event) => {
                                    setPaypalEmail(event.target.value);
                                    setCheckoutError("");
                                  }}
                                />
                              </label>
                            </div>
                          )}

                          {isSelected && method.id === "card" && (
                            <div className="payment-subform">
                              <label className="checkout-field">
                                <span>Nom du titulaire de la carte *</span>
                                <input
                                  type="text"
                                  required
                                  placeholder="Ex. HAZEM KHALED"
                                  value={cardHolder}
                                  onChange={(event) => {
                                    setCardHolder(event.target.value);
                                    setCheckoutError("");
                                  }}
                                />
                              </label>
                              <label className="checkout-field">
                                <span>Numéro de carte (16 chiffres) *</span>
                                <input
                                  type="text"
                                  inputMode="numeric"
                                  required
                                  maxLength={19}
                                  placeholder="4532 1234 5678 8910"
                                  value={cardNumber}
                                  onChange={(event) => {
                                    setCardNumber(formatCardNumberInput(event.target.value));
                                    setCheckoutError("");
                                  }}
                                />
                              </label>
                              <div className="checkout-row-2">
                                <label className="checkout-field">
                                  <span>Expiration (MM/AA) *</span>
                                  <input
                                    type="text"
                                    inputMode="numeric"
                                    required
                                    maxLength={5}
                                    placeholder="12/28"
                                    value={cardExpiry}
                                    onChange={(event) => {
                                      setCardExpiry(formatCardExpiryInput(event.target.value));
                                      setCheckoutError("");
                                    }}
                                  />
                                </label>
                                <label className="checkout-field">
                                  <span>Code CVV *</span>
                                  <input
                                    type="password"
                                    inputMode="numeric"
                                    required
                                    maxLength={4}
                                    placeholder="123"
                                    value={cardCvv}
                                    onChange={(event) => {
                                      setCardCvv(event.target.value.replace(/\D/g, "").slice(0, 4));
                                      setCheckoutError("");
                                    }}
                                  />
                                </label>
                              </div>
                            </div>
                          )}

                          {isSelected && (method.id === "apple_pay" || method.id === "google_pay") && (
                            <div className="payment-subform">
                              <label className="checkout-field">
                                <span>Identifiant ou e-mail {method.label} *</span>
                                <input
                                  type="email"
                                  required
                                  placeholder={`votre-compte@${method.id === "apple_pay" ? "icloud.com" : "gmail.com"}`}
                                  value={walletAccount}
                                  onChange={(event) => {
                                    setWalletAccount(event.target.value);
                                    setCheckoutError("");
                                  }}
                                />
                              </label>
                            </div>
                          )}

                          {isSelected && method.id === "cash_on_delivery" && (
                            <div className="payment-subform">
                              <label className="cod-confirm-check">
                                <input
                                  type="checkbox"
                                  checked={codConfirmed}
                                  onChange={(event) => {
                                    setCodConfirmed(event.target.checked);
                                    setCheckoutError("");
                                  }}
                                />
                                <span>Je confirme régler {formatPrice(orderTotal)} à la réception (livraison sous 72h max). *</span>
                              </label>
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>

                {checkoutError && (
                  <div className="checkout-error-box" role="alert">
                    <p className="checkout-error">{checkoutError}</p>
                    <button
                      type="button"
                      className="checkout-error-back"
                      onClick={() => {
                        setCheckoutError("");
                        setCheckoutStep("validate");
                      }}
                    >
                      <ArrowLeft size={13} /> Revenir à l&apos;étape précédente pour vérifier
                    </button>
                  </div>
                )}
                <div className="cart-summary">
                  <div className="summary-total"><span>Montant total</span><b>{formatPrice(orderTotal)}</b></div>
                  <p><ShieldCheck size={14} /> Paiement chiffré · Livraison max 72h · Confirmation par e-mail</p>
                  <div className="checkout-actions-row">
                    <button
                      type="button"
                      className="button button-outline-dark checkout-back-btn"
                      onClick={() => {
                        setCheckoutError("");
                        setCheckoutStep("validate");
                      }}
                    >
                      <ArrowLeft size={15} /> Retour
                    </button>
                    <button type="submit" className="button button-orange checkout-button" disabled={checkoutSubmitting}>
                      {checkoutSubmitting ? "Validation…" : `Confirmer et payer ${formatPrice(orderTotal)}`}
                      <ArrowRight size={16} />
                    </button>
                  </div>
                </div>
              </form>
            ) : (
              <>
                <div className="cart-items">
                  {cartEntries.map((product) => (
                    <div className="cart-item" key={product.id}>
                      <div className="cart-item-image"><Image src={product.image} alt="" fill sizes="78px" /></div>
                      <div className="cart-item-details">
                        <span className="product-brand">{product.brand}</span>
                        <b>{product.name}</b>
                        <span>{formatPrice(product.price)}</span>
                        <div className="quantity-control">
                          <button type="button" aria-label={`Retirer une unité de ${product.name}`} onClick={() => changeQuantity(product.id, -1)}><Minus size={13} /></button>
                          <span>{cart[product.id]}</span>
                          <button type="button" aria-label={`Ajouter une unité de ${product.name}`} disabled={cart[product.id] >= product.stock} onClick={() => changeQuantity(product.id, 1)}><Plus size={13} /></button>
                        </div>
                      </div>
                      <button type="button" className="remove-item" aria-label={`Supprimer ${product.name}`} onClick={() => setCart((current) => {
                        const next = { ...current };
                        delete next[product.id];
                        return next;
                      })}><X size={16} /></button>
                    </div>
                  ))}
                </div>
                <div className="cart-summary">
                  <div><span>Sous-total</span><b>{formatPrice(cartTotal)}</b></div>
                  {loyaltyDiscountAmount > 0 && (
                    <div className="summary-subrow summary-loyalty">
                      <span>Remise fidélité ({loyaltyInfo?.tier} -{Math.round(loyaltyDiscountRate * 100)}%)</span>
                      <b>-{formatPrice(loyaltyDiscountAmount)}</b>
                    </div>
                  )}
                  <p><Check size={14} /> {discountedCartTotal >= 80 ? "Livraison standard offerte" : "Livraison offerte dès 80 €"} · +{earnedLoyaltyPoints} pts fidélité</p>
                  <button type="button" className="button button-navy checkout-button" onClick={startCheckout}>
                    {currentUser ? "Passer la commande" : "Se connecter et commander"} <ArrowRight size={16} />
                  </button>
                  <small>
                    {currentUser
                      ? `Connecté en tant que ${currentUser.name} · PayPal, Carte & Apple Pay`
                      : "Connexion requise à l’étape suivante · PayPal, Carte & Apple Pay"}
                  </small>
                </div>
              </>
            )}
          </aside>
        </div>
      )}

      {accountModalOpen && (
        <div className="detail-backdrop" onMouseDown={(event) => {
          if (event.target === event.currentTarget) setAccountModalOpen(false);
        }}>
          <section className={`account-modal ${currentUser ? "is-wide" : ""}`} role="dialog" aria-modal="true" aria-labelledby="account-modal-title">
            <button type="button" className="detail-close icon-button" aria-label="Fermer" onClick={() => setAccountModalOpen(false)}>
              <X size={20} />
            </button>
            <div className="account-modal-header">
              <span className="eyebrow"><span /> ESPACE CLIENT ATLAS 360</span>
              <h2 id="account-modal-title">
                {currentUser
                  ? `Bonjour, ${currentUser.name}`
                  : authMode === "register"
                    ? "Créer votre compte"
                    : "Connexion à votre compte"}
              </h2>
              {!currentUser && (
                <p className="account-modal-subtitle">
                  {authMode === "register"
                    ? "Rejoignez ATLAS 360 pour commander en un clic et suivre vos achats."
                    : "Accédez à votre panier, vos moyens de paiement et votre historique d’achats."}
                </p>
              )}
            </div>
            {currentUser ? (
              <div className="account-connected-card">
                <div className="account-profile-banner">
                  <div className="account-avatar" aria-hidden="true">
                    {currentUser.avatar ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={currentUser.avatar} alt="" />
                    ) : (
                      currentUser.name
                        .split(/\s+/)
                        .slice(0, 2)
                        .map((part) => part[0]?.toUpperCase() ?? "")
                        .join("")
                    )}
                  </div>
                  <div className="account-profile-info">
                    <b>{currentUser.name}</b>
                    <span>{currentUser.email}</span>
                    {(currentUser.phone || currentUser.city) && (
                      <small>{[currentUser.phone, currentUser.city].filter(Boolean).join(" · ")}</small>
                    )}
                  </div>
                  <div className="account-banner-actions">
                    <button
                      type="button"
                      className="account-edit-pill"
                      onClick={() => (editingProfile ? setEditingProfile(false) : openEditProfile())}
                    >
                      <Pencil size={13} /> {editingProfile ? "Annuler" : "Modifier"}
                    </button>
                    <button type="button" className="account-logout-pill" onClick={handleLogout}>
                      <LogOut size={14} /> Déconnexion
                    </button>
                  </div>
                </div>

                {profileSaveMessage && !editingProfile && (
                  <p className="profile-save-toast" role="status">{profileSaveMessage}</p>
                )}

                {editingProfile && (
                  <form className="edit-profile-card" onSubmit={handleProfileSave}>
                    <div className="edit-profile-avatar-row">
                      <div className="account-avatar is-preview">
                        {profileAvatar ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img src={profileAvatar} alt="" />
                        ) : (
                          (profileName || currentUser.name)
                            .split(/\s+/)
                            .slice(0, 2)
                            .map((part) => part[0]?.toUpperCase() ?? "")
                            .join("")
                        )}
                      </div>
                      <div className="edit-profile-photo-actions">
                        <label className="upload-avatar-btn">
                          <Camera size={14} /> Changer la photo
                          <input type="file" accept="image/*" onChange={handleProfileAvatarChange} />
                        </label>
                        {profileAvatar && (
                          <button type="button" className="remove-avatar-btn" onClick={() => setProfileAvatar("")}>
                            Supprimer
                          </button>
                        )}
                      </div>
                    </div>
                    <div className="checkout-row-2">
                      <label className="checkout-field">
                        <span>Nom complet *</span>
                        <input type="text" required value={profileName} onChange={(e) => setProfileName(e.target.value)} />
                      </label>
                      <label className="checkout-field">
                        <span>Adresse e-mail *</span>
                        <input type="email" required value={profileEmail} onChange={(e) => setProfileEmail(e.target.value)} />
                      </label>
                    </div>
                    <div className="checkout-row-2">
                      <label className="checkout-field">
                        <span>Téléphone</span>
                        <input type="tel" placeholder="+216 / +33..." value={profilePhone} onChange={(e) => setProfilePhone(e.target.value)} />
                      </label>
                      <label className="checkout-field">
                        <span>Ville</span>
                        <input type="text" placeholder="Tunis, Médenine, Paris..." value={profileCity} onChange={(e) => setProfileCity(e.target.value)} />
                      </label>
                    </div>
                    <div className="checkout-row-2">
                      <label className="checkout-field">
                        <span>Adresse</span>
                        <input type="text" placeholder="Rue, avenue..." value={profileAddress} onChange={(e) => setProfileAddress(e.target.value)} />
                      </label>
                      <label className="checkout-field">
                        <span>Code postal</span>
                        <input type="text" placeholder="4100 / 75001" value={profilePostalCode} onChange={(e) => setProfilePostalCode(e.target.value)} />
                      </label>
                    </div>
                    {profileSaveMessage && <p className="checkout-error">{profileSaveMessage}</p>}
                    <button type="submit" className="button button-navy checkout-button">
                      Enregistrer les modifications <Check size={16} />
                    </button>
                  </form>
                )}

                {loyaltyInfo && (
                  <div className={`loyalty-card tier-${loyaltyInfo.tier.toLowerCase()}`}>
                    <div className="loyalty-card-top">
                      <div>
                        <span className="loyalty-brand">CARTE DE FIDÉLITÉ · ATLAS 360</span>
                        <b className="loyalty-tier-title">
                          <Award size={16} /> Statut {loyaltyInfo.tier}
                        </b>
                      </div>
                      <span className="loyalty-points-pill">
                        <Sparkles size={13} /> {loyaltyInfo.points} pts
                      </span>
                    </div>
                    <div className="loyalty-card-middle">
                      <div className="loyalty-chip" aria-hidden="true" />
                      <div className="loyalty-member-meta">
                        <small>N° MEMBRE</small>
                        <b>{loyaltyInfo.cardNumber}</b>
                      </div>
                    </div>
                    <div className="loyalty-progress-wrap">
                      <div className="loyalty-progress-label">
                        <span>{loyaltyInfo.benefit}</span>
                        {loyaltyInfo.points < 10000 ? (
                          <b>Encore {loyaltyInfo.pointsToCheque} pts → Chèque 100 €</b>
                        ) : (
                          <b>Chèque 100 € débloqué !</b>
                        )}
                      </div>
                      <div className="loyalty-progress-track">
                        <span style={{ width: `${loyaltyInfo.chequeProgress}%` }} />
                      </div>
                    </div>
                    {loyaltyInfo.points >= 10000 && (
                      <form className="loyalty-cheque-box" onSubmit={sendLoyaltyCheque}>
                        <div className="loyalty-cheque-header">
                          <Gift size={16} />
                          <b>Chèque Cadeau Gratuit 100,00 € débloqué !</b>
                        </div>
                        <p>Envoyez votre chèque cadeau officiel (avec logo et signature ATLAS 360) par e-mail au destinataire de votre choix :</p>
                        <div className="loyalty-cheque-row">
                          <input
                            type="email"
                            placeholder={currentUser.email}
                            value={chequeRecipientEmail}
                            onChange={(e) => setChequeRecipientEmail(e.target.value)}
                          />
                          <button type="submit" disabled={chequeSending}>
                            <Mail size={14} /> {chequeSending ? "Envoi…" : "Envoyer Chèque 100 €"}
                          </button>
                        </div>
                        {chequeFeedback && (
                          <p className={`cheque-feedback ${chequeFeedback.type === "error" ? "is-error" : "is-success"}`}>
                            {chequeFeedback.text}
                          </p>
                        )}
                      </form>
                    )}
                    <div className="loyalty-card-footer">
                      <span>Titulaire : <b>{currentUser.name}</b></span>
                      <span>10 000 pts = Chèque 100 €</span>
                    </div>
                  </div>
                )}

                <div className="account-stats-grid">
                  <div className="account-stat-box">
                    <span>Commandes passées</span>
                    <b>{userOrders.length}</b>
                  </div>
                  <div className="account-stat-box">
                    <span>Total des achats</span>
                    <b>{formatPrice(userOrders.reduce((sum, order) => sum + order.total, 0))}</b>
                  </div>
                </div>

                <div className="order-history-section">
                  <div className="order-history-heading">
                    <History size={16} />
                    <h3>Historique des achats</h3>
                  </div>
                  {userOrders.length === 0 ? (
                    <div className="order-history-empty">
                      <PackageCheck size={24} />
                      <p>Aucun achat enregistré pour ce compte pour le moment.</p>
                      <button
                        type="button"
                        className="button button-navy"
                        onClick={() => {
                          setAccountModalOpen(false);
                          document.getElementById("catalogue")?.scrollIntoView({ behavior: "smooth" });
                        }}
                      >
                        Découvrir le catalogue <ArrowRight size={15} />
                      </button>
                    </div>
                  ) : (
                    <div className="order-history-list">
                      {userOrders.map((order) => (
                        <article className="order-history-card" key={order.id}>
                          <div className="order-history-top">
                            <div>
                              <b>{order.id}</b>
                              <small>
                                {new Date(order.createdAt).toLocaleDateString("fr-FR", {
                                  day: "2-digit",
                                  month: "short",
                                  year: "numeric",
                                })} · {getPaymentMethodLabel(order.paymentMethod)}
                              </small>
                            </div>
                            <span className={`order-history-status ${order.deliveryStatus === "cancelled" ? "is-cancelled" : ""}`}>
                              {order.deliveryStatus === "cancelled"
                                ? "Annulée"
                                : order.deliveryStatus === "delivered"
                                  ? "Bien livrée"
                                  : "Confirmée"}
                            </span>
                          </div>
                          {order.items && order.items.length > 0 && (
                            <ul className="order-history-items">
                              {order.items.map((item) => (
                                <li key={`${order.id}-${item.id}`}>
                                  <span>{item.quantity}× {item.name}</span>
                                  <b>{formatPrice(item.price * item.quantity)}</b>
                                </li>
                              ))}
                            </ul>
                          )}
                          <div className="order-history-bottom">
                            <span>Livraison : {order.city} · Total : <b>{formatPrice(order.total)}</b></span>
                            <div className="order-history-btns">
                              {order.deliveryStatus !== "cancelled" && order.deliveryStatus !== "delivered" && (
                                <button
                                  type="button"
                                  className="order-cancel-btn"
                                  onClick={() => cancelOrderFromHistory(order)}
                                >
                                  <XCircle size={13} /> Annuler
                                </button>
                              )}
                              {order.items && order.items.length > 0 && (
                                <button
                                  type="button"
                                  className="order-reorder-btn"
                                  onClick={() => reorderFromHistory(order)}
                                >
                                  <RotateCcw size={13} /> Recommander
                                </button>
                              )}
                            </div>
                          </div>
                        </article>
                      ))}
                    </div>
                  )}
                </div>

                <div className="account-actions-row">
                  <button
                    type="button"
                    className="button button-navy"
                    onClick={() => {
                      setAccountModalOpen(false);
                      setCartOpen(true);
                    }}
                  >
                    <ShoppingBag size={16} /> Voir mon panier ({cartCount})
                  </button>
                </div>
              </div>
            ) : (
              <>
                <div className="auth-tabs" role="tablist">
                  <button
                    type="button"
                    role="tab"
                    aria-selected={authMode === "login"}
                    className={authMode === "login" ? "is-active" : ""}
                    onClick={() => { setAuthMode("login"); setAuthError(""); }}
                  >
                    Se connecter
                  </button>
                  <button
                    type="button"
                    role="tab"
                    aria-selected={authMode === "register"}
                    className={authMode === "register" ? "is-active" : ""}
                    onClick={() => { setAuthMode("register"); setAuthError(""); }}
                  >
                    Créer un compte
                  </button>
                </div>
                <form className="checkout-form" onSubmit={(event) => handleAuthSubmit(event, false)}>
                  {authMode === "register" && (
                    <label className="checkout-field">
                      <span>Nom complet</span>
                      <div className="input-with-icon">
                        <User size={15} aria-hidden="true" />
                        <input
                          type="text"
                          required
                          placeholder="Ex. Hazem Khaled"
                          value={authName}
                          onChange={(event) => setAuthName(event.target.value)}
                        />
                      </div>
                    </label>
                  )}
                  <label className="checkout-field">
                    <span>Adresse e-mail</span>
                    <div className="input-with-icon">
                      <Mail size={15} aria-hidden="true" />
                      <input
                        type="email"
                        required
                        placeholder="nom@exemple.com"
                        value={authEmail}
                        onChange={(event) => setAuthEmail(event.target.value)}
                      />
                    </div>
                  </label>
                  <label className="checkout-field">
                    <span>Mot de passe</span>
                    <div className="input-with-icon">
                      <Lock size={15} aria-hidden="true" />
                      <input
                        type={showAuthPassword ? "text" : "password"}
                        required
                        minLength={4}
                        placeholder="••••••••"
                        value={authPassword}
                        onChange={(event) => setAuthPassword(event.target.value)}
                      />
                      <button
                        type="button"
                        className="password-toggle-btn"
                        aria-label={showAuthPassword ? "Masquer le mot de passe" : "Afficher le mot de passe"}
                        onClick={() => setShowAuthPassword((visible) => !visible)}
                      >
                        {showAuthPassword ? <EyeOff size={15} /> : <Eye size={15} />}
                      </button>
                    </div>
                  </label>
                  {authError && <p className="checkout-error" role="alert">{authError}</p>}
                  <button type="submit" className="button button-navy checkout-button">
                    {authMode === "login" ? "Se connecter" : "Créer mon compte"} <ArrowRight size={16} />
                  </button>
                </form>
              </>
            )}
          </section>
        </div>
      )}
      {notificationsOpen && (
        <div className="detail-backdrop" onMouseDown={(event) => {
          if (event.target === event.currentTarget) setNotificationsOpen(false);
        }}>
          <section className="notifications-modal" role="dialog" aria-modal="true" aria-labelledby="notifications-modal-title">
            <button type="button" className="detail-close icon-button" aria-label="Fermer les notifications" onClick={() => setNotificationsOpen(false)}>
              <X size={20} />
            </button>
            <div className="account-modal-header">
              <span className="eyebrow"><span /> SUIVI &amp; RAPPELS EN TEMPS RÉEL</span>
              <div className="notifications-title-row">
                <h2 id="notifications-modal-title">Vos notifications</h2>
                {currentUser && unreadNotificationsCount > 0 && (
                  <button type="button" className="mark-all-read-btn" onClick={markAllNotificationsRead}>
                    <CheckCheck size={14} /> Tout marquer lu
                  </button>
                )}
              </div>
            </div>

            {!currentUser ? (
              <div className="notifications-empty">
                <Bell size={30} />
                <h3>Connectez-vous pour voir vos notifications</h3>
                <p>Recevez vos rappels de livraison (72h, 48h, 24h restantes) par e-mail et alerte téléphone.</p>
                <button
                  type="button"
                  className="button button-navy"
                  onClick={() => {
                    setNotificationsOpen(false);
                    setAccountModalOpen(true);
                  }}
                >
                  <User size={16} /> Se connecter
                </button>
              </div>
            ) : (
              <div className="notifications-body">
                <div className="notification-sender-card">
                  <div className="notification-sender-heading">
                    <Clock size={15} />
                    <b>Suivi automatique actif (envoi auto chaque 24h)</b>
                  </div>
                  <p className="auto-notif-desc">
                    Le site envoie automatiquement un e-mail de rappel à <b>{currentUser.email}</b> toutes les 24 heures (<b>72h</b> → <b>48h</b> → <b>24h</b>) ainsi que la notification finale dès que la commande est <b>bien livrée</b> ou <b>non livrée</b>.
                  </p>
                  {userOrders.length > 0 && (
                    <div className="auto-orders-status-list">
                      {userOrders.slice(0, 3).map((order) => {
                        const status = order.deliveryStatus ?? "in_transit";
                        return (
                          <div className="auto-order-status-row" key={`status-${order.id}`}>
                            <div>
                              <b>{order.id}</b>
                              <small>
                                {status === "delivered"
                                  ? "Bien livrée · E-mail envoyé"
                                  : status === "not_delivered"
                                    ? "Non livrée · Alerte envoyée"
                                    : "En cours · Rappel auto 24h"}
                              </small>
                            </div>
                            <div className="auto-order-status-actions">
                              <button
                                type="button"
                                className={`status-action-btn is-delivered ${status === "delivered" ? "is-active" : ""}`}
                                disabled={notificationSending || status === "delivered"}
                                onClick={() => void updateOrderDeliveryStatus(order, "delivered")}
                              >
                                Bien livrée
                              </button>
                              <button
                                type="button"
                                className={`status-action-btn is-not-delivered ${status === "not_delivered" ? "is-active" : ""}`}
                                disabled={notificationSending || status === "not_delivered"}
                                onClick={() => void updateOrderDeliveryStatus(order, "not_delivered")}
                              >
                                Non livrée
                              </button>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                  {notificationFeedback && (
                    <div className={`notif-feedback ${notificationFeedback.type === "error" ? "is-error" : "is-success"}`} role="status">
                      <p>{notificationFeedback.text}</p>
                    </div>
                  )}
                </div>

                {userNotifications.length === 0 ? (
                  <div className="notifications-empty">
                    <Bell size={28} />
                    <p>Aucune notification pour le moment. Dès votre prochaine commande, les rappels automatiques chaque 24h apparaîtront ici.</p>
                  </div>
                ) : (
                  <div className="notifications-list">
                    {userNotifications.map((notif) => (
                      <article
                        key={notif.id}
                        className={`notification-item ${notif.read ? "is-read" : "is-unread"} stage-${notif.stage}`}
                        onClick={() => markNotificationRead(notif)}
                      >
                        <div className="notification-item-top">
                          <span className={`notif-stage-pill stage-${notif.stage}`}>
                            {notif.stage === "72h"
                              ? "72H MAX"
                              : notif.stage === "48h"
                                ? "48H RESTANTES"
                                : notif.stage === "24h"
                                  ? "24H RESTANTES"
                                  : notif.stage === "delivered"
                                    ? "BIEN LIVRÉE"
                                    : notif.stage === "not_delivered"
                                      ? "NON LIVRÉE"
                                      : "FIDÉLITÉ"}
                          </span>
                          <small>
                            {new Date(notif.createdAt).toLocaleDateString("fr-FR", {
                              day: "2-digit",
                              month: "short",
                              hour: "2-digit",
                              minute: "2-digit",
                            })}
                          </small>
                        </div>
                        <b>{notif.title}</b>
                        <p>{notif.message}</p>
                        {notif.phone && (
                          <div className="notification-item-actions">
                            <span className="notif-phone-chip">
                              <Smartphone size={12} /> {notif.phone}
                            </span>
                          </div>
                        )}
                      </article>
                    ))}
                  </div>
                )}
              </div>
            )}
          </section>
        </div>
      )}
    </main>
  );
}
