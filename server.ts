import dotenv from 'dotenv';
dotenv.config();

import express, { type Request, type Response } from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { and, desc, eq, ilike, or, sql } from 'drizzle-orm';
import { z } from 'zod';
import { createServer as createViteServer } from 'vite';
import { db } from './src/db/index.ts';
import {
  comments,
  events,
  foodPlaces,
  itineraries,
  photoLikes,
  photos,
  places,
  reports,
  siteSettings,
  stories,
  temples,
  users,
} from './src/db/schema.ts';
import { ensureSeedData } from './src/db/seed.ts';
import { advancedRouter } from './src/server/routes-advanced.ts';
import {
  optionalAuth,
  requireAdmin,
  requireAuth,
  type AuthRequest,
} from './src/middleware/auth.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
app.use(express.json({ limit: '35mb' }));

let seedDone = false;
async function lazySeed(): Promise<void> {
  if (seedDone) return;
  try {
    await ensureSeedData();
    seedDone = true;
  } catch (err) {
    console.error('Lazy seed failed:', err);
  }
}

app.use('/api', async (_req, _res, next) => {
  await lazySeed();
  next();
});

const safeImageSchema = z
  .string()
  .min(1)
  .max(4_500_000)
  .refine(
    (v) =>
      v.startsWith('data:image/jpeg;base64,') ||
      v.startsWith('data:image/png;base64,') ||
      v.startsWith('data:image/webp;base64,') ||
      v.startsWith('/src/assets/') ||
      v.startsWith('/assets/') ||
      v.startsWith('https://'),
    { message: 'Image must be a valid JPEG, PNG, WebP upload or HTTPS/local asset path.' },
  );

// ─────────────────────────────────────────────
// PUBLIC BOOTSTRAP / SETTINGS
// ─────────────────────────────────────────────
app.get('/api/settings', async (_req: Request, res: Response) => {
  try {
    const rows = await db.select().from(siteSettings);
    const settingsMap: Record<string, string> = {};
    for (const row of rows) {
      settingsMap[row.key] = row.value;
    }
    res.json({ settings: settingsMap });
  } catch (err) {
    console.error('Failed to load settings:', err);
    res.status(500).json({ error: 'Unable to load site settings.' });
  }
});

// ─────────────────────────────────────────────
// AUTH / CURRENT USER PROFILE
// ─────────────────────────────────────────────
app.get('/api/me', requireAuth, async (req: AuthRequest, res: Response) => {
  try {
    const u = req.dbUser!;
    const myPhotos = await db
      .select()
      .from(photos)
      .where(eq(photos.userId, u.id))
      .orderBy(desc(photos.createdAt));
    const myStories = await db
      .select()
      .from(stories)
      .where(eq(stories.userId, u.id))
      .orderBy(desc(stories.createdAt));
    const myLikes = await db
      .select({ photoId: photoLikes.photoId })
      .from(photoLikes)
      .where(eq(photoLikes.userId, u.id));

    res.json({
      user: u,
      myPhotos,
      myStories,
      likedPhotoIds: myLikes.map((l) => l.photoId),
    });
  } catch (err) {
    console.error('Failed to load user profile:', err);
    res.status(500).json({ error: 'Unable to load profile.' });
  }
});

const profileUpdateSchema = z.object({
  displayName: z.string().trim().min(2).max(80).optional(),
  village: z.string().trim().max(80).optional(),
  district: z.string().trim().max(60).optional(),
  bio: z.string().trim().max(400).optional(),
  photoUrl: safeImageSchema.optional(),
});

app.put('/api/me', requireAuth, async (req: AuthRequest, res: Response) => {
  const parsed = profileUpdateSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message ?? 'Invalid profile data.' });
    return;
  }
  try {
    const [updated] = await db
      .update(users)
      .set(parsed.data)
      .where(eq(users.id, req.dbUser!.id))
      .returning();
    res.json({ user: updated });
  } catch (err) {
    console.error('Profile update failed:', err);
    res.status(500).json({ error: 'Unable to update profile.' });
  }
});

