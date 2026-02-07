
import React, { useState, useEffect } from 'react';
import { AppView, ImageItem, UserRole, UserStatus, SubscriptionUser, AuditLog, SystemSettings } from './types';
import Header from './components/Header';
import AtelierControls from './components/AtelierControls';
import MasterVisualizer from './components/MasterVisualizer';
import GalleryView from './components/GalleryView';
import LandingView from './components/LandingView';
import PricingView from './components/PricingView';
import CheckoutView from './components/CheckoutView';
import PaymentView from './components/PaymentView';
import AdminUsersView from './components/AdminUsersView';
import AdminLoginView from './components/AdminLoginView';
import ContactView from './components/ContactView';
import { analyzeImage } from './services/geminiService';

const ADMIN_PHONE = '076504446';
const STORAGE_KEY_USERS = 'mnpro_master_users_v2';
const STORAGE_KEY_LOGS = 'mnpro_audit_logs';
const STORAGE_KEY_SETTINGS = 'mnpro_system_settings';
const STORAGE_KEY_CURRENT_USER = 'mnpro_session_user';
const STORAGE_KEY_IMAGES = 'mnpro_gallery_images';
const MAX_FILE_SIZE = 10 * 1024 * 1024; // Limite fixée à 10 Mo strictement
const PERSISTENCE_SIZE_LIMIT = 2 * 1024 * 1024; // Seuil de sauvegarde persistante pour la stabilité

const INITIAL_IMAGES: ImageItem[] = [
  { id: 'initial-1', url: 'https://i.ibb.co/Y4PQxkCR/MNPRO-PRO-copy.png', name: 'MNPRO PRO Showcase', timestamp: Date.now() - 3000, type: 'generated' },
  { id: 'initial-2', url: 'https://i.ibb.co/CKy1sPh0/4412.png', name: 'Portrait Master 4412', timestamp: Date.now() - 2000, type: 'generated' },
  { id: 'initial-3', url: 'https://i.ibb.co/9kRJQn2m/MNPRO-MASTER-PSD-LAYERS-500x700mm-copy.png', name: 'Master PSD Layers', timestamp: Date.now() - 1000, type: 'generated' }
];

