export type Language = 'en' | 'te';

export type District = 'Konaseema' | 'East Godavari' | 'West Godavari';

export type PageRoute =
  | 'home'
  | 'places'
  | 'temples'
  | 'map'
  | 'planner'
  | 'knowledge'
  | 'photomap'
  | 'experiences'
  | 'roadmaps'
  | 'food'
  | 'sankranti'
  | 'gallery'
  | 'stories'
  | 'events'
  | 'about'
  | 'profile'
  | 'admin';

export interface DbUser {
  id: number;
  uid: string;
  email: string;
  displayName: string | null;
  photoUrl: string | null;
  village: string | null;
  district: string | null;
  bio: string | null;
  role: 'member' | 'admin' | string;
  createdAt?: string | null;
}

export interface Place {
  id: number;
  slug: string;
  titleEn: string;
  titleTe: string;
  category: string;
  district: District | string;
  village: string;
  descriptionEn: string;
  descriptionTe: string;
  imageUrl: string | null;
  lat: number | null;
  lng: number | null;
  facilities: string | null;
  travelTips: string | null;
  isVerified: boolean;
  isDemo: boolean;
  featured: boolean;
}

export interface Temple {
  id: number;
  slug: string;
  nameEn: string;
  nameTe: string;
  deityEn: string;
  deityTe: string;
  district: District | string;
  village: string;
  historyEn: string;
  historyTe: string;
  significanceEn: string;
  significanceTe: string;
  timingsNote: string;
  festivals: string | null;
  visitorInfo: string | null;
  imageUrl: string | null;
  lat: number | null;
  lng: number | null;
  isVerified: boolean;
  isDemo: boolean;
}

export interface FoodPlace {
  id: number;
  slug: string;
  nameEn: string;
  nameTe: string;
  dishHighlight: string;
  category: string;
  district: District | string;
  village: string;
  descriptionEn: string;
  descriptionTe: string;
  priceRangeNote: string;
  contactNote: string;
  imageUrl: string | null;
  lat: number | null;
  lng: number | null;
  isVerified: boolean;
  isDemo: boolean;
}

export interface ItineraryStop {
  order: number;
  placeName: string;
  durationNote: string;
  note: string;
}

export interface Itinerary {
  id: number;
  slug: string;
  titleEn: string;
  titleTe: string;
  tourType: string;
  districtFocus: string;
  durationLabel: string;
  distanceNote: string;
  summaryEn: string;
  summaryTe: string;
  stopsJson: string;
  isDemo: boolean;
}

export interface CommunityPhoto {
  id: number;
  userId: number | null;
  photographerName: string;
  village: string;
  district: District | string;
  locationName: string;
  category: string;
  title: string;
  description: string;
  imageUrl: string;
  copyrightAccepted: boolean;
  status: 'pending' | 'approved' | 'rejected' | string;
  isPhotoOfWeek: boolean;
  likesCount: number;
  isDemo: boolean;
  lat?: number | null;
  lng?: number | null;
  locationVerified?: boolean;
  year?: number | null;
  createdAt?: string | null;
}

export interface PhotoComment {
  id: number;
  photoId: number;
  userId: number;
  authorName: string;
  body: string;
  status: string;
  createdAt?: string | null;
}

export interface CommunityStory {
  id: number;
  userId: number | null;
  authorName: string;
  title: string;
  village: string;
  district: string;
  category: string;
  content: string;
  imageUrl: string | null;
  status: 'pending' | 'approved' | 'rejected' | string;
  isDemo: boolean;
  createdAt?: string | null;
}

export interface GodavariEvent {
  id: number;
  titleEn: string;
  titleTe: string;
  eventType: string;
  sankrantiDay: string | null;
  district: string;
  place: string;
  dateNote: string;
  organizerNote: string;
  descriptionEn: string;
  descriptionTe: string;
  imageUrl: string | null;
  isUpcoming: boolean;
  isDemo: boolean;
}

export interface ContentReport {
  id: number;
  photoId: number | null;
  reporterUserId: number | null;
  reporterEmail: string | null;
  reportType: string;
  reason: string;
  status: 'open' | 'resolved' | 'dismissed' | string;
  createdAt?: string | null;
}

export type SiteSettings = Record<string, string>;