// ─────────────────────────────────────────────
// PLACES
// ─────────────────────────────────────────────
app.get('/api/places', async (req: Request, res: Response) => {
  try {
    const district = typeof req.query.district === 'string' ? req.query.district.trim() : '';
    const category = typeof req.query.category === 'string' ? req.query.category.trim() : '';
    const q = typeof req.query.q === 'string' ? req.query.q.trim() : '';

    const conditions = [];
    if (district && district !== 'all') conditions.push(eq(places.district, district));
    if (category && category !== 'all') conditions.push(eq(places.category, category));
    if (q) {
      conditions.push(
        or(
          ilike(places.titleEn, `%${q}%`),
          ilike(places.titleTe, `%${q}%`),
          ilike(places.village, `%${q}%`),
          ilike(places.descriptionEn, `%${q}%`),
        ),
      );
    }

    const rows =
      conditions.length > 0
        ? await db.select().from(places).where(and(...conditions)).orderBy(desc(places.featured), desc(places.id))
        : await db.select().from(places).orderBy(desc(places.featured), desc(places.id));
    res.json({ places: rows });
  } catch (err) {
    console.error('Places query failed:', err);
    res.status(500).json({ error: 'Unable to load destinations.' });
  }
});

// ─────────────────────────────────────────────
// TEMPLES
// ─────────────────────────────────────────────
app.get('/api/temples', async (req: Request, res: Response) => {
  try {
    const district = typeof req.query.district === 'string' ? req.query.district.trim() : '';
    const q = typeof req.query.q === 'string' ? req.query.q.trim() : '';
    const conditions = [];
    if (district && district !== 'all') conditions.push(eq(temples.district, district));
    if (q) {
      conditions.push(
        or(
          ilike(temples.nameEn, `%${q}%`),
          ilike(temples.nameTe, `%${q}%`),
          ilike(temples.deityEn, `%${q}%`),
          ilike(temples.village, `%${q}%`),
        ),
      );
    }
    const rows =
      conditions.length > 0
        ? await db.select().from(temples).where(and(...conditions)).orderBy(desc(temples.id))
        : await db.select().from(temples).orderBy(desc(temples.id));
    res.json({ temples: rows });
  } catch (err) {
    console.error('Temples query failed:', err);
    res.status(500).json({ error: 'Unable to load temples.' });
  }
});

// ─────────────────────────────────────────────
// FOOD PLACES
// ─────────────────────────────────────────────
app.get('/api/food', async (req: Request, res: Response) => {
  try {
    const district = typeof req.query.district === 'string' ? req.query.district.trim() : '';
    const category = typeof req.query.category === 'string' ? req.query.category.trim() : '';
    const conditions = [];
    if (district && district !== 'all') conditions.push(eq(foodPlaces.district, district));
    if (category && category !== 'all') conditions.push(eq(foodPlaces.category, category));
    const rows =
      conditions.length > 0
        ? await db.select().from(foodPlaces).where(and(...conditions)).orderBy(desc(foodPlaces.id))
        : await db.select().from(foodPlaces).orderBy(desc(foodPlaces.id));
    res.json({ food: rows });
  } catch (err) {
    console.error('Food query failed:', err);
    res.status(500).json({ error: 'Unable to load food guide.' });
  }
});

// ─────────────────────────────────────────────
// ITINERARIES
// ─────────────────────────────────────────────
app.get('/api/itineraries', async (_req: Request, res: Response) => {
  try {
    const rows = await db.select().from(itineraries).orderBy(itineraries.id);
    res.json({ itineraries: rows });
  } catch (err) {
    console.error('Itineraries query failed:', err);
    res.status(500).json({ error: 'Unable to load itineraries.' });
  }
});