const App: React.FC = () => {
  const [view, setView] = useState<AppView>(AppView.LANDING);
  const [role, setRole] = useState<UserRole>('visitor'); 
  const [users, setUsers] = useState<SubscriptionUser[]>([]);
  const [auditLogs, setAuditLogs] = useState<AuditLog[]>([]);
  const [systemSettings, setSystemSettings] = useState<SystemSettings>({ isMaintenanceMode: false, maintenanceMessage: "PLATEFORME EN MAINTENANCE - RETOUR SOUS PEU" });
  const [currentUser, setCurrentUser] = useState<SubscriptionUser | null>(null);
  const [images, setImages] = useState<ImageItem[]>(INITIAL_IMAGES);
  const [activeImageId, setActiveImageId] = useState<string | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [subscriptionDraft, setSubscriptionDraft] = useState<Partial<SubscriptionUser> | null>(null);

  const activeImage = images.find(img => img.id === activeImageId) || null;

  useEffect(() => {
    try {
      const savedUsers = localStorage.getItem(STORAGE_KEY_USERS);
      if (savedUsers) setUsers(JSON.parse(savedUsers));

      const savedLogs = localStorage.getItem(STORAGE_KEY_LOGS);
      if (savedLogs) setAuditLogs(JSON.parse(savedLogs));

      const savedSettings = localStorage.getItem(STORAGE_KEY_SETTINGS);
      if (savedSettings) setSystemSettings(JSON.parse(savedSettings));

      const savedSession = localStorage.getItem(STORAGE_KEY_CURRENT_USER);
      if (savedSession) setCurrentUser(JSON.parse(savedSession));

      const savedImages = localStorage.getItem(STORAGE_KEY_IMAGES);
      if (savedImages) {
        const parsed = JSON.parse(savedImages);
        const systemIds = INITIAL_IMAGES.map(i => i.id);
        const userImages = parsed.filter((img: ImageItem) => !systemIds.includes(img.id));
        setImages([...INITIAL_IMAGES, ...userImages]);
      }
    } catch (e) {
      console.error("Critical: Storage Load Error", e);
    }
  }, []);

  useEffect(() => { 
    try {
      localStorage.setItem(STORAGE_KEY_USERS, JSON.stringify(users)); 
    } catch (e) {}
  }, [users]);

  useEffect(() => { 
    try {
      localStorage.setItem(STORAGE_KEY_LOGS, JSON.stringify(auditLogs)); 
    } catch (e) {}
  }, [auditLogs]);

  useEffect(() => { 
    try {
      localStorage.setItem(STORAGE_KEY_SETTINGS, JSON.stringify(systemSettings)); 
    } catch (e) {}
  }, [systemSettings]);

  useEffect(() => { 
    try {
      const systemIds = INITIAL_IMAGES.map(i => i.id);
      // Filtrage strict : seules les images < PERSISTENCE_SIZE_LIMIT sont sauvegardées localement
      // Les images lourdes (jusqu'à 10Mo) restent en mémoire vive pour la session
      const userImagesToSave = images.filter(img => 
        !systemIds.includes(img.id) && 
        img.url.length < PERSISTENCE_SIZE_LIMIT * 1.37
      );
      localStorage.setItem(STORAGE_KEY_IMAGES, JSON.stringify(userImagesToSave)); 
    } catch (e) {
      if (e instanceof DOMException && e.name === 'QuotaExceededError') {
        console.warn("Storage Quota Exceeded. Archive persistante limitée.");
      }
    }
  }, [images]);

  useEffect(() => {
    if (systemSettings.isMaintenanceMode && role !== 'admin') {
      setView(AppView.MAINTENANCE);
    } else if (view === AppView.MAINTENANCE && !systemSettings.isMaintenanceMode) {
      setView(AppView.LANDING);
    }
  }, [systemSettings.isMaintenanceMode, role, view]);

  const addLog = (action: string, details: string, targetId?: string) => {
    const newLog: AuditLog = {
      id: crypto.randomUUID(),
      timestamp: Date.now(),
      action,
      adminId: 'MASTER_ADMIN',
      targetUserId: targetId,
      details
    };
    setAuditLogs(prev => [newLog, ...prev]);
  };

  const handleFileUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const isUserActive = role === 'admin' || currentUser?.status === 'active';
    if (!isUserActive) return alert("ERREUR : Importation réservée aux comptes Master validés.");

    const file = event.target.files?.[0];
    if (!file) return;

    // Validation stricte du type pour la stabilité V16
    const validTypes = ['image/jpeg', 'image/png', 'image/webp', 'image/heic'];
    if (!validTypes.includes(file.type)) {
      alert("FORMAT NON RECONNU : Veuillez utiliser JPEG, PNG ou WEBP.");
      return;
    }

    if (file.size > MAX_FILE_SIZE) {
      alert(`FICHIER TROP VOLUMINEUX : La limite Master est fixée à 10 Mo maximum.`);
      return;
    }

    const reader = new FileReader();
    reader.onload = async (e) => {
      const url = e.target?.result as string;
      const newImage: ImageItem = {
        id: crypto.randomUUID(),
        url,
        name: file.name,
        timestamp: Date.now(),
        type: 'upload'
      };
      
      setImages(prev => [newImage, ...prev]);
      setActiveImageId(newImage.id);
      setView(AppView.ATELIER);

      try {
        const analysis = await analyzeImage(url);
        setImages(prev => prev.map(img => img.id === newImage.id ? { ...img, analysis } : img));
      } catch (err) {
        console.warn("AI Diagnostic skipped.");
      }
    };
    reader.readAsDataURL(file);
  };

  const handleSelectFromGallery = (id: string) => {
    const img = images.find(i => i.id === id);
    if (!img) return;

    if (id.startsWith('initial-')) {
      alert("PROTECTION ACTIVE : Les visuels d'exposition MNDesign sont immuables.");
      return;
    }

    setActiveImageId(id);
    setView(AppView.ATELIER);
  };

  const handleAdminUpdateStatus = (userId: string, status: UserStatus) => {
    const user = users.find(u => u.id === userId);
    setUsers(prev => prev.map(u => u.id === userId ? { ...u, status } : u));
    
    if (currentUser?.id === userId) {
      const updatedUser = { ...currentUser, status };
      setCurrentUser(updatedUser);
      localStorage.setItem(STORAGE_KEY_CURRENT_USER, JSON.stringify(updatedUser));
    }
    
    addLog('UPDATE_USER_STATUS', `Statut changé en ${status} pour ${user?.name}`, userId);
  };

  const toggleKillSwitch = () => {
    const newState = !systemSettings.isMaintenanceMode;
    setSystemSettings(prev => ({ ...prev, isMaintenanceMode: newState }));
    addLog('TOGGLE_KILL_SWITCH', `Plateforme ${newState ? 'DÉSACTIVÉE' : 'RÉACTIVÉE'}`, 'SYSTEM');
  };

  const deleteUser = (userId: string) => {
    const user = users.find(u => u.id === userId);
    setUsers(prev => prev.map(u => u.id === userId ? { ...u, status: 'deleted' } : u));
    addLog('SOFT_DELETE_USER', `Compte de ${user?.name} supprimé`, userId);
  };

  return (
    <div className="flex flex-col h-screen bg-[#050505] text-[#f5f5f5] overflow-hidden relative">
      {view !== AppView.MAINTENANCE && (
        <Header 
          view={view} 
          setView={setView} 
          onUpload={handleFileUpload} 
          role={role}
          userStatus={currentUser?.status || 'visitor'}
          onAdminToggle={() => role === 'admin' ? (setRole('visitor'), setView(AppView.LANDING)) : setView(AppView.ADMIN_LOGIN)}
        />
      )}
      
      <main className="flex-1 flex flex-col lg:flex-row overflow-hidden relative">
        {view === AppView.MAINTENANCE && (
          <div className="flex-1 flex flex-col items-center justify-center p-10 text-center animate-pulse">
            <div className="w-32 h-32 mb-10 border-4 border-red-600 rounded-full flex items-center justify-center text-5xl">⚠️</div>
            <h2 className="text-4xl font-premium-title text-red-600 mb-6">{systemSettings.maintenanceMessage}</h2>
            <p className="text-white/40 tracking-widest font-bold">ACCÈS RESTREINT PAR L'ADMINISTRATEUR</p>
          </div>
        )}

        {view === AppView.LANDING && <LandingView onStart={() => setView(AppView.PRICING)} />}
        {view === AppView.PRICING && <PricingView onSelect={(p) => (setSubscriptionDraft({ planId: p.id, planName: p.name, status: 'pending_payment' }), setView(AppView.CHECKOUT))} />}
        {view === AppView.CHECKOUT && subscriptionDraft && <CheckoutView plan={{ id: subscriptionDraft.planId!, name: subscriptionDraft.planName! }} onContinue={(d) => (setSubscriptionDraft(prev => ({ ...prev, ...d })), setView(AppView.PAYMENT))} onBack={() => setView(AppView.PRICING)} />}
        
        {view === AppView.PAYMENT && (
          <PaymentView 
            onValidate={(proof) => {
              const newUser: SubscriptionUser = { id: crypto.randomUUID(), name: subscriptionDraft?.name!, phone: subscriptionDraft?.phone!, planId: subscriptionDraft?.planId!, planName: subscriptionDraft?.planName!, status: 'payment_submitted', paymentProof: proof, timestamp: Date.now() };
              setUsers(prev => [...prev, newUser]);
              setCurrentUser(newUser);
              localStorage.setItem(STORAGE_KEY_CURRENT_USER, JSON.stringify(newUser));
              alert("Paiement envoyé pour validation Master.");
              setView(AppView.LANDING);
            }}
            onBack={() => setView(AppView.CHECKOUT)}
          />
        )}

        {view === AppView.ATELIER && (
          <div className="flex flex-col lg:flex-row w-full h-full">
            <AtelierControls 
              activeImage={activeImage} 
              onImageUpdate={(img) => (setImages(p => [img, ...p]), setActiveImageId(img.id))} 
              isProcessing={isProcessing} 
              setIsProcessing={setIsProcessing} 
              role={role}
              userStatus={currentUser?.status || 'visitor'}
            />
            <MasterVisualizer activeImage={activeImage} isProcessing={isProcessing} onClose={() => setView(AppView.GALLERY)} />
          </div>
        )}

        {view === AppView.GALLERY && <GalleryView images={images.filter(img => img.id.startsWith('initial-'))} onSelect={handleSelectFromGallery} onDelete={() => {}} />}
        
        {view === AppView.ADMIN_USERS && role === 'admin' && (
          <AdminUsersView 
            users={users} 
            logs={auditLogs}
            onUpdateStatus={handleAdminUpdateStatus} 
            onDelete={deleteUser}
            onKillSwitch={toggleKillSwitch}
            isPlatformDisabled={systemSettings.isMaintenanceMode}
          />
        )}
        {view === AppView.ADMIN_LOGIN && <AdminLoginView onSuccess={() => (setRole('admin'), setView(AppView.ADMIN_USERS))} onCancel={() => setView(AppView.LANDING)} />}
        {view === AppView.CONTACT && <ContactView />}
      </main>

      {view !== AppView.LANDING && view !== AppView.MAINTENANCE && (
        <button 
          onClick={() => setView(AppView.LANDING)}
          className="fixed bottom-8 left-8 z-[150] glass px-6 py-4 rounded-2xl border border-white/10 flex items-center gap-4 text-white/40 hover:text-white hover:border-[#F5A000]/50 transition-all group shadow-2xl"
          title="Retour à l'accueil"
        >
          <span className="text-xl">🏠</span>
          <span className="text-[10px] font-black tracking-ultra uppercase opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap">RETOUR ACCUEIL</span>
        </button>
      )}

      {currentUser && role !== 'admin' && (
        <div className="fixed bottom-4 right-4 z-[9999] opacity-5 hover:opacity-100 transition-opacity">
          <button onClick={() => { localStorage.removeItem(STORAGE_KEY_CURRENT_USER); setCurrentUser(null); setView(AppView.LANDING); }} className="w-8 h-8 flex items-center justify-center text-red-500/30">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9"/></svg>
          </button>
        </div>
      )}
    </div>
  );
};

export default App;