export interface KnowledgeEntry {
  id: number;
  district: District | string;
  mandal: string;
  village: string;
  nameEn: string;
  nameTe: string;
  category: string;
  descriptionEn: string;
  descriptionTe: string;
  lat: number | null;
  lng: number | null;
  address: string;
  imageUrl: string | null;
  history: string;
  visitingInfo: string;
  facilities: string;
  nearbyPlaces: string;
  transportDetails: string;
  sourceRef: string;
  verificationStatus: 'Verified' | 'Needs Review' | 'Community Submitted' | string;
  isHiddenGem: boolean;
  lastUpdatedAt?: string | null;
}

export interface KnowledgeSuggestion {
  id: number;
  entryId: number | null;
  submitterUserId: number | null;
  submitterName: string;
  submitterEmail: string | null;
  suggestionType: 'correction' | 'new_entry' | string;
  payloadJson: string;
  note: string;
  status: 'pending' | 'approved' | 'rejected' | string;
  createdAt?: string | null;
}

export interface ArchiveAlbum {
  id: number;
  slug: string;
  titleEn: string;
  titleTe: string;
  description: string;
  isSystem: boolean;
}

export interface ArchiveItem {
  id: number;
  sourceMethod: string;
  mediaType: 'image' | 'video' | string;
  originalFilename: string;
  fileHash: string;
  mediaUrl: string;
  thumbnailUrl: string | null;
  caption: string;
  descEn: string;
  descTe: string;
  tagsJson: string;
  aiSuggestedTagsJson: string;
  aiSuggestedLocation: string | null;
  aiConfidenceNote: string | null;
  albumId: number | null;
  district: string;
  mandal: string;
  village: string;
  lat: number | null;
  lng: number | null;
  takenAt: string | null;
  year: number | null;
  instagramPermalink: string | null;
  copyrightOwner: string;
  reviewStatus: 'imported' | 'reviewed' | 'published' | string;
  isPublished: boolean;
  isFeatured: boolean;
  createdAt?: string | null;
}

export interface LocalExperience {
  id: number;
  serviceType:
    | 'guide'
    | 'boat_operator'
    | 'homestay'
    | 'restaurant'
    | 'photographer'
    | 'travel_service'
    | 'market'
    | 'cultural_experience'
    | string;
  nameEn: string;
  nameTe: string;
  district: District | string;
  village: string;
  description: string;
  contactInfo: string;
  hoursNote: string;
  priceNote: string;
  lat: number | null;
  lng: number | null;
  imageUrl: string | null;
  verificationStatus: 'verified' | 'pending' | 'rejected' | string;
  isDemo: boolean;
  createdAt?: string | null;
}

export interface DbContextRecord {
  id: string;
  name: string;
  category: string;
  district: string;
  village: string;
  visitingInfo: string;
  facilities: string;
  verificationStatus: string;
  lat: number | null;
  lng: number | null;
}

export interface TripPlannerInputs {
  startingLocation: string;
  destination: string;
  startDate: string;
  returnDate: string;
  days: number;
  travellers: number;
  adults: number;
  children: number;
  groupType: string;
  transport: string;
  budget: string;
  accommodation: string;
  tripStyle: string;
  interests: string[];
  language?: Language;
}

export interface TripStop {
  order: number;
  name: string;
  district: string;
  category: string;
  recommendedDuration: string;
  openingHours: string;
  facilities: string;
  notes: string;
  nearbySuggestion: string;
  verificationStatus: string;
  lat: number | null;
  lng: number | null;
}

export interface GeneratedTripPlan {
  title: string;
  summary: string;
  dailyNote: string;
  verificationNotice: string;
  days: Array<{
    dayNumber: number;
    theme: string;
    dailySummary: string;
    sunriseTip: string;
    sunsetTip: string;
    stops: TripStop[];
  }>;
  estimatedExpenses: {
    disclaimer: string;
    fuelEstimate: string;
    foodEstimate: string;
    accommodationEstimate: string;
    entryEstimate: string;
    totalEstimate: string;
  };
  accommodationNotes: string[];
  hiddenGemSuggestions: string[];
}

export interface NearbyItem {
  id: string;
  name: string;
  kind: 'attraction' | 'temple' | 'restaurant' | 'stay' | 'photo';
  district: string;
  village: string;
  distanceKm: number | null;
  imageUrl: string | null;
}