// ─────────────────────────────────────────────
// EVENTS & SANKRANTI
// ─────────────────────────────────────────────
app.get('/api/events', async (req: Request, res: Response) => {
  try {
    const type = typeof req.query.type === 'string' ? req.query.type.trim() : '';
    const rows =
      type && type !== 'all'
        ? await db.select().from(events).where(eq(events.eventType, type)).orderBy(desc(events.isUpcoming), desc(events.id))
        : await db.select().from(events).orderBy(desc(events.isUpcoming), desc(events.id));
    res.json({ events: rows });
  } catch (err) {
    console.error('Events query failed:', err);
    res.status(500).json({ error: 'Unable to load events.' });
  }
});

// ─────────────────────────────────────────────
// COMMUNITY PHOTO GALLERY
// ─────────────────────────────────────────────
app.get('/api/photos', optionalAuth, async (req: AuthRequest, res: Response) => {
  try {
    const category = typeof req.query.category === 'string' ? req.query.category.trim() : '';
    const district = typeof req.query.district === 'string' ? req.query.district.trim() : '';
    const q = typeof req.query.q === 'string' ? req.query.q.trim() : '';

    const conditions = [eq(photos.status, 'approved')];
    if (category && category !== 'all') conditions.push(eq(photos.category, category));
    if (district && district !== 'all') conditions.push(eq(photos.district, district));
    if (q) {
      conditions.push(
        or(
          ilike(photos.title, `%${q}%`),
          ilike(photos.photographerName, `%${q}%`),
          ilike(photos.village, `%${q}%`),
          ilike(photos.locationName, `%${q}%`),
          ilike(photos.description, `%${q}%`),
        )!,
      );
    }

    const rows = await db
      .select()
      .from(photos)
      .where(and(...conditions))
      .orderBy(desc(photos.isPhotoOfWeek), desc(photos.createdAt));

    let likedIds: number[] = [];
    if (req.dbUser) {
      const likes = await db
        .select({ photoId: photoLikes.photoId })
        .from(photoLikes)
        .where(eq(photoLikes.userId, req.dbUser.id));
      likedIds = likes.map((l) => l.photoId);
    }

    res.json({ photos: rows, likedIds });
  } catch (err) {
    console.error('Photos query failed:', err);
    res.status(500).json({ error: 'Unable to load gallery photos.' });
  }
});

const photoUploadSchema = z.object({
  title: z.string().trim().min(3).max(120),
  photographerName: z.string().trim().min(2).max(80),
  village: z.string().trim().min(2).max(80),
  district: z.enum(['Konaseema', 'East Godavari', 'West Godavari']),
  locationName: z.string().trim().min(2).max(120),
  category: z.enum([
    'nature',
    'temples',
    'rivers',
    'sunsets',
    'beaches',
    'village_life',
    'festivals',
    'sankranti',
    'food',
    'culture',
    'heritage',
  ]),
  description: z.string().trim().min(8).max(800),
  copyrightAccepted: z.literal(true),
  images: z.array(safeImageSchema).min(1).max(5),
  lat: z.number().min(-90).max(90).nullable().optional(),
  lng: z.number().min(-180).max(180).nullable().optional(),
  year: z.number().int().min(1980).max(2035).nullable().optional(),
});

app.post('/api/photos', requireAuth, async (req: AuthRequest, res: Response) => {
  const parsed = photoUploadSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message ?? 'Invalid photo submission.' });
    return;
  }
  try {
    const data = parsed.data;
    const hasCoords = data.lat != null && data.lng != null;
    const inserted = [];
    for (let i = 0; i < data.images.length; i++) {
      const titleSuffix = data.images.length > 1 ? ` (${i + 1})` : '';
      const [row] = await db
        .insert(photos)
        .values({
          userId: req.dbUser!.id,
          photographerName: data.photographerName,
          village: data.village,
          district: data.district,
          locationName: data.locationName,
          category: data.category,
          title: `${data.title}${titleSuffix}`,
          description: data.description,
          imageUrl: data.images[i],
          lat: hasCoords ? data.lat : null,
          lng: hasCoords ? data.lng : null,
          locationVerified: false,
          year: data.year ?? new Date().getFullYear(),
          copyrightAccepted: true,
          status: 'pending',
          isPhotoOfWeek: false,
          likesCount: 0,
          isDemo: false,
        })
        .returning();
      inserted.push(row);
    }
    res.status(201).json({
      photos: inserted,
      message: `${inserted.length} photograph(s) submitted for administrator approval.`,
    });
  } catch (err) {
    console.error('Photo upload failed:', err);
    res.status(500).json({ error: 'Unable to submit photographs.' });
  }
});

