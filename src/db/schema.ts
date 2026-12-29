import {
  boolean,
  doublePrecision,
  integer,
  pgTable,
  serial,
  text,
  timestamp,
  uniqueIndex,
} from 'drizzle-orm/pg-core';

export const users = pgTable('users', {
  id: serial('id').primaryKey(),
  uid: text('uid').notNull().unique(),
  email: text('email').notNull(),
  displayName: text('display_name'),
  photoUrl: text('photo_url'),
  village: text('village'),
  district: text('district'),
  bio: text('bio'),
  role: text('role').notNull().default('member'),
  createdAt: timestamp('created_at').defaultNow(),
});

export const places = pgTable('places', {
  id: serial('id').primaryKey(),
  slug: text('slug').notNull().unique(),
  titleEn: text('title_en').notNull(),
  titleTe: text('title_te').notNull(),
  category: text('category').notNull(),
  district: text('district').notNull(),
  village: text('village').notNull(),
  descriptionEn: text('description_en').notNull(),
  descriptionTe: text('description_te').notNull(),
  imageUrl: text('image_url'),
  lat: doublePrecision('lat'),
  lng: doublePrecision('lng'),
  facilities: text('facilities'),
  travelTips: text('travel_tips'),
  isVerified: boolean('is_verified').notNull().default(false),
  isDemo: boolean('is_demo').notNull().default(true),
  featured: boolean('featured').notNull().default(false),
  createdAt: timestamp('created_at').defaultNow(),
});

export const temples = pgTable('temples', {
  id: serial('id').primaryKey(),
  slug: text('slug').notNull().unique(),
  nameEn: text('name_en').notNull(),
  nameTe: text('name_te').notNull(),
  deityEn: text('deity_en').notNull(),
  deityTe: text('deity_te').notNull(),
  district: text('district').notNull(),
  village: text('village').notNull(),
  historyEn: text('history_en').notNull(),
  historyTe: text('history_te').notNull(),
  significanceEn: text('significance_en').notNull(),
  significanceTe: text('significance_te').notNull(),
  timingsNote: text('timings_note').notNull().default('Pending admin verification'),
  festivals: text('festivals'),
  visitorInfo: text('visitor_info'),
  imageUrl: text('image_url'),
  lat: doublePrecision('lat'),
  lng: doublePrecision('lng'),
  isVerified: boolean('is_verified').notNull().default(false),
  isDemo: boolean('is_demo').notNull().default(true),
  createdAt: timestamp('created_at').defaultNow(),
});

export const foodPlaces = pgTable('food_places', {
  id: serial('id').primaryKey(),
  slug: text('slug').notNull().unique(),
  nameEn: text('name_en').notNull(),
  nameTe: text('name_te').notNull(),
  dishHighlight: text('dish_highlight').notNull(),
  category: text('category').notNull(),
  district: text('district').notNull(),
  village: text('village').notNull(),
  descriptionEn: text('description_en').notNull(),
  descriptionTe: text('description_te').notNull(),
  priceRangeNote: text('price_range_note').notNull().default('Verify locally'),
  contactNote: text('contact_note').notNull().default('Pending admin verification'),
  imageUrl: text('image_url'),
  lat: doublePrecision('lat'),
  lng: doublePrecision('lng'),
  isVerified: boolean('is_verified').notNull().default(false),
  isDemo: boolean('is_demo').notNull().default(true),
  createdAt: timestamp('created_at').defaultNow(),
});

export const itineraries = pgTable('itineraries', {
  id: serial('id').primaryKey(),
  slug: text('slug').notNull().unique(),
  titleEn: text('title_en').notNull(),
  titleTe: text('title_te').notNull(),
  tourType: text('tour_type').notNull(),
  districtFocus: text('district_focus').notNull(),
  durationLabel: text('duration_label').notNull(),
  distanceNote: text('distance_note').notNull().default('Verify exact route distance on map'),
  summaryEn: text('summary_en').notNull(),
  summaryTe: text('summary_te').notNull(),
  stopsJson: text('stops_json').notNull(),
  isDemo: boolean('is_demo').notNull().default(true),
  createdAt: timestamp('created_at').defaultNow(),
});

export const photos = pgTable('photos', {
  id: serial('id').primaryKey(),
  userId: integer('user_id').references(() => users.id, { onDelete: 'set null' }),
  photographerName: text('photographer_name').notNull(),
  village: text('village').notNull(),
  district: text('district').notNull(),
  locationName: text('location_name').notNull(),
  category: text('category').notNull(),
  title: text('title').notNull(),
  description: text('description').notNull(),
  imageUrl: text('image_url').notNull(),
  lat: doublePrecision('lat'),
  lng: doublePrecision('lng'),
  locationVerified: boolean('location_verified').notNull().default(false),
  year: integer('year'),
  copyrightAccepted: boolean('copyright_accepted').notNull().default(true),
  status: text('status').notNull().default('pending'),
  isPhotoOfWeek: boolean('is_photo_of_week').notNull().default(false),
  likesCount: integer('likes_count').notNull().default(0),
  isDemo: boolean('is_demo').notNull().default(false),
  createdAt: timestamp('created_at').defaultNow(),
});

