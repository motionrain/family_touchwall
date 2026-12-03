// @ts-nocheck
/* eslint-disable react/no-unescaped-entities */
/* eslint-disable @next/next/no-img-element */
'use client';

//
//
// ============================================================================
// PART 01: IMPORTS, KONSTANTEN & KOMPONENTEN-EINBINDUNG
// ============================================================================
//
//

import React, { useState, useEffect, useMemo, useRef } from 'react';
import { createPortal } from 'react-dom';
import dynamic from 'next/dynamic';
import {
  Calendar, CheckSquare, ShoppingCart, Package, Camera,
  RefreshCw, LogOut, Cloud, Trash2, Check, X,
  BellRing, Download, WifiOff, Menu, SlidersHorizontal,
  Search, RotateCcw, Wand2, AlertTriangle, Pencil, CheckCircle2,
  Utensils, ChefHat, Tag, FileText, GraduationCap, Swords, Palette,
  Lock, Unlock, ChevronDown, Users, Eye
} from 'lucide-react';
import * as Cfg from '../touchwallConfig';
import {
  PUBLIC_CLOUD_BACKEND_URL,
  callCloudApi,
  useTouchwallRealtime,
  useTouchwallPresence,
  hasJsonChanged,
  loadLocalSyncMeta,
  saveLocalSyncMeta,
  mergeSyncMetaMaps,
  mergePantryChannelSafe,
  registerPendingCalendarOp,
  mergeCalendarEventsSafe,
  mergeSkillBoardSafe,
  reconcileFamilyTasksSafe,
  reconcileShoppingNotesSafe,
  recordTaskStatusMeta,
  recordTaskDeleteMeta,
  recordShopStatusMeta,
  recordShopDeleteMeta,
  isAdminWriteAllowed,
  useAdminAccess,
  setStoredAdminToken,
  clearStoredAdminToken,
  getStoredActiveMember,
  setStoredMemberToken,
  clearStoredMemberToken,
  setGuestModeActive,
  isGuestModeActive,
  getShopNormKey,
  getTaskTitleKey,
  getTaskNormKey
} from '../sync';
import AuthScreen, { writeAuthSession, readAuthSession, clearAuthSession } from '../AuthScreen';
import { openCookieSettingsModal } from '../CookieBanner';
import ProductThumb from '../ProductThumb';
import { uploadProductPhotoToSupabase } from '../productImageUtils';
import { mergeSkillBoardStateSafe } from '../skillBoardUtils';
import {
  STORAGE_PILLS,
  FOOD_CATEGORIES,
  shortenBrandString,
  simplifyProductName,
  detectFoodCategory,
  detectSmartCategory,
  detectSmartLocation,
  isProductGlutenFree,
  getFoodEmoji,
  getItemAddedTimestamp,
  getDaysUntil as getDaysUntilMhd,
  normalizePieceCountQty,
  stepMobileQty,
  decrementItemPieceCount,
  playMobileBeep
} from '../foodUtils';

const PocketSectionLoader = ({ label }) => (
  <div className="p-6 text-center text-xs font-extrabold opacity-70 animate-pulse">
    {label}
  </div>
);

const OtherSections = dynamic(() => import('../OtherSections'), {
  ssr: false,
  loading: () => <PocketSectionLoader label="⚙️ Lade Konten..." />
});
const MealPlanSection = dynamic(() => import('../MealPlanSection'), {
  ssr: false,
  loading: () => <PocketSectionLoader label="🍽️ Lade Essensplan..." />
});
const NotesSection = dynamic(() => import('../NotesSection'), {
  ssr: false,
  loading: () => <PocketSectionLoader label="📝 Lade Notizen..." />
});
const PantryRecipes = dynamic(() => import('../PantryRecipes'), {
  ssr: false,
  loading: () => <PocketSectionLoader label="🍳 Lade Rezepte..." />
});
const PantryOffers = dynamic(() => import('../PantryOffers'), {
  ssr: false,
  loading: () => <PocketSectionLoader label="🏷️ Lade Angebote..." />
});
const SchoolSection = dynamic(() => import('../SchoolSection'), {
  ssr: false,
  loading: () => <PocketSectionLoader label="🏫 Lade Schule..." />
});
const QuestSection = dynamic(() => import('../quest'), {
  ssr: false,
  loading: () => <PocketSectionLoader label="⚔️ Lade Skill Board..." />
});
const SettingsSection = dynamic(() => import('../SettingsSection'), {
  ssr: false,
  loading: () => <PocketSectionLoader label="🎨 Lade Design..." />
});
const PocketAgenda = dynamic(() => import('./PocketAgenda'), {
  ssr: false,
  loading: () => <PocketSectionLoader label="📅 Lade Kalender..." />
});
const PocketTasks = dynamic(() => import('./PocketTasks'), {
  ssr: false,
  loading: () => <PocketSectionLoader label="✅ Lade Aufgaben..." />
});
const PocketScanner = dynamic(() => import('./PocketScanner'), {
  ssr: false,
  loading: () => <PocketSectionLoader label="📷 Lade Scanner..." />
});
const PocketShopping = dynamic(() => import('./PocketShopping'), {
  ssr: false,
  loading: () => <PocketSectionLoader label="🛒 Lade Einkaufsliste..." />
});

const {
  DEFAULT_MEMBERS,
  DEFAULT_MEALS,
  DEFAULT_NOTES,
  DEFAULT_SCHOOL,
  COLOR_PALETTES,
  formatDateStr,
  addDays,
  buildThemeStyles,
  buildMemberStyles,
  discoverTodoistWorkspace,
  pullFromTodoistTwoWay,
  createTodoistTaskItem,
  closeOrReopenTodoistTask,
  deleteTodoistTask
} = Cfg;

//
//
// ============================================================================
// PART 02: PRODUKT-, MARKEN-, BILD- & GLUTENFREI-HELFER
// ============================================================================
//
//

const FOOD_EMOJI_PICKER = [
  '🌭', '🥩', '🍗', '🥓', '🍔', '🐟', '🥚', '🧀', '🧈', '🥛',
  '🥣', '🥬', '🥒', '🍅', '🫑', '🥕', '🥔', '🧅', '🥦', '🌽',
  '🍄', '🥑', '🍊', '🍎', '🍌', '🍓', '🍋', '🍇', '🍝', '🍚',
  '🥖', '🥐', '🍕', '🌮', '🥫', '🌾', '🍫', '🍪', '🧃', '🐶',
  '🐾', '🦴', '🐱', '🐴'
];

function compressImageFileToDataUrl(file, maxSide = 320, quality = 0.8) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        let { width, height } = img;
        if (width > maxSide || height > maxSide) {
          if (width > height) {
            height = Math.round((height * maxSide) / width);
            width = maxSide;
          } else {
            width = Math.round((width * maxSide) / height);
            height = maxSide;
          }
        }
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0, width, height);
        resolve(canvas.toDataURL('image/jpeg', quality));
      };
      img.onerror = () => reject(new Error('Bild konnte nicht verarbeitet werden.'));
      img.src = String(reader.result || '');
    };
    reader.onerror = () => reject(new Error('Datei konnte nicht gelesen werden.'));
    reader.readAsDataURL(file);
  });
}

function reconcileShoppingNotes(localNotes, incomingNotes, syncMeta, sourceOrOpts = 'cloud') {
  const opts = typeof sourceOrOpts === 'string' ? { source: sourceOrOpts } : (sourceOrOpts || { source: 'cloud' });
  const baseIn = Array.isArray(incomingNotes) && incomingNotes.length > 0 ? incomingNotes : (Array.isArray(localNotes) && localNotes.length > 0 ? localNotes : DEFAULT_NOTES);
  return reconcileShoppingNotesSafe(localNotes, baseIn, syncMeta, opts);
}

function reconcileFamilyTasks(localTasks, incomingTasks, syncMeta, sourceOrOpts = 'cloud') {
  const opts = typeof sourceOrOpts === 'string' ? { source: sourceOrOpts } : (sourceOrOpts || { source: 'cloud' });
  return reconcileFamilyTasksSafe(localTasks, incomingTasks, syncMeta, opts);
}

//
//
// ============================================================================
// PART 04: HAUPTKOMPONENTE, STATES, REFS & BERECHNETE LISTEN (MEMOS)
// ============================================================================
//
//