app.post('/api/photos/:id/like', requireAuth, async (req: AuthRequest, res: Response) => {
  const photoId = Number(req.params.id);
  if (!Number.isInteger(photoId) || photoId <= 0) {
    res.status(400).json({ error: 'Invalid photo ID.' });
    return;
  }
  try {
    const existing = await db
      .select()
      .from(photoLikes)
      .where(and(eq(photoLikes.photoId, photoId), eq(photoLikes.userId, req.dbUser!.id)))
      .limit(1);

    let liked = false;
    if (existing[0]) {
      await db.delete(photoLikes).where(eq(photoLikes.id, existing[0].id));
      await db
        .update(photos)
        .set({ likesCount: sql`GREATEST(${photos.likesCount} - 1, 0)` })
        .where(eq(photos.id, photoId));
    } else {
      await db.insert(photoLikes).values({ photoId, userId: req.dbUser!.id });
      await db
        .update(photos)
        .set({ likesCount: sql`${photos.likesCount} + 1` })
        .where(eq(photos.id, photoId));
      liked = true;
    }

    const [updated] = await db.select({ likesCount: photos.likesCount }).from(photos).where(eq(photos.id, photoId));
    res.json({ liked, likesCount: updated?.likesCount ?? 0 });
  } catch (err) {
    console.error('Toggle like failed:', err);
    res.status(500).json({ error: 'Unable to update like.' });
  }
});

app.get('/api/photos/:id/comments', async (req: Request, res: Response) => {
  const photoId = Number(req.params.id);
  if (!Number.isInteger(photoId) || photoId <= 0) {
    res.status(400).json({ error: 'Invalid photo ID.' });
    return;
  }
  try {
    const rows = await db
      .select()
      .from(comments)
      .where(and(eq(comments.photoId, photoId), eq(comments.status, 'visible')))
      .orderBy(desc(comments.createdAt));
    res.json({ comments: rows });
  } catch (err) {
    console.error('Comments load failed:', err);
    res.status(500).json({ error: 'Unable to load comments.' });
  }
});

app.post('/api/photos/:id/comments', requireAuth, async (req: AuthRequest, res: Response) => {
  const photoId = Number(req.params.id);
  const parsed = z.object({ body: z.string().trim().min(2).max(500) }).safeParse(req.body);
  if (!Number.isInteger(photoId) || photoId <= 0 || !parsed.success) {
    res.status(400).json({ error: 'Please write a short comment (2–500 characters).' });
    return;
  }
  try {
    const [row] = await db
      .insert(comments)
      .values({
        photoId,
        userId: req.dbUser!.id,
        authorName: req.dbUser!.displayName ?? req.dbUser!.email.split('@')[0],
        body: parsed.data.body,
        status: 'visible',
      })
      .returning();
    res.status(201).json({ comment: row });
  } catch (err) {
    console.error('Comment creation failed:', err);
    res.status(500).json({ error: 'Unable to post comment.' });
  }
});

const reportSchema = z.object({
  photoId: z.number().int().positive().nullable().optional(),
  reporterEmail: z.string().trim().email().optional().or(z.literal('')),
  reportType: z.enum(['inappropriate', 'copyright', 'removal', 'inaccuracy']),
  reason: z.string().trim().min(8).max(800),
});