export const photoLikes = pgTable(
  'photo_likes',
  {
    id: serial('id').primaryKey(),
    photoId: integer('photo_id')
      .references(() => photos.id, { onDelete: 'cascade' })
      .notNull(),
    userId: integer('user_id')
      .references(() => users.id, { onDelete: 'cascade' })
      .notNull(),
    createdAt: timestamp('created_at').defaultNow(),
  },
  (table) => [uniqueIndex('photo_likes_photo_user_idx').on(table.photoId, table.userId)],
);

export const comments = pgTable('comments', {
  id: serial('id').primaryKey(),
  photoId: integer('photo_id')
    .references(() => photos.id, { onDelete: 'cascade' })
    .notNull(),
  userId: integer('user_id')
    .references(() => users.id, { onDelete: 'cascade' })
    .notNull(),
  authorName: text('author_name').notNull(),
  body: text('body').notNull(),
  status: text('status').notNull().default('visible'),
  createdAt: timestamp('created_at').defaultNow(),
});

export const reports = pgTable('reports', {
  id: serial('id').primaryKey(),
  photoId: integer('photo_id').references(() => photos.id, { onDelete: 'set null' }),
  reporterUserId: integer('reporter_user_id').references(() => users.id, { onDelete: 'set null' }),
  reporterEmail: text('reporter_email'),
  reportType: text('report_type').notNull(),
  reason: text('reason').notNull(),
  status: text('status').notNull().default('open'),
  createdAt: timestamp('created_at').defaultNow(),
});

export const stories = pgTable('stories', {
  id: serial('id').primaryKey(),
  userId: integer('user_id').references(() => users.id, { onDelete: 'set null' }),
  authorName: text('author_name').notNull(),
  title: text('title').notNull(),
  village: text('village').notNull(),
  district: text('district').notNull(),
  category: text('category').notNull(),
  content: text('content').notNull(),
  imageUrl: text('image_url'),
  status: text('status').notNull().default('pending'),
  isDemo: boolean('is_demo').notNull().default(false),
  createdAt: timestamp('created_at').defaultNow(),
});

export const events = pgTable('events', {
  id: serial('id').primaryKey(),
  titleEn: text('title_en').notNull(),
  titleTe: text('title_te').notNull(),
  eventType: text('event_type').notNull(),
  sankrantiDay: text('sankranti_day'),
  district: text('district').notNull(),
  place: text('place').notNull(),
  dateNote: text('date_note').notNull().default('Date to be announced'),
  organizerNote: text('organizer_note').notNull().default('Pending verification'),
  descriptionEn: text('description_en').notNull(),
  descriptionTe: text('description_te').notNull(),
  imageUrl: text('image_url'),
  isUpcoming: boolean('is_upcoming').notNull().default(true),
  isDemo: boolean('is_demo').notNull().default(true),
  createdAt: timestamp('created_at').defaultNow(),
});

export const siteSettings = pgTable('site_settings', {
  id: serial('id').primaryKey(),
  key: text('key').notNull().unique(),
  value: text('value').notNull(),
  updatedAt: timestamp('updated_at').defaultNow(),
});

// ─── FEATURE 2: ORIGINAL GODAVARI KNOWLEDGE HUB ───
export const knowledgeEntries = pgTable('knowledge_entries', {
  id: serial('id').primaryKey(),
  district: text('district').notNull(),
  mandal: text('mandal').notNull().default('Pending verification'),
  village: text('village').notNull(),
  nameEn: text('name_en').notNull(),
  nameTe: text('name_te').notNull().default(''),
  category: text('category').notNull(),
  descriptionEn: text('description_en').notNull(),
  descriptionTe: text('description_te').notNull().default(''),
  lat: doublePrecision('lat'),
  lng: doublePrecision('lng'),
  address: text('address').notNull().default('Information not verified'),
  photoUrl: text('photo_url'),
  history: text('history').notNull().default('Information not verified'),
  visitingInfo: text('visiting_info').notNull().default('Information not verified'),
  facilities: text('facilities').notNull().default('Information not verified'),
  nearbyPlaces: text('nearby_places').notNull().default(''),
  transportDetails: text('transport_details').notNull().default('Information not verified'),
  sourceRef: text('source_ref').notNull().default('Demo placeholder — verify locally'),
  verificationStatus: text('verification_status').notNull().default('Needs Review'),
  isHiddenGem: boolean('is_hidden_gem').notNull().default(false),
  lastUpdatedAt: timestamp('last_updated_at').defaultNow(),
  createdAt: timestamp('created_at').defaultNow(),
});

