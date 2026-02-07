

export type SkinTone = 'Auto' | 'Claire' | 'Métisse' | 'Brune' | 'Foncée' | 'Ébène';
export type SkinType = 'Light' | 'Medium' | 'Deep' | 'Very Deep';
export type Undertone = 'Warm' | 'Neutral' | 'Cool';
export type BrandStyle = 'Standard' | 'Apple Cinematic' | 'Nike Dynamic' | 'Vogue Beauty' | 'Adidas Street';
export type BackgroundType = 'none' | 'solid' | 'gradient' | 'image';
export type DimensionUnit = 'mm' | 'px' | 'cm' | 'inches';
export type PaletteName = 'None' | 'Luxury Gold' | 'Chocolate Warm' | 'Deep Black Premium' | 'Cosmetic Nude Pro' | 'Studio Neutral';

// V16 OPTICAL ENGINE TYPES
export type OpticalProfile = 'nikon_d850' | 'canon_eos_r5' | 'leica_m11' | 'fujifilm_gfx' | 'hasselblad' | 'neutral';
export type MasterProtocol = 'ultra_16k' | 'alpha_pro' | 'dodge_burn' | 'skin_eden_pro' | 'portrait_ed' | 'optical_deblur' | 'neural_texture' | 'signature';

export type UserRole = 'admin' | 'visitor';
export type UserStatus = 'visitor' | 'pending_payment' | 'payment_submitted' | 'active' | 'rejected' | 'suspended' | 'deleted';

export interface SmartAdjustments {
  brightness: number;
  skinShine: number;
  melaninIntensity: number;
  dodgeAndBurn: number;
  contrastCorrection: number;
  saturationBalance: number;
  lightingDepth: number;
  reasoning: string;
  suggestedModules: string[];
}

export interface ImageItem {
  id: string;
  url: string;
  name: string;
  timestamp: number;
  type: 'upload' | 'generated' | 'edited';
  analysis?: string;
  smartAdjustments?: SmartAdjustments;
  settings?: {
    skinTone: SkinTone;
    skinType?: SkinType;
    undertone?: Undertone;
    brandStyle?: BrandStyle;
    melaninIntensity?: number;
    chocolateGlowIntensity?: number;
    brightness: number;
    contrast: number;
    saturation: number;
    skinShine: number;
    glowIntensity?: number;
    dodgeAndBurn?: number;
    textureRetention?: number;
    chocolateEffect?: boolean;
    background: string;
    backgroundType?: BackgroundType;
    backgroundValue?: string;
    cutoutActive?: boolean;
    dimensions: string;
    customWidth?: string;
    customHeight?: string;
    customUnit?: DimensionUnit;
    aspectRatioLocked?: boolean;
    modules?: string[];
    activePalette?: PaletteName;
    // V16 Settings
    opticalProfile?: OpticalProfile;
    masterProtocols?: MasterProtocol[];
    microPoresDensity?: number;
    silverHalideGrain?: number;
  };
}

export enum AppView {
  LANDING = 'LANDING',
  ATELIER = 'ATELIER',
  GALLERY = 'GALLERY',
  ARCHIVE = 'ARCHIVE',
  PRICING = 'PRICING',
  CHECKOUT = 'CHECKOUT',
  PAYMENT = 'PAYMENT',
  CONTACT = 'CONTACT',
  ADMIN_USERS = 'ADMIN_USERS',
  ADMIN_LOGIN = 'ADMIN_LOGIN',
  MAINTENANCE = 'MAINTENANCE'
}

export interface SubscriptionUser {
  id: string;
  name: string;
  phone: string;
  planId: string;
  planName: string;
  status: UserStatus;
  paymentProof?: string;
  timestamp: number;
}

export interface AuditLog {
  id: string;
  timestamp: number;
  action: string;
  adminId: string;
  targetUserId?: string;
  details: string;
}

export interface SystemSettings {
  isMaintenanceMode: boolean;
  maintenanceMessage: string;
}

export interface Message {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  isLoading?: boolean;
}