app.post('/api/reports', optionalAuth, async (req: AuthRequest, res: Response) => {
  const parsed = reportSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message ?? 'Invalid report submission.' });
    return;
  }
  try {
    const [row] = await db
      .insert(reports)
      .values({
        photoId: parsed.data.photoId ?? null,
        reporterUserId: req.dbUser?.id ?? null,
        reporterEmail: parsed.data.reporterEmail || req.dbUser?.email || null,
        reportType: parsed.data.reportType,
        reason: parsed.data.reason,
        status: 'open',
      })
      .returning();
    res.status(201).json({ report: row, message: 'Thank you. Our moderation team will review your request.' });
  } catch (err) {
    console.error('Report failed:', err);
    res.status(500).json({ error: 'Unable to submit report.' });
  }
});

// ─────────────────────────────────────────────
// STORIES
// ─────────────────────────────────────────────
app.get('/api/stories', async (req: Request, res: Response) => {
  try {
    const district = typeof req.query.district === 'string' ? req.query.district.trim() : '';
    const conditions = [eq(stories.status, 'approved')];
    if (district && district !== 'all') conditions.push(eq(stories.district, district));
    const rows = await db
      .select()
      .from(stories)
      .where(and(...conditions))
      .orderBy(desc(stories.createdAt));
    res.json({ stories: rows });
  } catch (err) {
    console.error('Stories query failed:', err);
    res.status(500).json({ error: 'Unable to load stories.' });
  }
});

const storySubmitSchema = z.object({
  title: z.string().trim().min(4).max(150),
  authorName: z.string().trim().min(2).max(80),
  village: z.string().trim().min(2).max(80),
  district: z.enum(['Konaseema', 'East Godavari', 'West Godavari']),
  category: z.string().trim().min(2).max(60),
  content: z.string().trim().min(25).max(5000),
  imageUrl: safeImageSchema.nullable().optional(),
});

app.post('/api/stories', requireAuth, async (req: AuthRequest, res: Response) => {
  const parsed = storySubmitSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message ?? 'Invalid story data.' });
    return;
  }
  try {
    const [row] = await db
      .insert(stories)
      .values({
        userId: req.dbUser!.id,
        authorName: parsed.data.authorName,
        title: parsed.data.title,
        village: parsed.data.village,
        district: parsed.data.district,
        category: parsed.data.category,
        content: parsed.data.content,
        imageUrl: parsed.data.imageUrl ?? null,
        status: 'pending',
        isDemo: false,
      })
      .returning();
    res.status(201).json({ story: row, message: 'Story submitted for administrator review.' });
  } catch (err) {
    console.error('Story submission failed:', err);
    res.status(500).json({ error: 'Unable to submit story.' });
  }
});

// ─────────────────────────────────────────────
// ADMIN DASHBOARD API (Strict RBAC)
// ─────────────────────────────────────────────
app.get('/api/admin/overview', requireAdmin, async (_req: AuthRequest, res: Response) => {
  try {
    const [allPhotos, allStories, allReports, allComments, allUsers, allPlaces, allTemples, allFood, allEvents, allSettings] =
      await Promise.all([
        db.select().from(photos).orderBy(desc(photos.createdAt)),
        db.select().from(stories).orderBy(desc(stories.createdAt)),
        db.select().from(reports).orderBy(desc(reports.createdAt)),
        db.select().from(comments).orderBy(desc(comments.createdAt)),
        db.select().from(users).orderBy(desc(users.createdAt)),
        db.select().from(places).orderBy(desc(places.id)),
        db.select().from(temples).orderBy(desc(temples.id)),
        db.select().from(foodPlaces).orderBy(desc(foodPlaces.id)),
        db.select().from(events).orderBy(desc(events.id)),
        db.select().from(siteSettings),
      ]);

    res.json({
      photos: allPhotos,
      stories: allStories,
      reports: allReports,
      comments: allComments,
      users: allUsers,
      places: allPlaces,
      temples: allTemples,
      food: allFood,
      events: allEvents,
      settings: Object.fromEntries(allSettings.map((s) => [s.key, s.value])),
    });
  } catch (err) {
    console.error('Admin overview failed:', err);
    res.status(500).json({ error: 'Unable to load admin data.' });
  }
});