export default function TouchwallPocketApp() {
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [isCheckingAuth, setIsCheckingAuth] = useState(true);
  const [authTab, setAuthTab] = useState('login');
  const [accountId, setAccountId] = useState('');
  const [authKey, setAuthKey] = useState('');
  const [familyName, setFamilyName] = useState('Touchwall Pocket');

  const { adminPinActive, canEditProtected } = useAdminAccess();
  // Dauerhaft aktives Mitglied auf dem eigenen Handy (kein Auto-Logout auf Pocket!)
  const [activeMemberId, setActiveMemberId] = useState('');
  const [memberLogins, setMemberLogins] = useState({});
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const userMenuRef = useRef(null);

  const [switchModal, setSwitchModal] = useState({
    open: false,
    targetMemberId: '',
    subtitle: '',
    password: '',
    error: '',
    loading: false,
    requireAdminOnly: false,
    onSuccess: null
  });

  const isAdminMemberProfile = (m) => {
    if (!m) return true;
    if (m.id === 'all') return true;
    if (m.accessRole === 'child') return false;
    if (m.accessRole === 'admin') return true;
    const r = String(m.role || '').toLowerCase();
    return (
      r.includes('eltern') ||
      r.includes('vater') ||
      r.includes('mutter') ||
      r.includes('papa') ||
      r.includes('mama') ||
      r.includes('admin')
    );
  };

  const [formUsername, setFormUsername] = useState('');
  const [formPassword, setFormPassword] = useState('');
  const [formEmail, setFormEmail] = useState('');
  const [loginFamilyName, setLoginFamilyName] = useState('');
  const [loginError, setLoginError] = useState('');
  const [isLoggingIn, setIsLoggingIn] = useState(false);

  const [activeTab, setActiveTab] = useState('scanner');
  const [selectedPerson, setSelectedPerson] = useState('all');
  const [currentTheme, setCurrentTheme] = useState('metal');
  const [customLogoUrl, setCustomLogoUrl] = useState('');
  const [todayStr, setTodayStr] = useState(() => formatDateStr(new Date()));

  const [quickCockpitOpen, setQuickCockpitOpen] = useState(false);

  // Fliegendes Kategorie-Karussell, Live-Drag-Wischen & 2-Sek.-Blink-Anzeige
  const [categoryTrayOpen, setCategoryTrayOpen] = useState(false);
  const [swipeDragX, setSwipeDragX] = useState(0);
  const [isSwipeDragging, setIsSwipeDragging] = useState(false);
  const [slideAnimClass, setSlideAnimClass] = useState('');
  const [categoryFlashInfo, setCategoryFlashInfo] = useState(null);
  const categoryFlashTimerRef = useRef(null);
  const slideAnimTimerRef = useRef(null);

  const [members, setMembers] = useState(DEFAULT_MEMBERS);
  const [events, setEvents] = useState([]);
  const [familyTasks, setFamilyTasks] = useState([]);
  const [mealPlan, setMealPlan] = useState(DEFAULT_MEALS);
  const [familyNotes, setFamilyNotes] = useState(DEFAULT_NOTES);
  const [schoolData, setSchoolData] = useState(DEFAULT_SCHOOL);
  const [pantryItems, setPantryItems] = useState([]);
  const [pantryTrash, setPantryTrash] = useState([]);
  const [skillBoardData, setSkillBoardData] = useState(null);
  const [todoistConfig, setTodoistConfig] = useState({
    apiToken: '',
    shoppingProjectId: '',
    tasksProjectId: '',
    projects: [],
    collaborators: []
  });

  // Schule: Aktiver Stundenplan & Fach-Editor-Modal
  const [activeSchoolChild, setActiveSchoolChild] = useState('dean');
  const [schoolModal, setSchoolModal] = useState({
    open: false,
    dayIdx: 0,
    periodIdx: 0,
    subject: '',
    room: '',
    status: 'normal'
  });

  // Konten- & Diagnose-States
  const [appsScriptUrl, setAppsScriptUrl] = useState(PUBLIC_CLOUD_BACKEND_URL || '/api/cloud');
  const [diagResult, setDiagResult] = useState(null);
  const [isTestingDiag, setIsTestingDiag] = useState(false);

  const [cartItems, setCartItems] = useState([]);

  // Bestands-Unteransicht: 'stock' (Vorrat) | 'trash' (Mülleimer)
  const [stockSubView, setStockSubView] = useState('stock');
  const [stockSearchQuery, setStockSearchQuery] = useState('');
  const [showStockMenu, setShowStockMenu] = useState(false);
  const [stockSortMode, setStockSortMode] = useState('newest');
  const [stockLocationFilter, setStockLocationFilter] = useState('all');
  const [stockCategoryFilter, setStockCategoryFilter] = useState('all');
  const [stockOnlyGlutenFree, setStockOnlyGlutenFree] = useState(false);

  const [restockPromptItem, setRestockPromptItem] = useState(null);

  const [editStockModal, setEditStockModal] = useState({
    open: false,
    id: null,
    barcode: '',
    name: '',
    quantity: '1',
    location: 'fridge',
    category: 'produce',
    glutenFree: 'auto',
    expiryDate: '',
    customEmoji: '',
    imageUrl: ''
  });
  const [isUploadingEditPhoto, setIsUploadingEditPhoto] = useState(false);

  const [notifPermission, setNotifPermission] = useState('default');
  const [showPermissionOnboarding, setShowPermissionOnboarding] = useState(false);
  const [installPromptEvent, setInstallPromptEvent] = useState(null);
  const [isIosDevice, setIsIosDevice] = useState(false);
  const [isStandalonePwa, setIsStandalonePwa] = useState(false);
  const [isOnline, setIsOnline] = useState(true);
  const knownShoppingTextsRef = useRef(null);
  const mhdPushLogRef = useRef({});
  const pendingOfflineSaveRef = useRef(false);
  const saveStateToCloudRef = useRef(null);

  const preservedWallStateRef = useRef({});
  const syncMetaRef = useRef({ deletedPantryIds: {}, deletedTrashIds: {}, deletedTaskIds: {}, deletedEventIds: {} });
  const pendingCalendarOpsRef = useRef({});
  const isNetworkSavingRef = useRef(false);
  const isSyncRunningRef = useRef(false);
  const lastLocalEditRef = useRef(0);
  const hasSyncedFromCloudRef = useRef(false);
  const lastCloudSyncAtRef = useRef(0);
  const lastWakePullRef = useRef(0);
  const writeQueueRef = useRef(Promise.resolve());
  const [isCloudHydrated, setIsCloudHydrated] = useState(false);
  const [isHydratingBanner, setIsHydratingBanner] = useState(false);

  // Schützt auf iOS/iPadOS/macOS (Safari/PWA) bestehende Cloud-Kalender-Konten & Video-Felder vor leeren Caches
  const mergeMembersPreservingCloudCalendars = (localMembers, cloudMembers) => {
    const locList = Array.isArray(localMembers) ? localMembers : [];
    const cloudList = Array.isArray(cloudMembers) ? cloudMembers : [];
    if (cloudList.length === 0) return locList;
    const cloudById = new Map();
    cloudList.forEach(m => { if (m?.id) cloudById.set(String(m.id), m); });

    return locList.map(m => {
      if (!m?.id) return m;
      const cm = cloudById.get(String(m.id));
      if (!cm) return m;
      const next = { ...m };
      if (!String(next.calendarId || '').trim() && String(cm.calendarId || '').trim()) {
        next.calendarId = cm.calendarId;
      }
      if ((!Array.isArray(next.calendarSources) || next.calendarSources.length === 0) && Array.isArray(cm.calendarSources) && cm.calendarSources.length > 0) {
        next.calendarSources = cm.calendarSources;
      }
      const cVidTs = Number(cm.calendarBgVideoUpdatedAt || 0);
      const lVidTs = Number(next.calendarBgVideoUpdatedAt || 0);
      if (cVidTs > lVidTs || (cm.calendarBgVideoUrl && next.calendarBgVideoUrl === undefined)) {
        next.calendarBgVideoUrl = cm.calendarBgVideoUrl;
        next.calendarBgVideoOpacity = cm.calendarBgVideoOpacity;
        next.calendarBgVideoUpdatedAt = cVidTs;
      }
      return next;
    });
  };
  const swipeRef = useRef({ x: 0, y: 0, blocked: false, axis: null });

  const [isSyncing, setIsSyncing] = useState(false);
  const [toast, setToast] = useState(null);

  useEffect(() => {
    return () => {
      if (categoryFlashTimerRef.current) clearTimeout(categoryFlashTimerRef.current);
      if (slideAnimTimerRef.current) clearTimeout(slideAnimTimerRef.current);
    };
  }, []);

  const showToast = (title, msg, icon = '📲') => {
    setToast({ title, msg, icon });
    setTimeout(() => setToast(null), 4000);
  };

  const themeStyles = useMemo(() => buildThemeStyles(currentTheme), [currentTheme]);
  const getMemberStyles = (m) => buildMemberStyles(m, themeStyles.dark);

  const safeMembers = useMemo(() => {
    return (Array.isArray(members) && members.length > 0 ? members : DEFAULT_MEMBERS).map(m => ({
      ...m,
      name: m?.name || 'Mitglied',
      badge: m?.badge || 'M',
      color: m?.color || 'royal_bold'
    }));
  }, [members]);

  const activeMemberObj = useMemo(() => {
    if (!activeMemberId) return null;
    return safeMembers.find(m => m.id === activeMemberId) || null;
  }, [safeMembers, activeMemberId]);

  const onlineMembersMap = useTouchwallPresence(
    isAuthenticated && accountId && accountId !== 'local' ? accountId : '',
    activeMemberObj ? { id: activeMemberObj.id, name: activeMemberObj.name } : null,
    'pocket'
  );

  useEffect(() => {
    if (!userMenuOpen) return;
    const onDocClick = (e) => {
      if (userMenuRef.current && !userMenuRef.current.contains(e.target)) {
        setUserMenuOpen(false);
      }
    };
    document.addEventListener('pointerdown', onDocClick);
    return () => document.removeEventListener('pointerdown', onDocClick);
  }, [userMenuOpen]);

  const safeEvents = useMemo(() => Array.isArray(events) ? events : [], [events]);
  const safeTasks = useMemo(() => Array.isArray(familyTasks) ? familyTasks : [], [familyTasks]);
  const safeMeals = useMemo(() => Array.isArray(mealPlan) && mealPlan.length > 0 ? mealPlan : DEFAULT_MEALS, [mealPlan]);
  const safeNotes = useMemo(() => Array.isArray(familyNotes) && familyNotes.length > 0 ? familyNotes : DEFAULT_NOTES, [familyNotes]);
  const latestTasksRef = useRef([]);
  latestTasksRef.current = safeTasks;
  const latestNotesRef = useRef([]);
  latestNotesRef.current = safeNotes;
  const latestMembersRef = useRef([]);
  latestMembersRef.current = safeMembers;
  const safeStock = useMemo(() => Array.isArray(pantryItems) ? pantryItems : [], [pantryItems]);
  const safeTrash = useMemo(() => Array.isArray(pantryTrash) ? pantryTrash : [], [pantryTrash]);
  const safeCart = useMemo(() => Array.isArray(cartItems) ? cartItems : [], [cartItems]);

  const totalGlutenFreeInStock = useMemo(() => {
    return safeStock.filter(it => isProductGlutenFree(it)).length;
  }, [safeStock]);

  const mhdAlertGroups = useMemo(() => {
    const finalToday = [];
    const warnTwoDays = [];
    safeStock.forEach(item => {
      if (!item?.expiryDate) return;
      const d = getDaysUntilMhd(item.expiryDate, todayStr);
      if (d === 0) finalToday.push(item);
      else if (d === 1 || d === 2) warnTwoDays.push({ ...item, daysLeft: d });
    });
    return { finalToday, warnTwoDays };
  }, [safeStock, todayStr]);

  const sortedStockForTab = useMemo(() => {
    const q = stockSearchQuery.trim().toLowerCase();
    return safeStock
      .map(it => ({
        ...it,
        resolvedCategory: detectSmartCategory(it.name, it.category),
        resolvedGlutenFree: isProductGlutenFree(it),
        resolvedAddedTs: getItemAddedTimestamp(it)
      }))
      .filter(it => stockLocationFilter === 'all' || it.location === stockLocationFilter)
      .filter(it => stockCategoryFilter === 'all' || it.resolvedCategory === stockCategoryFilter)
      .filter(it => !stockOnlyGlutenFree || it.resolvedGlutenFree)
      .filter(it => {
        if (!q) return true;
        const catTitle = FOOD_CATEGORIES.find(c => c.id === it.resolvedCategory)?.title || '';
        return (
          String(it.name || '').toLowerCase().includes(q) ||
          String(it.quantity || '').toLowerCase().includes(q) ||
          catTitle.toLowerCase().includes(q)
        );
      })
      .sort((a, b) => {
        if (stockSortMode === 'glutenfree') {
          if (a.resolvedGlutenFree !== b.resolvedGlutenFree) return a.resolvedGlutenFree ? -1 : 1;
          return b.resolvedAddedTs - a.resolvedAddedTs;
        }
        if (stockSortMode === 'az') {
          return String(a.name || '').localeCompare(String(b.name || ''), 'de');
        }
        if (stockSortMode === 'newest') {
          return b.resolvedAddedTs - a.resolvedAddedTs;
        }
        return String(a.expiryDate || '9999').localeCompare(String(b.expiryDate || '9999'));
      });
  }, [safeStock, stockLocationFilter, stockCategoryFilter, stockOnlyGlutenFree, stockSearchQuery, stockSortMode]);

  const trashStats = useMemo(() => {
    const consumed = safeTrash.filter(x => x.reason === 'consumed').length;
    const wasted = safeTrash.filter(x => x.reason === 'expired' || x.reason === 'wasted').length;
    const total = consumed + wasted;
    const score = total > 0 ? Math.round((consumed / total) * 100) : 100;
    return { consumed, wasted, total, score };
  }, [safeTrash]);

  const updateCartAndPersist = (nextCart) => {
    const clean = Array.isArray(nextCart) ? nextCart : [];
    setCartItems(clean);
    try {
      localStorage.setItem('richter_tw_pocket_cart_v1', JSON.stringify(clean));
    } catch (e) {}
  };

//
  //
  // ============================================================================
  // PART 05: PWA, PUSH-BENACHRICHTIGUNGEN, MHD-WÄCHTER & UI-HELFER
  // ============================================================================
  //
  //

  useEffect(() => {
    if (typeof window === 'undefined') return;

    try {
      const savedCart = localStorage.getItem('richter_tw_pocket_cart_v1');
      if (savedCart) {
        const parsedCart = JSON.parse(savedCart);
        if (Array.isArray(parsedCart)) setCartItems(parsedCart);
      }
      const savedMhdLog = localStorage.getItem('richter_tw_mhd_push_log_v1');
      if (savedMhdLog) {
        mhdPushLogRef.current = JSON.parse(savedMhdLog) || {};
      }
    } catch (e) {}

    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.register('/sw.js').catch(() => {});
    }

    if ('Notification' in window) {
      setNotifPermission(Notification.permission);
    }

    try {
      const ua = window.navigator?.userAgent || '';
      const isIos =
        /iPad|iPhone|iPod/i.test(ua) ||
        (window.navigator?.platform === 'MacIntel' && (window.navigator?.maxTouchPoints || 0) > 1);
      const isStandalone =
        Boolean(window.matchMedia?.('(display-mode: standalone)')?.matches) ||
        window.navigator?.standalone === true;
      setIsIosDevice(isIos);
      setIsStandalonePwa(isStandalone);
    } catch (e) {}

    const dayWatcher = setInterval(() => {
      if (typeof document !== 'undefined' && document.visibilityState !== 'visible') return;
      const nowStr = formatDateStr(new Date());
      setTodayStr(prev => (prev !== nowStr ? nowStr : prev));
    }, 30000);

    const onBeforeInstall = (e) => {
      e.preventDefault();
      setInstallPromptEvent(e);
    };
    const onNetOnline = () => {
      setIsOnline(true);
      if (pendingOfflineSaveRef.current) {
        pendingOfflineSaveRef.current = false;
        saveStateToCloudRef.current?.({});
        showToast('Wieder online!', 'Offline-Änderungen wurden synchronisiert.', '☁️');
      }
    };
    const onNetOffline = () => setIsOnline(false);

    window.addEventListener('beforeinstallprompt', onBeforeInstall);
    window.addEventListener('online', onNetOnline);
    window.addEventListener('offline', onNetOffline);

    return () => {
      clearInterval(dayWatcher);
      window.removeEventListener('beforeinstallprompt', onBeforeInstall);
      window.removeEventListener('online', onNetOnline);
      window.removeEventListener('offline', onNetOffline);
    };
  }, []);

  useEffect(() => {
    if (!isAuthenticated || typeof window === 'undefined' || !('Notification' in window)) return;
    try {
      const isStandalonePwa =
        window.matchMedia?.('(display-mode: standalone)')?.matches ||
        window.navigator?.standalone === true;
      const onboardingDone = localStorage.getItem('richter_tw_pocket_perms_done') === '1';

      if (Notification.permission === 'default' && (!onboardingDone || isStandalonePwa)) {
        setShowPermissionOnboarding(true);
      }
    } catch (e) {}
  }, [isAuthenticated]);

  const handleInstallAndroidApp = async () => {
    if (!installPromptEvent) return;
    installPromptEvent.prompt();
    await installPromptEvent.userChoice;
    setInstallPromptEvent(null);
  };

  const sendPhonePushNotification = async (title, bodyText, tagId, vibrationPattern = [200, 100, 250]) => {
    playMobileBeep('shopping');
    try { navigator.vibrate?.(vibrationPattern); } catch (e) {}

    if (typeof window !== 'undefined' && 'Notification' in window && Notification.permission === 'granted') {
      const appIconUrl = window.location.origin + '/icon-512.png';
      const notifOptions = {
        body: bodyText,
        icon: appIconUrl,
        badge: appIconUrl,
        vibrate: vibrationPattern,
        renotify: true,
        tag: tagId || ('tw-push-' + Date.now()),
        data: { url: '/pocket' }
      };

      try {
        if ('serviceWorker' in navigator) {
          const reg = await navigator.serviceWorker.ready;
          await reg.showNotification(title, notifOptions);
        } else {
          new Notification(title, notifOptions);
        }
      } catch (e) {}
    }
  };

  const handleGrantAllPermissions = async () => {
    playMobileBeep('shopping');
    try { navigator.vibrate?.([150, 80, 150]); } catch (e) {}

    if (typeof navigator !== 'undefined' && 'serviceWorker' in navigator) {
      try { await navigator.serviceWorker.register('/sw.js'); } catch (e) {}
    }

    if (typeof window !== 'undefined' && 'Notification' in window) {
      try {
        const perm = await Notification.requestPermission();
        setNotifPermission(perm);
        if (perm === 'granted') {
          await sendPhonePushNotification(
            '✅ ' + familyName + ' ist bereit!',
            'Benachrichtigungen für Einkäufe, Termine und MHD-Warnungen sind aktiv.',
            'tw-onboarding-ok'
          );
          showToast('Alle Zugriffe aktiv!', 'Benachrichtigungen mit App-Logo sind eingeschaltet.', '🔔');
        } else {
          showToast('Hinweis', 'Bitte Benachrichtigungen in den Handy-Einstellungen zulassen.', '⚠️');
        }
      } catch (e) {}
    }

    try { localStorage.setItem('richter_tw_pocket_perms_done', '1'); } catch (e) {}
    setShowPermissionOnboarding(false);
  };

  const requestShoppingPushPermission = async () => {
    playMobileBeep('shopping');
    if (typeof window === 'undefined' || !('Notification' in window)) {
      if (isIosDevice && !isStandalonePwa) {
        showToast(
          'iPhone / iPad Hinweis 🍎',
          'Für Push zuerst in Safari auf Teilen → „Zum Home-Bildschirm“ tippen und die App dort öffnen.',
          '📲'
        );
      } else {
        showToast('Ton- & Vibrations-Alarm aktiv', 'Du wirst bei Einkäufen und ablaufendem MHD benachrichtigt.', '🔔');
      }
      return;
    }
    try {
      const perm = await Notification.requestPermission();
      setNotifPermission(perm);
      if (perm === 'granted') {
        await sendPhonePushNotification(
          '🔔 Touchwall Push-Alarme aktiv!',
          'Du erhältst Push-Warnungen bei neuen Einkäufen sowie 2 Tage vor MHD-Ablauf & am Ablauftag.',
          'tw-push-test'
        );
        showToast('Push aktiviert!', 'Einkaufs- & MHD-Ablauf-Warnungen sind scharf.', '🔔');
      }
    } catch (e) {}
  };

  const triggerShoppingPhoneNotification = async (addedNamesList) => {
    if (!Array.isArray(addedNamesList) || addedNamesList.length === 0) return;
    const summaryText = addedNamesList.join(', ');
    showToast('🛒 Neu auf der Einkaufsliste!', summaryText, '🛒');
    await sendPhonePushNotification(
      '🛒 Neu auf der Einkaufsliste (' + addedNamesList.length + ')',
      summaryText,
      'tw-shopping-' + Date.now(),
      [200, 100, 250]
    );
  };

  const triggerMhdExpiryPushWarnings = async (forceManual = false) => {
    const log = mhdPushLogRef.current || {};
    const finalItemsToNotify = [];
    const warnItemsToNotify = [];

    safeStock.forEach(item => {
      if (!item?.expiryDate) return;
      const daysLeft = getDaysUntilMhd(item.expiryDate, todayStr);

      if (daysLeft === 0) {
        const key0 = 'final0d_' + item.id + '_' + todayStr;
        if (forceManual || !log[key0]) {
          finalItemsToNotify.push(item);
          log[key0] = Date.now();
        }
      } else if (daysLeft === 1 || daysLeft === 2) {
        const keyWarn = 'warn_' + daysLeft + 'd_' + item.id + '_' + todayStr;
        if (forceManual || !log[keyWarn]) {
          warnItemsToNotify.push({ ...item, daysLeft });
          log[keyWarn] = Date.now();
        }
      }
    });

    if (finalItemsToNotify.length === 0 && warnItemsToNotify.length === 0) {
      if (forceManual) {
        showToast('MHD-Check ✓', 'Aktuell laufen keine Produkte heute oder in den nächsten 2 Tagen ab.', '🌱');
      }
      return;
    }

    try {
      localStorage.setItem('richter_tw_mhd_push_log_v1', JSON.stringify(log));
    } catch (e) {}

    if (finalItemsToNotify.length > 0) {
      const names = finalItemsToNotify.map(it => getFoodEmoji(it.name, it.customEmoji) + ' ' + it.name + ' (' + (it.quantity || '1x') + ')').join(', ');
      const title = '🚨 LETZTE WARNUNG: Läuft HEUTE ab (' + finalItemsToNotify.length + ')!';
      const body = names + ' — Heute verbrauchen, sonst wandert es morgen automatisch in den Mülleimer!';
      showToast(title, body, '🚨');
      await sendPhonePushNotification(title, body, 'tw-mhd-final-' + todayStr, [320, 120, 320, 120, 450]);
    }

    if (warnItemsToNotify.length > 0) {
      const names = warnItemsToNotify
        .map(it => getFoodEmoji(it.name, it.customEmoji) + ' ' + it.name + ' (' + (it.daysLeft === 1 ? 'morgen' : 'in 2 Tagen') + ')')
        .join(', ');
      const title = '⚠️ MHD-Warnung: Läuft in 1–2 Tagen ab (' + warnItemsToNotify.length + ')';
      const body = names + ' — Bitte bald einplanen & verbrauchen!';
      if (finalItemsToNotify.length === 0) {
        showToast(title, body, '⚠️');
      }
      await sendPhonePushNotification(title, body, 'tw-mhd-warn-' + todayStr, [200, 100, 240]);
    }
  };

  useEffect(() => {
    if (!isAuthenticated || safeStock.length === 0) return;
    // PULL-FIRST-SCHUTZ: Niemals abgelaufene Vorräte aus altem Handy-Cache automatisch in die Cloud schreiben,
    // bevor der frische Datenbank-Stand erfolgreich abgerufen wurde!
    const isCloudAccount = Boolean(accountId && accountId !== 'local');
    if (isCloudAccount) {
      if (!isCloudHydrated || !hasSyncedFromCloudRef.current || isSyncRunningRef.current) return;
      if (Date.now() - lastCloudSyncAtRef.current > 90000) return;
    }

    const expiredPast = safeStock.filter(it => it.expiryDate && it.expiryDate < todayStr);
    if (expiredPast.length > 0) {
      const now = Date.now();
      lastLocalEditRef.current = now;
      expiredPast.forEach(it => {
        syncMetaRef.current.deletedPantryIds[String(it.id)] = now;
      });
      saveLocalSyncMeta(syncMetaRef.current);

      const remainingStock = safeStock.filter(it => !it.expiryDate || it.expiryDate >= todayStr);
      const movedToTrash = expiredPast.map((it, idx) => ({
        ...it,
        trashedAt: todayStr,
        trashedTimestamp: now + idx,
        reason: 'expired',
        reasonLabel: '⚠️ Automatisch abgelaufen am ' + it.expiryDate,
        updatedAt: now,
        fromMobile: true
      }));

      const nextTrash = [...movedToTrash, ...safeTrash];
      setPantryItems(remainingStock);
      setPantryTrash(nextTrash);
      saveStateToCloud({ pantryItems: remainingStock, pantryTrash: nextTrash });

      const expiredNames = expiredPast.map(x => x.name).join(', ');
      showToast('🗑️ MHD überschritten!', expiredNames + ' wurde automatisch in den Mülleimer verschoben.', '🗑️');
      sendPhonePushNotification(
        '🗑️ MHD abgelaufen – In Mülleimer verschoben',
        expiredNames + ' ist abgelaufen und liegt jetzt im Mülleimer.',
        'tw-mhd-trashed-' + todayStr
      );
      return;
    }

    const timer = setTimeout(() => {
      triggerMhdExpiryPushWarnings(false);
    }, 1500);

    return () => clearTimeout(timer);
  }, [isAuthenticated, isCloudHydrated, accountId, safeStock, todayStr]);

  useEffect(() => {
    if (!isAuthenticated) return;
    const currentOpenTexts = (Array.isArray(safeNotes?.[0]?.items) ? safeNotes[0].items : [])
      .filter(it => it && !it.done && String(it.text || '').trim() !== '')
      .map(it => String(it.text).trim());

    if (knownShoppingTextsRef.current === null) {
      knownShoppingTextsRef.current = new Set(currentOpenTexts.map(t => t.toLowerCase()));
      return;
    }

    const newlyAdded = currentOpenTexts.filter(
      txt => !knownShoppingTextsRef.current.has(txt.toLowerCase())
    );

    if (newlyAdded.length > 0) {
      triggerShoppingPhoneNotification(newlyAdded);
    }

    knownShoppingTextsRef.current = new Set(currentOpenTexts.map(t => t.toLowerCase()));
  }, [isAuthenticated, safeNotes]);

  const renderAvatar = (member, size = 'w-8 h-8', textSize = 'text-xs') => {
    const st = getMemberStyles(member);
    if (member?.avatarType === 'photo' && member?.photoUrl) {
      return (
        <div
          style={{ borderColor: COLOR_PALETTES[member.color]?.hex || '#38bdf8' }}
          className={size + ' rounded-full border-2 overflow-hidden shrink-0 flex items-center justify-center'}
        >
          <img src={member.photoUrl} alt={member.name} className="w-full h-full object-cover" />
        </div>
      );
    }
    if (member?.avatarType === 'emoji' && member?.emoji) {
      return (
        <div style={st.badgeStyle} className={size + ' rounded-full flex items-center justify-center ' + textSize + ' shrink-0 shadow-xs'}>
          {member.emoji}
        </div>
      );
    }
    return (
      <div style={st.badgeStyle} className={size + ' rounded-full font-black ' + textSize + ' flex items-center justify-center shrink-0 shadow-xs'}>
        {member?.badge || 'F'}
      </div>
    );
  };

  const pocketStyles = [
    '.tw-glow-card, .tw-glow-subtle { transition: background-color 0.2s ease, border-color 0.2s ease; }',
    '.tw-glow-btn {',
    '  background: linear-gradient(135deg, color-mix(in srgb, var(--tw-btn-from) 28%, var(--tw-btn-rest-base)) 0%, color-mix(in srgb, var(--tw-btn-to) 28%, var(--tw-btn-rest-base)) 100%) !important;',
    '  color: var(--tw-btn-rest-text) !important;',
    '  border: 1px solid color-mix(in srgb, var(--tw-btn-border) 38%, transparent) !important;',
    '  transition: box-shadow 0.16s ease, background 0.16s ease !important;',
    '}',
    '.tw-nav-inactive {',
    '  background: linear-gradient(135deg, color-mix(in srgb, var(--tw-btn-from) 12%, var(--tw-btn-rest-base)) 0%, color-mix(in srgb, var(--tw-btn-to) 12%, var(--tw-btn-rest-base)) 100%);',
    '  border: 1px solid rgba(255, 255, 255, 0.14);',
    '}',
    '.tw-active-nav {',
    '  background: linear-gradient(135deg, var(--tw-btn-from) 0%, var(--tw-btn-to) 100%) !important;',
    '  color: #ffffff !important;',
    '  border: 1.5px solid var(--tw-btn-border) !important;',
    '  box-shadow: 0 6px 16px -3px var(--tw-btn-glow) !important;',
    '}',
    '.tw-no-scrollbar { -ms-overflow-style: none; scrollbar-width: none; }',
    '.tw-no-scrollbar::-webkit-scrollbar { display: none; }',
    '@keyframes twSlideFromRight { 0% { opacity: 0.35; transform: translate3d(42px, 0, 0); } 100% { opacity: 1; transform: translate3d(0, 0, 0); } }',
    '@keyframes twSlideFromLeft { 0% { opacity: 0.35; transform: translate3d(-42px, 0, 0); } 100% { opacity: 1; transform: translate3d(0, 0, 0); } }',
    '.tw-slide-in-right { animation: twSlideFromRight 280ms cubic-bezier(0.22, 1, 0.36, 1); }',
    '.tw-slide-in-left { animation: twSlideFromLeft 280ms cubic-bezier(0.22, 1, 0.36, 1); }',
    '@keyframes twTrayFloatUp { 0% { opacity: 0; transform: translate3d(0, 18px, 0) scale(0.95); } 100% { opacity: 1; transform: translate3d(0, 0, 0) scale(1); } }',
    '.tw-tray-float { animation: twTrayFloatUp 220ms cubic-bezier(0.22, 1, 0.36, 1); }',
    '@keyframes twCatBlink {',
    '  0%, 100% { box-shadow: 0 0 0 0 rgba(56, 189, 248, 0.15); border-color: rgba(56, 189, 248, 0.65); }',
    '  25%, 70% { box-shadow: 0 0 22px 2px rgba(56, 189, 248, 0.75); border-color: #7dd3fc; }',
    '  50% { box-shadow: 0 0 10px 0 rgba(245, 158, 11, 0.55); border-color: #fbbf24; }',
    '}',
    '.tw-cat-flash {',
    '  background: linear-gradient(135deg, var(--tw-btn-from) 0%, var(--tw-btn-to) 100%) !important;',
    '  color: #ffffff !important;',
    '  animation: twCatBlink 1.0s ease-in-out 2;',
    '}'
  ].join('\n');

  //
  //
  // ============================================================================
  // PART 06: CLOUD-BACKEND, REALTIME-SYNC & INITIALISIERUNG
  // ============================================================================
  //
  //

  const formatErrDetail = (err, fallback = 'Unbekannter Fehler') => {
    const msg = String(err?.message || err || '').trim();
    return msg || fallback;
  };

  const clearInvalidSessionAndLock = (reasonMsg = '') => {
    try {
      localStorage.removeItem('richter_tw_auth_active');
      localStorage.removeItem('richter_tw_account_id');
      localStorage.removeItem('richter_tw_auth_key');
      localStorage.removeItem('richter_touchwall_events_cache');
      document.cookie = 'tw_auth_session=; path=/; max-age=0; SameSite=Lax';
      document.cookie = 'tw_account_id=; path=/; max-age=0; SameSite=Lax';
    } catch (e) {}
    clearStoredAdminToken();
    clearStoredMemberToken();
    setGuestModeActive(false);
    setActiveMemberId('');
    setAccountId('');
    setAuthKey('');
    setIsAuthenticated(false);
    setShowPermissionOnboarding(false);
    if (reasonMsg) setLoginError(reasonMsg);
  };

  // Abgesicherter Cloud-Call (nutzt Cfg.callCloudApi oder direkten fetch-Fallback)
  const callCloudBackend = async (postBody) => {
    const activeAcc = postBody.accountId !== undefined ? postBody.accountId : accountId;
    const activeKey = postBody.authKey !== undefined ? postBody.authKey : authKey;
    const targetUrl = appsScriptUrl || PUBLIC_CLOUD_BACKEND_URL || '/api/cloud';

    if (typeof callCloudApi === 'function' && targetUrl) {
      return callCloudApi(targetUrl, 'POST', postBody, activeAcc, activeKey);
    }

    const res = await fetch(targetUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      cache: 'no-store',
      body: JSON.stringify({
        ...postBody,
        accountId: activeAcc,
        authKey: activeKey
      })
    });

    const rawText = await res.text();
    let json = {};
    try {
      json = rawText ? JSON.parse(rawText) : {};
    } catch (e) {
      throw new Error('Ungültige Server-Antwort (HTTP ' + res.status + ')');
    }
    if (!res.ok) {
      throw new Error(json?.error || ('HTTP ' + res.status));
    }
    return json;
  };

  const applyRemoteBundle = (bundle, deferTasksAndNotes = false, forceCloudAuthoritative = false) => {
    if (!bundle) return { resolvedNotes: latestNotesRef.current, resolvedTasks: latestTasksRef.current, resolvedTodoistCfg: todoistConfig };
    if (bundle.memberLogins && typeof bundle.memberLogins === 'object') {
      setMemberLogins(bundle.memberLogins);
    }

    // KALTSTART- / STANDBY-SCHUTZ: Beim allerersten Abruf nach Öffnen oder nach längerer Pause (> 2 Min.)
    // ohne frische lokale Eingabe gewinnt IMMER die Datenbank (alte localStorage-Einkäufe/Vorräte werden
    // sauber ersetzt statt wiederbelebt!).
    const isColdOrStaleAuthoritative = Boolean(
      forceCloudAuthoritative ||
      !hasSyncedFromCloudRef.current ||
      (lastCloudSyncAtRef.current > 0 && Date.now() - lastCloudSyncAtRef.current > 120000 && Date.now() - lastLocalEditRef.current > 120000)
    );

    let nextNotes = latestNotesRef.current;
    let nextTasks = latestTasksRef.current;
    let nextTodoistCfg = todoistConfig;
    let resolvedMembersForStorage = latestMembersRef.current;
    let resolvedMealsForStorage = safeMeals;
    let resolvedSchoolForStorage = schoolData;
    let resolvedStockForStorage = safeStock;
    let resolvedTrashForStorage = safeTrash;
    let resolvedThemeForStorage = currentTheme;
    let resolvedLogoForStorage = customLogoUrl || preservedWallStateRef.current.customLogoUrl || '';
    let resolvedNameForStorage = familyName;
    let resolvedSkillForStorage = skillBoardData || preservedWallStateRef.current.skillBoardData || null;

    if (bundle.state) {
      const s = bundle.state;
      if (s.syncMeta) {
        syncMetaRef.current = isColdOrStaleAuthoritative
          ? mergeSyncMetaMaps({}, s.syncMeta)
          : mergeSyncMetaMaps(syncMetaRef.current, s.syncMeta);
        saveLocalSyncMeta(syncMetaRef.current);
      }

      const mergedSb = isColdOrStaleAuthoritative
        ? (s.skillBoardData || preservedWallStateRef.current.skillBoardData || null)
        : mergeSkillBoardStateSafe(preservedWallStateRef.current.skillBoardData, s.skillBoardData);
      const calMap = bundle?.calendarData?.calendars || s.calendars || {};
      preservedWallStateRef.current = {
        ...preservedWallStateRef.current,
        skillBoardData: mergedSb,
        customLogoUrl: s.customLogoUrl || preservedWallStateRef.current.customLogoUrl || '',
        calendars: { ...(preservedWallStateRef.current.calendars || {}), ...calMap }
      };
      resolvedSkillForStorage = mergedSb;
      if (mergedSb) setSkillBoardData(mergedSb);
      if (s.customLogoUrl) {
        resolvedLogoForStorage = s.customLogoUrl;
        setCustomLogoUrl(s.customLogoUrl);
      }

      if (s.familyName) {
        resolvedNameForStorage = s.familyName;
        setFamilyName(s.familyName);
      }
      if (Array.isArray(s.members) && s.members.length >= 2) {
        const hydratedMembers = s.members.map(m => {
          const cid = calMap[m.id] !== undefined && String(calMap[m.id]).trim() !== ''
            ? String(calMap[m.id]).trim()
            : (m.calendarId || '');
          return { ...m, calendarId: cid };
        });
        resolvedMembersForStorage = hydratedMembers;
        if (hasJsonChanged(latestMembersRef.current, hydratedMembers)) setMembers(hydratedMembers);
      }

      if (Array.isArray(s.mealPlan) && s.mealPlan.length > 0) {
        resolvedMealsForStorage = s.mealPlan;
        if (hasJsonChanged(safeMeals, s.mealPlan)) setMealPlan(s.mealPlan);
      }

      if (Array.isArray(s.familyNotes) && s.familyNotes.length > 0) {
        nextNotes = isColdOrStaleAuthoritative
          ? s.familyNotes
          : reconcileShoppingNotes(latestNotesRef.current, s.familyNotes, syncMetaRef.current, 'cloud');
        if (!deferTasksAndNotes && hasJsonChanged(latestNotesRef.current, nextNotes)) {
          setFamilyNotes(nextNotes);
        }
      }

      if (s.schoolData && typeof s.schoolData === 'object' && Object.keys(s.schoolData).length > 0) {
        resolvedSchoolForStorage = s.schoolData;
        if (hasJsonChanged(schoolData, s.schoolData)) setSchoolData(s.schoolData);
      }

      const activeValidMemberIds = (
        Array.isArray(s.members) && s.members.length >= 2 ? s.members : latestMembersRef.current
      ).filter(m => m && m.id && m.id !== 'all').map(m => String(m.id));

      if (Array.isArray(s.familyTasks)) {
        nextTasks = isColdOrStaleAuthoritative
          ? reconcileFamilyTasks([], s.familyTasks, syncMetaRef.current, {
              source: 'cloud',
              validMemberIds: activeValidMemberIds
            })
          : reconcileFamilyTasks(latestTasksRef.current, s.familyTasks, syncMetaRef.current, {
              source: 'cloud',
              validMemberIds: activeValidMemberIds
            });
        if (!deferTasksAndNotes && hasJsonChanged(latestTasksRef.current, nextTasks)) {
          preservedWallStateRef.current._latestTasks = nextTasks;
          setFamilyTasks(nextTasks);
        }
      }

      if (Array.isArray(s.pantryItems) || Array.isArray(s.pantryTrash)) {
        if (isColdOrStaleAuthoritative) {
          const freshStock = (Array.isArray(s.pantryItems) ? s.pantryItems : []).sort((a, b) =>
            String(a?.expiryDate || '9999').localeCompare(String(b?.expiryDate || '9999'))
          );
          const freshTrash = Array.isArray(s.pantryTrash) ? s.pantryTrash : [];
          resolvedStockForStorage = freshStock;
          resolvedTrashForStorage = freshTrash;
          if (hasJsonChanged(safeStock, freshStock)) setPantryItems(freshStock);
          if (hasJsonChanged(safeTrash, freshTrash)) setPantryTrash(freshTrash);
        } else {
          const { mergedStock, mergedTrash } = mergePantryChannelSafe(
            safeStock,
            s.pantryItems,
            safeTrash,
            s.pantryTrash,
            syncMetaRef.current
          );
          resolvedStockForStorage = mergedStock;
          resolvedTrashForStorage = mergedTrash;
          if (hasJsonChanged(safeStock, mergedStock)) setPantryItems(mergedStock);
          if (hasJsonChanged(safeTrash, mergedTrash)) setPantryTrash(mergedTrash);
        }
      }

      if (s.currentTheme) {
        resolvedThemeForStorage = s.currentTheme;
        setCurrentTheme(s.currentTheme);
      }
      if (s.todoistConfig?.apiToken) {
        nextTodoistCfg = { ...todoistConfig, ...s.todoistConfig };
        setTodoistConfig(nextTodoistCfg);
      }

      hasSyncedFromCloudRef.current = true;
      lastCloudSyncAtRef.current = Date.now();
      setIsCloudHydrated(true);

      // Aktualisierten Datenbank-Stand sofort lokal cachen -> keine alten Geister mehr im localStorage!
      try {
        localStorage.setItem('richter_touchwall_v6', JSON.stringify({
          isConfigured: true,
          familyName: resolvedNameForStorage,
          members: resolvedMembersForStorage,
          mealPlan: resolvedMealsForStorage,
          familyNotes: nextNotes,
          schoolData: resolvedSchoolForStorage,
          familyTasks: nextTasks,
          pantryItems: resolvedStockForStorage,
          pantryTrash: resolvedTrashForStorage,
          skillBoardData: resolvedSkillForStorage,
          syncMeta: syncMetaRef.current,
          customLogoUrl: resolvedLogoForStorage,
          currentTheme: resolvedThemeForStorage,
          todoistConfig: nextTodoistCfg
        }));
      } catch (e) {}
    }

    // Alle möglichen Event-Antwortpfade vom Cloud-Server abfangen
    const incomingCalEvents =
      (Array.isArray(bundle?.calendarData?.events) && bundle.calendarData.events) ||
      (Array.isArray(bundle?.result?.events) && bundle.result.events) ||
      (Array.isArray(bundle?.events) && bundle.events) ||
      (Array.isArray(bundle?.state?.events) && bundle.state.events) ||
      null;

    if (incomingCalEvents) {
      const guardedEvents = mergeCalendarEventsSafe(incomingCalEvents, pendingCalendarOpsRef, syncMetaRef.current);
      if (hasJsonChanged(safeEvents, guardedEvents)) {
        setEvents(guardedEvents);
        try { localStorage.setItem('richter_touchwall_events_cache', JSON.stringify(guardedEvents)); } catch (e) {}
      }
    }

    return { resolvedNotes: nextNotes, resolvedTasks: nextTasks, resolvedTodoistCfg: nextTodoistCfg };
  };

  // Serialisierte Schreib-Warteschlange: verhindert auf iOS/macOS parallele Schreibzugriffe & DB-Locks
  const enqueueCloudWrite = (taskFn) => {
    const run = writeQueueRef.current.then(() => taskFn(), () => taskFn());
    writeQueueRef.current = run.catch(() => {});
    return run;
  };

  // Speichert gezielte Änderungen (Design, Schule, Essensplan, Notizen, Skill Board, Mitglieder) mit iOS/Cloud-Schutz
  const savePocketPatchToCloud = async (patch = {}) => {
    const nextFamilyName = patch.familyName !== undefined ? patch.familyName : familyName;
    const nextMembers = patch.members !== undefined ? patch.members : safeMembers;
    const nextMeals = patch.mealPlan !== undefined ? patch.mealPlan : safeMeals;
    const nextNotes = patch.familyNotes !== undefined ? patch.familyNotes : safeNotes;
    const nextSchool = patch.schoolData !== undefined ? patch.schoolData : schoolData;
    const nextTasks = patch.familyTasks !== undefined ? patch.familyTasks : safeTasks;
    const nextStock = patch.pantryItems !== undefined ? patch.pantryItems : safeStock;
    const nextTrash = patch.pantryTrash !== undefined ? patch.pantryTrash : safeTrash;
    const nextSkillBoard =
      patch.skillBoardData !== undefined
        ? patch.skillBoardData
        : (skillBoardData || preservedWallStateRef.current.skillBoardData || null);
    const nextLogo =
      patch.customLogoUrl !== undefined
        ? patch.customLogoUrl
        : (customLogoUrl || preservedWallStateRef.current.customLogoUrl || '');
    const nextTheme = patch.currentTheme !== undefined ? patch.currentTheme : currentTheme;
    const nextTodoist = patch.todoistConfig !== undefined ? patch.todoistConfig : todoistConfig;
    const allowClearCalendars = Boolean(patch.allowClearCalendars);

    const payload = {
      isConfigured: true,
      familyName: nextFamilyName,
      members: nextMembers,
      mealPlan: nextMeals,
      familyNotes: nextNotes,
      schoolData: nextSchool,
      familyTasks: nextTasks,
      pantryItems: nextStock,
      pantryTrash: nextTrash,
      skillBoardData: nextSkillBoard,
      syncMeta: syncMetaRef.current,
      customLogoUrl: nextLogo,
      currentTheme: nextTheme,
      todoistConfig: nextTodoist
    };

    try { localStorage.setItem('richter_touchwall_v6', JSON.stringify(payload)); } catch (e) {}

    if (typeof navigator !== 'undefined' && navigator.onLine === false) {
      pendingOfflineSaveRef.current = true;
      showToast('Offline gepuffert 📡', 'Wird automatisch gesendet, sobald wieder Empfang da ist.', '💾');
      return;
    }

    if (!accountId || accountId === 'local') return;

    return enqueueCloudWrite(async () => {
      isNetworkSavingRef.current = true;
      lastLocalEditRef.current = Date.now();
      setIsSyncing(true);

      try {
        const patchKeys = Object.keys(patch || {}).filter(
          k => k !== 'allowClearCalendars' && k !== 'allowDisconnectWebUntis' && patch[k] !== undefined
        );
        const allowDisconnectWebUntis = Boolean(patch.allowDisconnectWebUntis || patch.schoolData !== undefined);

        let protectedFamilyName = nextFamilyName;
        let protectedMembers = nextMembers;
        let protectedMeals = nextMeals;
        let protectedNotes = nextNotes;
        let protectedSchool = nextSchool;
        let protectedTasks = nextTasks;
        let protectedStock = nextStock;
        let protectedTrash = nextTrash;
        let protectedTodoist = nextTodoist;
        let protectedSkillBoard = nextSkillBoard;
        let protectedLogo = nextLogo;
        let protectedTheme = nextTheme;
        let protectedCalendars = preservedWallStateRef.current.calendars || {};

        // PULL-FIRST VOR JEDEM SCHREIBVORGANG: Frischen Cloud-Stand laden & alle NICHT geänderten Bereiche 100% bewahren!
        try {
          const freshBundle = await callCloudBackend({ action: 'loadBundle', skipCalendars: true });
          if (freshBundle?.ok && freshBundle.state) {
            const rs = freshBundle.state;
            hasSyncedFromCloudRef.current = true;
            lastCloudSyncAtRef.current = Date.now();
            setIsCloudHydrated(true);
            syncMetaRef.current = mergeSyncMetaMaps(syncMetaRef.current, rs.syncMeta);
            saveLocalSyncMeta(syncMetaRef.current);

            if (patch.familyName === undefined && rs.familyName) protectedFamilyName = rs.familyName;
            if (patch.mealPlan === undefined && Array.isArray(rs.mealPlan) && rs.mealPlan.length > 0) {
              protectedMeals = rs.mealPlan;
              if (hasJsonChanged(safeMeals, rs.mealPlan)) setMealPlan(rs.mealPlan);
            }
            if (patch.schoolData === undefined && rs.schoolData && typeof rs.schoolData === 'object' && Object.keys(rs.schoolData).length > 0) {
              protectedSchool = rs.schoolData;
              if (hasJsonChanged(schoolData, rs.schoolData)) setSchoolData(rs.schoolData);
            }
            if (patch.familyNotes === undefined && Array.isArray(rs.familyNotes) && rs.familyNotes.length > 0) {
              protectedNotes = rs.familyNotes;
              if (hasJsonChanged(latestNotesRef.current, rs.familyNotes)) setFamilyNotes(rs.familyNotes);
            }
            if (patch.familyTasks === undefined && Array.isArray(rs.familyTasks)) {
              protectedTasks = rs.familyTasks;
              if (hasJsonChanged(latestTasksRef.current, rs.familyTasks)) {
                preservedWallStateRef.current._latestTasks = rs.familyTasks;
                setFamilyTasks(rs.familyTasks);
              }
            }
            if (patch.pantryItems === undefined && Array.isArray(rs.pantryItems)) protectedStock = rs.pantryItems;
            if (patch.pantryTrash === undefined && Array.isArray(rs.pantryTrash)) protectedTrash = rs.pantryTrash;
            if (patch.currentTheme === undefined && rs.currentTheme) protectedTheme = rs.currentTheme;

            if (!allowClearCalendars && Array.isArray(rs.members) && rs.members.length > 0) {
              protectedMembers = patch.members === undefined
                ? rs.members
                : mergeMembersPreservingCloudCalendars(nextMembers, rs.members);
              if (hasJsonChanged(nextMembers, protectedMembers)) setMembers(protectedMembers);
            }
            if (rs.calendars && typeof rs.calendars === 'object') {
              protectedCalendars = { ...rs.calendars, ...protectedCalendars };
              preservedWallStateRef.current.calendars = protectedCalendars;
            }
            if (rs.todoistConfig?.apiToken && (patch.todoistConfig === undefined || !String(nextTodoist?.apiToken || '').trim())) {
              protectedTodoist = patch.todoistConfig === undefined ? rs.todoistConfig : { ...nextTodoist, ...rs.todoistConfig };
            }
            if (rs.skillBoardData) {
              protectedSkillBoard = patch.skillBoardData === undefined
                ? rs.skillBoardData
                : mergeSkillBoardStateSafe(nextSkillBoard, rs.skillBoardData);
            }
            if (rs.customLogoUrl && (patch.customLogoUrl === undefined || !protectedLogo)) {
              protectedLogo = rs.customLogoUrl;
            }
          }
        } catch (e) {}

        const finalPayload = {
          ...payload,
          familyName: protectedFamilyName,
          members: protectedMembers,
          mealPlan: protectedMeals,
          familyNotes: protectedNotes,
          schoolData: protectedSchool,
          familyTasks: protectedTasks,
          pantryItems: protectedStock,
          pantryTrash: protectedTrash,
          calendars: protectedCalendars,
          todoistConfig: protectedTodoist,
          skillBoardData: protectedSkillBoard,
          customLogoUrl: protectedLogo,
          currentTheme: protectedTheme,
          syncMeta: syncMetaRef.current
        };
        try { localStorage.setItem('richter_touchwall_v6', JSON.stringify(finalPayload)); } catch (e) {}

        await callCloudBackend({
          action: 'saveState',
          allowClearCalendars,
          allowDisconnectWebUntis,
          changedFields: patchKeys,
          payload: finalPayload
        });
      } catch (e) {
        pendingOfflineSaveRef.current = true;
      } finally {
        lastLocalEditRef.current = Date.now();
        isNetworkSavingRef.current = false;
        setIsSyncing(false);
      }
    });
  };

  // Vor-Merge-Sync speziell für hochfrequente Listen (Vorrat, Mülleimer, Aufgaben, Einkauf)
  const saveStateToCloud = async (overrides = {}) => {
    const localStockToSave = overrides.pantryItems !== undefined ? overrides.pantryItems : safeStock;
    const localTrashToSave = overrides.pantryTrash !== undefined ? overrides.pantryTrash : safeTrash;
    const localTasksToSave = overrides.familyTasks !== undefined ? overrides.familyTasks : safeTasks;
    const localNotesToSave = overrides.familyNotes !== undefined ? overrides.familyNotes : safeNotes;
    const localMealsToSave = overrides.mealPlan !== undefined ? overrides.mealPlan : safeMeals;

    const basePayload = {
      isConfigured: true,
      familyName,
      members: safeMembers,
      mealPlan: localMealsToSave,
      familyNotes: localNotesToSave,
      schoolData,
      familyTasks: localTasksToSave,
      pantryItems: localStockToSave,
      pantryTrash: localTrashToSave,
      skillBoardData: skillBoardData || preservedWallStateRef.current.skillBoardData || null,
      syncMeta: syncMetaRef.current,
      customLogoUrl: customLogoUrl || preservedWallStateRef.current.customLogoUrl || '',
      currentTheme,
      todoistConfig
    };

    try { localStorage.setItem('richter_touchwall_v6', JSON.stringify(basePayload)); } catch (e) {}

    if (typeof navigator !== 'undefined' && navigator.onLine === false) {
      pendingOfflineSaveRef.current = true;
      showToast('Offline gepuffert 📡', 'Wird automatisch gesendet, sobald wieder Empfang da ist.', '💾');
      return;
    }

    if (!accountId || accountId === 'local') return;

    return enqueueCloudWrite(async () => {
      isNetworkSavingRef.current = true;
      lastLocalEditRef.current = Date.now();
      setIsSyncing(true);

      try {
        const overrideKeys = Object.keys(overrides || {}).filter(k => overrides[k] !== undefined);
        const touchedNotes = overrides.familyNotes !== undefined;
        const touchedTasks = overrides.familyTasks !== undefined;
        const touchedPantry = overrides.pantryItems !== undefined || overrides.pantryTrash !== undefined;
        const touchedMeals = overrides.mealPlan !== undefined;

        let mergedFamilyName = familyName;
        let mergedMembers = safeMembers;
        let mergedMeals = localMealsToSave;
        let mergedSchool = schoolData;
        let mergedTodoist = todoistConfig;
        let mergedCalendars = preservedWallStateRef.current.calendars || {};
        let mergedStock = localStockToSave;
        let mergedTrash = localTrashToSave;
        let mergedNotes = localNotesToSave;
        let mergedTasks = localTasksToSave;
        let latestSkillBoard = basePayload.skillBoardData;
        let latestLogo = basePayload.customLogoUrl;
        let mergedTheme = currentTheme;

        try {
          const freshBundle = await callCloudBackend({ action: 'loadBundle', skipCalendars: true });
          if (freshBundle?.ok && freshBundle.state) {
            const rs = freshBundle.state;
            hasSyncedFromCloudRef.current = true;
            lastCloudSyncAtRef.current = Date.now();
            setIsCloudHydrated(true);
            syncMetaRef.current = mergeSyncMetaMaps(syncMetaRef.current, rs.syncMeta);
            saveLocalSyncMeta(syncMetaRef.current);

            if (rs.familyName) mergedFamilyName = rs.familyName;
            if (rs.currentTheme) mergedTheme = rs.currentTheme;

            // KRITISCH: Unberührte Bereiche (schoolData inkl. WebUntis!, mealPlan, members) 1:1 aus der Cloud bewahren!
            if (rs.schoolData && typeof rs.schoolData === 'object' && Object.keys(rs.schoolData).length > 0) {
              mergedSchool = rs.schoolData;
              if (hasJsonChanged(schoolData, rs.schoolData)) setSchoolData(rs.schoolData);
            }
            if (!touchedMeals && Array.isArray(rs.mealPlan) && rs.mealPlan.length > 0) {
              mergedMeals = rs.mealPlan;
              if (hasJsonChanged(safeMeals, rs.mealPlan)) setMealPlan(rs.mealPlan);
            }
            if (Array.isArray(rs.members) && rs.members.length > 0) {
              mergedMembers = rs.members;
              if (hasJsonChanged(safeMembers, mergedMembers)) setMembers(mergedMembers);
            }
            if (rs.calendars && typeof rs.calendars === 'object') {
              mergedCalendars = { ...rs.calendars, ...mergedCalendars };
              preservedWallStateRef.current.calendars = mergedCalendars;
            }
            if (rs.todoistConfig?.apiToken) {
              mergedTodoist = { ...todoistConfig, ...rs.todoistConfig };
            }
            if (rs.skillBoardData) latestSkillBoard = mergeSkillBoardStateSafe(latestSkillBoard, rs.skillBoardData);
            if (rs.customLogoUrl) latestLogo = rs.customLogoUrl;

            // Einkaufsliste nur mergen, wenn sie wirklich gerade bearbeitet wurde — sonst direkt frische Cloud-Liste nehmen!
            if (Array.isArray(rs.familyNotes)) {
              mergedNotes = touchedNotes
                ? reconcileShoppingNotes(localNotesToSave, rs.familyNotes, syncMetaRef.current, 'cloud')
                : rs.familyNotes;
              if (hasJsonChanged(latestNotesRef.current, mergedNotes)) setFamilyNotes(mergedNotes);
            }

            if (Array.isArray(rs.familyTasks)) {
              mergedTasks = touchedTasks
                ? reconcileFamilyTasks(localTasksToSave, rs.familyTasks, syncMetaRef.current, { source: 'cloud', preferLocalOnTie: true, validMemberIds: mergedMembers.filter(m => m && m.id && m.id !== 'all').map(m => String(m.id)) })
                : rs.familyTasks;
              if (hasJsonChanged(latestTasksRef.current, mergedTasks)) {
                preservedWallStateRef.current._latestTasks = mergedTasks;
                setFamilyTasks(mergedTasks);
              }
            }

            if (touchedPantry) {
              const pMerged = mergePantryChannelSafe(
                localStockToSave,
                rs.pantryItems,
                localTrashToSave,
                rs.pantryTrash,
                syncMetaRef.current
              );
              mergedStock = pMerged.mergedStock;
              mergedTrash = pMerged.mergedTrash;
              setPantryItems(mergedStock);
              setPantryTrash(mergedTrash);
            } else if (Array.isArray(rs.pantryItems) || Array.isArray(rs.pantryTrash)) {
              mergedStock = Array.isArray(rs.pantryItems) ? rs.pantryItems : mergedStock;
              mergedTrash = Array.isArray(rs.pantryTrash) ? rs.pantryTrash : mergedTrash;
              if (hasJsonChanged(safeStock, mergedStock)) setPantryItems(mergedStock);
              if (hasJsonChanged(safeTrash, mergedTrash)) setPantryTrash(mergedTrash);
            }
          }
        } catch (e) {}

        const finalPayload = {
          ...basePayload,
          familyName: mergedFamilyName,
          members: mergedMembers,
          mealPlan: mergedMeals,
          schoolData: mergedSchool,
          calendars: mergedCalendars,
          todoistConfig: mergedTodoist,
          familyNotes: mergedNotes,
          familyTasks: mergedTasks,
          pantryItems: mergedStock,
          pantryTrash: mergedTrash,
          skillBoardData: latestSkillBoard,
          syncMeta: syncMetaRef.current,
          customLogoUrl: latestLogo,
          currentTheme: mergedTheme
        };
        try { localStorage.setItem('richter_touchwall_v6', JSON.stringify(finalPayload)); } catch (e) {}

        await callCloudBackend({
          action: 'saveState',
          allowClearCalendars: false,
          changedFields: overrideKeys.length > 0 ? overrideKeys : undefined,
          payload: finalPayload
        });
      } catch (e) {
        pendingOfflineSaveRef.current = true;
      } finally {
        lastLocalEditRef.current = Date.now();
        isNetworkSavingRef.current = false;
        setIsSyncing(false);
      }
    });
  };

  saveStateToCloudRef.current = saveStateToCloud;

  const syncAllNow = async (
    showFeedback = false,
    accOverride = undefined,
    keyOverride = undefined,
    isRealtimeTrigger = false,
    syncScope = 'all'
  ) => {
    const activeAcc = accOverride !== undefined ? accOverride : accountId;
    const activeKey = keyOverride !== undefined ? keyOverride : authKey;
    if (isSyncRunningRef.current) return;
    if (!showFeedback && !isRealtimeTrigger && (isNetworkSavingRef.current || Date.now() - lastLocalEditRef.current < 8000)) return;
    if (isRealtimeTrigger && isNetworkSavingRef.current) return;

    const isStateOnlyRealtime = Boolean(isRealtimeTrigger && syncScope === 'state');

    isSyncRunningRef.current = true;
    const pullStartEditTs = lastLocalEditRef.current;
    if (showFeedback) setIsSyncing(true);

    try {
      let workingNotes = latestNotesRef.current;
      let workingTasks = latestTasksRef.current;
      let workingMembers = latestMembersRef.current;
      let workingTodoistCfg = todoistConfig;

      if (activeAcc && activeAcc !== 'local') {
        const bundle = await callCloudBackend({
          action: 'loadBundle',
          accountId: activeAcc,
          authKey: activeKey,
          skipCalendars: isStateOnlyRealtime
        });

        if (bundle?.ok === false) {
          const errMsg = String(bundle?.error || '');
          const isAuthFail =
            !activeKey ||
            /auth|passwort|pin|key|konto|ungültig|nicht gefunden|abgelaufen|unauthorized|forbidden/i.test(errMsg);
          if (isAuthFail) {
            clearInvalidSessionAndLock(errMsg || 'Sitzung abgelaufen. Bitte erneut anmelden.');
            return;
          }
        }

        if (!showFeedback && !isRealtimeTrigger && (isNetworkSavingRef.current || lastLocalEditRef.current !== pullStartEditTs)) {
          return;
        }
        if (bundle?.ok) {
          if (Array.isArray(bundle?.state?.members) && bundle.state.members.length >= 2) {
            workingMembers = bundle.state.members;
          }
          const hasTodoistToken = Boolean(
            bundle?.state?.todoistConfig?.apiToken?.trim() || todoistConfig?.apiToken?.trim()
          );
          const applied = applyRemoteBundle(bundle, !isStateOnlyRealtime && hasTodoistToken);
          workingNotes = applied.resolvedNotes;
          workingTasks = applied.resolvedTasks;
          workingTodoistCfg = applied.resolvedTodoistCfg;
        }
      }

      if (!isStateOnlyRealtime && workingTodoistCfg?.apiToken?.trim()) {
        const pulled = await pullFromTodoistTwoWay(
          workingTodoistCfg.apiToken,
          workingTodoistCfg,
          workingTasks,
          workingNotes,
          workingMembers
        );
        const userEditedMidFlight = lastLocalEditRef.current !== pullStartEditTs;
        if (pulled && !userEditedMidFlight && (showFeedback || isRealtimeTrigger || !isNetworkSavingRef.current)) {
          const validMemberIds = workingMembers.filter(m => m && m.id && m.id !== 'all').map(m => String(m.id));
          const activeIdSet = new Set(Array.isArray(pulled.activeTodoistIds) ? pulled.activeTodoistIds.map(String) : []);
          const reconcileOpts = {
            source: 'todoist',
            completeFetch: Boolean(pulled.completeFetch),
            activeTodoistIds: activeIdSet,
            validMemberIds
          };
          const incomingTasks = Array.isArray(pulled.remoteTasks) ? pulled.remoteTasks : pulled.tasks;
          if (Array.isArray(incomingTasks)) {
            workingTasks = reconcileFamilyTasks(workingTasks, incomingTasks, syncMetaRef.current, reconcileOpts);
          }
          if (Array.isArray(pulled.familyNotes)) {
            workingNotes = reconcileShoppingNotes(workingNotes, pulled.familyNotes, syncMetaRef.current, reconcileOpts);
          }
        }
      }

      if (lastLocalEditRef.current === pullStartEditTs) {
        if (hasJsonChanged(latestTasksRef.current, workingTasks)) {
          preservedWallStateRef.current._latestTasks = workingTasks;
          setFamilyTasks(workingTasks);
        }
        if (hasJsonChanged(latestNotesRef.current, workingNotes)) {
          setFamilyNotes(workingNotes);
        }
      }

      if (showFeedback) showToast('Synchronisiert', 'Alle Kanäle sauber abgeglichen.', '✅');
    } catch (e) {} finally {
      isSyncRunningRef.current = false;
      if (showFeedback) setIsSyncing(false);
    }
  };

  const syncAllNowRef = useRef(null);
  syncAllNowRef.current = syncAllNow;

  useEffect(() => {
    syncMetaRef.current = loadLocalSyncMeta();
    try {
      const params = new URLSearchParams(window.location.search);
      const qrAcc = params.get('account');
      const qrKey = params.get('key');
      const qrFamily = params.get('family');
      const savedPerson = localStorage.getItem('richter_tw_pocket_person');
      if (savedPerson) setSelectedPerson(savedPerson);

      if (qrAcc && qrKey) {
        const cleanTitle = qrFamily || 'Familien-Touchwall';
        setAccountId(qrAcc);
        setAuthKey(qrKey);
        setFamilyName(cleanTitle);
        writeAuthSession(qrAcc, qrKey, cleanTitle);
        setIsAuthenticated(true);
        setIsCheckingAuth(false);
        window.history.replaceState({}, '', window.location.pathname);
        setTimeout(() => syncAllNowRef.current?.(true, qrAcc, qrKey), 200);
        return;
      }

      const session = readAuthSession();
      const storedMem = getStoredActiveMember();
      if (storedMem?.memberId) {
        setActiveMemberId(storedMem.memberId);
        setGuestModeActive(false);
      }
      const rawState = localStorage.getItem('richter_touchwall_v6');
      if (rawState) {
        try {
          const parsed = JSON.parse(rawState);
          if (parsed.familyName) setFamilyName(parsed.familyName);
          if (Array.isArray(parsed.members) && parsed.members.length >= 2) setMembers(parsed.members);
          if (Array.isArray(parsed.mealPlan)) setMealPlan(parsed.mealPlan);
          if (Array.isArray(parsed.familyNotes)) setFamilyNotes(parsed.familyNotes);
          if (parsed.schoolData && typeof parsed.schoolData === 'object') setSchoolData(parsed.schoolData);
          if (Array.isArray(parsed.familyTasks)) setFamilyTasks(parsed.familyTasks);
          if (Array.isArray(parsed.pantryItems)) setPantryItems(parsed.pantryItems);
          if (Array.isArray(parsed.pantryTrash)) setPantryTrash(parsed.pantryTrash);
          if (parsed.skillBoardData) {
            preservedWallStateRef.current.skillBoardData = parsed.skillBoardData;
            setSkillBoardData(parsed.skillBoardData);
          }
          if (parsed.customLogoUrl) {
            preservedWallStateRef.current.customLogoUrl = parsed.customLogoUrl;
            setCustomLogoUrl(parsed.customLogoUrl);
          }
          if (parsed.currentTheme) setCurrentTheme(parsed.currentTheme);
          if (parsed.todoistConfig) setTodoistConfig(prev => ({ ...prev, ...parsed.todoistConfig }));
        } catch (e) {}
      }

      // Kalender-Cache sofort als Vorschau anzeigen, bis der frische Cloud-Abruf da ist
      const savedEv = localStorage.getItem('richter_touchwall_events_cache');
      if (savedEv) {
        try {
          const parsedEv = JSON.parse(savedEv);
          if (Array.isArray(parsedEv) && parsedEv.length > 0) setEvents(parsedEv);
        } catch (e) {}
      }

      const isCurrentlyOnline = typeof navigator === 'undefined' || navigator.onLine !== false;
      if (isCurrentlyOnline) {
        pendingCalendarOpsRef.current = {};
        if (syncMetaRef.current) {
          syncMetaRef.current.deletedEventIds = {};
          saveLocalSyncMeta(syncMetaRef.current);
        }
      }

      const hasValidSession = Boolean(
        session.active &&
        session.accountId &&
        (session.accountId === 'local' || session.authKey)
      );

      if (hasValidSession) {
        setAccountId(session.accountId);
        setAuthKey(session.authKey);
        setIsAuthenticated(true);
        if (session.accountId !== 'local') {
          hasSyncedFromCloudRef.current = false;
          setIsCloudHydrated(false);
          setIsHydratingBanner(true);
          setTimeout(() => {
            Promise.resolve(syncAllNowRef.current?.(false, session.accountId, session.authKey, true, 'all'))
              .finally(() => setIsHydratingBanner(false));
          }, 0);
        } else {
          hasSyncedFromCloudRef.current = true;
          setIsCloudHydrated(true);
        }
      } else if (session.active) {
        clearInvalidSessionAndLock('');
      }
    } catch (e) {}
    setIsCheckingAuth(false);
  }, []);

  useTouchwallRealtime(isAuthenticated && accountId && accountId !== 'local' ? accountId : '', (scope) => {
    syncAllNowRef.current?.(false, undefined, undefined, true, scope || 'all');
  });

  useEffect(() => {
    if (!isAuthenticated || !accountId || accountId === 'local') return;

    const onAppVisible = () => {
      if (typeof document !== 'undefined' && document.visibilityState !== 'visible') return;
      if (typeof navigator !== 'undefined' && navigator.onLine === false) return;
      if (isNetworkSavingRef.current) return;

      const now = Date.now();
      if (now - lastWakePullRef.current < 3000) return;
      lastWakePullRef.current = now;

      // Nach > 90 Sek. Pause zuerst sichtbar aus der Datenbank ziehen, bevor irgendetwas geschrieben wird
      const wasStale = !hasSyncedFromCloudRef.current || (now - lastCloudSyncAtRef.current > 90000);
      if (wasStale) setIsHydratingBanner(true);
      Promise.resolve(syncAllNowRef.current?.(false, undefined, undefined, true, 'all'))
        .finally(() => setIsHydratingBanner(false));
    };

    const onPageShow = (e) => {
      if (e?.persisted) onAppVisible();
    };

    document.addEventListener('visibilitychange', onAppVisible);
    window.addEventListener('pageshow', onPageShow);
    window.addEventListener('focus', onAppVisible);
    window.addEventListener('online', onAppVisible);

    const interval = setInterval(() => {
      if (typeof document !== 'undefined' && document.visibilityState === 'visible') {
        syncAllNowRef.current?.(false);
      }
    }, 30000);

    return () => {
      document.removeEventListener('visibilitychange', onAppVisible);
      window.removeEventListener('pageshow', onPageShow);
      window.removeEventListener('focus', onAppVisible);
      window.removeEventListener('online', onAppVisible);
      clearInterval(interval);
    };
  }, [isAuthenticated, accountId, authKey]);

  const handleSelectPersonFilter = (personId) => {
    setSelectedPerson(personId);
    try { localStorage.setItem('richter_tw_pocket_person', personId); } catch (e) {}
  };

  //
  //
  // ============================================================================
  // PART 07: EINKAUFSWAGEN-, VORRATS- & MÜLLEIMER-HANDLER
  // ============================================================================
  //
  //

  const handleAddSingleToCart = (nameVal, barcodeVal, qtyVal, locVal, catVal, expVal, imgVal, gfVal = 'auto') => {
    const now = Date.now();
    const cleanName = simplifyProductName(nameVal);
    const resolvedCat = catVal || detectSmartCategory(cleanName);
    const resolvedLoc = locVal || detectSmartLocation(cleanName, resolvedCat);
    const newCartEntry = {
      id: 'cart_' + now + '_' + Math.floor(Math.random() * 1000),
      name: cleanName,
      barcode: barcodeVal || '',
      quantity: normalizePieceCountQty(qtyVal, '1'),
      location: resolvedLoc,
      category: resolvedCat,
      glutenFree: gfVal,
      expiryDate: expVal,
      imageUrl: imgVal || '',
      scannedAt: now
    };
    const nextCart = [newCartEntry, ...safeCart];
    updateCartAndPersist(nextCart);
    playMobileBeep('scan');
    showToast('Im Einkaufswagen 🛒', newCartEntry.name + ' (MHD: ' + expVal + ')', getFoodEmoji(newCartEntry.name));
  };

  const handleAddBatchToCart = (selectedList) => {
    const now = Date.now();
    const total = selectedList.length;
    const newCartEntries = selectedList.map((it, idx) => {
      const cleanName = simplifyProductName(it.name);
      const resolvedCat = detectSmartCategory(cleanName, it.category);
      return {
        id: 'cart_' + now + '_' + idx + '_' + Math.floor(Math.random() * 1000),
        name: cleanName,
        barcode: '',
        quantity: normalizePieceCountQty(it.quantity, '1'),
        location: it.location || detectSmartLocation(cleanName, resolvedCat),
        category: resolvedCat,
        glutenFree: it.glutenFree || (isProductGlutenFree(cleanName, resolvedCat) ? 'yes' : 'auto'),
        expiryDate: it.expiryDate,
        imageUrl: '',
        scannedAt: now + (total - idx)
      };
    });
    const nextCart = [...newCartEntries, ...safeCart];
    updateCartAndPersist(nextCart);
    playMobileBeep('scan');
    showToast('Im Einkaufswagen 🛒', newCartEntries.length + ' Bon-Artikel abgelegt.', '🧾');
  };

  const handleRemoveCartItem = (cartId) => {
    const nextCart = safeCart.filter(it => it.id !== cartId);
    updateCartAndPersist(nextCart);
  };

  const handleTransferSingleCartItemToStock = async (cartItem) => {
    if (!cartItem) return;
    const now = Date.now();
    lastLocalEditRef.current = now;
    const cleanName = simplifyProductName(cartItem.name);
    const resolvedCat = cartItem.category || detectSmartCategory(cleanName);
    const newStockItem = {
      id: 'p_' + now + '_' + Math.floor(Math.random() * 1000),
      name: cleanName,
      barcode: cartItem.barcode || '',
      quantity: normalizePieceCountQty(cartItem.quantity, '1'),
      location: cartItem.location || detectSmartLocation(cleanName, resolvedCat),
      category: resolvedCat,
      glutenFree: cartItem.glutenFree || 'auto',
      expiryDate: cartItem.expiryDate,
      imageUrl: cartItem.imageUrl || '',
      addedAt: todayStr,
      addedTimestamp: now,
      updatedAt: now,
      fromMobile: true
    };
    const nextStock = [newStockItem, ...safeStock];
    const nextCart = safeCart.filter(x => x.id !== cartItem.id);
    setPantryItems(nextStock);
    updateCartAndPersist(nextCart);
    await saveStateToCloud({ pantryItems: nextStock });
    showToast('In Bestand gebucht!', newStockItem.name, getFoodEmoji(newStockItem.name));
  };

  const handleTransferAllCartToStock = async () => {
    if (safeCart.length === 0) return;
    const now = Date.now();
    lastLocalEditRef.current = now;
    const sorted = [...safeCart].sort((a, b) => Number(b.scannedAt || 0) - Number(a.scannedAt || 0));
    const total = sorted.length;

    const newStockEntries = sorted.map((cItem, idx) => {
      const stamp = now + (total - idx);
      const cleanName = simplifyProductName(cItem.name);
      const resolvedCat = cItem.category || detectSmartCategory(cleanName);
      return {
        id: 'p_' + stamp + '_' + Math.floor(Math.random() * 1000),
        name: cleanName,
        barcode: cItem.barcode || '',
        quantity: normalizePieceCountQty(cItem.quantity, '1'),
        location: cItem.location || detectSmartLocation(cleanName, resolvedCat),
        category: resolvedCat,
        glutenFree: cItem.glutenFree || 'auto',
        expiryDate: cItem.expiryDate,
        imageUrl: cItem.imageUrl || '',
        addedAt: todayStr,
        addedTimestamp: stamp,
        updatedAt: stamp,
        fromMobile: true
      };
    });

    const nextStock = [...newStockEntries, ...safeStock];
    setPantryItems(nextStock);
    updateCartAndPersist([]);
    await saveStateToCloud({ pantryItems: nextStock });
    showToast('Einkaufswagen eingelagert!', newStockEntries.length + ' Produkte sind jetzt im Bestand.', '🥫');
  };

  const handleCheckoutStockItemByScan = async (item, mode = 'trash') => {
    if (!item) return;
    const now = Date.now();
    lastLocalEditRef.current = now;

    if (mode === 'decrement') {
      const dec = decrementItemPieceCount(item.quantity);
      if (dec.remaining > 0) {
        const nextStock = safeStock.map(x =>
          x.id === item.id ? { ...x, quantity: dec.nextQtyStr, updatedAt: now, fromMobile: true } : x
        );
        setPantryItems(nextStock);
        await saveStateToCloud({ pantryItems: nextStock });
        showToast('1 Stück entnommen!', item.name + ' → Rest: ' + dec.nextQtyStr, getFoodEmoji(item.name, item.customEmoji));
        return;
      }
    }

    syncMetaRef.current.deletedPantryIds[String(item.id)] = now;
    saveLocalSyncMeta(syncMetaRef.current);

    const nextStock = safeStock.filter(x => x.id !== item.id);
    const nextTrash = [
      {
        ...item,
        trashedAt: todayStr,
        trashedTimestamp: now,
        reason: 'consumed',
        reasonLabel: '📷 Per Barcode ausgebucht am ' + todayStr,
        updatedAt: now,
        fromMobile: true
      },
      ...safeTrash
    ];
    setPantryItems(nextStock);
    setPantryTrash(nextTrash);
    await saveStateToCloud({ pantryItems: nextStock, pantryTrash: nextTrash });
  };

  const handleMoveStockItemToTrashFromPocket = async (item, reasonType = 'wasted', askForShoppingList = true) => {
    if (!item) return;
    const now = Date.now();
    lastLocalEditRef.current = now;
    syncMetaRef.current.deletedPantryIds[String(item.id)] = now;
    saveLocalSyncMeta(syncMetaRef.current);

    const nextStock = safeStock.filter(x => x.id !== item.id);
    const nextTrash = [
      {
        ...item,
        trashedAt: todayStr,
        trashedTimestamp: now,
        reason: reasonType,
        reasonLabel: reasonType === 'consumed' ? ('🍽️ Verzehrt am ' + todayStr) : ('🗑️ In Mülleimer am ' + todayStr),
        updatedAt: now,
        fromMobile: true
      },
      ...safeTrash
    ];
    setPantryItems(nextStock);
    setPantryTrash(nextTrash);
    await saveStateToCloud({ pantryItems: nextStock, pantryTrash: nextTrash });

    if (askForShoppingList) {
      setRestockPromptItem(item);
    } else {
      showToast('In Mülleimer verschoben 🗑️', item.name, '🗑️');
    }
  };

  const handleRestoreFromPocketTrash = async (trashItem) => {
    if (!trashItem) return;
    const now = Date.now();
    lastLocalEditRef.current = now;
    const newExp = formatDateStr(addDays(new Date(), 7));

    if (syncMetaRef.current?.deletedTrashIds) {
      syncMetaRef.current.deletedTrashIds[String(trashItem.id)] = now;
      saveLocalSyncMeta(syncMetaRef.current);
    }

    const restoredStockItem = {
      ...trashItem,
      id: 'p_' + now + '_' + Math.floor(Math.random() * 1000),
      expiryDate: newExp,
      addedAt: todayStr,
      addedTimestamp: now,
      updatedAt: now,
      fromMobile: true
    };

    const nextTrash = safeTrash.filter(x => x.id !== trashItem.id);
    const nextStock = [restoredStockItem, ...safeStock];
    setPantryTrash(nextTrash);
    setPantryItems(nextStock);
    await saveStateToCloud({ pantryItems: nextStock, pantryTrash: nextTrash });
    showToast('Wiederhergestellt ↩️', trashItem.name + ' ist wieder im Vorrat (MHD +7T).', getFoodEmoji(trashItem.name));
  };

  const handleDeleteSinglePocketTrash = async (trashItem) => {
    if (!trashItem) return;
    const now = Date.now();
    lastLocalEditRef.current = now;
    if (!syncMetaRef.current.deletedTrashIds) syncMetaRef.current.deletedTrashIds = {};
    syncMetaRef.current.deletedTrashIds[String(trashItem.id)] = now;
    saveLocalSyncMeta(syncMetaRef.current);

    const nextTrash = safeTrash.filter(x => x.id !== trashItem.id);
    setPantryTrash(nextTrash);
    await saveStateToCloud({ pantryTrash: nextTrash });
  };

  const handleClearAllPocketTrash = async () => {
    if (safeTrash.length === 0) return;
    const now = Date.now();
    lastLocalEditRef.current = now;
    if (!syncMetaRef.current.deletedTrashIds) syncMetaRef.current.deletedTrashIds = {};
    safeTrash.forEach(t => {
      syncMetaRef.current.deletedTrashIds[String(t.id)] = now;
    });
    saveLocalSyncMeta(syncMetaRef.current);

    setPantryTrash([]);
    await saveStateToCloud({ pantryTrash: [] });
    showToast('Mülleimer geleert 🗑️', 'Alle Einträge wurden dauerhaft entfernt.', '🗑️');
  };

  const openEditStockItemModal = (item) => {
    const initialGf =
      item.glutenFree === true || item.glutenFree === 'yes'
        ? 'yes'
        : item.glutenFree === false || item.glutenFree === 'no'
        ? 'no'
        : 'auto';

    setEditStockModal({
      open: true,
      id: item.id,
      barcode: item.barcode || '',
      name: item.name || '',
      quantity: normalizePieceCountQty(item.quantity, '1'),
      location: item.location || 'fridge',
      category: detectSmartCategory(item.name, item.category),
      glutenFree: initialGf,
      expiryDate: item.expiryDate || todayStr,
      customEmoji: item.customEmoji || getFoodEmoji(item.name),
      imageUrl: item.imageUrl || ''
    });
  };

  const handleEditStockPhotoUpload = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file || isUploadingEditPhoto) return;
    setIsUploadingEditPhoto(true);
    showToast('Lade Produktfoto hoch...', 'Wird komprimiert & gespeichert...', '📸');
    try {
      const publicUrl = await uploadProductPhotoToSupabase({
        source: file,
        accountId: accountId || 'local',
        barcode: editStockModal.barcode || ''
      });
      setEditStockModal(prev => ({ ...prev, imageUrl: publicUrl }));
      playMobileBeep('scan');
      showToast('Produktfoto gespeichert! ✅', 'Jetzt noch auf „Speichern“ tippen.', '🖼️');
    } catch (err) {
      showToast('Foto-Upload fehlgeschlagen', formatErrDetail(err, 'Bitte erneut versuchen.'), '⚠️');
    } finally {
      setIsUploadingEditPhoto(false);
    }
  };

  const handleSaveEditStockModal = async (e) => {
    if (e && typeof e.preventDefault === 'function') e.preventDefault();
    if (!editStockModal.name.trim() || !editStockModal.expiryDate) {
      showToast('Pflichtfelder', 'Bitte Name und Ablaufdatum (MHD) ausfüllen.', '⚠️');
      return;
    }

    const now = Date.now();
    lastLocalEditRef.current = now;
    const cleanName = editStockModal.name.trim();
    const cleanQty = normalizePieceCountQty(editStockModal.quantity, '1');
    const nextImageUrl = editStockModal.imageUrl || '';

    const nextStock = safeStock.map(it =>
      it.id === editStockModal.id
        ? {
            ...it,
            name: cleanName,
            quantity: cleanQty,
            location: editStockModal.location,
            category: editStockModal.category,
            glutenFree: editStockModal.glutenFree,
            expiryDate: editStockModal.expiryDate,
            customEmoji: editStockModal.customEmoji,
            imageUrl: nextImageUrl,
            updatedAt: now,
            fromMobile: true
          }
        : it
    );
    setPantryItems(nextStock);
    setEditStockModal({ ...editStockModal, open: false });

    if (editStockModal.barcode && cleanName) {
      fetch('/api/products', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          barcode: editStockModal.barcode,
          name: cleanName,
          quantity: cleanQty,
          location: editStockModal.location,
          category: editStockModal.category,
          glutenFree: editStockModal.glutenFree,
          imageUrl: nextImageUrl
        })
      }).catch(() => {});
    }

    await saveStateToCloud({ pantryItems: nextStock });
    showToast('Gespeichert & synchronisiert!', cleanName, editStockModal.customEmoji || '✅');
  };

  const handleDeleteFromEditStockModal = async () => {
    const target = safeStock.find(x => x.id === editStockModal.id);
    setEditStockModal({ ...editStockModal, open: false });
    if (target) {
      await handleMoveStockItemToTrashFromPocket(target, 'wasted', true);
    }
  };

  const toggleStockItemGlutenFreeDirectly = async (e, item) => {
    e.stopPropagation();
    const now = Date.now();
    lastLocalEditRef.current = now;
    const currentlyGf = isProductGlutenFree(item);
    const nextGf = currentlyGf ? 'no' : 'yes';
    const nextStock = safeStock.map(it =>
      it.id === item.id ? { ...it, glutenFree: nextGf, updatedAt: now, fromMobile: true } : it
    );
    setPantryItems(nextStock);
    await saveStateToCloud({ pantryItems: nextStock });
    showToast(
      nextGf === 'yes' ? '🌾✓ Als Glutenfrei markiert' : '🚫 Als glutenhaltig markiert',
      item.name,
      nextGf === 'yes' ? '🌾' : '🥖'
    );
  };

  const handleSimplifyAllStockNames = async () => {
    if (safeStock.length === 0) return;
    const now = Date.now();
    lastLocalEditRef.current = now;
    let changedCount = 0;

    const nextStock = safeStock.map(it => {
      const simplified = simplifyProductName(it.name);
      const smartCat = detectSmartCategory(simplified, it.category);
      if (simplified !== it.name || smartCat !== it.category) {
        changedCount++;
        return {
          ...it,
          name: simplified,
          category: smartCat,
          updatedAt: now,
          fromMobile: true
        };
      }
      return it;
    });

    setPantryItems(nextStock);
    setShowStockMenu(false);
    await saveStateToCloud({ pantryItems: nextStock });
    showToast(
      'Namen optimiert ✨',
      changedCount > 0 ? (changedCount + ' Produktnamen vereinfacht & synchronisiert.') : 'Alle Produktnamen sind bereits optimal kurz.',
      '✨'
    );
  };

  const handleNormalizeAllStockQuantities = async () => {
    if (safeStock.length === 0) return;
    const now = Date.now();
    lastLocalEditRef.current = now;
    let changedCount = 0;

    const nextStock = safeStock.map(it => {
      const cleanQty = normalizePieceCountQty(it.quantity, '1');
      if (cleanQty !== String(it.quantity || '').trim()) {
        changedCount++;
        return { ...it, quantity: cleanQty, updatedAt: now, fromMobile: true };
      }
      return it;
    });

    setPantryItems(nextStock);
    setShowStockMenu(false);
    await saveStateToCloud({ pantryItems: nextStock });
    showToast(
      'Mengen bereinigt 🔢',
      changedCount > 0
        ? (changedCount + ' Produkte auf Stückzahl (ohne g/L) umgestellt.')
        : 'Alle Produkte nutzen bereits saubere Stückzahlen.',
      '✅'
    );
  };

  const handleConsumeFromPocket = async (item) => {
    const now = Date.now();
    lastLocalEditRef.current = now;
    const dec = decrementItemPieceCount(item.quantity);

    if (dec.remaining > 0) {
      const nextStock = safeStock.map(x =>
        x.id === item.id ? { ...x, quantity: dec.nextQtyStr, updatedAt: now, fromMobile: true } : x
      );
      setPantryItems(nextStock);
      await saveStateToCloud({ pantryItems: nextStock });
      showToast('1 Stück verzehrt!', item.name + ' → Rest: ' + dec.nextQtyStr, getFoodEmoji(item.name, item.customEmoji));
      return;
    }

    await handleMoveStockItemToTrashFromPocket(item, 'consumed', true);
  };

  //
  //
  // ============================================================================
  // PART 08: KALENDER-, AUFGABEN-, EINKAUFS-, KONTEN-, KATEGORIEN- & AUTH-HANDLER
  // ============================================================================
  //
  //

  const enterGuestModePocket = () => {
    clearStoredMemberToken();
    clearStoredAdminToken();
    setGuestModeActive(true);
    setActiveMemberId('');
    setUserMenuOpen(false);
    showToast('👀 Gastmodus aktiv', 'Kalender & Vorrat bleiben sichtbar. Zum Bearbeiten oben rechts anmelden.', '👀');
  };

  const openUserSwitchModal = (memberId = '', opts = {}) => {
    setUserMenuOpen(false);
    setQuickCockpitOpen(false);
    const nonAll = safeMembers.filter(m => m.id !== 'all');
    const fallbackAdmin = nonAll.find(m => isAdminMemberProfile(m)) || nonAll[0];
    const resolvedTarget = memberId || (opts.requireAdminOnly ? fallbackAdmin?.id : nonAll[0]?.id) || '';
    setSwitchModal({
      open: true,
      targetMemberId: resolvedTarget,
      subtitle: opts.subtitle || '',
      password: '',
      error: '',
      loading: false,
      requireAdminOnly: Boolean(opts.requireAdminOnly),
      onSuccess: typeof opts.onSuccess === 'function' ? opts.onSuccess : null
    });
  };

  const requireAdminPin = (onSuccess, subtitle) => {
    if (!accountId || accountId === 'local' || isAdminWriteAllowed()) {
      onSuccess?.();
      return;
    }
    openUserSwitchModal('', {
      requireAdminOnly: true,
      subtitle: subtitle || 'Bitte mit einem Eltern-Konto bestätigen, um fortzufahren.',
      onSuccess
    });
  };

  const handleConfirmUserSwitchPocket = async (e) => {
    if (e) e.preventDefault();
    const cleanPass = switchModal.password.trim();
    if (!cleanPass) return;

    const targetM = safeMembers.find(m => m.id === switchModal.targetMemberId);
    const loginInfo = memberLogins?.[switchModal.targetMemberId];
    const usernameHint = loginInfo?.username || targetM?.loginUsername || switchModal.targetMemberId || '';

    setSwitchModal(prev => ({ ...prev, loading: true, error: '' }));
    try {
      const res = await callCloudBackend({
        action: 'loginMember',
        accountId,
        memberId: switchModal.targetMemberId,
        username: usernameHint,
        password: cleanPass,
        skipCalendars: true
      });

      if (!res?.ok) {
        if (switchModal.requireAdminOnly) {
          const pinRes = await callCloudBackend({ action: 'verifyAdminPin', adminPin: cleanPass });
          if (pinRes?.ok && pinRes.adminToken) {
            setGuestModeActive(false);
            setStoredAdminToken(pinRes.adminToken, pinRes.expiresAt);
            const cb = switchModal.onSuccess;
            setSwitchModal({ open: false, targetMemberId: '', subtitle: '', password: '', error: '', loading: false, requireAdminOnly: false, onSuccess: null });
            showToast('Eltern-Modus aktiv 🔓', 'Geschützte Aktionen & Termine sind freigegeben.', '🔓');
            cb?.();
            return;
          }
        }
        setSwitchModal(prev => ({
          ...prev,
          loading: false,
          password: '',
          error: res?.error || 'Passwort / PIN ist falsch.'
        }));
        return;
      }

      if (switchModal.requireAdminOnly && res.memberRole !== 'admin') {
        setSwitchModal(prev => ({
          ...prev,
          loading: false,
          password: '',
          error: 'Für diese Aktion wird ein Eltern-Konto (Admin) benötigt.'
        }));
        return;
      }

      if (res.authKey) {
        setAuthKey(res.authKey);
        writeAuthSession(accountId, res.authKey, familyName);
      }
      setGuestModeActive(false);
      // persistLocal = true -> Dauer-Login auf dem eigenen Smartphone!
      setStoredMemberToken(res.memberToken, res.memberExpiresAt, res.memberId, res.memberRole, true);
      if (res.adminToken) {
        setStoredAdminToken(res.adminToken, res.adminExpiresAt);
      } else {
        clearStoredAdminToken();
      }
      if (res.memberLogins) setMemberLogins(res.memberLogins);
      setActiveMemberId(res.memberId || '');

      const cb = switchModal.onSuccess;
      setSwitchModal({ open: false, targetMemberId: '', subtitle: '', password: '', error: '', loading: false, requireAdminOnly: false, onSuccess: null });
      const switchedMem = safeMembers.find(m => m.id === res.memberId);
      showToast(
        'Benutzer gewechselt ✓',
        (switchedMem?.name || res.memberId) + ' bleibt auf diesem Handy dauerhaft angemeldet.',
        '📱'
      );
      cb?.();
    } catch (err) {
      setSwitchModal(prev => ({ ...prev, loading: false, error: 'Verbindungsfehler beim Benutzerwechsel.' }));
    }
  };

  const handleQuickLockAdmin = () => {
    enterGuestModePocket();
  };

  const rollbackCalendarAfter403 = (errorMsg) => {
    pendingCalendarOpsRef.current = {};
    if (syncMetaRef.current) {
      syncMetaRef.current.deletedEventIds = {};
      saveLocalSyncMeta(syncMetaRef.current);
    }
    showToast('🔒 Eltern-PIN erforderlich', errorMsg || 'Diese Aktion ist im Kinder-Modus gesperrt.', '🔒');
    setTimeout(() => syncAllNowRef.current?.(false, undefined, undefined, true, 'calendar'), 150);
  };

  const handleCreateMobileEvent = async ({
    title,
    date,
    endDate = '',
    time,
    member,
    notifyTime = '30m',
    notifyChannel = 'wall_push',
    notifyUsers
  }) => {
    const targetM = safeMembers.find(m => m.id === member);
    const executeCreate = async () => {
      lastLocalEditRef.current = Date.now();
      const cleanEndDate = endDate && date && endDate > date ? endDate : '';
      const newEv = {
        id: String(Date.now()),
        title,
        date,
        ...(cleanEndDate ? { endDate: cleanEndDate } : {}),
        time,
        member,
        notifyTime,
        notifyChannel,
        notifyUsers: Array.isArray(notifyUsers) && notifyUsers.length > 0 ? notifyUsers : [member],
        fromGoogle: true,
        fromMobile: true
      };
      registerPendingCalendarOp(pendingCalendarOpsRef, 'create', newEv);
      setEvents(prev => [...(Array.isArray(prev) ? prev : []), newEv]);
      showToast('Termin gespeichert', newEv.title, '📅');

      if (accountId && accountId !== 'local') {
        try {
          const res = await callCloudBackend({ action: 'createEvent', event: newEv });
          if (res?.ok === false) {
            rollbackCalendarAfter403(res.error);
            return;
          }
          const evList = res?.result?.events || res?.calendarData?.events || res?.events;
          if (Array.isArray(evList)) {
            setEvents(mergeCalendarEventsSafe(evList, pendingCalendarOpsRef, syncMetaRef.current));
          }
        } catch (err) {
          showToast('Kalender-Sync Hinweis', formatErrDetail(err, 'Termin lokal gespeichert.'), '⚠️');
        }
      }
    };

    if (accountId && accountId !== 'local' && isGuestModeActive()) {
      openUserSwitchModal(member !== 'all' ? member : '', {
        subtitle: 'Im Gastmodus können Termine nur angesehen werden. Bitte kurz anmelden.',
        onSuccess: executeCreate
      });
      return;
    }

    if (isAdminMemberProfile(targetM)) {
      requireAdminPin(
        executeCreate,
        'Termine für Eltern oder die gesamte Familie bitte mit einem Eltern-Konto bestätigen.'
      );
    } else {
      await executeCreate();
    }
  };

  const handleUpdateMobileEvent = async (originalEv, updatedFields) => {
    if (!originalEv) return;
    requireAdminPin(async () => {
      lastLocalEditRef.current = Date.now();
      const { _spanDayIndex: _sd, _spanTotalDays: _st, _spanRangeLabel: _sr, ...cleanOrig } = originalEv;
      const nextDate = updatedFields?.date || cleanOrig.date;
      const rawNextEnd = updatedFields?.endDate !== undefined ? updatedFields.endDate : cleanOrig.endDate;
      const cleanNextEnd = rawNextEnd && nextDate && rawNextEnd > nextDate ? rawNextEnd : '';
      const updatedEv = {
        ...cleanOrig,
        ...updatedFields,
        endDate: cleanNextEnd,
        title: String(updatedFields?.title || cleanOrig.title || '').trim(),
        fromGoogle: true,
        fromMobile: true
      };

      registerPendingCalendarOp(pendingCalendarOpsRef, 'update', updatedEv);
      setEvents(prev =>
        (Array.isArray(prev) ? prev : []).map(item =>
          String(item.id) === String(originalEv.id) ? updatedEv : item
        )
      );
      showToast('Termin aktualisiert', updatedEv.title, '✏️');

      if (accountId && accountId !== 'local') {
        try {
          const res = await callCloudBackend({
            action: 'updateEvent',
            event: updatedEv,
            oldMember: originalEv.member || updatedEv.member,
            oldTitle: originalEv.title || updatedEv.title,
            oldDate: originalEv.date || updatedEv.date
          });
          if (res?.ok === false) {
            rollbackCalendarAfter403(res.error);
            return;
          }
          const evList = res?.result?.events || res?.calendarData?.events || res?.events;
          if (Array.isArray(evList)) {
            setEvents(mergeCalendarEventsSafe(evList, pendingCalendarOpsRef, syncMetaRef.current));
          }
        } catch (err) {
          showToast('Kalender-Sync Hinweis', formatErrDetail(err, 'Änderung lokal gespeichert.'), '⚠️');
        }
      }
    }, 'Bestehende Termine können nur mit einem Eltern-Konto bearbeitet werden.');
  };

  const handleDuplicateMobileEvent = async (sourceEv, targetMemberId, targetDateStr) => {
    if (!sourceEv) return;
    requireAdminPin(async () => {
      lastLocalEditRef.current = Date.now();
      const newDate = targetDateStr || sourceEv.date || todayStr;
      const newMember = targetMemberId || sourceEv.member || 'all';
      const targetM = safeMembers.find(m => m.id === newMember);

      const spanDiff = sourceEv.endDate && sourceEv.date && sourceEv.endDate > sourceEv.date
        ? Math.round((new Date(sourceEv.endDate + 'T12:00:00').getTime() - new Date(sourceEv.date + 'T12:00:00').getTime()) / 86400000)
        : 0;
      const newEndDate = spanDiff > 0 ? formatDateStr(addDays(new Date(newDate + 'T12:00:00'), spanDiff)) : '';
      const copiedNewEv = {
        id: String(Date.now() + Math.floor(Math.random() * 1000)),
        title: String(sourceEv.title || 'Termin').trim(),
        date: newDate,
        ...(newEndDate ? { endDate: newEndDate } : {}),
        time: sourceEv.time || 'Ganztägig',
        member: newMember,
        notifyTime: sourceEv.notifyTime || '30m',
        notifyChannel: sourceEv.notifyChannel || 'wall_push',
        notifyUsers: newMember === 'all'
          ? safeMembers.filter(m => m.id !== 'all').map(m => m.id)
          : [newMember],
        fromGoogle: true,
        fromMobile: true
      };

      registerPendingCalendarOp(pendingCalendarOpsRef, 'create', copiedNewEv);
      setEvents(prev => [...(Array.isArray(prev) ? prev : []), copiedNewEv]);
      showToast(
        'Termin kopiert!',
        '„' + copiedNewEv.title + '“ → ' + (targetM ? targetM.name : newMember) + ' (' + newDate + ')',
        '📋'
      );

      if (accountId && accountId !== 'local') {
        try {
          const res = await callCloudBackend({ action: 'createEvent', event: copiedNewEv });
          if (res?.ok === false) {
            rollbackCalendarAfter403(res.error);
            return;
          }
          const evList = res?.result?.events || res?.calendarData?.events || res?.events;
          if (Array.isArray(evList)) {
            setEvents(mergeCalendarEventsSafe(evList, pendingCalendarOpsRef, syncMetaRef.current));
          }
        } catch (err) {}
      }
    }, 'Termine kopieren ist nur mit einem Eltern-Konto erlaubt.');
  };

  const handleDeleteMobileEvent = async (ev) => {
    if (!ev) return;
    requireAdminPin(async () => {
      lastLocalEditRef.current = Date.now();
      registerPendingCalendarOp(pendingCalendarOpsRef, 'delete', ev);
      syncMetaRef.current.deletedEventIds[String(ev.id)] = Date.now();
      saveLocalSyncMeta(syncMetaRef.current);

      setEvents(prev => (Array.isArray(prev) ? prev : []).filter(item => String(item.id) !== String(ev.id)));
      showToast('Termin gelöscht', ev.title, '🗑️');
      if (accountId && accountId !== 'local') {
        try {
          const res = await callCloudBackend({
            action: 'deleteEvent',
            eventId: String(ev.id),
            member: ev.member,
            title: ev.title,
            date: ev.date
          });
          if (res?.ok === false) {
            rollbackCalendarAfter403(res.error);
            return;
          }
          const evList = res?.result?.events || res?.calendarData?.events || res?.events;
          if (Array.isArray(evList)) {
            setEvents(mergeCalendarEventsSafe(evList, pendingCalendarOpsRef, syncMetaRef.current));
          }
        } catch (err) {}
      }
    }, '„' + (ev?.title || 'Termin') + '“ kann nur mit einem Eltern-Konto gelöscht werden.');
  };

  const handleAddQuickTask = async (titleOrPayload, legacyMemberId) => {
    const isObj = titleOrPayload && typeof titleOrPayload === 'object';
    const cleanTitle = String(isObj ? titleOrPayload.title : titleOrPayload || '').trim();
    if (!cleanTitle) return;

    const targetMemberId = (isObj ? titleOrPayload.memberId : legacyMemberId) || 'hans';
    const customProjectId = isObj ? String(titleOrPayload.projectId || '').trim() : '';
    const dueDate = isObj && titleOrPayload.dueDate !== undefined ? String(titleOrPayload.dueDate || '') : todayStr;
    const dueTime = isObj && titleOrPayload.dueTime !== undefined ? String(titleOrPayload.dueTime || '') : '18:00';
    const priority = isObj && titleOrPayload.priority ? Number(titleOrPayload.priority) : 3;
    const description = isObj ? String(titleOrPayload.description || '').trim() : '';
    const notifyTime = isObj && titleOrPayload.notifyTime !== undefined ? String(titleOrPayload.notifyTime || '15m') : '15m';
    const sendPush = isObj && titleOrPayload.sendPush !== undefined ? Boolean(titleOrPayload.sendPush) : true;
    const alsoCalendar = isObj ? Boolean(titleOrPayload.alsoCalendar) : false;

    const now = Date.now();
    lastLocalEditRef.current = now;

    const memberObj = safeMembers.find(m => m.id === targetMemberId) || safeMembers[1] || safeMembers[0];
    const defaultProjId = memberObj?.todoistProjectId || todoistConfig?.tasksProjectId || '';
    const projId = customProjectId || defaultProjId;

    let todoistId = null;
    if (todoistConfig?.apiToken && projId) {
      try {
        const created = await createTodoistTaskItem(
          todoistConfig.apiToken,
          projId,
          cleanTitle,
          memberObj,
          dueDate,
          dueTime,
          priority,
          description,
          notifyTime,
          todoistConfig.collaborators,
          sendPush
        );
        if (created?.id) todoistId = String(created.id);
      } catch (err) {
        showToast('Todoist-Hinweis', 'Aufgabe lokal gespeichert (Todoist: ' + formatErrDetail(err) + ')', '⚠️');
      }
    }

    const dueLabel = dueDate
      ? (dueDate === todayStr ? 'Heute' : (dueDate.slice(8, 10) + '.' + dueDate.slice(5, 7) + '.')) + (dueTime ? (' bis ' + dueTime + ' Uhr') : '')
      : 'Ohne Datum';

    const stamp = Date.now();
    const newTask = {
      id: todoistId ? ('td_' + todoistId) : stamp,
      todoistId,
      projectId: projId,
      member: targetMemberId,
      title: cleanTitle,
      description,
      priority,
      due: dueLabel,
      dueDate,
      dueTime,
      notifyTime,
      done: false,
      doneAt: 0,
      createdAtTs: stamp,
      updatedAt: stamp,
      statusUpdatedAt: stamp,
      fromMobile: true
    };

    recordTaskStatusMeta(syncMetaRef.current, newTask, false, stamp);
    lastLocalEditRef.current = stamp;
    const nextTasks = [
      newTask,
      ...latestTasksRef.current.filter(t => !(todoistId && t.todoistId && String(t.todoistId) === todoistId))
    ];
    preservedWallStateRef.current._latestTasks = nextTasks;
    setFamilyTasks(nextTasks);
    await saveStateToCloud({ familyTasks: nextTasks });

    if (alsoCalendar && dueDate) {
      await handleCreateMobileEvent({
        title: '✅ ' + cleanTitle,
        date: dueDate,
        time: dueTime || 'Ganztägig',
        member: targetMemberId,
        notifyTime: notifyTime === 'none' ? '30m' : notifyTime
      });
    }

    showToast(
      sendPush ? 'Aufgabe & Push gesendet!' : 'Aufgabe erstellt!',
      cleanTitle + ' → ' + (memberObj?.name || targetMemberId),
      '✅'
    );
  };

  const handleToggleMobileTask = async (task, explicitNextDone = undefined) => {
    if (!task) return;
    const now = Date.now();
    lastLocalEditRef.current = now;
    const nextDone = explicitNextDone !== undefined ? Boolean(explicitNextDone) : !task.done;

    recordTaskStatusMeta(syncMetaRef.current, task, nextDone, now);

    const nextTasks = latestTasksRef.current.map(t =>
      t.id === task.id
        ? { ...t, done: nextDone, doneAt: nextDone ? now : 0, statusUpdatedAt: now, updatedAt: now, fromMobile: true }
        : t
    );
    preservedWallStateRef.current._latestTasks = nextTasks;
    setFamilyTasks(nextTasks);

    if (task.todoistId && todoistConfig?.apiToken) {
      try {
        await closeOrReopenTodoistTask(todoistConfig.apiToken, task.todoistId, nextDone);
      } catch (err) {
        showToast('Todoist-Hinweis', 'Status konnte nicht an Todoist gesendet werden: ' + formatErrDetail(err), '⚠️');
      } finally {
        lastLocalEditRef.current = Date.now();
      }
    }
    await saveStateToCloud({ familyTasks: nextTasks });
  };

  const markTasksPermanentlyRemoved = async (taskList) => {
    const now = Date.now();

    for (const t of taskList) {
      recordTaskDeleteMeta(syncMetaRef.current, t, now);
      const tdKey = t.todoistId ? String(t.todoistId) : '';
      if (tdKey && todoistConfig?.apiToken) {
        try {
          if (typeof deleteTodoistTask === 'function') {
            await deleteTodoistTask(todoistConfig.apiToken, tdKey);
          } else {
            await closeOrReopenTodoistTask(todoistConfig.apiToken, tdKey, true);
          }
        } catch (e) {}
      }
    }
    lastLocalEditRef.current = Date.now();
  };

  const handleDeleteMobileTask = async (task) => {
    if (!task) return;
    const ownerMem = safeMembers.find(m => m.id === task.member);
    const executeDeleteTask = async () => {
      lastLocalEditRef.current = Date.now();
      await markTasksPermanentlyRemoved([task]);
      const nextTasks = latestTasksRef.current.filter(t => t.id !== task.id);
      preservedWallStateRef.current._latestTasks = nextTasks;
      setFamilyTasks(nextTasks);
      await saveStateToCloud({ familyTasks: nextTasks });
      showToast('Aufgabe gelöscht', task.title, '🗑️');
    };

    if (isAdminMemberProfile(ownerMem)) {
      requireAdminPin(
        executeDeleteTask,
        'Aufgaben der Eltern können nur mit einem Eltern-Konto gelöscht werden.'
      );
      return;
    }
    await executeDeleteTask();
  };

  const handleClearDoneMobileTasks = async (doneList) => {
    if (!Array.isArray(doneList) || doneList.length === 0) return;
    const includesAdminTask = doneList.some(t =>
      isAdminMemberProfile(safeMembers.find(m => m.id === t.member))
    );
    const executeClearDone = async () => {
      lastLocalEditRef.current = Date.now();
      await markTasksPermanentlyRemoved(doneList);
      const doneIds = new Set(doneList.map(t => t.id));
      const nextTasks = safeTasks.filter(t => !doneIds.has(t.id));
      preservedWallStateRef.current._latestTasks = nextTasks;
      setFamilyTasks(nextTasks);
      await saveStateToCloud({ familyTasks: nextTasks });
      showToast('Erledigte Aufgaben geleert!', doneList.length + ' Aufgaben dauerhaft entfernt.', '🗑️');
    };

    if (includesAdminTask) {
      requireAdminPin(
        executeClearDone,
        'Erledigte Eltern-Aufgaben können nur mit einem Eltern-Konto endgültig geleert werden.'
      );
      return;
    }
    await executeClearDone();
  };

  const handleAddQuickShopItem = async (rawText) => {
    const clean = String(rawText || '').trim();
    if (!clean) return;
    const now = Date.now();
    lastLocalEditRef.current = now;
    const norm = getShopNormKey(clean);

    const firstNote = latestNotesRef.current[0] || { id: 1, title: '🛒 Einkaufsliste', items: [] };
    const projId = firstNote.todoistProjectId || todoistConfig?.shoppingProjectId || '';

    if (knownShoppingTextsRef.current) {
      knownShoppingTextsRef.current.add(norm);
    }

    let todoistId = null;
    if (todoistConfig?.apiToken && projId) {
      try {
        const created = await createTodoistTaskItem(
          todoistConfig.apiToken,
          projId,
          clean,
          null,
          '',
          '',
          1,
          '',
          'none',
          todoistConfig.collaborators,
          true
        );
        if (created?.id) todoistId = String(created.id);
      } catch (err) {}
    }

    const stamp = Date.now();
    const newItem = { text: clean, done: false, doneAt: 0, statusUpdatedAt: stamp, addedAtTs: stamp, todoistId, fromMobile: true };
    recordShopStatusMeta(syncMetaRef.current, newItem, false, stamp);
    lastLocalEditRef.current = stamp;

    const nextNotes = latestNotesRef.current.map((n, idx) => idx === 0 ? {
      ...n,
      items: [
        newItem,
        ...(Array.isArray(n.items) ? n.items : []).filter(it => getShopNormKey(it.text) !== norm)
      ]
    } : n);
    setFamilyNotes(nextNotes);
    triggerShoppingPhoneNotification([clean]);
    await saveStateToCloud({ familyNotes: nextNotes });
  };

  const handleAddShoppingItemsBatch = async (itemsArray) => {
    if (!Array.isArray(itemsArray) || itemsArray.length === 0) return;
    const cleanedList = [];
    const seenNorms = new Set();

    itemsArray.forEach(raw => {
      const clean = String(raw || '').trim();
      const norm = getShopNormKey(clean);
      if (clean && !seenNorms.has(norm)) {
        seenNorms.add(norm);
        cleanedList.push({ clean, norm });
      }
    });
    if (cleanedList.length === 0) return;

    const now = Date.now();
    lastLocalEditRef.current = now;

    const firstNote = latestNotesRef.current[0] || { id: 1, title: '🛒 Einkaufsliste', items: [] };
    const projId = firstNote.todoistProjectId || todoistConfig?.shoppingProjectId || '';

    const newEntries = [];
    for (let i = 0; i < cleanedList.length; i++) {
      const { clean, norm } = cleanedList[i];
      if (knownShoppingTextsRef.current) knownShoppingTextsRef.current.add(norm);

      let todoistId = null;
      if (todoistConfig?.apiToken && projId) {
        try {
          const created = await createTodoistTaskItem(
            todoistConfig.apiToken,
            projId,
            clean,
            null,
            '',
            '',
            1,
            '',
            'none',
            todoistConfig.collaborators,
            true
          );
          if (created?.id) todoistId = String(created.id);
        } catch (err) {}
      }

      const itemObj = {
        text: clean,
        done: false,
        doneAt: 0,
        statusUpdatedAt: now + i,
        addedAtTs: now + i,
        todoistId,
        fromMobile: true
      };
      recordShopStatusMeta(syncMetaRef.current, itemObj, false, now + i);
      newEntries.push(itemObj);
    }
    lastLocalEditRef.current = Date.now();

    const nextNotes = latestNotesRef.current.map((n, idx) => idx === 0 ? {
      ...n,
      items: [
        ...newEntries,
        ...(Array.isArray(n.items) ? n.items : []).filter(it => !seenNorms.has(getShopNormKey(it.text)))
      ]
    } : n);

    setFamilyNotes(nextNotes);
    triggerShoppingPhoneNotification(cleanedList.map(x => x.clean));
    await saveStateToCloud({ familyNotes: nextNotes });
  };

  const handleToggleShopItem = async (itemIdx) => {
    const now = Date.now();
    lastLocalEditRef.current = now;
    const firstNote = latestNotesRef.current[0];
    const item = firstNote?.items?.[itemIdx];
    if (!item) return;

    const nextDone = !item.done;
    recordShopStatusMeta(syncMetaRef.current, item, nextDone, now);

    const nextNotes = latestNotesRef.current.map((n, idx) => idx === 0 ? {
      ...n,
      items: (Array.isArray(n.items) ? n.items : []).map((it, i) =>
        i === itemIdx ? { ...it, done: nextDone, doneAt: nextDone ? now : 0, statusUpdatedAt: now, fromMobile: true } : it
      )
    } : n);
    setFamilyNotes(nextNotes);

    if (item.todoistId && todoistConfig?.apiToken) {
      try {
        await closeOrReopenTodoistTask(todoistConfig.apiToken, item.todoistId, nextDone);
      } catch (err) {
        showToast('Todoist-Hinweis', 'Einkaufsstatus an Todoist fehlgeschlagen: ' + formatErrDetail(err), '⚠️');
      } finally {
        lastLocalEditRef.current = Date.now();
      }
    }
    await saveStateToCloud({ familyNotes: nextNotes });
  };

  const markShopItemsPermanentlyRemoved = async (itemsList) => {
    const now = Date.now();

    for (const it of itemsList) {
      recordShopDeleteMeta(syncMetaRef.current, it, now);
      if (it.todoistId && todoistConfig?.apiToken) {
        try {
          if (typeof deleteTodoistTask === 'function') {
            await deleteTodoistTask(todoistConfig.apiToken, it.todoistId);
          } else {
            await closeOrReopenTodoistTask(todoistConfig.apiToken, it.todoistId, true);
          }
        } catch (e) {}
      }
    }
    lastLocalEditRef.current = Date.now();
  };

  const handleMoveBoughtItemToPantry = async (shopItem, mhdDays = 7) => {
    const now = Date.now();
    lastLocalEditRef.current = now;
    await markShopItemsPermanentlyRemoved([shopItem]);

    const cleanName = simplifyProductName(shopItem.text);
    const resolvedCat = detectSmartCategory(cleanName);
    const resolvedLoc = detectSmartLocation(cleanName, resolvedCat);
    const expStr = formatDateStr(addDays(new Date(), resolvedLoc === 'freezer' ? 180 : mhdDays));

    const newItem = {
      id: 'p_' + now + '_' + Math.floor(Math.random() * 1000),
      name: cleanName,
      quantity: '1',
      location: resolvedLoc,
      category: resolvedCat,
      glutenFree: isProductGlutenFree(cleanName, resolvedCat) ? 'yes' : 'auto',
      expiryDate: expStr,
      imageUrl: '',
      addedAt: todayStr,
      addedTimestamp: now,
      updatedAt: now,
      fromMobile: true
    };
    const nextStock = [newItem, ...safeStock];
    const nextNotes = safeNotes.map((n, idx) => idx === 0 ? {
      ...n,
      items: (Array.isArray(n.items) ? n.items : []).filter(it => getShopNormKey(it.text) !== getShopNormKey(shopItem.text))
    } : n);
    setPantryItems(nextStock);
    setFamilyNotes(nextNotes);
    await saveStateToCloud({ pantryItems: nextStock, familyNotes: nextNotes });
    showToast('In Bestand gebucht!', cleanName + ' (MHD: +' + mhdDays + 'T)', getFoodEmoji(cleanName));
  };

  const handleMoveAllBoughtToPantry = async (boughtList, mhdDays = 7) => {
    if (!Array.isArray(boughtList) || boughtList.length === 0) return;
    const now = Date.now();
    lastLocalEditRef.current = now;
    await markShopItemsPermanentlyRemoved(boughtList);

    const expStr = formatDateStr(addDays(new Date(), mhdDays));
    const total = boughtList.length;

    const newItems = boughtList.map((it, idx) => {
      const stamp = now + (total - idx);
      const cleanName = simplifyProductName(it.text);
      const resolvedCat = detectSmartCategory(cleanName);
      const resolvedLoc = detectSmartLocation(cleanName, resolvedCat);
      return {
        id: 'p_' + stamp + '_' + Math.floor(Math.random() * 1000),
        name: cleanName,
        quantity: '1',
        location: resolvedLoc,
        category: resolvedCat,
        glutenFree: isProductGlutenFree(cleanName, resolvedCat) ? 'yes' : 'auto',
        expiryDate: expStr,
        imageUrl: '',
        addedAt: todayStr,
        addedTimestamp: stamp,
        updatedAt: stamp,
        fromMobile: true
      };
    });
    const nextStock = [...newItems, ...safeStock];
    const nextNotes = safeNotes.map((n, idx) => idx === 0 ? {
      ...n,
      items: (Array.isArray(n.items) ? n.items : []).filter(it => !it.done)
    } : n);
    setPantryItems(nextStock);
    setFamilyNotes(nextNotes);
    await saveStateToCloud({ pantryItems: nextStock, familyNotes: nextNotes });
    showToast('Einkauf eingelagert!', newItems.length + ' Artikel in Bestand übernommen.', '📦');
  };

  const handleClearDoneShopItems = async (doneList) => {
    if (!Array.isArray(doneList) || doneList.length === 0) return;
    const now = Date.now();
    lastLocalEditRef.current = now;
    await markShopItemsPermanentlyRemoved(doneList);

    const nextNotes = safeNotes.map((n, idx) => idx === 0 ? {
      ...n,
      items: (Array.isArray(n.items) ? n.items : []).filter(it => !it.done)
    } : n);
    setFamilyNotes(nextNotes);
    await saveStateToCloud({ familyNotes: nextNotes });
    showToast('Erledigte geleert!', doneList.length + ' erledigte Einkäufe entfernt.', '🗑️');
  };

  const createAndSelectTodoistProject = async (projectName) => {
    const token = (todoistConfig?.apiToken || '').trim();
    if (!token || !projectName?.trim()) return null;
    try {
      const createFn = Cfg.createNewTodoistProject || (async (tk, name) => Cfg.todoistFetch(tk, '/projects', { method: 'POST', rawBody: { name } }));
      const created = await createFn(token, projectName.trim());
      if (created?.id) {
        const nextCfg = {
          ...todoistConfig,
          projects: [...(Array.isArray(todoistConfig?.projects) ? todoistConfig.projects : []), created]
        };
        setTodoistConfig(nextCfg);
        await savePocketPatchToCloud({ todoistConfig: nextCfg });
        showToast('Projekt erstellt', 'Todoist-Projekt „' + created.name + '“ wurde angelegt!', '📂');
        return created;
      }
    } catch (err) {
      showToast('Projekt-Fehler', formatErrDetail(err), '❌');
    }
    return null;
  };

  const connectAndDiscoverTodoist = async () => {
    if (!todoistConfig?.apiToken?.trim()) {
      showToast('Token fehlt', 'Bitte zuerst dein Todoist API-Token eintragen.', '⚠️');
      return;
    }
    setIsSyncing(true);
    try {
      const disc = await discoverTodoistWorkspace(todoistConfig.apiToken);
      const nextCfg = {
        ...todoistConfig,
        projects: Array.isArray(disc?.projects) ? disc.projects : [],
        shoppingProjectId: todoistConfig.shoppingProjectId || disc?.shoppingProjectId || '',
        tasksProjectId: todoistConfig.tasksProjectId || disc?.tasksProjectId || '',
        collaborators: Array.isArray(disc?.collaborators) ? disc.collaborators : []
      };
      setTodoistConfig(nextCfg);
      let nextMembers = safeMembers;
      if (nextCfg.collaborators.length > 0) {
        nextMembers = safeMembers.map(m => {
          if (m.id === 'all' || m.todoistUserId) return m;
          const match = nextCfg.collaborators.find(c =>
            c.name?.toLowerCase().includes(m.name.toLowerCase()) ||
            c.email?.toLowerCase().includes(m.id.toLowerCase())
          );
          return match ? { ...m, todoistUserId: String(match.id) } : m;
        });
        setMembers(nextMembers);
      }
      await savePocketPatchToCloud({ todoistConfig: nextCfg, members: nextMembers });
      showToast('Todoist verbunden!', nextCfg.projects.length + ' Projekte geladen.', '🎉');
      await syncAllNow(false);
    } catch (err) {
      showToast('Todoist-Fehler', formatErrDetail(err), '❌');
    } finally {
      setIsSyncing(false);
    }
  };

  const pushToCloudAndDrive = async (customMembersList, showFeedback = true, opts = {}) => {
    const listToSave = Array.isArray(customMembersList) ? customMembersList : safeMembers;
    const calMap = {};
    listToSave.forEach(m => { calMap[m.id] = (m.calendarId || '').trim(); });
    const payload = {
      isConfigured: true,
      familyName,
      members: listToSave,
      calendars: calMap,
      mealPlan: safeMeals,
      familyNotes: safeNotes,
      schoolData,
      familyTasks: safeTasks,
      pantryItems: safeStock,
      pantryTrash: safeTrash,
      skillBoardData: skillBoardData || preservedWallStateRef.current.skillBoardData || null,
      syncMeta: syncMetaRef.current,
      currentTheme,
      customLogoUrl: customLogoUrl || preservedWallStateRef.current.customLogoUrl || '',
      todoistConfig
    };
    try { localStorage.setItem('richter_touchwall_v6', JSON.stringify(payload)); } catch (e) {}

    setIsSyncing(true);
    try {
      const res = await callCloudBackend({
        action: 'saveDriveAndSync',
        payload,
        calendars: calMap,
        allowClearCalendars: Boolean(opts?.allowClearCalendars)
      });
      const evList = res?.result?.events || res?.calendarData?.events || res?.events;
      if (Array.isArray(evList)) {
        setEvents(mergeCalendarEventsSafe(evList, pendingCalendarOpsRef, syncMetaRef.current));
      }
      if (showFeedback) showToast('Gespeichert', 'Alle Konten & Daten wurden gesichert.', '✅');
    } catch (err) {
      if (showFeedback) showToast('Fehler', formatErrDetail(err, 'Speichern fehlgeschlagen.'), '⚠️');
    } finally {
      setIsSyncing(false);
    }
  };

  const runAllPermissionsTest = async () => {
    setIsTestingDiag(true);
    try {
      const res = await callCloudBackend({ action: 'runDiagnostics' });
      if (res?.result) setDiagResult(res.result);
    } catch (e) {
      showToast('Diagnose-Fehler', formatErrDetail(e), '⚠️');
    } finally {
      setIsTestingDiag(false);
    }
  };

  const addExtraCalendarAccount = () => {
    const name = prompt('Name für neuen Kalender / Person:');
    if (!name?.trim()) return;
    const calId = prompt('Google Kalender-ID (leer lassen für Cloud-Kalender):') || '';
    const nextMembers = [
      ...safeMembers,
      {
        id: 'cal_' + Date.now(),
        name: name.trim(),
        role: 'Zusatz',
        badge: name.trim().charAt(0).toUpperCase(),
        color: 'teal_bold',
        avatarType: 'emoji',
        emoji: '📅',
        calendarId: calId.trim(),
        todoistProjectId: '',
        ok: true
      }
    ];
    setMembers(nextMembers);
    savePocketPatchToCloud({ members: nextMembers });
    showToast('Mitglied hinzugefügt', name.trim() + ' wurde gespeichert.', '👤');
  };

  const importBackupJson = (e) => {
    const f = e.target.files?.[0];
    e.target.value = '';
    if (!f) return;
    const r = new FileReader();
    r.onload = async (ev) => {
      try {
        const d = JSON.parse(String(ev.target.result || '{}'));
        const patch = {};
        if (d.familyName) { setFamilyName(d.familyName); patch.familyName = d.familyName; }
        if (Array.isArray(d.members) && d.members.length >= 2) { setMembers(d.members); patch.members = d.members; }
        if (Array.isArray(d.mealPlan)) { setMealPlan(d.mealPlan); patch.mealPlan = d.mealPlan; }
        if (Array.isArray(d.familyNotes)) { setFamilyNotes(d.familyNotes); patch.familyNotes = d.familyNotes; }
        if (d.schoolData && typeof d.schoolData === 'object') { setSchoolData(d.schoolData); patch.schoolData = d.schoolData; }
        if (Array.isArray(d.familyTasks)) { setFamilyTasks(d.familyTasks); patch.familyTasks = d.familyTasks; }
        if (Array.isArray(d.pantryItems)) { setPantryItems(d.pantryItems); patch.pantryItems = d.pantryItems; }
        if (Array.isArray(d.pantryTrash)) { setPantryTrash(d.pantryTrash); patch.pantryTrash = d.pantryTrash; }
        if (d.skillBoardData) {
          setSkillBoardData(d.skillBoardData);
          preservedWallStateRef.current.skillBoardData = d.skillBoardData;
          patch.skillBoardData = d.skillBoardData;
        }
        if (d.currentTheme) { setCurrentTheme(d.currentTheme); patch.currentTheme = d.currentTheme; }
        if (d.customLogoUrl) {
          setCustomLogoUrl(d.customLogoUrl);
          preservedWallStateRef.current.customLogoUrl = d.customLogoUrl;
          patch.customLogoUrl = d.customLogoUrl;
        }
        if (d.todoistConfig) {
          const nextTd = { ...todoistConfig, ...d.todoistConfig };
          setTodoistConfig(nextTd);
          patch.todoistConfig = nextTd;
        }
        await savePocketPatchToCloud(patch);
        showToast('Import erfolgreich', 'Backup wurde wiederhergestellt & gesichert.', '🎉');
      } catch (err) {
        showToast('Import-Fehler', 'Ungültige JSON-Backup-Datei.', '⚠️');
      }
    };
    r.readAsText(f);
  };

  const exportBackupJson = () => {
    const dataStr = 'data:text/json;charset=utf-8,' + encodeURIComponent(JSON.stringify({
      familyName,
      members: safeMembers,
      events: safeEvents,
      mealPlan: safeMeals,
      familyNotes: safeNotes,
      schoolData,
      familyTasks: safeTasks,
      pantryItems: safeStock,
      pantryTrash: safeTrash,
      skillBoardData: skillBoardData || preservedWallStateRef.current.skillBoardData || null,
      currentTheme,
      customLogoUrl: customLogoUrl || preservedWallStateRef.current.customLogoUrl || '',
      todoistConfig
    }, null, 2));
    const a = document.createElement('a');
    a.setAttribute('href', dataStr);
    a.setAttribute('download', 'touchwall_backup_' + todayStr + '.json');
    document.body.appendChild(a);
    a.click();
    a.remove();
  };

  const handlePocketLogin = async (e) => {
    if (e && typeof e.preventDefault === 'function') e.preventDefault();
    setLoginError('');
    const rawFamily = loginFamilyName.trim();
    const cleanUser = formUsername.trim().toLowerCase().replace(/[^a-z0-9_.-]/g, '');
    const cleanPass = formPassword.trim();

    if (!rawFamily) {
      setLoginError('Bitte zuerst euren Familien-Namen / eure Familien-ID eingeben.');
      return;
    }
    if (!cleanUser || !cleanPass) {
      setLoginError('Bitte Benutzername und Passwort / PIN eingeben.');
      return;
    }

    setIsLoggingIn(true);
    try {
      const res = await callCloudBackend({
        action: 'loginMember',
        familyName: rawFamily,
        accountId: rawFamily.toLowerCase().replace(/[^a-z0-9_-]/g, ''),
        username: cleanUser,
        password: cleanPass
      });
      if (!res || res.ok === false) {
        setLoginError(res?.error || 'Login fehlgeschlagen. Familien-Name, Benutzername oder Passwort prüfen.');
        setIsLoggingIn(false);
        return;
      }

      const resolvedAccId = res.accountId || rawFamily.toLowerCase().replace(/[^a-z0-9_-]/g, '');
      const sessionAuthKey = res.authKey || cleanPass;
      setAccountId(resolvedAccId);
      setAuthKey(sessionAuthKey);
      setGuestModeActive(false);

      if (res.memberToken && res.memberId) {
        // Dauer-Login auf dem eigenen Handy (persistLocal = true)
        setStoredMemberToken(res.memberToken, res.memberExpiresAt, res.memberId, res.memberRole, true);
        setActiveMemberId(res.memberId);
      }
      if (res.adminToken) {
        setStoredAdminToken(res.adminToken, res.adminExpiresAt);
      } else {
        clearStoredAdminToken();
      }
      if (res.memberLogins) setMemberLogins(res.memberLogins);

      try {
        applyRemoteBundle(res, false);
      } catch (applyErr) {
        console.warn('applyRemoteBundle Hinweis:', applyErr);
      }
      const title = res?.state?.familyName || ('Familie ' + resolvedAccId);
      setFamilyName(title);
      writeAuthSession(resolvedAccId, sessionAuthKey, title);
      hasSyncedFromCloudRef.current = true;
      lastCloudSyncAtRef.current = Date.now();
      setIsCloudHydrated(true);
      setIsAuthenticated(true);
      const loggedMem = (res?.state?.members || safeMembers).find(m => m.id === res.memberId);
      showToast(
        'Willkommen ' + (loggedMem?.name || cleanUser) + '!',
        'Dauerhaft auf diesem Handy angemeldet (inkl. Skill Board).',
        '🔓'
      );
      setTimeout(() => syncAllNowRef.current?.(false, resolvedAccId, sessionAuthKey), 120);
    } catch (err) {
      console.error('Pocket Login Fehler:', err);
      setLoginError('Verbindungsfehler: ' + formatErrDetail(err));
    } finally {
      setIsLoggingIn(false);
    }
  };

  const handlePocketRegister = async (e) => {
    if (e && typeof e.preventDefault === 'function') e.preventDefault();
    setLoginError('');
    const cleanUser = formUsername.trim().toLowerCase().replace(/[^a-z0-9_-]/g, '');
    const cleanPass = formPassword.trim();
    const cleanEmail = formEmail.trim().toLowerCase();
    const chosenTitle = loginFamilyName.trim() || ('Familie ' + (cleanUser.charAt(0).toUpperCase() + cleanUser.slice(1)));

    if (cleanUser.length < 3) {
      setLoginError('Bitte wähle einen Benutzernamen mit mindestens 3 Zeichen.');
      return;
    }
    if (cleanPass.length < 4) {
      setLoginError('Das Passwort / PIN muss mindestens 4 Zeichen lang sein.');
      return;
    }

    setIsLoggingIn(true);
    try {
      const res = await callCloudBackend({
        action: 'registerAccount',
        accountId: cleanUser,
        authKey: cleanPass,
        email: cleanEmail,
        payload: {
          isConfigured: true,
          familyName: chosenTitle,
          members: DEFAULT_MEMBERS,
          mealPlan: DEFAULT_MEALS,
          familyNotes: DEFAULT_NOTES,
          schoolData: DEFAULT_SCHOOL,
          familyTasks: [],
          pantryItems: [],
          pantryTrash: [],
          skillBoardData: null,
          currentTheme: 'metal',
          customLogoUrl: '',
          todoistConfig: { apiToken: '', shoppingProjectId: '', tasksProjectId: '', projects: [], collaborators: [] }
        }
      });

      if (!res || res.ok === false) {
        setLoginError(res?.error || 'Registrierung fehlgeschlagen.');
        setIsLoggingIn(false);
        return;
      }

      setAccountId(cleanUser);
      setAuthKey(cleanPass);
      setFamilyName(chosenTitle);
      setMembers(DEFAULT_MEMBERS);
      setEvents([]);
      setFamilyTasks([]);
      setPantryItems([]);
      setPantryTrash([]);
      writeAuthSession(cleanUser, cleanPass, chosenTitle);
      hasSyncedFromCloudRef.current = true;
      lastCloudSyncAtRef.current = Date.now();
      setIsCloudHydrated(true);
      setIsAuthenticated(true);
      if (res.recoveryCode) {
        showToast('Konto erstellt! Notfall-Code:', res.recoveryCode, '🔑');
      } else {
        showToast('Konto erstellt!', chosenTitle + ' ist jetzt bereit.', '🎉');
      }
    } catch (err) {
      console.error('Pocket Registrierung Fehler:', err);
      setLoginError('Registrierungsfehler: ' + formatErrDetail(err));
    } finally {
      setIsLoggingIn(false);
    }
  };

  // --- KATEGORIEN-HANDLER (ESSENSPLAN, NOTIZEN, SCHULE, SKILL BOARD & DESIGN) ---

  const updateMealPlanAndSync = (updater) => {
    const next = typeof updater === 'function' ? updater(safeMeals) : updater;
    setMealPlan(next);
    savePocketPatchToCloud({ mealPlan: next });
  };

  const updateNotesAndSync = (updater) => {
    const next = typeof updater === 'function' ? updater(safeNotes) : updater;
    setFamilyNotes(next);
    savePocketPatchToCloud({ familyNotes: next });
  };

  const updateSchoolDataAndSync = (updater) => {
    const next = typeof updater === 'function' ? updater(schoolData) : updater;
    setSchoolData(next);
    savePocketPatchToCloud({ schoolData: next });
  };

  const handleSkillBoardUpdate = (nextBundle) => {
    setSkillBoardData(nextBundle);
    preservedWallStateRef.current = {
      ...preservedWallStateRef.current,
      skillBoardData: nextBundle
    };
    savePocketPatchToCloud({ skillBoardData: nextBundle });
  };

  const handleAddItemToNoteTile = async (noteId, text) => {
    const clean = String(text || '').trim();
    if (!clean) return;

    if (safeNotes[0] && safeNotes[0].id === noteId) {
      await handleAddQuickShopItem(clean);
      return;
    }

    const now = Date.now();
    const targetNote = safeNotes.find(n => n.id === noteId);
    let todoistId = null;
    if (todoistConfig?.apiToken && targetNote?.todoistProjectId) {
      try {
        const created = await createTodoistTaskItem(
          todoistConfig.apiToken,
          targetNote.todoistProjectId,
          clean,
          null,
          '',
          '',
          1,
          '',
          'none',
          todoistConfig.collaborators,
          true
        );
        if (created?.id) todoistId = String(created.id);
      } catch (err) {}
    }

    const nextNotes = safeNotes.map(n =>
      n.id === noteId
        ? {
            ...n,
            items: [
              ...(Array.isArray(n.items) ? n.items : []),
              { text: clean, done: false, todoistId, updatedAt: now, fromMobile: true }
            ]
          }
        : n
    );
    setFamilyNotes(nextNotes);
    await savePocketPatchToCloud({ familyNotes: nextNotes });
  };

  const handleToggleItemInNoteTile = async (noteId, itemIdx) => {
    if (safeNotes[0] && safeNotes[0].id === noteId) {
      await handleToggleShopItem(itemIdx);
      return;
    }

    const targetNote = safeNotes.find(n => n.id === noteId);
    const targetItem = targetNote?.items?.[itemIdx];
    const nextDone = !targetItem?.done;

    const nextNotes = safeNotes.map(n =>
      n.id === noteId
        ? {
            ...n,
            items: (Array.isArray(n.items) ? n.items : []).map((it, idx) =>
              idx === itemIdx ? { ...it, done: nextDone, updatedAt: Date.now(), fromMobile: true } : it
            )
          }
        : n
    );
    setFamilyNotes(nextNotes);
    if (targetItem?.todoistId && todoistConfig?.apiToken) {
      try { await closeOrReopenTodoistTask(todoistConfig.apiToken, targetItem.todoistId, nextDone); } catch (e) {}
    }
    await savePocketPatchToCloud({ familyNotes: nextNotes });
  };

  const handleDeleteItemInNoteTile = async (noteId, itemIdx) => {
    if (safeNotes[0] && safeNotes[0].id === noteId) {
      const targetItem = safeNotes[0]?.items?.[itemIdx];
      if (!targetItem) return;
      lastLocalEditRef.current = Date.now();
      await markShopItemsPermanentlyRemoved([targetItem]);
      const nextNotes = safeNotes.map((n, idx) =>
        idx === 0
          ? { ...n, items: (Array.isArray(n.items) ? n.items : []).filter((_, i) => i !== itemIdx) }
          : n
      );
      setFamilyNotes(nextNotes);
      await saveStateToCloud({ familyNotes: nextNotes });
      return;
    }

    const targetNote = safeNotes.find(n => n.id === noteId);
    const targetItem = targetNote?.items?.[itemIdx];
    if (targetItem?.todoistId && todoistConfig?.apiToken) {
      try {
        if (typeof deleteTodoistTask === 'function') {
          await deleteTodoistTask(todoistConfig.apiToken, targetItem.todoistId);
        } else {
          await closeOrReopenTodoistTask(todoistConfig.apiToken, targetItem.todoistId, true);
        }
      } catch (e) {}
    }

    const nextNotes = safeNotes.map(n =>
      n.id === noteId
        ? { ...n, items: (Array.isArray(n.items) ? n.items : []).filter((_, idx) => idx !== itemIdx) }
        : n
    );
    setFamilyNotes(nextNotes);
    await savePocketPatchToCloud({ familyNotes: nextNotes });
  };

  const handleAddNewTaskFromSchool = async (
    title,
    memberId,
    dueDate = todayStr,
    dueTime = '17:00',
    notifyTime = '15m',
    alsoPushToCalendar = false,
    priority = 3,
    description = ''
  ) => {
    const cleanTitle = String(title || '').trim();
    if (!cleanTitle) return;

    const now = Date.now();
    lastLocalEditRef.current = now;
    const targetId = memberId || 'hans';

    const memberObj = safeMembers.find(m => m.id === targetId) || safeMembers[1] || safeMembers[0];
    const projId = memberObj?.todoistProjectId || todoistConfig?.tasksProjectId || '';

    let todoistId = null;
    if (todoistConfig?.apiToken && projId) {
      try {
        const created = await createTodoistTaskItem(
          todoistConfig.apiToken,
          projId,
          cleanTitle,
          memberObj,
          dueDate || todayStr,
          dueTime || '17:00',
          Number(priority) || 3,
          description || '',
          notifyTime || '15m',
          todoistConfig.collaborators,
          true
        );
        if (created?.id) todoistId = String(created.id);
      } catch (err) {}
    }

    const stamp = Date.now();
    const newTask = {
      id: todoistId ? ('td_' + todoistId) : (stamp + Math.floor(Math.random() * 1000)),
      todoistId,
      projectId: projId,
      title: cleanTitle,
      description: description || '',
      member: targetId,
      dueDate: dueDate || todayStr,
      dueTime: dueTime || '17:00',
      notifyTime: notifyTime || '15m',
      priority: Number(priority) || 3,
      done: false,
      doneAt: 0,
      createdAtTs: stamp,
      updatedAt: stamp,
      statusUpdatedAt: stamp,
      fromMobile: true
    };
    recordTaskStatusMeta(syncMetaRef.current, newTask, false, stamp);
    lastLocalEditRef.current = stamp;

    const baseTasks = Array.isArray(preservedWallStateRef.current._latestTasks)
      ? preservedWallStateRef.current._latestTasks
      : latestTasksRef.current;
    const nextTasks = [
      newTask,
      ...baseTasks.filter(t => !(todoistId && t.todoistId && String(t.todoistId) === todoistId))
    ];
    preservedWallStateRef.current._latestTasks = nextTasks;

    setFamilyTasks(nextTasks);
    await savePocketPatchToCloud({ familyTasks: nextTasks });

    if (alsoPushToCalendar) {
      await handleCreateMobileEvent({
        title: cleanTitle,
        date: dueDate || todayStr,
        time: dueTime || '17:00',
        member: targetId,
        notifyTime: notifyTime || '15m'
      });
    }
  };

  const handleSaveSchoolSlotModal = (e) => {
    e.preventDefault();
    const key = schoolModal.dayIdx + '-' + schoolModal.periodIdx;
    const cur = schoolData?.[activeSchoolChild] || {};
    const nextSlots = { ...(cur.slots || {}) };
    if (!schoolModal.subject.trim()) {
      delete nextSlots[key];
    } else {
      nextSlots[key] = {
        subject: schoolModal.subject.trim(),
        room: schoolModal.room.trim(),
        status: schoolModal.status || 'normal'
      };
    }
    const nextSchool = {
      ...(schoolData || {}),
      [activeSchoolChild]: {
        ...cur,
        slots: nextSlots
      }
    };
    setSchoolData(nextSchool);
    setSchoolModal(prev => ({ ...prev, open: false }));
    savePocketPatchToCloud({ schoolData: nextSchool });
    showToast('Stundenplan gespeichert', 'Änderung wurde übernommen.', '🎓');
  };

  const handleLogoUploadPocket = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      const dataUrl = await compressImageFileToDataUrl(file, 320, 0.82);
      setCustomLogoUrl(dataUrl);
      preservedWallStateRef.current = { ...preservedWallStateRef.current, customLogoUrl: dataUrl };
      await savePocketPatchToCloud({ customLogoUrl: dataUrl });
      showToast('Logo aktualisiert', 'Neues Logo in der Cloud gespeichert.', '🎨');
    } catch (err) {
      showToast('Logo-Fehler', formatErrDetail(err), '⚠️');
    }
  };

  const handleMemberPhotoUploadPocket = async (memberId, e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      const dataUrl = await compressImageFileToDataUrl(file, 256, 0.8);
      const nextMembers = safeMembers.map(m =>
        m.id === memberId ? { ...m, photoUrl: dataUrl, avatarType: 'photo' } : m
      );
      setMembers(nextMembers);
      await savePocketPatchToCloud({ members: nextMembers });
      showToast('Profilfoto gespeichert', 'Avatar wurde aktualisiert.', '📸');
    } catch (err) {
      showToast('Foto-Fehler', formatErrDetail(err), '⚠️');
    }
  };

  const handlePocketAccountDeleted = (deletedId = '') => {
    clearAuthSession();
    clearStoredAdminToken();
    clearStoredMemberToken();
    setGuestModeActive(false);
    setActiveMemberId('');
    setQuickCockpitOpen(false);
    try {
      localStorage.removeItem('richter_touchwall_v6');
      localStorage.removeItem('richter_touchwall_events_cache');
      localStorage.removeItem('richter_tw_sync_meta_v1');
      localStorage.removeItem('richter_tw_pocket_person');
      localStorage.removeItem('richter_tw_pocket_cart_v1');
      localStorage.removeItem('richter_tw_mhd_push_log_v1');
    } catch (e) {}
    setAccountId('');
    setAuthKey('');
    setTodoistConfig({ apiToken: '', shoppingProjectId: '', tasksProjectId: '', projects: [], collaborators: [] });
    setMembers(DEFAULT_MEMBERS);
    setEvents([]);
    setFamilyTasks([]);
    setPantryItems([]);
    setPantryTrash([]);
    setSkillBoardData(null);
    setFamilyNotes(DEFAULT_NOTES);
    setMealPlan(DEFAULT_MEALS);
    setSchoolData(DEFAULT_SCHOOL);
    setFamilyName('Familien-Touchwall');
    setIsAuthenticated(false);
    showToast(
      'Konto dauerhaft gelöscht',
      deletedId ? `„${deletedId}“ und alle Daten wurden vollständig entfernt.` : 'Alle Kontodaten wurden vollständig entfernt.',
      '🗑️'
    );
  };

  const handleRestoreDesignDefaultsPocket = async () => {
    const restoredMembers = safeMembers.map(m => {
      const def = DEFAULT_MEMBERS.find(d => d.id === m.id);
      return def
        ? {
            ...def,
            calendarId: m.calendarId,
            calendarSources: m.calendarSources,
            accessRole: m.accessRole,
            loginUsername: m.loginUsername,
            todoistUserId: m.todoistUserId,
            todoistProjectId: m.todoistProjectId,
            calendarBgVideoUrl: m.calendarBgVideoUrl,
            calendarBgVideoOpacity: m.calendarBgVideoOpacity,
            calendarBgVideoUpdatedAt: m.calendarBgVideoUpdatedAt
          }
        : m;
    });
    setCurrentTheme('metal');
    setMembers(restoredMembers);
    await savePocketPatchToCloud({ currentTheme: 'metal', members: restoredMembers });
    showToast('Standard-Design aktiv', 'Farben & Theme zurückgesetzt (Kalender-Konten blieben erhalten).', '🔄');
  };