export const knowledgeSuggestions = pgTable('knowledge_suggestions', {
  id: serial('id').primaryKey(),
  entryId: integer('entry_id').references(() => knowledgeEntries.id, { onDelete: 'set null' }),
  submitterUserId: integer('submitter_user_id').references(() => users.id, { onDelete: 'set null' }),
  submitterName: text('submitter_name').notNull(),
  submitterEmail: text('submitter_email'),
  suggestionType: text('suggestion_type').notNull(),
  payloadJson: text('payload_json').notNull(),
  note: text('note').notNull().default(''),
  status: text('status').notNull().default('pending'),
  createdAt: timestamp('created_at').defaultNow(),
});

// ─── FEATURE 3: GODAVARI SITHRALU DIGITAL ARCHIVE (ADMIN-ONLY) ───
export const archiveAlbums = pgTable('archive_albums', {
  id: serial('id').primaryKey(),
  slug: text('slug').notNull().unique(),
  titleEn: text('title_en').notNull(),
  titleTe: text('title_te').notNull().default(''),
  description: text('description').notNull().default(''),
  coverUrl: text('cover_url'),
  isSystem: boolean('is_system').notNull().default(false),
  createdAt: timestamp('created_at').defaultNow(),
});

export const archiveItems = pgTable('archive_items', {
  id: serial('id').primaryKey(),
  sourceMethod: text('source_method').notNull().default('bulk_upload'),
  mediaType: text('media_type').notNull().default('image'),
  originalFilename: text('original_filename').notNull(),
  fileHash: text('file_hash').notNull(),
  mediaUrl: text('media_url').notNull(),
  thumbnailUrl: text('thumbnail_url'),
  caption: text('caption').notNull().default(''),
  descEn: text('desc_en').notNull().default(''),
  descTe: text('desc_te').notNull().default(''),
  tagsJson: text('tags_json').notNull().default('["Uncategorized"]'),
  aiSuggestedTagsJson: text('ai_suggested_tags_json'),
  aiSuggestedLocation: text('ai_suggested_location'),
  aiConfidenceNote: text('ai_confidence_note'),
  village: text('village').notNull().default(''),
  mandal: text('mandal').notNull().default(''),
  district: text('district').notNull().default(''),
  lat: doublePrecision('lat'),
  lng: doublePrecision('lng'),
  takenAt: text('taken_at'),
  year: integer('year'),
  instagramPermalink: text('instagram_permalink'),
  albumId: integer('album_id').references(() => archiveAlbums.id, { onDelete: 'set null' }),
  isFeatured: boolean('is_featured').notNull().default(false),
  isPublished: boolean('is_published').notNull().default(false),
  reviewStatus: text('review_status').notNull().default('imported'),
  copyrightOwner: text('copyright_owner').notNull().default('Godavari Sithralu'),
  createdAt: timestamp('created_at').defaultNow(),
});

// ─── FEATURE 6: GODAVARI LOCAL EXPERIENCE DIRECTORY ───
export const localExperiences = pgTable('local_experiences', {
  id: serial('id').primaryKey(),
  serviceType: text('service_type').notNull(),
  nameEn: text('name_en').notNull(),
  nameTe: text('name_te').notNull().default(''),
  district: text('district').notNull(),
  village: text('village').notNull(),
  description: text('description').notNull(),
  contactInfo: text('contact_info').notNull().default('Information not verified'),
  hoursNote: text('hours_note').notNull().default('Information not verified'),
  priceNote: text('price_note').notNull().default('Information not verified'),
  lat: doublePrecision('lat'),
  lng: doublePrecision('lng'),
  imageUrl: text('image_url'),
  submittedByUserId: integer('submitted_by_user_id').references(() => users.id, { onDelete: 'set null' }),
  verificationStatus: text('verification_status').notNull().default('pending'),
  isDemo: boolean('is_demo').notNull().default(false),
  createdAt: timestamp('created_at').defaultNow(),
});

// ─── FEATURE 1: SAVED SMART TRIP PLANS ───
export const plannedTrips = pgTable('planned_trips', {
  id: serial('id').primaryKey(),
  userId: integer('user_id').references(() => users.id, { onDelete: 'set null' }),
  title: text('title').notNull(),
  inputsJson: text('inputs_json').notNull(),
  itineraryJson: text('itinerary_json').notNull(),
  createdAt: timestamp('created_at').defaultNow(),
});