app.patch('/api/admin/photos/:id', requireAdmin, async (req: AuthRequest, res: Response) => {
  const id = Number(req.params.id);
  const parsed = z
    .object({
      status: z.enum(['pending', 'approved', 'rejected']).optional(),
      isPhotoOfWeek: z.boolean().optional(),
    })
    .safeParse(req.body);
  if (!Number.isInteger(id) || id <= 0 || !parsed.success) {
    res.status(400).json({ error: 'Invalid photo update payload.' });
    return;
  }
  try {
    if (parsed.data.isPhotoOfWeek === true) {
      await db.update(photos).set({ isPhotoOfWeek: false });
    }
    const [updated] = await db.update(photos).set(parsed.data).where(eq(photos.id, id)).returning();
    res.json({ photo: updated });
  } catch (err) {
    console.error('Admin photo patch failed:', err);
    res.status(500).json({ error: 'Unable to update photo.' });
  }
});

app.delete('/api/admin/photos/:id', requireAdmin, async (req: AuthRequest, res: Response) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id <= 0) {
    res.status(400).json({ error: 'Invalid photo ID.' });
    return;
  }
  try {
    await db.delete(photos).where(eq(photos.id, id));
    res.json({ ok: true });
  } catch (err) {
    console.error('Admin photo delete failed:', err);
    res.status(500).json({ error: 'Unable to delete photo.' });
  }
});

app.patch('/api/admin/stories/:id', requireAdmin, async (req: AuthRequest, res: Response) => {
  const id = Number(req.params.id);
  const parsed = z.object({ status: z.enum(['pending', 'approved', 'rejected']) }).safeParse(req.body);
  if (!Number.isInteger(id) || id <= 0 || !parsed.success) {
    res.status(400).json({ error: 'Invalid story update.' });
    return;
  }
  try {
    const [updated] = await db.update(stories).set(parsed.data).where(eq(stories.id, id)).returning();
    res.json({ story: updated });
  } catch (err) {
    console.error('Admin story patch failed:', err);
    res.status(500).json({ error: 'Unable to update story.' });
  }
});

app.patch('/api/admin/reports/:id', requireAdmin, async (req: AuthRequest, res: Response) => {
  const id = Number(req.params.id);
  const parsed = z.object({ status: z.enum(['open', 'resolved', 'dismissed']) }).safeParse(req.body);
  if (!Number.isInteger(id) || id <= 0 || !parsed.success) {
    res.status(400).json({ error: 'Invalid report update.' });
    return;
  }
  try {
    const [updated] = await db.update(reports).set(parsed.data).where(eq(reports.id, id)).returning();
    res.json({ report: updated });
  } catch (err) {
    console.error('Admin report patch failed:', err);
    res.status(500).json({ error: 'Unable to update report.' });
  }
});

app.patch('/api/admin/comments/:id', requireAdmin, async (req: AuthRequest, res: Response) => {
  const id = Number(req.params.id);
  const parsed = z.object({ status: z.enum(['visible', 'hidden']) }).safeParse(req.body);
  if (!Number.isInteger(id) || id <= 0 || !parsed.success) {
    res.status(400).json({ error: 'Invalid comment update.' });
    return;
  }
  try {
    const [updated] = await db.update(comments).set(parsed.data).where(eq(comments.id, id)).returning();
    res.json({ comment: updated });
  } catch (err) {
    console.error('Admin comment patch failed:', err);
    res.status(500).json({ error: 'Unable to update comment.' });
  }
});