//
  //
  // ============================================================================
  // PART 09: AUTH-GUARD, FILTER-LISTEN & KATEGORIEN-WISCH-STEUERUNG
  // ============================================================================
  //
  //

  if (isCheckingAuth || !isAuthenticated) {
    return (
      <AuthScreen
        isCheckingAuth={isCheckingAuth}
        themeStyles={themeStyles}
        authTab={authTab}
        setAuthTab={setAuthTab}
        loginError={loginError}
        setLoginError={setLoginError}
        formUsername={formUsername}
        setFormUsername={setFormUsername}
        formPassword={formPassword}
        setFormPassword={setFormPassword}
        formEmail={formEmail}
        setFormEmail={setFormEmail}
        loginFamilyName={loginFamilyName}
        setLoginFamilyName={setLoginFamilyName}
        isLoggingIn={isLoggingIn}
        handleAccountLoginSubmit={handlePocketLogin}
        handleRegisterSubmit={handlePocketRegister}
        returnTo="/pocket"
        isPocket={true}
      />
    );
  }

  const selPersonLower = String(selectedPerson || 'all').toLowerCase();

  const filteredEvents = safeEvents.filter(ev => {
    if (selPersonLower === 'all') return true;
    const evMem = String(ev?.member || 'all').toLowerCase();
    return evMem === selPersonLower || evMem === 'all';
  });

  const filteredTasks = safeTasks.filter(t => {
    if (selPersonLower === 'all') return true;
    return String(t?.member || '').toLowerCase() === selPersonLower;
  });

  const openTasks = filteredTasks.filter(t => !t.done);
  const doneTasks = filteredTasks.filter(t => t.done);
  const shopItems = Array.isArray(safeNotes[0]?.items) ? safeNotes[0].items : [];
  const openShop = shopItems.map((it, idx) => ({ ...it, origIdx: idx })).filter(it => !it.done);
  const doneShop = shopItems.map((it, idx) => ({ ...it, origIdx: idx })).filter(it => it.done);

  const activePersonObj = safeMembers.find(m => String(m.id || '').toLowerCase() === selPersonLower);

  const POCKET_TABS = [
    { id: 'agenda',     label: 'Kalender',    icon: Calendar,      badge: filteredEvents.filter(e => e.date && e.date <= todayStr && todayStr <= (e.endDate && e.endDate >= e.date ? e.endDate : e.date)).length },
    { id: 'tasks',      label: 'Aufgaben',    icon: CheckSquare,   badge: openTasks.length },
    { id: 'scanner',    label: 'Scanner',     icon: Camera,        badge: safeCart.length },
    { id: 'shopping',   label: 'Einkauf',     icon: ShoppingCart,  badge: openShop.length + safeCart.length },
    {
      id: 'stock',
      label: 'Bestand',
      icon: Package,
      badge: mhdAlertGroups.finalToday.length + mhdAlertGroups.warnTwoDays.length > 0
        ? (mhdAlertGroups.finalToday.length + mhdAlertGroups.warnTwoDays.length)
        : safeStock.length,
      urgent: mhdAlertGroups.finalToday.length > 0
    },
    { id: 'essen',      label: 'Essensplan',  icon: Utensils,      badge: 0 },
    { id: 'rezepte',    label: 'Rezepte',     icon: ChefHat,       badge: 0 },
    { id: 'angebote',   label: 'Angebote',    icon: Tag,           badge: 0 },
    { id: 'listen',     label: 'Notizen',     icon: FileText,      badge: 0 },
    { id: 'schule',     label: 'Schule',      icon: GraduationCap, badge: 0 },
    { id: 'skillboard', label: 'Skill Board', icon: Swords,        badge: 0 },
    { id: 'design',     label: 'Design',      icon: Palette,       badge: 0 },
    { id: 'accounts',   label: 'Konten',      icon: Cloud,         badge: 0 }
  ];

  // Alle Kategorien für das schwebende Karussell (Scanner sitzt permanent im Dock rechts)
  const FLOATING_CATEGORY_TABS = POCKET_TABS.filter(t => t.id !== 'scanner');

  const switchCategorySmooth = (nextTabId, explicitDir = null, triggerBottomFlash = false) => {
    if (!nextTabId || nextTabId === activeTab) {
      setCategoryTrayOpen(false);
      return;
    }

    const oldIdx = POCKET_TABS.findIndex(t => t.id === activeTab);
    const newIdx = POCKET_TABS.findIndex(t => t.id === nextTabId);
    const dir = explicitDir || (newIdx >= oldIdx ? 'next' : 'prev');

    setActiveTab(nextTabId);
    setCategoryTrayOpen(false);

    // Weiche Slide-In-Animation in Wischrichtung
    if (slideAnimTimerRef.current) clearTimeout(slideAnimTimerRef.current);
    setSlideAnimClass('');
    requestAnimationFrame(() => {
      setSlideAnimClass(dir === 'next' ? 'tw-slide-in-right' : 'tw-slide-in-left');
      slideAnimTimerRef.current = setTimeout(() => setSlideAnimClass(''), 300);
    });

    // 2-Sekunden-Aufleuchten + kurzzeitiger Kategoriename im unteren Kategorie-Button
    if (triggerBottomFlash && nextTabId !== 'scanner') {
      const targetObj = POCKET_TABS.find(t => t.id === nextTabId);
      if (targetObj) {
        if (categoryFlashTimerRef.current) clearTimeout(categoryFlashTimerRef.current);
        setCategoryFlashInfo({ label: targetObj.label, icon: targetObj.icon });
        categoryFlashTimerRef.current = setTimeout(() => {
          setCategoryFlashInfo(null);
        }, 2000);
      }
    } else if (nextTabId === 'scanner') {
      if (categoryFlashTimerRef.current) clearTimeout(categoryFlashTimerRef.current);
      setCategoryFlashInfo(null);
    }
  };

  const handleMainTouchStart = (e) => {
    if (
      quickCockpitOpen ||
      switchModal.open ||
      userMenuOpen ||
      editStockModal.open ||
      schoolModal.open ||
      restockPromptItem ||
      categoryTrayOpen ||
      e.touches.length !== 1
    ) {
      swipeRef.current = { x: 0, y: 0, blocked: true, axis: null };
      return;
    }
    const target = e.target;
    const isBlockedArea = Boolean(
      target?.closest?.('[data-no-swipe="true"], input, textarea, select, [class*="overflow-x-auto"]')
    );
    swipeRef.current = {
      x: e.touches[0].clientX,
      y: e.touches[0].clientY,
      blocked: isBlockedArea,
      axis: null
    };
  };

  const handleMainTouchMove = (e) => {
    if (swipeRef.current.blocked || !e.touches?.[0]) return;
    const dx = e.touches[0].clientX - swipeRef.current.x;
    const dy = e.touches[0].clientY - swipeRef.current.y;

    // Achse einmalig sperren, damit vertikales Scrollen völlig sauber bleibt
    if (!swipeRef.current.axis) {
      if (Math.abs(dx) < 10 && Math.abs(dy) < 10) return;
      if (Math.abs(dy) > Math.abs(dx) * 1.1) {
        swipeRef.current.axis = 'y';
        return;
      }
      swipeRef.current.axis = 'x';
      setIsSwipeDragging(true);
    }

    if (swipeRef.current.axis !== 'x') return;

    const currentIdx = POCKET_TABS.findIndex(t => t.id === activeTab);
    const atEdge = (dx > 0 && currentIdx <= 0) || (dx < 0 && currentIdx >= POCKET_TABS.length - 1);
    const damped = atEdge ? dx * 0.14 : dx * 0.42;
    setSwipeDragX(Math.max(-92, Math.min(92, damped)));
  };

  const handleMainTouchEnd = (e) => {
    const wasHorizontal = swipeRef.current.axis === 'x';
    const endX = e.changedTouches?.[0]?.clientX ?? swipeRef.current.x;
    const dx = endX - swipeRef.current.x;

    swipeRef.current.axis = null;
    setIsSwipeDragging(false);
    setSwipeDragX(0);

    if (swipeRef.current.blocked || !wasHorizontal) return;
    if (Math.abs(dx) < 56) return;

    const currentIdx = POCKET_TABS.findIndex(t => t.id === activeTab);
    if (currentIdx === -1) return;

    if (dx < 0 && currentIdx < POCKET_TABS.length - 1) {
      switchCategorySmooth(POCKET_TABS[currentIdx + 1].id, 'next', true);
    } else if (dx > 0 && currentIdx > 0) {
      switchCategorySmooth(POCKET_TABS[currentIdx - 1].id, 'prev', true);
    }
  };

  //
  //
  // ============================================================================
  // PART 10: HAUPT-LAYOUT & ALLE KATEGORIEN (OHNE VORRAT -> PART 11)
  // ============================================================================
  //
  //

  return (
    <div
      style={{
        '--tw-btn-from': themeStyles.btnFrom || '#0ea5e9',
        '--tw-btn-to': themeStyles.btnTo || '#4f46e5',
        '--tw-btn-border': themeStyles.btnBorder || '#38bdf8',
        '--tw-btn-glow': themeStyles.btnGlow || 'rgba(56, 189, 248, 0.5)',
        '--tw-btn-rest-base': themeStyles.dark ? '#1e222d' : '#e2e8f0',
        '--tw-btn-rest-text': themeStyles.dark ? '#e2e8f0' : '#1e293b'
      }}
      className={'h-[100dvh] w-screen overflow-hidden flex flex-col select-none relative ' + themeStyles.outer}
    >
      <style>{pocketStyles}</style>

      {/* KOMPAKTE KOPFLEISTE MIT LIVE-ONLINE-ANZEIGE & BENUTZERWECHSEL OBEN RECHTS */}
      <header
        data-no-swipe="true"
        style={{ paddingTop: 'max(0.375rem, env(safe-area-inset-top))' }}
        className={'px-3 pb-1.5 border-b border-white/10 flex items-center justify-between gap-2 shrink-0 z-30 ' + themeStyles.header}
      >
        <button
          type="button"
          onClick={() => setQuickCockpitOpen(true)}
          className="flex items-center gap-2 min-w-0 text-left cursor-pointer"
        >
          <span className="px-2 py-0.5 rounded-lg bg-sky-500/25 border border-sky-400/40 text-sky-300 text-[10px] font-black shrink-0">
            POCKET
          </span>
          <span className="font-black text-xs sm:text-sm truncate">{familyName}</span>
          {!isOnline && <WifiOff className="w-3.5 h-3.5 text-amber-400 shrink-0" />}
        </button>

        {accountId && accountId !== 'local' && (() => {
          const onlineList = Object.values(onlineMembersMap || {});
          return (
            <div ref={userMenuRef} className="relative shrink-0">
              <button
                type="button"
                onClick={() => setUserMenuOpen(prev => !prev)}
                className={
                  'h-8 pl-1.5 pr-2.5 rounded-xl border flex items-center gap-1.5 text-[11px] font-black cursor-pointer ' +
                  (activeMemberObj
                    ? 'bg-emerald-500/20 border-emerald-400/50 text-emerald-100'
                    : 'bg-amber-500/20 border-amber-400/50 text-amber-100')
                }
              >
                {activeMemberObj ? (
                  <div className="relative shrink-0">
                    {renderAvatar(activeMemberObj, 'w-5 h-5', 'text-[9px]')}
                    <span className="absolute -bottom-0.5 -right-0.5 w-2 h-2 rounded-full bg-emerald-400 border border-slate-900" />
                  </div>
                ) : (
                  <span className="text-xs">👀</span>
                )}
                <span className="max-w-[72px] truncate">
                  {activeMemberObj ? activeMemberObj.name.split(' ')[0] : 'Gast'}
                </span>
                <span className="px-1.5 py-0.5 rounded-md bg-black/35 text-emerald-300 text-[9px] font-black">
                  🟢 {onlineList.length}
                </span>
                <ChevronDown className={'w-3 h-3 opacity-80 transition-transform ' + (userMenuOpen ? 'rotate-180' : '')} />
              </button>

              {userMenuOpen && (
                <div className={'absolute right-0 mt-1.5 w-72 sm:w-80 rounded-3xl border-2 border-sky-400/45 p-3.5 shadow-2xl z-[80] space-y-3 ' + themeStyles.modal}>
                  <div className="flex items-center justify-between gap-2 pb-2 border-b border-white/10">
                    <div className="min-w-0">
                      <div className="text-xs font-black text-sky-300 truncate">
                        {activeMemberObj ? ('Aktiv: ' + activeMemberObj.name) : '👀 Gastmodus (Nur Ansicht)'}
                      </div>
                      <div className="text-[10px] font-semibold opacity-75">
                        {activeMemberObj
                          ? 'Dauer-Login aktiv • Skill Board verbunden'
                          : 'Zum Bearbeiten & XP-Sammeln anmelden'}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => setUserMenuOpen(false)}
                      className="tw-nav-inactive w-7 h-7 rounded-full flex items-center justify-center shrink-0"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  {/* GERADE ONLINE */}
                  <div className="space-y-1.5">
                    <div className="text-[10px] font-black uppercase text-emerald-400 flex items-center gap-1">
                      <Users className="w-3 h-3" />
                      <span>Gerade online ({onlineList.length})</span>
                    </div>
                    {onlineList.length === 0 ? (
                      <div className="text-[11px] opacity-65 font-semibold px-1">
                        Niemand aktiv angemeldet.
                      </div>
                    ) : (
                      <div className="flex flex-wrap gap-1.5">
                        {onlineList.map(onItem => {
                          const memObj = safeMembers.find(x => x.id === onItem.memberId);
                          return (
                            <span
                              key={onItem.memberId}
                              className="px-2 py-1 rounded-xl bg-emerald-500/20 border border-emerald-400/40 text-emerald-200 text-[10px] font-extrabold inline-flex items-center gap-1"
                            >
                              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
                              <span>{memObj?.name?.split(' ')[0] || onItem.name}</span>
                              <span>{onItem.device === 'pocket' ? '📱' : '🖥️'}</span>
                            </span>
                          );
                        })}
                      </div>
                    )}
                  </div>

                  {/* BENUTZER WECHSELN */}
                  <div className="space-y-1 pt-2 border-t border-white/10">
                    <div className="text-[10px] font-black uppercase text-amber-300 mb-1">
                      🔄 Benutzer wechseln (mit Passwort / PIN):
                    </div>
                    {safeMembers.filter(m => m.id !== 'all').map(m => {
                      const isCurrent = activeMemberId === m.id;
                      const isOn = Boolean(onlineMembersMap?.[m.id]);
                      const uName = memberLogins?.[m.id]?.username || m.loginUsername || '';
                      return (
                        <button
                          key={m.id}
                          type="button"
                          onClick={() => {
                            if (isCurrent) {
                              setUserMenuOpen(false);
                              return;
                            }
                            openUserSwitchModal(m.id);
                          }}
                          className={
                            'w-full px-2.5 py-2 rounded-2xl flex items-center justify-between gap-2 text-xs font-extrabold cursor-pointer ' +
                            (isCurrent
                              ? 'bg-emerald-500/25 border border-emerald-400/60 text-white'
                              : 'bg-black/25 border border-white/10')
                          }
                        >
                          <div className="flex items-center gap-2 min-w-0">
                            <div className="relative shrink-0">
                              {renderAvatar(m, 'w-6 h-6', 'text-[10px]')}
                              {isOn && (
                                <span className="absolute -bottom-0.5 -right-0.5 w-2 h-2 rounded-full bg-emerald-400 border border-slate-900" />
                              )}
                            </div>
                            <div className="text-left min-w-0">
                              <div className="truncate flex items-center gap-1">
                                <span>{m.name}</span>
                                <span className="text-[10px] opacity-80">{isAdminMemberProfile(m) ? '👑' : '🧒'}</span>
                              </div>
                              {uName && <div className="text-[9px] opacity-65 truncate">@{uName}</div>}
                            </div>
                          </div>
                          <span className={'text-[10px] font-black px-2 py-0.5 rounded-lg shrink-0 ' + (isCurrent ? 'bg-emerald-500 text-slate-950' : 'bg-white/10 text-sky-300')}>
                            {isCurrent ? 'Aktiv ✓' : 'Wechseln'}
                          </span>
                        </button>
                      );
                    })}
                  </div>

                  <div className="grid grid-cols-2 gap-1.5 pt-2 border-t border-white/10">
                    <button
                      type="button"
                      onClick={enterGuestModePocket}
                      className="py-2 px-2 rounded-xl bg-amber-500/20 border border-amber-400/40 text-amber-200 text-[11px] font-black flex items-center justify-center gap-1"
                    >
                      <Eye className="w-3.5 h-3.5" />
                      <span>Gastmodus</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setUserMenuOpen(false);
                        setQuickCockpitOpen(true);
                      }}
                      className="py-2 px-2 rounded-xl tw-nav-inactive text-[11px] font-black flex items-center justify-center gap-1"
                    >
                      <SlidersHorizontal className="w-3.5 h-3.5 text-sky-300" />
                      <span>Menü</span>
                    </button>
                  </div>
                </div>
              )}
            </div>
          );
        })()}
      </header>

      {isHydratingBanner && accountId && accountId !== 'local' && (
        <div
          data-no-swipe="true"
          className="px-3 py-1.5 bg-sky-500/20 border-b border-sky-400/40 text-sky-200 text-[11px] font-black flex items-center justify-center gap-2 shrink-0 z-20"
        >
          <RefreshCw className="w-3.5 h-3.5 animate-spin shrink-0" />
          <span>Synchronisiere aktuellen Stand aus der Datenbank...</span>
        </div>
      )}

      <main
        onTouchStart={handleMainTouchStart}
        onTouchMove={handleMainTouchMove}
        onTouchEnd={handleMainTouchEnd}
        className={
          'flex-1 min-w-0 overflow-x-hidden ' +
          (activeTab === 'agenda'
            ? 'overflow-hidden flex flex-col p-0 pb-[72px] '
            : 'overflow-y-auto px-2.5 sm:px-4 pt-2.5 sm:pt-4 pb-24 ') +
          themeStyles.viewport
        }
      >
        <div
          style={{
            transform: swipeDragX !== 0 ? `translate3d(${swipeDragX}px, 0, 0)` : undefined,
            opacity: swipeDragX !== 0 ? Math.max(0.72, 1 - Math.abs(swipeDragX) / 260) : 1,
            transition: isSwipeDragging ? 'none' : 'transform 240ms cubic-bezier(0.22, 1, 0.36, 1), opacity 200ms ease'
          }}
          className={
            (activeTab === 'agenda' ? 'flex-1 flex flex-col min-h-0 ' : '') +
            slideAnimClass
          }
        >
          {activeTab === 'agenda' ? (
            <PocketAgenda
              safeMembers={safeMembers}
              filteredEvents={filteredEvents}
              selectedPerson={selectedPerson}
              onSelectPerson={handleSelectPersonFilter}
              todayStr={todayStr}
              themeStyles={themeStyles}
              getMemberStyles={getMemberStyles}
              renderAvatar={renderAvatar}
              onCreateEvent={handleCreateMobileEvent}
              onUpdateEvent={handleUpdateMobileEvent}
              onDuplicateEvent={handleDuplicateMobileEvent}
              onDeleteEvent={handleDeleteMobileEvent}
              adminPinActive={Boolean(accountId && accountId !== 'local' && adminPinActive)}
              canEditProtected={!accountId || accountId === 'local' || canEditProtected}
              isAdminMemberProfile={isAdminMemberProfile}
              requireAdminPin={requireAdminPin}
              onLockAdmin={handleQuickLockAdmin}
            />
          ) : (
            <div className="max-w-6xl w-full mx-auto space-y-3">
              {activeTab === 'tasks' && (
                <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5">
                  <button
                    onClick={() => handleSelectPersonFilter('all')}
                    className={'px-3.5 py-2 rounded-2xl text-xs font-black shrink-0 ' + (selectedPerson === 'all' ? 'tw-active-nav' : 'tw-nav-inactive')}
                  >
                    👨‍👩‍👧‍👦 Alle
                  </button>
                  {safeMembers.filter(m => m.id !== 'all').map(m => {
                    const isSel = selectedPerson === m.id;
                    return (
                      <button
                        key={m.id}
                        onClick={() => handleSelectPersonFilter(m.id)}
                        className={'pr-3.5 pl-2 py-1.5 rounded-2xl flex items-center gap-1.5 text-xs font-black shrink-0 ' + (isSel ? 'tw-active-nav' : 'tw-nav-inactive')}
                      >
                        {renderAvatar(m, 'w-5 h-5', 'text-[10px]')}
                        <span>{m.name.split(' ')[0]}</span>
                      </button>
                    );
                  })}
                </div>
              )}

              {activeTab === 'tasks' && (
                <PocketTasks
                  safeMembers={safeMembers}
                  openTasks={openTasks}
                  doneTasks={doneTasks}
                  selectedPerson={selectedPerson}
                  todoistConfig={todoistConfig}
                  todayStr={todayStr}
                  themeStyles={themeStyles}
                  onAddQuickTask={handleAddQuickTask}
                  onToggleTask={handleToggleMobileTask}
                  onDeleteTask={handleDeleteMobileTask}
                  onClearDoneTasks={handleClearDoneMobileTasks}
                  showToast={showToast}
                />
              )}

              {activeTab === 'scanner' && (
                <PocketScanner
                  cartItems={safeCart}
                  stockItems={safeStock}
                  accountId={accountId}
                  todayStr={todayStr}
                  isSyncing={isSyncing}
                  themeStyles={themeStyles}
                  onAddSingleToCart={handleAddSingleToCart}
                  onAddBatchToCart={handleAddBatchToCart}
                  onRemoveCartItem={handleRemoveCartItem}
                  onTransferSingleCartItemToStock={handleTransferSingleCartItemToStock}
                  onTransferAllCartToStock={handleTransferAllCartToStock}
                  onCheckoutStockItemByScan={handleCheckoutStockItemByScan}
                  onAddShopItem={handleAddQuickShopItem}
                  showToast={showToast}
                />
              )}

              {activeTab === 'shopping' && (
                <PocketShopping
                  openShop={openShop}
                  doneShop={doneShop}
                  cartItems={safeCart}
                  notifPermission={notifPermission}
                  themeStyles={themeStyles}
                  onRequestPushPermission={requestShoppingPushPermission}
                  onAddShopItem={handleAddQuickShopItem}
                  onToggleShopItem={handleToggleShopItem}
                  onRemoveCartItem={handleRemoveCartItem}
                  onTransferSingleCartItemToStock={handleTransferSingleCartItemToStock}
                  onTransferAllCartToStock={handleTransferAllCartToStock}
                  onMoveBoughtItemToPantry={handleMoveBoughtItemToPantry}
                  onMoveAllBoughtToPantry={handleMoveAllBoughtToPantry}
                  onClearDoneShopItems={handleClearDoneShopItems}
                />
              )}

              {activeTab === 'essen' && (
                <MealPlanSection
                  mealPlan={safeMeals}
                  setMealPlan={updateMealPlanAndSync}
                  pantryItems={safeStock}
                  setPantryItems={(updater) => {
                    const next = typeof updater === 'function' ? updater(safeStock) : updater;
                    setPantryItems(next);
                    saveStateToCloud({ pantryItems: next });
                  }}
                  setPantryTrash={(updater) => {
                    const next = typeof updater === 'function' ? updater(safeTrash) : updater;
                    setPantryTrash(next);
                    saveStateToCloud({ pantryTrash: next });
                  }}
                  todayStr={todayStr}
                  addShoppingItemsBatch={handleAddShoppingItemsBatch}
                  themeStyles={themeStyles}
                  showToast={showToast}
                />
              )}

              {activeTab === 'rezepte' && (
                <PantryRecipes
                  safeStock={safeStock}
                  safeMeals={safeMeals}
                  setMealPlan={updateMealPlanAndSync}
                  addShoppingItem={handleAddQuickShopItem}
                  todayStr={todayStr}
                  themeStyles={themeStyles}
                  showToast={showToast}
                />
              )}

              {activeTab === 'angebote' && (
                <PantryOffers
                  safeStock={safeStock}
                  safeTrash={safeTrash}
                  addShoppingItem={handleAddQuickShopItem}
                  initialSearchQuery=""
                  themeStyles={themeStyles}
                  showToast={showToast}
                />
              )}

              {activeTab === 'listen' && (
                <NotesSection
                  members={safeMembers}
                  familyNotes={safeNotes}
                  setFamilyNotes={updateNotesAndSync}
                  addItemToNoteTile={handleAddItemToNoteTile}
                  toggleItemInNoteTile={handleToggleItemInNoteTile}
                  deleteItemInNoteTile={handleDeleteItemInNoteTile}
                  todoistConfig={todoistConfig}
                  createAndSelectTodoistProject={createAndSelectTodoistProject}
                  setQrModalOpen={() => setQuickCockpitOpen(true)}
                  themeStyles={themeStyles}
                />
              )}

              {activeTab === 'schule' && (
                <SchoolSection
                  members={safeMembers}
                  schoolData={schoolData}
                  setSchoolData={updateSchoolDataAndSync}
                  activeSchoolChild={activeSchoolChild}
                  setActiveSchoolChild={setActiveSchoolChild}
                  setSchoolModal={setSchoolModal}
                  addNewTaskWithSettings={handleAddNewTaskFromSchool}
                  todayStr={todayStr}
                  themeStyles={themeStyles}
                  getMemberStyles={getMemberStyles}
                  renderAvatar={renderAvatar}
                  showToast={showToast}
                />
              )}

              {activeTab === 'skillboard' && (
                <QuestSection
                  isActive={true}
                  setActiveSection={(sec) => switchCategorySmooth(sec, null, false)}
                  skillBoardData={skillBoardData || preservedWallStateRef.current.skillBoardData}
                  setSkillBoardData={handleSkillBoardUpdate}
                  members={safeMembers}
                  events={safeEvents}
                  familyTasks={safeTasks}
                  toggleTaskDone={(taskId, isDone) => {
                    const targetTask = latestTasksRef.current.find(t => t.id === taskId);
                    if (targetTask) {
                      handleToggleMobileTask(targetTask, isDone);
                    }
                  }}
                  pantryItems={safeStock}
                  pantryTrash={safeTrash}
                  familyNotes={safeNotes}
                  activeLoggedInMemberId={activeMemberId}
                  onlineMembersMap={onlineMembersMap}
                  onRequestUserSwitch={(mid) => openUserSwitchModal(mid)}
                  onEnterGuestMode={enterGuestModePocket}
                  canEditRanks={!accountId || accountId === 'local' || canEditProtected}
                  canResetStats={!accountId || accountId === 'local' || canEditProtected}
                  currentDevice="pocket"
                  themeStyles={themeStyles}
                  getMemberStyles={getMemberStyles}
                  renderAvatar={renderAvatar}
                  showToast={showToast}
                />
              )}

              {activeTab === 'design' && (
                <SettingsSection
                  activeSection="design"
                  accountId={accountId}
                  authKey={authKey}
                  members={safeMembers}
                  setMembers={(updater) => {
                    const next = typeof updater === 'function' ? updater(safeMembers) : updater;
                    setMembers(next);
                    savePocketPatchToCloud({ members: next });
                  }}
                  currentTheme={currentTheme}
                  setCurrentTheme={(t) => {
                    setCurrentTheme(t);
                    savePocketPatchToCloud({ currentTheme: t });
                  }}
                  customLogoUrl={customLogoUrl || preservedWallStateRef.current.customLogoUrl || ''}
                  setCustomLogoUrl={(url) => {
                    setCustomLogoUrl(url);
                    preservedWallStateRef.current = { ...preservedWallStateRef.current, customLogoUrl: url };
                    savePocketPatchToCloud({ customLogoUrl: url });
                  }}
                  handleLogoUpload={handleLogoUploadPocket}
                  handleMemberPhotoUpload={handleMemberPhotoUploadPocket}
                  restoreScreenshotDefaults={handleRestoreDesignDefaultsPocket}
                  memberLogins={memberLogins}
                  onMemberLoginsUpdated={setMemberLogins}
                  themeStyles={themeStyles}
                  getMemberStyles={getMemberStyles}
                  renderAvatar={renderAvatar}
                  showToast={showToast}
                />
              )}

              {activeTab === 'accounts' && (
                <OtherSections
                  activeSection="google"
                  accountId={accountId}
                  authKey={authKey}
                  onAuthKeyUpdated={(nextKey) => {
                    setAuthKey(nextKey);
                    writeAuthSession(accountId, nextKey, familyName);
                  }}
                  members={safeMembers}
                  setMembers={(updater) => {
                    const next = typeof updater === 'function' ? updater(safeMembers) : updater;
                    setMembers(next);
                    savePocketPatchToCloud({ members: next });
                  }}
                  schoolData={schoolData}
                  setSchoolData={updateSchoolDataAndSync}
                  mealPlan={safeMeals}
                  setMealPlan={updateMealPlanAndSync}
                  pantryItems={safeStock}
                  setPantryItems={setPantryItems}
                  setPantryTrash={setPantryTrash}
                  todayStr={todayStr}
                  familyNotes={safeNotes}
                  setFamilyNotes={updateNotesAndSync}
                  currentTheme={currentTheme}
                  setCurrentTheme={(t) => {
                    setCurrentTheme(t);
                    savePocketPatchToCloud({ currentTheme: t });
                  }}
                  appsScriptUrl={appsScriptUrl}
                  setAppsScriptUrl={setAppsScriptUrl}
                  todoistConfig={todoistConfig}
                  setTodoistConfig={(updater) => {
                    const next = typeof updater === 'function' ? updater(todoistConfig) : updater;
                    setTodoistConfig(next);
                    savePocketPatchToCloud({ todoistConfig: next });
                  }}
                  connectAndDiscoverTodoist={connectAndDiscoverTodoist}
                  createAndSelectTodoistProject={createAndSelectTodoistProject}
                  runAllPermissionsTest={runAllPermissionsTest}
                  isTestingDiag={isTestingDiag}
                  diagResult={diagResult}
                  pullFromCloud={() => syncAllNow(true)}
                  pushToCloudAndDrive={pushToCloudAndDrive}
                  addExtraCalendarAccount={addExtraCalendarAccount}
                  importBackupJson={importBackupJson}
                  exportBackupJson={exportBackupJson}
                  setQrModalOpen={() => setQuickCockpitOpen(true)}
                  memberLogins={memberLogins}
                  onMemberLoginsUpdated={setMemberLogins}
                  onAccountDeleted={handlePocketAccountDeleted}
                  themeStyles={themeStyles}
                  getMemberStyles={getMemberStyles}
                  renderAvatar={renderAvatar}
                  showToast={showToast}
                />
              )}

              {schoolModal.open && (
                <div
                  data-no-swipe="true"
                  onClick={() => setSchoolModal(prev => ({ ...prev, open: false }))}
                  className="fixed inset-0 z-[65] bg-black/80 backdrop-blur-xs flex items-center justify-center p-4"
                >
                  <form
                    onSubmit={handleSaveSchoolSlotModal}
                    onClick={(e) => e.stopPropagation()}
                    className={'w-full max-w-md rounded-3xl border-2 p-5 shadow-2xl space-y-4 ' + themeStyles.modal}
                  >
                    <div className="flex items-center justify-between">
                      <h3 className="text-base font-black">🎓 Unterrichtsfach bearbeiten</h3>
                      <button
                        type="button"
                        onClick={() => setSchoolModal(prev => ({ ...prev, open: false }))}
                        className="tw-nav-inactive w-8 h-8 rounded-full flex items-center justify-center"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    </div>

                    <div className="space-y-3">
                      <div>
                        <label className="block text-[10px] font-black uppercase text-sky-400 mb-1">Fach (leer = löschen)</label>
                        <input
                          type="text"
                          value={schoolModal.subject}
                          onChange={(e) => setSchoolModal(prev => ({ ...prev, subject: e.target.value }))}
                          placeholder="z.B. Mathe, Deutsch, Sport..."
                          className={'w-full px-3.5 py-2.5 rounded-xl border text-sm font-extrabold ' + themeStyles.input}
                        />
                      </div>

                      <div>
                        <label className="block text-[10px] font-black uppercase text-amber-400 mb-1">Raum / Hinweis</label>
                        <input
                          type="text"
                          value={schoolModal.room}
                          onChange={(e) => setSchoolModal(prev => ({ ...prev, room: e.target.value }))}
                          placeholder="z.B. R204, Sporthalle..."
                          className={'w-full px-3.5 py-2.5 rounded-xl border text-sm font-bold ' + themeStyles.input}
                        />
                      </div>

                      <div>
                        <label className="block text-[10px] font-black uppercase text-purple-300 mb-1">Status</label>
                        <select
                          value={schoolModal.status}
                          onChange={(e) => setSchoolModal(prev => ({ ...prev, status: e.target.value }))}
                          className={'w-full px-3 py-2.5 rounded-xl border text-xs font-extrabold ' + themeStyles.input}
                        >
                          <option value="normal" className="bg-slate-800 text-white">Normaler Unterricht</option>
                          <option value="exam" className="bg-slate-800 text-purple-300">📝 Klassenarbeit / Test</option>
                          <option value="change" className="bg-slate-800 text-amber-300">⚠️ Vertretung / Änderung</option>
                          <option value="cancel" className="bg-slate-800 text-rose-300">❌ Entfall</option>
                        </select>
                      </div>
                    </div>

                    <div className="flex justify-end gap-2 pt-2 border-t border-white/10">
                      <button
                        type="button"
                        onClick={() => setSchoolModal(prev => ({ ...prev, open: false }))}
                        className="tw-nav-inactive px-4 py-2.5 rounded-xl text-xs font-bold"
                      >
                        Abbrechen
                      </button>
                      <button
                        type="submit"
                        className="tw-active-nav px-5 py-2.5 rounded-xl text-xs font-black flex items-center gap-1.5"
                      >
                        <Check className="w-4 h-4" />
                        <span>Speichern</span>
                      </button>
                    </div>
                  </form>
                </div>
              )}

              {/*
              //
              // ============================================================================
              // PART 11: VORRATS- & MÜLLEIMER-ANSICHT (HANDY & TABLET GRID)
              // ============================================================================
              //
              */}
              {activeTab === 'stock' && (
                <div className="space-y-3">
                  <div className="grid grid-cols-2 gap-1.5 p-1 rounded-2xl bg-black/35 border border-white/10">
                    <button
                      type="button"
                      onClick={() => setStockSubView('stock')}
                      className={'py-2.5 px-3 rounded-xl text-xs font-black flex items-center justify-center gap-1.5 ' +
                        (stockSubView === 'stock' ? 'tw-active-nav' : 'tw-nav-inactive')}
                    >
                      <Package className="w-4 h-4" />
                      <span>🥫 Vorrat ({safeStock.length})</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => setStockSubView('trash')}
                      className={'py-2.5 px-3 rounded-xl text-xs font-black flex items-center justify-center gap-1.5 ' +
                        (stockSubView === 'trash' ? 'tw-active-nav' : 'tw-nav-inactive')}
                    >
                      <Trash2 className="w-4 h-4" />
                      <span>🗑️ Mülleimer ({safeTrash.length})</span>
                    </button>
                  </div>

                  {stockSubView === 'stock' ? (
                    <>
                      {(mhdAlertGroups.finalToday.length > 0 || mhdAlertGroups.warnTwoDays.length > 0) && (
                        <div className="p-3.5 rounded-3xl border-2 border-rose-500/80 bg-rose-950/35 space-y-2.5 shadow-lg">
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-xs font-black uppercase text-rose-300 flex items-center gap-1.5">
                              <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0" />
                              <span>🔔 MHD-Ablauf-Warnung</span>
                            </span>
                            <button
                              type="button"
                              onClick={() => triggerMhdExpiryPushWarnings(true)}
                              className="px-2.5 py-1.5 rounded-xl bg-rose-500/30 border border-rose-400/50 text-rose-100 text-xs font-black flex items-center gap-1"
                            >
                              <BellRing className="w-3.5 h-3.5" />
                              <span>Push senden</span>
                            </button>
                          </div>

                          {mhdAlertGroups.finalToday.length > 0 && (
                            <div className="p-3 rounded-2xl bg-rose-500/25 border border-rose-400/60 space-y-1.5">
                              <div className="text-xs font-black text-rose-200">
                                🚨 LETZTE WARNUNG – Läuft HEUTE ab (morgen im Mülleimer):
                              </div>
                              <div className="flex flex-wrap gap-2">
                                {mhdAlertGroups.finalToday.map(it => (
                                  <button
                                    key={it.id}
                                    type="button"
                                    onClick={() => openEditStockItemModal(it)}
                                    className="px-2.5 py-1.5 rounded-xl bg-black/50 border border-rose-300/40 text-sm font-black text-white flex items-center gap-2"
                                  >
                                    <ProductThumb
                                      item={it}
                                      sizeClass="w-7 h-7"
                                      emojiClass="text-base"
                                      roundedClass="rounded-lg"
                                    />
                                    <span>{it.name}</span>
                                    <span className="text-rose-300 font-black">({it.quantity})</span>
                                  </button>
                                ))}
                              </div>
                            </div>
                          )}

                          {mhdAlertGroups.warnTwoDays.length > 0 && (
                            <div className="p-3 rounded-2xl bg-amber-500/20 border border-amber-400/50 space-y-1.5">
                              <div className="text-xs font-black text-amber-200">
                                ⚠️ Vorwarnung – Läuft in 1–2 Tagen ab:
                              </div>
                              <div className="flex flex-wrap gap-2">
                                {mhdAlertGroups.warnTwoDays.map(it => (
                                  <button
                                    key={it.id}
                                    type="button"
                                    onClick={() => openEditStockItemModal(it)}
                                    className="px-2.5 py-1.5 rounded-xl bg-black/45 border border-amber-300/40 text-sm font-black text-white flex items-center gap-2"
                                  >
                                    <ProductThumb
                                      item={it}
                                      sizeClass="w-7 h-7"
                                      emojiClass="text-base"
                                      roundedClass="rounded-lg"
                                    />
                                    <span>{it.name}</span>
                                    <span className="text-amber-300 font-black">
                                      ({it.daysLeft === 1 ? 'morgen' : 'in 2 T.'})
                                    </span>
                                  </button>
                                ))}
                              </div>
                            </div>
                          )}
                        </div>
                      )}

                      <div className={'p-3.5 rounded-3xl border space-y-2.5 shadow-md ' + themeStyles.card}>
                        <div className="flex items-center justify-between gap-2">
                          <div>
                            <h2 className="font-black text-lg flex items-center gap-1.5">
                              <span>🥫 Vorrat ({sortedStockForTab.length})</span>
                            </h2>
                            <p className="text-xs opacity-75 font-bold">
                              {stockSortMode === 'newest'
                                ? '🕒 Zuletzt gescannt oben'
                                : stockSortMode === 'expiry'
                                ? '📅 Nach Ablaufdatum (MHD)'
                                : stockSortMode === 'glutenfree'
                                ? '🌾✓ Glutenfrei zuerst'
                                : '🔤 Alphabetisch (A–Z)'}
                            </p>
                          </div>

                          <div className="flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => setStockOnlyGlutenFree(prev => !prev)}
                              className={'px-3 py-2 rounded-xl text-xs font-black flex items-center gap-1 border ' +
                                (stockOnlyGlutenFree
                                  ? 'bg-emerald-500 text-slate-950 border-emerald-300 shadow-md'
                                  : 'bg-emerald-500/15 text-emerald-300 border-emerald-400/40')}
                            >
                              <span>🌾✓ GF ({totalGlutenFreeInStock})</span>
                            </button>

                            <button
                              type="button"
                              onClick={() => setShowStockMenu(prev => !prev)}
                              className={'px-3.5 py-2 rounded-xl text-xs font-black flex items-center gap-1.5 ' +
                                (showStockMenu ? 'tw-active-nav' : 'tw-glow-btn')}
                            >
                              {showStockMenu ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
                              <span>Filter</span>
                            </button>
                          </div>
                        </div>

                        <div className="relative">
                          <Search className="w-4 h-4 text-sky-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                          <input
                            type="text"
                            value={stockSearchQuery}
                            onChange={(e) => setStockSearchQuery(e.target.value)}
                            placeholder="Produkt, Marke oder Kategorie suchen..."
                            className={'w-full h-12 pl-10 pr-9 rounded-2xl border text-sm font-extrabold ' + themeStyles.input}
                          />
                          {stockSearchQuery && (
                            <button
                              type="button"
                              onClick={() => setStockSearchQuery('')}
                              className="absolute right-2.5 top-1/2 -translate-y-1/2 w-7 h-7 rounded-full bg-white/10 flex items-center justify-center text-xs font-black"
                            >
                              ✕
                            </button>
                          )}
                        </div>

                        {showStockMenu && (
                          <div className={'p-3 rounded-2xl border space-y-3 ' + themeStyles.subtle}>
                            <div className="space-y-1.5">
                              <span className="text-[11px] font-black uppercase text-sky-400 block">
                                ↕️ Sortierung wählen:
                              </span>
                              <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
                                {[
                                  { id: 'newest',     label: '🕒 Neueste oben' },
                                  { id: 'expiry',     label: '📅 Nach MHD' },
                                  { id: 'glutenfree', label: '🌾✓ Glutenfrei oben' },
                                  { id: 'az',         label: '🔤 Name (A–Z)' }
                                ].map(sOpt => (
                                  <button
                                    key={sOpt.id}
                                    type="button"
                                    onClick={() => setStockSortMode(sOpt.id)}
                                    className={'py-2.5 px-3 rounded-xl text-xs font-extrabold text-left ' +
                                      (stockSortMode === sOpt.id ? 'tw-active-nav' : 'tw-nav-inactive')}
                                  >
                                    {sOpt.label}
                                  </button>
                                ))}
                              </div>
                            </div>

                            <div className="grid grid-cols-2 gap-2">
                              <div>
                                <label className="text-[11px] font-black uppercase text-emerald-400 block mb-1">
                                  🏠 Lagerort:
                                </label>
                                <select
                                  value={stockLocationFilter}
                                  onChange={(e) => setStockLocationFilter(e.target.value)}
                                  className={'w-full h-11 px-2.5 rounded-xl border text-xs font-extrabold ' + themeStyles.input}
                                >
                                  <option value="all" className="bg-slate-800 text-white">🏠 Alle Orte ({safeStock.length})</option>
                                  {STORAGE_PILLS.map(loc => (
                                    <option key={loc.id} value={loc.id} className="bg-slate-800 text-white">
                                      {loc.label} ({safeStock.filter(x => x.location === loc.id).length})
                                    </option>
                                  ))}
                                </select>
                              </div>

                              <div>
                                <label className="text-[11px] font-black uppercase text-purple-300 block mb-1">
                                  🍱 Kategorie:
                                </label>
                                <select
                                  value={stockCategoryFilter}
                                  onChange={(e) => setStockCategoryFilter(e.target.value)}
                                  className={'w-full h-11 px-2.5 rounded-xl border text-xs font-extrabold ' + themeStyles.input}
                                >
                                  <option value="all" className="bg-slate-800 text-white">🍱 Alle Kategorien</option>
                                  {FOOD_CATEGORIES.map(cat => (
                                    <option key={cat.id} value={cat.id} className="bg-slate-800 text-white">
                                      {cat.icon} {cat.title.split(',')[0]}
                                    </option>
                                  ))}
                                </select>
                              </div>
                            </div>

                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                              <button
                                type="button"
                                onClick={handleSimplifyAllStockNames}
                                className="tw-glow-btn w-full py-2.5 px-3 rounded-xl text-xs font-black flex items-center justify-center gap-1.5"
                              >
                                <Wand2 className="w-4 h-4 text-sky-300" />
                                <span>✨ Alle Namen kürzen</span>
                              </button>

                              <button
                                type="button"
                                onClick={handleNormalizeAllStockQuantities}
                                className="tw-glow-btn w-full py-2.5 px-3 rounded-xl text-xs font-black flex items-center justify-center gap-1.5"
                              >
                                <span>🔢 Mengen auf Stückzahl</span>
                              </button>

                              <button
                                type="button"
                                onClick={() => triggerMhdExpiryPushWarnings(true)}
                                className="tw-glow-btn w-full py-2.5 px-3 rounded-xl text-xs font-black flex items-center justify-center gap-1.5"
                              >
                                <BellRing className="w-4 h-4 text-amber-300" />
                                <span>🔔 MHD-Push jetzt prüfen</span>
                              </button>
                            </div>
                          </div>
                        )}

                        <div className="flex items-center gap-1.5 overflow-x-auto pt-0.5">
                          <button
                            type="button"
                            onClick={() => setStockLocationFilter('all')}
                            className={'px-3.5 py-2 rounded-xl text-xs font-extrabold shrink-0 ' +
                              (stockLocationFilter === 'all' ? 'tw-active-nav' : 'tw-nav-inactive')}
                          >
                            🏠 Alle ({safeStock.length})
                          </button>
                          {STORAGE_PILLS.map(loc => {
                            const count = safeStock.filter(x => x.location === loc.id).length;
                            return (
                              <button
                                key={loc.id}
                                type="button"
                                onClick={() => setStockLocationFilter(loc.id)}
                                className={'px-3.5 py-2 rounded-xl text-xs font-extrabold shrink-0 ' +
                                  (stockLocationFilter === loc.id ? 'tw-active-nav' : 'tw-nav-inactive')}
                              >
                                {loc.label} ({count})
                              </button>
                            );
                          })}
                        </div>
                      </div>

                      {sortedStockForTab.length === 0 ? (
                        <div className={'p-8 rounded-3xl border text-center space-y-2 ' + themeStyles.card}>
                          <div className="text-3xl">🥫</div>
                          <div className="text-sm font-extrabold opacity-70">
                            Keine Produkte für diese Suche oder Filterung gefunden.
                          </div>
                        </div>
                      ) : (
                        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3">
                          {sortedStockForTab.map((item, idx) => {
                            const catObj = FOOD_CATEGORIES.find(c => c.id === item.resolvedCategory) || FOOD_CATEGORIES[1];
                            const locObj = STORAGE_PILLS.find(l => l.id === item.location) || STORAGE_PILLS[0];
                            const decPreview = decrementItemPieceCount(item.quantity);
                            const daysLeft = getDaysUntilMhd(item.expiryDate, todayStr);
                            const isFinalDayZero = daysLeft <= 0;
                            const isWarnTwoDays = daysLeft === 1 || daysLeft === 2;
                            const isWarnWeek = daysLeft > 2 && daysLeft <= 7;
                            const isNewestTop = stockSortMode === 'newest' && idx === 0 && !stockSearchQuery;
                            const isGf = Boolean(item.resolvedGlutenFree);

                            const daysLabel = daysLeft <= 0
                              ? '🚨 HEUTE!'
                              : daysLeft === 1
                              ? '⚠️ Morgen'
                              : daysLeft === 2
                              ? '⚠️ 2 Tage'
                              : (daysLeft + ' Tage');

                            return (
                              <div
                                key={item.id}
                                onClick={() => openEditStockItemModal(item)}
                                className={'p-4 rounded-3xl border flex flex-col justify-between gap-3.5 cursor-pointer shadow-md transition-all ' +
                                  themeStyles.card + ' ' +
                                  (isFinalDayZero
                                    ? 'border-rose-500 border-2 bg-rose-950/35'
                                    : isWarnTwoDays
                                    ? 'border-rose-400/80 bg-rose-950/20'
                                    : isWarnWeek
                                    ? 'border-amber-400/80 bg-amber-950/20'
                                    : isNewestTop
                                    ? 'border-sky-400/80 bg-sky-500/10'
                                    : '')}
                              >
                                <div className="flex items-start justify-between gap-3">
                                  <div className="flex items-start gap-3.5 min-w-0 flex-1">
                                    <ProductThumb
                                      item={item}
                                      sizeClass="w-14 h-14"
                                      emojiClass="text-3xl"
                                      roundedClass="rounded-2xl"
                                    />

                                    <div className="min-w-0 flex-1">
                                      <div className="flex items-center gap-1.5 flex-wrap mb-1">
                                        {isNewestTop && (
                                          <span className="px-2 py-0.5 rounded-md bg-sky-500 text-white text-[10px] font-black shrink-0">
                                            NEU
                                          </span>
                                        )}
                                        <button
                                          type="button"
                                          onClick={(e) => toggleStockItemGlutenFreeDirectly(e, item)}
                                          className={'px-2 py-0.5 rounded-md text-[10px] font-black shrink-0 ' +
                                            (isGf
                                              ? 'bg-emerald-500/25 border border-emerald-400/50 text-emerald-300'
                                              : 'bg-white/5 border border-white/10 text-slate-400')}
                                        >
                                          {isGf ? '🌾✓ GF' : '🌾?'}
                                        </button>
                                        <span className="text-xs font-extrabold opacity-80 truncate">
                                          {catObj.icon} {catObj.title.split(',')[0]}
                                        </span>
                                      </div>

                                      <h3 className="font-black text-base sm:text-lg leading-snug break-words">
                                        {item.name}
                                      </h3>
                                    </div>
                                  </div>

                                  <div
                                    className={'px-3 py-2 rounded-2xl border text-right shrink-0 ' +
                                      (isFinalDayZero
                                        ? 'bg-rose-500/35 border-rose-300 text-rose-100'
                                        : isWarnTwoDays
                                        ? 'bg-rose-500/25 border-rose-400 text-rose-100'
                                        : isWarnWeek
                                        ? 'bg-amber-500/30 border-amber-400 text-amber-100'
                                        : 'bg-black/35 border-white/15')}
                                  >
                                    <div className="text-sm font-black">
                                      {item.expiryDate.slice(8, 10)}.{item.expiryDate.slice(5, 7)}.{item.expiryDate.slice(2, 4)}
                                    </div>
                                    <div className={'text-xs font-black mt-0.5 ' + (isFinalDayZero || isWarnTwoDays ? 'text-rose-300' : isWarnWeek ? 'text-amber-300' : 'text-emerald-400')}>
                                      {daysLabel}
                                    </div>
                                  </div>
                                </div>

                                <div className="flex items-center justify-between gap-2 pt-2.5 border-t border-white/10">
                                  <div className="flex items-center gap-2 flex-wrap">
                                    <span className="px-3 py-1.5 rounded-xl bg-black/45 border border-amber-400/40 text-sm font-black text-amber-300">
                                      📦 {item.quantity}
                                    </span>
                                    <span className="px-3 py-1.5 rounded-xl bg-black/35 border border-white/10 text-xs sm:text-sm font-extrabold">
                                      {locObj.label}
                                    </span>
                                  </div>

                                  <div className="flex items-center gap-1.5 shrink-0" onClick={(e) => e.stopPropagation()}>
                                    <button
                                      type="button"
                                      onClick={() => openEditStockItemModal(item)}
                                      title="Bearbeiten"
                                      className="tw-nav-inactive p-2.5 rounded-xl text-sky-300"
                                    >
                                      <Pencil className="w-4 h-4" />
                                    </button>

                                    <button
                                      type="button"
                                      onClick={() => handleAddQuickShopItem(item.name)}
                                      title="Auf die Einkaufsliste setzen"
                                      className="p-2.5 rounded-xl bg-amber-500/20 border border-amber-400/40 text-amber-300"
                                    >
                                      <ShoppingCart className="w-4 h-4" />
                                    </button>

                                    <button
                                      type="button"
                                      onClick={() => handleMoveStockItemToTrashFromPocket(item, 'wasted', true)}
                                      title="Direkt in den Mülleimer verschieben"
                                      className="tw-nav-inactive p-2.5 rounded-xl text-rose-400"
                                    >
                                      <Trash2 className="w-4 h-4" />
                                    </button>

                                    <button
                                      type="button"
                                      onClick={() => handleConsumeFromPocket(item)}
                                      className="tw-glow-btn px-3.5 py-2.5 rounded-xl text-xs sm:text-sm font-black flex items-center gap-1"
                                    >
                                      <CheckCircle2 className="w-4 h-4 text-emerald-300" />
                                      <span>{decPreview.remaining > 0 ? '-1' : 'Weg'}</span>
                                    </button>
                                  </div>
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </>
                  ) : (
                    <div className="space-y-3">
                      <div className={'p-4 rounded-3xl border space-y-2.5 shadow-md ' + themeStyles.card}>
                        <div className="flex items-center justify-between gap-2">
                          <div>
                            <h2 className="font-black text-lg flex items-center gap-1.5">
                              <span>🗑️ Mülleimer ({safeTrash.length})</span>
                            </h2>
                            <p className="text-xs font-bold text-emerald-300">
                              🌱 Quote: {trashStats.score}% ({trashStats.consumed} verzehrt / {trashStats.wasted} weggeworfen)
                            </p>
                          </div>

                          {safeTrash.length > 0 && (
                            <button
                              type="button"
                              onClick={handleClearAllPocketTrash}
                              className="px-3.5 py-2.5 rounded-2xl bg-rose-600 text-white text-xs font-black flex items-center gap-1.5 shadow-md"
                            >
                              <Trash2 className="w-4 h-4" />
                              <span>Alle leeren</span>
                            </button>
                          )}
                        </div>
                      </div>

                      {safeTrash.length === 0 ? (
                        <div className={'p-8 rounded-3xl border text-center space-y-2 ' + themeStyles.card}>
                          <div className="text-3xl">🌱</div>
                          <div className="text-sm font-extrabold opacity-75">
                            Der Mülleimer ist leer!
                          </div>
                        </div>
                      ) : (
                        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-2.5">
                          {safeTrash.map(tItem => {
                            const isWasted = tItem.reason === 'expired' || tItem.reason === 'wasted';
                            return (
                              <div
                                key={tItem.id}
                                className={'p-4 rounded-3xl border flex flex-col justify-between gap-3 shadow-sm ' +
                                  themeStyles.card + ' ' +
                                  (isWasted ? 'border-rose-500/60' : 'border-emerald-500/40')}
                              >
                                <div className="flex items-start justify-between gap-3">
                                  <div className="flex items-start gap-3 min-w-0 flex-1">
                                    <ProductThumb
                                      item={tItem}
                                      sizeClass="w-14 h-14"
                                      emojiClass="text-3xl"
                                      roundedClass="rounded-2xl"
                                    />
                                    <div className="min-w-0 flex-1">
                                      <span
                                        className={'inline-block px-2 py-0.5 rounded-md text-[10px] font-black mb-1 ' +
                                          (isWasted ? 'bg-rose-500/25 text-rose-300' : 'bg-emerald-500/25 text-emerald-300')}
                                      >
                                        {tItem.reasonLabel || '🍽️ Verbraucht'}
                                      </span>
                                      <h3 className="font-black text-base sm:text-lg leading-snug break-words">
                                        {tItem.name}
                                      </h3>
                                      <div className="text-xs opacity-75 font-bold mt-0.5">
                                        {tItem.quantity} • MHD war: {tItem.expiryDate}
                                      </div>
                                    </div>
                                  </div>

                                  <button
                                    type="button"
                                    onClick={() => handleDeleteSinglePocketTrash(tItem)}
                                    className="tw-nav-inactive w-8 h-8 rounded-xl text-rose-400 font-black flex items-center justify-center shrink-0"
                                  >
                                    ✕
                                  </button>
                                </div>

                                <div className="flex items-center gap-2 pt-2 border-t border-white/10">
                                  <button
                                    type="button"
                                    onClick={() => handleAddQuickShopItem(tItem.name)}
                                    className="flex-1 py-2.5 px-3 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs sm:text-sm font-black flex items-center justify-center gap-1.5 shadow-md"
                                  >
                                    <ShoppingCart className="w-4 h-4 stroke-[2.5]" />
                                    <span>Zur Einkaufsliste</span>
                                  </button>

                                  <button
                                    type="button"
                                    onClick={() => handleRestoreFromPocketTrash(tItem)}
                                    title="Zurück in den Vorrats-Bestand legen"
                                    className="tw-nav-inactive px-3.5 py-2.5 rounded-xl text-xs font-black flex items-center gap-1.5"
                                  >
                                    <RotateCcw className="w-4 h-4 text-sky-300" />
                                    <span>Zurück</span>
                                  </button>
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              )}
            </div>
          )}
        </div>
      </main>

      {/*
      //
      // ============================================================================
      // PART 12: MODALS (RESTOCK, QUICK-COCKPIT, EDIT, ONBOARDING), DOCK & TOAST
      // ============================================================================
      //
      */}
      {restockPromptItem && typeof document !== 'undefined' && createPortal(
        <div
          data-no-swipe="true"
          onClick={() => setRestockPromptItem(null)}
          className="fixed inset-0 w-screen h-screen z-[9999] bg-black/80 backdrop-blur-xs flex items-center justify-center p-4 select-none"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className={'w-full max-w-md rounded-3xl border-2 border-amber-400 p-6 shadow-2xl space-y-5 text-center my-auto ' + themeStyles.modal}
          >
            <div className="flex justify-center">
              <ProductThumb
                item={restockPromptItem}
                sizeClass="w-20 h-20"
                emojiClass="text-4xl"
                roundedClass="rounded-3xl"
              />
            </div>

            <div className="space-y-1.5">
              <div className="text-xs font-black uppercase tracking-wider text-emerald-400">
                🗑️ Im Mülleimer abgelegt
              </div>
              <h3 className="text-xl font-black leading-snug">
                {restockPromptItem.name}
              </h3>
              <p className="text-sm font-bold opacity-85 pt-1">
                Soll dieses Produkt wieder auf die Einkaufsliste aufgenommen werden?
              </p>
            </div>

            <div className="grid grid-cols-2 gap-3 pt-2">
              <button
                type="button"
                onClick={() => {
                  const name = restockPromptItem.name;
                  setRestockPromptItem(null);
                  showToast('Ausgebucht 🗑️', '„' + name + '“ liegt jetzt im Mülleimer.', '🗑️');
                }}
                className="tw-nav-inactive py-3.5 px-4 rounded-2xl text-sm font-black"
              >
                Nein
              </button>

              <button
                type="button"
                onClick={() => {
                  const name = restockPromptItem.name;
                  handleAddQuickShopItem(name);
                  setRestockPromptItem(null);
                }}
                className="py-3.5 px-4 rounded-2xl bg-amber-500 hover:bg-amber-400 text-slate-950 text-sm font-black flex items-center justify-center gap-2 shadow-lg"
              >
                <ShoppingCart className="w-4 h-4 stroke-[2.5]" />
                <span>Ja, Einkaufsliste</span>
              </button>
            </div>
          </div>
        </div>,
        document.body
      )}

      {quickCockpitOpen && (
        <div
          data-no-swipe="true"
          onClick={() => setQuickCockpitOpen(false)}
          className="fixed inset-0 z-50 bg-black/75 backdrop-blur-xs flex items-end md:items-center justify-center p-3"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className={'w-full max-w-md rounded-3xl border-2 p-4 shadow-2xl space-y-4 mb-20 md:mb-0 max-h-[82dvh] overflow-y-auto ' + themeStyles.modal}
          >
            <div className="flex items-center justify-between gap-2 border-b border-white/10 pb-3">
              <div className="flex items-center gap-2.5 min-w-0">
                <span className="px-2.5 py-1 rounded-xl bg-sky-500 text-white text-xs font-black">HR POCKET</span>
                <div className="min-w-0">
                  <div className="font-black text-sm truncate">{familyName}</div>
                  <div className="text-[11px] font-bold text-emerald-400 flex items-center gap-1">
                    {!isOnline ? (
                      <><WifiOff className="w-3 h-3 text-amber-400" /> Offline-Puffer</>
                    ) : (
                      <><Cloud className="w-3 h-3" /> Cloud: {accountId || 'lokal'}</>
                    )}
                  </div>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setQuickCockpitOpen(false)}
                className="tw-nav-inactive w-9 h-9 rounded-full flex items-center justify-center"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-2">
              <span className="text-[11px] font-black uppercase text-sky-400 block">
                👤 Personen-Filter (für Kalender & Aufgaben):
              </span>
              <div className="grid grid-cols-3 gap-2">
                <button
                  type="button"
                  onClick={() => { handleSelectPersonFilter('all'); setQuickCockpitOpen(false); }}
                  className={'py-2.5 px-3 rounded-2xl text-xs font-black flex items-center justify-center gap-1.5 ' +
                    (selectedPerson === 'all' ? 'tw-active-nav' : 'tw-nav-inactive')}
                >
                  <span>👨‍👩‍👧‍👦 Alle</span>
                </button>
                {safeMembers.filter(m => m.id !== 'all').map(m => {
                  const isSel = selectedPerson === m.id;
                  return (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => { handleSelectPersonFilter(m.id); setQuickCockpitOpen(false); }}
                      className={'py-2 px-2.5 rounded-2xl flex items-center gap-2 text-xs font-black ' +
                        (isSel ? 'tw-active-nav' : 'tw-nav-inactive')}
                    >
                      {renderAvatar(m, 'w-6 h-6', 'text-[10px]')}
                      <span className="truncate">{m.name.split(' ')[0]}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {accountId && accountId !== 'local' && (
              <div className="pt-1 border-t border-white/10 space-y-2">
                <div className="flex items-center justify-between text-[11px] font-black">
                  <span className="text-emerald-300">
                    {activeMemberObj
                      ? ('👤 Angemeldet: ' + activeMemberObj.name + (isAdminMemberProfile(activeMemberObj) ? ' 👑' : ' 🧒'))
                      : '👀 Gastmodus aktiv (Nur Ansicht)'}
                  </span>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => openUserSwitchModal(activeMemberId || '')}
                    className="py-2.5 px-3 rounded-2xl bg-sky-500/20 border border-sky-400/50 text-sky-200 text-xs font-black flex items-center justify-center gap-1.5"
                  >
                    <Users className="w-4 h-4" />
                    <span>Benutzer wechseln</span>
                  </button>

                  {activeMemberObj ? (
                    <button
                      type="button"
                      onClick={() => {
                        enterGuestModePocket();
                        setQuickCockpitOpen(false);
                      }}
                      className="py-2.5 px-3 rounded-2xl bg-amber-500/20 border border-amber-400/50 text-amber-200 text-xs font-black flex items-center justify-center gap-1.5"
                    >
                      <Eye className="w-4 h-4" />
                      <span>Gastmodus</span>
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => openUserSwitchModal('', { requireAdminOnly: true, subtitle: 'Bitte mit einem Eltern-Konto anmelden.' })}
                      className="py-2.5 px-3 rounded-2xl bg-emerald-500/20 border border-emerald-400/50 text-emerald-200 text-xs font-black flex items-center justify-center gap-1.5"
                    >
                      <Unlock className="w-4 h-4" />
                      <span>Eltern anmelden</span>
                    </button>
                  )}
                </div>
              </div>
            )}

            <div className="grid grid-cols-2 gap-2 pt-1">
              <button
                type="button"
                onClick={() => { syncAllNow(true); setQuickCockpitOpen(false); }}
                className="tw-glow-btn py-3 px-3 rounded-2xl text-xs font-black flex items-center justify-center gap-2"
              >
                <RefreshCw className={'w-4 h-4 text-sky-300 ' + (isSyncing ? 'animate-spin' : '')} />
                <span>Jetzt synchronisieren</span>
              </button>

              <button
                type="button"
                onClick={() => { requestShoppingPushPermission(); setQuickCockpitOpen(false); }}
                className={'py-3 px-3 rounded-2xl text-xs font-black flex items-center justify-center gap-2 ' +
                  (notifPermission === 'granted'
                    ? 'bg-emerald-500/25 text-emerald-300 border border-emerald-400/40'
                    : 'tw-glow-btn')}
              >
                <BellRing className="w-4 h-4" />
                <span>{notifPermission === 'granted' ? 'Push aktiv ✓' : 'Push aktivieren'}</span>
              </button>

              <a
                href="/"
                className="tw-nav-inactive py-3 px-3 rounded-2xl text-xs font-black flex items-center justify-center gap-2 no-underline text-white"
              >
                <span>🖥️ Große Touchwall</span>
              </a>

              <button
                type="button"
                onClick={() => {
                  try {
                    localStorage.removeItem('richter_tw_auth_active');
                    localStorage.removeItem('richter_tw_account_id');
                    localStorage.removeItem('richter_tw_auth_key');
                    document.cookie = 'tw_auth_session=; path=/; max-age=0; SameSite=Lax';
                    document.cookie = 'tw_account_id=; path=/; max-age=0; SameSite=Lax';
                  } catch (e) {}
                  clearStoredAdminToken();
                  clearStoredMemberToken();
                  setGuestModeActive(false);
                  setActiveMemberId('');
                  setAccountId('');
                  setAuthKey('');
                  setIsAuthenticated(false);
                  setQuickCockpitOpen(false);
                }}
                className="tw-nav-inactive py-3 px-3 rounded-2xl text-xs font-black text-rose-400 flex items-center justify-center gap-2"
              >
                <LogOut className="w-4 h-4" />
                <span>Abmelden</span>
              </button>

              <button
                type="button"
                onClick={async () => {
                  try {
                    localStorage.removeItem('richter_touchwall_events_cache');
                    localStorage.setItem('richter_tw_pocket_person', 'all');
                  } catch (e) {}
                  pendingCalendarOpsRef.current = {};
                  if (syncMetaRef.current) {
                    syncMetaRef.current.deletedEventIds = {};
                    saveLocalSyncMeta(syncMetaRef.current);
                  }
                  lastLocalEditRef.current = 0;
                  setSelectedPerson('all');
                  setQuickCockpitOpen(false);
                  showToast('Kalender-Cache geleert', 'Lade alle Termine frisch aus der Cloud...', '🔄');
                  await syncAllNow(true);
                }}
                className="col-span-2 tw-nav-inactive py-2.5 px-3 rounded-2xl text-xs font-black text-amber-300 border border-amber-400/35 flex items-center justify-center gap-2"
              >
                <RotateCcw className="w-4 h-4" />
                <span>Kalender-Cache leeren &amp; frisch laden</span>
              </button>
            </div>

            {installPromptEvent && (
              <button
                type="button"
                onClick={handleInstallAndroidApp}
                className="tw-active-nav w-full py-3 rounded-2xl text-xs font-black flex items-center justify-center gap-2"
              >
                <Download className="w-4 h-4" />
                <span>📲 Als Android-App installieren</span>
              </button>
            )}

            {!installPromptEvent && isIosDevice && !isStandalonePwa && (
              <div className="p-3 rounded-2xl bg-sky-500/15 border border-sky-400/45 text-left space-y-1">
                <div className="text-xs font-black text-sky-300">
                  🍎 Als iPhone / iPad App installieren
                </div>
                <div className="text-[11px] font-bold opacity-85 leading-snug">
                  In Safari unten auf <strong>Teilen (⬆️)</strong> tippen → <strong>„Zum Home-Bildschirm“</strong> wählen. Danach laufen Vollbild &amp; Push-Meldungen wie bei einer echten App.
                </div>
              </div>
            )}

            <div className="pt-2 border-t border-white/10 flex flex-wrap items-center justify-center gap-x-3 gap-y-1 text-[10px] font-bold text-slate-400">
              <a href="/datenschutz" className="hover:text-sky-300">Datenschutz</a>
              <span className="opacity-30">•</span>
              <a href="/nutzungsbedingungen" className="hover:text-sky-300">Nutzungsbedingungen</a>
              <span className="opacity-30">•</span>
              <button
                type="button"
                onClick={() => { setQuickCockpitOpen(false); openCookieSettingsModal(); }}
                className="hover:text-sky-300 cursor-pointer"
              >
                🍪 Cookie-Einstellungen
              </button>
            </div>
          </div>
        </div>
      )}

      {editStockModal.open && (
        <div
          data-no-swipe="true"
          className="fixed inset-0 z-50 bg-black/80 backdrop-blur-xs flex items-center justify-center p-3 overflow-y-auto"
        >
          <form
            onSubmit={handleSaveEditStockModal}
            className={'w-full max-w-md rounded-3xl border-2 p-4 sm:p-5 shadow-2xl space-y-3.5 my-auto ' + themeStyles.modal}
          >
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-3">
                <ProductThumb
                  item={editStockModal}
                  sizeClass="w-12 h-12"
                  emojiClass="text-3xl"
                  roundedClass="rounded-2xl"
                />
                <div>
                  <h3 className="text-base font-black">✏️ Produkt bearbeiten</h3>
                  <p className="text-[11px] opacity-75 font-semibold">
                    Synchronisiert sofort mit der großen Touchwall
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setEditStockModal({ ...editStockModal, open: false })}
                className="tw-nav-inactive w-9 h-9 rounded-full flex items-center justify-center"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className={'p-2.5 rounded-2xl border flex flex-wrap items-center justify-between gap-2 ' + themeStyles.subtle}>
              <div className="text-[11px] font-extrabold text-slate-300 flex items-center gap-1.5 min-w-0">
                <span>🖼️</span>
                <span className="truncate">
                  {isUploadingEditPhoto
                    ? 'Lade Bild nach Supabase...'
                    : editStockModal.imageUrl
                    ? (editStockModal.imageUrl.includes('supabase') ? 'Eigenes Foto (Supabase ✓)' : 'Produktbild aktiv ✓')
                    : 'Noch kein Produktfoto hinterlegt'}
                </span>
              </div>

              <div className="flex items-center gap-1.5 shrink-0">
                <label className="tw-glow-btn px-2.5 py-1.5 rounded-xl text-[11px] font-black flex items-center gap-1 cursor-pointer">
                  <Camera className="w-3.5 h-3.5" />
                  <span>{editStockModal.imageUrl ? 'Ändern' : 'Foto aufnehmen'}</span>
                  <input
                    type="file"
                    accept="image/*"
                    capture="environment"
                    disabled={isUploadingEditPhoto}
                    className="hidden"
                    onChange={handleEditStockPhotoUpload}
                  />
                </label>

                {editStockModal.imageUrl && (
                  <button
                    type="button"
                    onClick={() => setEditStockModal(prev => ({ ...prev, imageUrl: '' }))}
                    title="Produktbild entfernen"
                    className="px-2 py-1.5 rounded-xl bg-rose-500/20 border border-rose-400/40 text-rose-300 text-[11px] font-black flex items-center cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="text-[11px] font-black uppercase text-sky-400">
                  Produktname
                </label>
                <button
                  type="button"
                  onClick={() => {
                    const simplified = simplifyProductName(editStockModal.name);
                    setEditStockModal({
                      ...editStockModal,
                      name: simplified,
                      category: detectSmartCategory(simplified, editStockModal.category)
                    });
                  }}
                  className="px-2 py-0.5 rounded-lg bg-sky-500/20 border border-sky-400/40 text-sky-300 text-[10px] font-black flex items-center gap-1"
                >
                  <Wand2 className="w-3 h-3" />
                  <span>✨ Name auf „Produkt / Marke“ kürzen</span>
                </button>
              </div>
              <input
                type="text"
                required
                value={editStockModal.name}
                onChange={(e) => setEditStockModal({ ...editStockModal, name: e.target.value })}
                className={'w-full px-3.5 py-2.5 rounded-xl border text-base font-extrabold ' + themeStyles.input}
              />
            </div>

            <div className="grid grid-cols-12 gap-2">
              <div className="col-span-5">
                <label className="block text-[10px] font-black uppercase text-amber-400 mb-1">
                  Menge / Stück
                </label>
                <div className="flex items-center bg-black/25 p-1 rounded-xl border border-white/10 h-11">
                  <button
                    type="button"
                    onClick={() => setEditStockModal({ ...editStockModal, quantity: stepMobileQty(editStockModal.quantity, -1) })}
                    className="tw-nav-inactive w-8 h-full rounded-lg font-black text-sm flex items-center justify-center shrink-0"
                  >
                    -
                  </button>
                  <input
                    type="text"
                    value={editStockModal.quantity}
                    onChange={(e) => setEditStockModal({ ...editStockModal, quantity: e.target.value })}
                    className="w-full bg-transparent text-center text-xs font-black focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => setEditStockModal({ ...editStockModal, quantity: stepMobileQty(editStockModal.quantity, 1) })}
                    className="tw-glow-btn w-8 h-full rounded-lg font-black text-sm flex items-center justify-center shrink-0"
                  >
                    +
                  </button>
                </div>
              </div>

              <div className="col-span-7">
                <label className="block text-[10px] font-black uppercase text-emerald-400 mb-1">
                  🌾 Glutenfrei-Status
                </label>
                <select
                  value={editStockModal.glutenFree}
                  onChange={(e) => setEditStockModal({ ...editStockModal, glutenFree: e.target.value })}
                  className={'w-full h-11 px-2.5 rounded-xl border text-xs font-extrabold ' + themeStyles.input}
                >
                  <option value="auto" className="bg-slate-800 text-sky-300">
                    ✨ Auto ({isProductGlutenFree(editStockModal.name, editStockModal.category, 'auto') ? 'Glutenfrei ✓' : 'Normal'})
                  </option>
                  <option value="yes" className="bg-slate-800 text-emerald-300">🌾✓ Ja, garantiert glutenfrei</option>
                  <option value="no" className="bg-slate-800 text-rose-300">🚫 Nein, enthält Gluten</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-12 gap-2">
              <div className="col-span-7">
                <label className="block text-[10px] font-black uppercase text-purple-300 mb-1">
                  Lebensmittel-Kategorie
                </label>
                <select
                  value={editStockModal.category}
                  onChange={(e) => setEditStockModal({ ...editStockModal, category: e.target.value })}
                  className={'w-full h-11 px-2.5 rounded-xl border text-xs font-extrabold ' + themeStyles.input}
                >
                  {FOOD_CATEGORIES.map(cat => (
                    <option key={cat.id} value={cat.id} className="bg-slate-800 text-white">
                      {cat.icon} {cat.title}
                    </option>
                  ))}
                </select>
              </div>

              <div className="col-span-5">
                <label className="block text-[10px] font-black uppercase text-emerald-400 mb-1">
                  Lagerort
                </label>
                <select
                  value={editStockModal.location}
                  onChange={(e) => setEditStockModal({ ...editStockModal, location: e.target.value })}
                  className={'w-full h-11 px-2.5 rounded-xl border text-xs font-extrabold ' + themeStyles.input}
                >
                  {STORAGE_PILLS.map(loc => (
                    <option key={loc.id} value={loc.id} className="bg-slate-800 text-white">
                      {loc.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className={'p-3 rounded-2xl border space-y-2 ' + themeStyles.subtle}>
              <div className="flex items-center justify-between flex-wrap gap-1">
                <label className="text-[11px] font-black uppercase text-amber-400">
                  📅 Ablaufdatum (MHD)
                </label>
                <div className="flex flex-wrap gap-1">
                  {[
                    { l: '+3T', d: 3 },
                    { l: '+1W', d: 7 },
                    { l: '+2W', d: 14 },
                    { l: '+1M', d: 30 },
                    { l: '+6M', d: 180 }
                  ].map(b => (
                    <button
                      key={b.d}
                      type="button"
                      onClick={() => setEditStockModal({ ...editStockModal, expiryDate: formatDateStr(addDays(new Date(), b.d)) })}
                      className="tw-glow-btn px-2 py-0.5 rounded-lg text-[10px] font-black"
                    >
                      {b.l}
                    </button>
                  ))}
                </div>
              </div>
              <input
                type="date"
                required
                value={editStockModal.expiryDate}
                onChange={(e) => setEditStockModal({ ...editStockModal, expiryDate: e.target.value })}
                className={'w-full px-3 py-2 rounded-xl border text-xs font-black ' + themeStyles.input}
              />
            </div>

            <div className={'p-2.5 rounded-2xl border space-y-1.5 ' + themeStyles.subtle}>
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-black uppercase">🎨 Fallback-Emoji anpassen</span>
                <button
                  type="button"
                  onClick={() => setEditStockModal({ ...editStockModal, customEmoji: getFoodEmoji(editStockModal.name) })}
                  className="text-[10px] font-extrabold text-sky-400"
                >
                  🔄 Automatisch
                </button>
              </div>
              <div className="flex flex-wrap gap-1 max-h-20 overflow-y-auto p-0.5">
                {FOOD_EMOJI_PICKER.map(em => (
                  <button
                    key={em}
                    type="button"
                    onClick={() => setEditStockModal({ ...editStockModal, customEmoji: em })}
                    className={'w-8 h-8 rounded-xl border text-base flex items-center justify-center ' +
                      (editStockModal.customEmoji === em ? 'ring-2 ring-sky-400 bg-sky-500/25' : 'bg-black/25 border-white/10')}
                  >
                    {em}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex items-center justify-between gap-2 pt-2 border-t border-white/10">
              <button
                type="button"
                onClick={handleDeleteFromEditStockModal}
                className="px-3.5 py-2.5 rounded-2xl bg-rose-600 text-white text-xs font-black flex items-center gap-1"
              >
                <Trash2 className="w-4 h-4" />
                <span>In Mülleimer</span>
              </button>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setEditStockModal({ ...editStockModal, open: false })}
                  className="tw-nav-inactive px-3.5 py-2.5 rounded-2xl text-xs font-bold"
                >
                  Abbrechen
                </button>
                <button
                  type="submit"
                  disabled={isUploadingEditPhoto}
                  className="tw-active-nav px-4 py-2.5 rounded-2xl text-xs font-black flex items-center gap-1.5 shadow-lg disabled:opacity-50"
                >
                  <Check className="w-4 h-4" />
                  <span>Speichern</span>
                </button>
              </div>
            </div>
          </form>
        </div>
      )}

      {/* KLICK-HINTERGRUND ZUM SCHLIESSEN DER FLIEGENDEN KATEGORIEN */}
      {categoryTrayOpen && (
        <div
          data-no-swipe="true"
          onClick={() => setCategoryTrayOpen(false)}
          className="fixed inset-0 z-30 bg-black/45 backdrop-blur-[2px]"
        />
      )}

      {/* SCHWEBENDE, HORIZONTAL VERSCHIEBBARE KATEGORIE-BUTTONS */}
      {categoryTrayOpen && (
        <div
          data-no-swipe="true"
          style={{ bottom: 'calc(78px + env(safe-area-inset-bottom))' }}
          className="fixed inset-x-0 z-40 px-3 flex justify-center pointer-events-none"
        >
          <div className="tw-tray-float pointer-events-auto max-w-full overflow-x-auto tw-no-scrollbar py-1.5 px-1">
            <div className="flex items-center gap-2.5 w-max mx-auto px-1">
              {FLOATING_CATEGORY_TABS.map(tab => {
                const Icon = tab.icon;
                const active = activeTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => switchCategorySmooth(tab.id, null, false)}
                    className={
                      'relative w-[84px] py-3 px-2 rounded-2xl flex flex-col items-center justify-center gap-1.5 ' +
                      'text-[11px] font-black shadow-2xl backdrop-blur-md active:scale-95 transition-transform shrink-0 ' +
                      (active
                        ? 'tw-active-nav'
                        : 'bg-[#1b202b]/95 text-slate-100 border border-white/15 hover:border-sky-400/60')
                    }
                  >
                    <Icon className="w-5 h-5" />
                    <span className="truncate max-w-full">{tab.label}</span>
                    {tab.badge > 0 && (
                      <span
                        className={
                          'absolute -top-1.5 -right-1.5 min-w-[20px] h-5 px-1.5 rounded-full text-[10px] font-black ' +
                          'flex items-center justify-center shadow-md ' +
                          (tab.urgent ? 'bg-rose-500 text-white animate-pulse' : 'bg-amber-500 text-slate-950')
                        }
                      >
                        {tab.badge}
                      </span>
                    )}
                  </button>
                );
              })}

              {/* MENÜ / COCKPIT ALS LETZTER FLIEGENDER BUTTON (HÄLT DAS 2ER-DOCK UNTEN CLEAN) */}
              <button
                type="button"
                onClick={() => {
                  setCategoryTrayOpen(false);
                  setQuickCockpitOpen(true);
                }}
                className="relative w-[84px] py-3 px-2 rounded-2xl flex flex-col items-center justify-center gap-1.5 text-[11px] font-black shadow-2xl backdrop-blur-md bg-[#1b202b]/95 text-slate-100 border border-white/15 hover:border-sky-400/60 active:scale-95 transition-transform shrink-0"
              >
                {activePersonObj && selectedPerson !== 'all' ? (
                  renderAvatar(activePersonObj, 'w-5 h-5', 'text-[9px]')
                ) : (
                  <SlidersHorizontal className={'w-5 h-5 text-sky-300 ' + (isSyncing ? 'animate-spin' : '')} />
                )}
                <span className="truncate max-w-full">
                  {activePersonObj && selectedPerson !== 'all' ? activePersonObj.name.split(' ')[0] : 'Menü'}
                </span>
                {!isOnline && (
                  <span className="absolute -top-1 -right-1 w-3 h-3 rounded-full bg-amber-400 border-2 border-slate-900" />
                )}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* KOMPAKTES ZENTRIERTES 2ER-DOCK UNTEN (KATEGORIE + SCANNER) */}
      <nav
        data-no-swipe="true"
        className="fixed bottom-0 inset-x-0 z-40 pointer-events-none flex justify-center px-3"
      >
        <div
          style={{ paddingBottom: 'max(0.625rem, env(safe-area-inset-bottom))' }}
          className={
            'pointer-events-auto flex items-center gap-2 px-3 pt-2 ' +
            'rounded-t-[28px] border-t border-x border-white/15 shadow-[0_-10px_30px_rgba(0,0,0,0.55)] ' +
            'backdrop-blur-md ' + themeStyles.header
          }
        >
          {/* LINKER BUTTON: KATEGORIE (BLINKT 2 SEK. MIT AKTUELLEM NAMEN BEIM WISCHEN) */}
          {(() => {
            const FlashIcon = categoryFlashInfo?.icon || (categoryTrayOpen ? X : Menu);
            const hasUrgentBehind =
              mhdAlertGroups.finalToday.length > 0 || !isOnline;
            return (
              <button
                type="button"
                onClick={() => setCategoryTrayOpen(prev => !prev)}
                className={
                  'relative min-w-[116px] sm:min-w-[132px] py-2 px-3 rounded-2xl flex flex-col items-center justify-center gap-0.5 ' +
                  'text-[11px] font-black transition-all active:scale-95 ' +
                  (categoryFlashInfo
                    ? 'tw-cat-flash'
                    : categoryTrayOpen
                    ? 'tw-active-nav'
                    : activeTab !== 'scanner'
                    ? 'tw-glow-btn ring-1 ring-sky-400/50'
                    : 'tw-nav-inactive opacity-90')
                }
              >
                <FlashIcon className="w-5 h-5" />
                <span className="truncate max-w-[104px]">
                  {categoryFlashInfo ? categoryFlashInfo.label : 'Kategorie'}
                </span>
                {hasUrgentBehind && !categoryTrayOpen && !categoryFlashInfo && (
                  <span className="absolute top-1.5 right-2 w-2.5 h-2.5 rounded-full bg-rose-500 animate-pulse" />
                )}
              </button>
            );
          })()}

          {/* RECHTER BUTTON: SCANNER (IMMER DIREKT ERREICHBAR) */}
          <button
            type="button"
            onClick={() => switchCategorySmooth('scanner', null, false)}
            className={
              'relative min-w-[116px] sm:min-w-[132px] py-2 px-3 rounded-2xl flex flex-col items-center justify-center gap-0.5 ' +
              'text-[11px] font-black transition-all active:scale-95 ' +
              (activeTab === 'scanner' ? 'tw-active-nav' : 'tw-nav-inactive opacity-90')
            }
          >
            <Camera className="w-5 h-5" />
            <span>Scanner</span>
            {safeCart.length > 0 && (
              <span className="absolute top-1 right-2 px-1.5 rounded-full text-[9px] font-black bg-amber-500 text-slate-950">
                {safeCart.length}
              </span>
            )}
          </button>
        </div>
      </nav>

      {/* ERSTSTART-ABFRAGE FÜR ALLE BENACHRICHTIGUNGEN & ZUGRIFFE */}
      {showPermissionOnboarding && (
        <div
          data-no-swipe="true"
          className="fixed inset-0 z-[70] bg-black/85 backdrop-blur-sm flex items-center justify-center p-4"
        >
          <div
            className={'w-full max-w-md rounded-3xl border-2 border-sky-400/70 p-5 shadow-2xl space-y-4 text-center ' + themeStyles.modal}
          >
            <div className="flex justify-center">
              <img
                src="/icon-512.png"
                alt="App Logo"
                className="w-16 h-16 rounded-2xl shadow-lg border border-white/15"
              />
            </div>

            <div className="space-y-1.5">
              <h3 className="text-lg font-black">🔔 Benachrichtigungen &amp; Zugriffe</h3>
              <p className="text-xs sm:text-sm font-bold opacity-85 leading-relaxed">
                Damit alle Erinnerungen für <strong>Termine, Einkaufsliste &amp; ablaufendes MHD</strong> zuverlässig mit App-Logo ankommen, benötigen wir deine Zustimmung für Benachrichtigungen, Ton &amp; Vibration.
              </p>
            </div>

            <div className="space-y-2 pt-1">
              <button
                type="button"
                onClick={handleGrantAllPermissions}
                className="tw-active-nav w-full py-3.5 px-4 rounded-2xl text-sm font-black flex items-center justify-center gap-2 shadow-lg"
              >
                <BellRing className="w-5 h-5" />
                <span>Jetzt alle Berechtigungen erlauben</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  try { localStorage.setItem('richter_tw_pocket_perms_done', '1'); } catch (e) {}
                  setShowPermissionOnboarding(false);
                }}
                className="tw-nav-inactive w-full py-2.5 px-4 rounded-2xl text-xs font-bold opacity-80"
              >
                Später im Menü aktivieren
              </button>
            </div>
          </div>
        </div>
      )}

      {/* SCHNELLER BENUTZERWECHSEL & ELTERN-BESTÄTIGUNGS-MODAL (PORTAL ÜBER ALLEN DRAWERN) */}
      {switchModal.open && typeof document !== 'undefined' && createPortal(
        <div
          data-no-swipe="true"
          onClick={() => setSwitchModal({ open: false, targetMemberId: '', subtitle: '', password: '', error: '', loading: false, requireAdminOnly: false, onSuccess: null })}
          className="fixed inset-0 w-screen h-screen z-[9995] bg-black/80 backdrop-blur-xs flex items-center justify-center p-4 select-none"
        >
          {(() => {
            const selectableMembers = safeMembers.filter(m =>
              m.id !== 'all' && (!switchModal.requireAdminOnly || isAdminMemberProfile(m))
            );
            const chosenMem = safeMembers.find(m => m.id === switchModal.targetMemberId) || selectableMembers[0];
            return (
              <form
                onSubmit={handleConfirmUserSwitchPocket}
                onClick={(e) => e.stopPropagation()}
                className={'w-full max-w-sm rounded-3xl border-2 border-sky-400/70 p-5 shadow-2xl space-y-4 text-center ' + themeStyles.modal}
              >
                <div className="flex items-center justify-between">
                  <span className="px-2.5 py-1 rounded-full bg-sky-500/20 text-sky-300 text-[11px] font-black">
                    {switchModal.requireAdminOnly ? '🛡️ Eltern-Bestätigung' : '🔄 Benutzer wechseln'}
                  </span>
                  <button
                    type="button"
                    onClick={() => setSwitchModal({ open: false, targetMemberId: '', subtitle: '', password: '', error: '', loading: false, requireAdminOnly: false, onSuccess: null })}
                    className="tw-nav-inactive w-8 h-8 rounded-full flex items-center justify-center cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                <div className="flex flex-col items-center gap-2">
                  {chosenMem && renderAvatar(chosenMem, 'w-14 h-14', 'text-2xl')}
                  <div className="space-y-0.5">
                    <h3 className="text-lg font-black">{chosenMem?.name || 'Benutzer wählen'}</h3>
                    <p className="text-xs font-semibold opacity-80">
                      {switchModal.subtitle || 'Bitte Passwort oder PIN eingeben (Dauer-Login auf diesem Handy).'}
                    </p>
                  </div>
                </div>

                {selectableMembers.length > 1 && (
                  <div className="flex items-center justify-center gap-1.5 flex-wrap">
                    {selectableMembers.map(m => (
                      <button
                        key={m.id}
                        type="button"
                        onClick={() => setSwitchModal(prev => ({ ...prev, targetMemberId: m.id, error: '' }))}
                        className={'px-2.5 py-1.5 rounded-xl text-xs font-black flex items-center gap-1.5 cursor-pointer ' +
                          (switchModal.targetMemberId === m.id ? 'tw-active-nav' : 'tw-nav-inactive')}
                      >
                        {renderAvatar(m, 'w-5 h-5', 'text-[10px]')}
                        <span>{m.name.split(' ')[0]}</span>
                      </button>
                    ))}
                  </div>
                )}

                {switchModal.error && (
                  <div className="p-2.5 rounded-2xl bg-rose-500/20 border border-rose-400/50 text-rose-200 text-xs font-extrabold">
                    ⚠️ {switchModal.error}
                  </div>
                )}

                <input
                  type="password"
                  autoFocus
                  value={switchModal.password}
                  onChange={(e) => setSwitchModal(prev => ({ ...prev, password: e.target.value, error: '' }))}
                  placeholder="Passwort oder 4-stelliger PIN..."
                  className={'w-full h-12 px-4 rounded-2xl border text-center text-base font-black tracking-widest ' + themeStyles.input}
                />

                <div className="grid grid-cols-3 gap-2">
                  {['1', '2', '3', '4', '5', '6', '7', '8', '9', 'C', '0', '⌫'].map(key => (
                    <button
                      key={key}
                      type="button"
                      onClick={() => {
                        setSwitchModal(prev => ({
                          ...prev,
                          error: '',
                          password:
                            key === 'C'
                              ? ''
                              : key === '⌫'
                              ? prev.password.slice(0, -1)
                              : (prev.password + key).slice(0, 24)
                        }));
                      }}
                      className="tw-nav-inactive py-2.5 rounded-xl font-black text-sm cursor-pointer active:scale-95"
                    >
                      {key}
                    </button>
                  ))}
                </div>

                <div className="flex gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => setSwitchModal({ open: false, targetMemberId: '', subtitle: '', password: '', error: '', loading: false, requireAdminOnly: false, onSuccess: null })}
                    className="tw-nav-inactive flex-1 h-11 rounded-2xl text-xs font-bold cursor-pointer"
                  >
                    Abbrechen
                  </button>
                  <button
                    type="submit"
                    disabled={switchModal.loading || !switchModal.password.trim()}
                    className="tw-active-nav flex-1 h-11 rounded-2xl text-xs font-black cursor-pointer disabled:opacity-50"
                  >
                    {switchModal.loading ? 'Prüfe...' : '🔓 Bestätigen'}
                  </button>
                </div>
              </form>
            );
          })()}
        </div>,
        document.body
      )}

      {toast && (
        <div className="fixed bottom-24 left-4 right-4 max-w-md mx-auto z-50 px-4 py-3 rounded-2xl bg-slate-900/95 border border-sky-400 text-white shadow-2xl flex items-center gap-3">
          <span className="text-2xl">{toast.icon}</span>
          <div>
            <div className="text-[10px] font-black uppercase text-amber-400">{toast.title}</div>
            <div className="text-xs sm:text-sm font-bold">{toast.msg}</div>
          </div>
        </div>
      )}
    </div>
  );
}