app.patch('/api/admin/users/:id/role', requireAdmin, async (req: AuthRequest, res: Response) => {
  const id = Number(req.params.id);
  const parsed = z.object({ role: z.enum(['member', 'admin']) }).safeParse(req.body);
  if (!Number.isInteger(id) || id <= 0 || !parsed.success) {
    res.status(400).json({ error: 'Invalid user role update.' });
    return;
  }
  try {
    const [updated] = await db.update(users).set({ role: parsed.data.role }).where(eq(users.id, id)).returning();
    res.json({ user: updated });
  } catch (err) {
    console.error('Admin user role update failed:', err);
    res.status(500).json({ error: 'Unable to update user role.' });
  }
});

const adminPlaceSchema = z.object({
  titleEn: z.string().trim().min(2).max(120),
  titleTe: z.string().trim().min(1).max(120),
  category: z.string().trim().min(2).max(40),
  district: z.enum(['Konaseema', 'East Godavari', 'West Godavari']),
  village: z.string().trim().min(2).max(100),
  descriptionEn: z.string().trim().min(8).max(1000),
  descriptionTe: z.string().trim().min(2).max(1000),
  facilities: z.string().trim().max(400).optional(),
  travelTips: z.string().trim().max(400).optional(),
  lat: z.number().min(-90).max(90).nullable().optional(),
  lng: z.number().min(-180).max(180).nullable().optional(),
  isVerified: z.boolean().optional(),
});

app.post('/api/admin/places', requireAdmin, async (req: AuthRequest, res: Response) => {
  const parsed = adminPlaceSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message ?? 'Invalid place payload.' });
    return;
  }
  try {
    const slug = `${parsed.data.titleEn.toLowerCase().replace(/[^a-z0-9]+/g, '-').slice(0, 50)}-${Date.now()}`;
    const [row] = await db
      .insert(places)
      .values({
        ...parsed.data,
        slug,
        imageUrl: '/src/assets/images/hero_konaseema_backwaters_1798562092742.jpg',
        isDemo: false,
        isVerified: parsed.data.isVerified ?? true,
      })
      .returning();
    res.status(201).json({ place: row });
  } catch (err) {
    console.error('Admin create place failed:', err);
    res.status(500).json({ error: 'Unable to add place.' });
  }
});

app.delete('/api/admin/places/:id', requireAdmin, async (req: AuthRequest, res: Response) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id <= 0) {
    res.status(400).json({ error: 'Invalid ID.' });
    return;
  }
  await db.delete(places).where(eq(places.id, id));
  res.json({ ok: true });
});

const adminTempleSchema = z.object({
  nameEn: z.string().trim().min(2).max(140),
  nameTe: z.string().trim().min(1).max(140),
  deityEn: z.string().trim().min(2).max(120),
  deityTe: z.string().trim().min(1).max(120),
  district: z.enum(['Konaseema', 'East Godavari', 'West Godavari']),
  village: z.string().trim().min(2).max(100),
  historyEn: z.string().trim().min(8).max(1500),
  historyTe: z.string().trim().min(2).max(1500),
  significanceEn: z.string().trim().min(4).max(800),
  significanceTe: z.string().trim().min(2).max(800),
  timingsNote: z.string().trim().max(300).optional(),
  festivals: z.string().trim().max(400).optional(),
  visitorInfo: z.string().trim().max(400).optional(),
  lat: z.number().min(-90).max(90).nullable().optional(),
  lng: z.number().min(-180).max(180).nullable().optional(),
  isVerified: z.boolean().optional(),
});

app.post('/api/admin/temples', requireAdmin, async (req: AuthRequest, res: Response) => {
  const parsed = adminTempleSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message ?? 'Invalid temple payload.' });
    return;
  }
  try {
    const slug = `${parsed.data.nameEn.toLowerCase().replace(/[^a-z0-9]+/g, '-').slice(0, 50)}-${Date.now()}`;
    const [row] = await db
      .insert(temples)
      .values({
        ...parsed.data,
        slug,
        timingsNote: parsed.data.timingsNote || 'Pending admin verification',
        imageUrl: '/src/assets/images/temple_godavari_gopuram_1798562092463.jpg',
        isDemo: false,
        isVerified: parsed.data.isVerified ?? true,
      })
      .returning();
    res.status(201).json({ temple: row });
  } catch (err) {
    console.error('Admin create temple failed:', err);
    res.status(500).json({ error: 'Unable to add temple.' });
  }
});

app.delete('/api/admin/temples/:id', requireAdmin, async (req: AuthRequest, res: Response) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id <= 0) {
    res.status(400).json({ error: 'Invalid ID.' });
    return;
  }
  await db.delete(temples).where(eq(temples.id, id));
  res.json({ ok: true });
});

const adminEventSchema = z.object({
  titleEn: z.string().trim().min(3).max(140),
  titleTe: z.string().trim().min(1).max(140),
  eventType: z.enum(['festival', 'sankranti', 'cultural', 'tourism', 'photography']),
  sankrantiDay: z.enum(['Bhogi', 'Sankranti', 'Kanuma']).nullable().optional(),
  district: z.enum(['Konaseema', 'East Godavari', 'West Godavari']),
  place: z.string().trim().min(2).max(150),
  dateNote: z.string().trim().min(2).max(120),
  organizerNote: z.string().trim().max(150).optional(),
  descriptionEn: z.string().trim().min(8).max(1000),
  descriptionTe: z.string().trim().min(2).max(1000),
  isUpcoming: z.boolean().optional(),
});

app.post('/api/admin/events', requireAdmin, async (req: AuthRequest, res: Response) => {
  const parsed = adminEventSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message ?? 'Invalid event payload.' });
    return;
  }
  try {
    const [row] = await db
      .insert(events)
      .values({
        ...parsed.data,
        organizerNote: parsed.data.organizerNote || 'Godavari Sithralu',
        imageUrl:
          parsed.data.eventType === 'sankranti'
            ? '/src/assets/images/sankranti_muggu_festival_1798562096291.jpg'
            : '/src/assets/images/godavari_river_sunset_1798562091983.jpg',
        isUpcoming: parsed.data.isUpcoming ?? true,
        isDemo: false,
      })
      .returning();
    res.status(201).json({ event: row });
  } catch (err) {
    console.error('Admin create event failed:', err);
    res.status(500).json({ error: 'Unable to publish event.' });
  }
});

app.delete('/api/admin/events/:id', requireAdmin, async (req: AuthRequest, res: Response) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id <= 0) {
    res.status(400).json({ error: 'Invalid ID.' });
    return;
  }
  await db.delete(events).where(eq(events.id, id));
  res.json({ ok: true });
});

app.put('/api/admin/settings', requireAdmin, async (req: AuthRequest, res: Response) => {
  const parsed = z.record(z.string(), z.string().max(500)).safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid settings payload.' });
    return;
  }
  try {
    const allowed = new Set(['instagram_url', 'youtube_url', 'contact_email', 'instagram_handle', 'announcement']);
    for (const [key, value] of Object.entries(parsed.data)) {
      if (!allowed.has(key)) continue;
      await db
        .insert(siteSettings)
        .values({ key, value: value.trim() })
        .onConflictDoUpdate({ target: siteSettings.key, set: { value: value.trim(), updatedAt: new Date() } });
    }
    res.json({ ok: true });
  } catch (err) {
    console.error('Admin settings update failed:', err);
    res.status(500).json({ error: 'Unable to update settings.' });
  }
});

app.use('/api', advancedRouter);

async function startServer() {
  const isProd = process.env['NODE_ENV'] === 'production';

  if (isProd) {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  } else {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  const port = Number(process.env['PORT'] ?? 3000);
  app.listen(port, '0.0.0.0', () => {
    console.log(`Godavari Sithralu server running on http://0.0.0.0:${port}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
