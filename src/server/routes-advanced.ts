import { Router, type Request, type Response } from 'express';
import crypto from 'crypto';
import JSZip from 'jszip';
import { and, desc, eq, ilike, inArray, or, sql } from 'drizzle-orm';
import { z } from 'zod';
import { db } from '../db/index.ts';
import {
  archiveAlbums,
  archiveItems,
  foodPlaces,
  knowledgeEntries,
  knowledgeSuggestions,
  localExperiences,
  photos,
  places,
  plannedTrips,
  temples,
} from '../db/schema.ts';
import { ensureAdvancedSeedData } from '../db/seed-advanced.ts';
import {
  ARCHIVE_CATEGORIES,
  classifyArchiveImage,
  generateSmartItinerary,
  type DbContextRecord,
} from '../lib/gemini.ts';
import { haversineKm } from '../lib/geo.ts';
import {
  optionalAuth,
  requireAdmin,
  requireAuth,
  type AuthRequest,
} from '../middleware/auth.ts';

export const advancedRouter = Router();

let advSeedDone = false;
advancedRouter.use(async (_req, _res, next) => {
  if (!advSeedDone) {
    try {
      await ensureAdvancedSeedData();
      advSeedDone = true;
    } catch (err) {
      console.error('Advanced seed error:', err);
    }
  }
  next();
});

function sha256(input: string | Buffer): string {
  return crypto.createHash('sha256').update(input).digest('hex');
}

function safeJsonArray(raw: string | null | undefined, fallback: string[] = []): string[] {
  if (!raw) return fallback;
  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.map(String) : fallback;
  } catch {
    return fallback;
  }
}

// ─────────────────────────────────────────────
// FEATURE 1: AI SMART TRIP PLANNER
// ─────────────────────────────────────────────
const plannerInputSchema = z.object({
  startingLocation: z.string().trim().min(2).max(120),
  destination: z.string().trim().min(2).max(120),
  startDate: z.string().trim().max(40).default(''),
  returnDate: z.string().trim().max(40).default(''),
  days: z.number().int().min(1).max(7),
  travellers: z.number().int().min(1).max(40),
  adults: z.number().int().min(1).max(40),
  children: z.number().int().min(0).max(20),
  groupType: z.string().trim().min(2).max(40),
  transport: z.string().trim().min(2).max(40),
  budget: z.string().trim().max(80).default('Information not verified'),
  accommodation: z.string().trim().max(80).default('Flexible'),
  tripStyle: z.string().trim().min(2).max(60),
  interests: z.array(z.string().trim().max(40)).min(1),
  language: z.enum(['en', 'te']).optional(),
});

advancedRouter.post('/planner/generate', async (req: Request, res: Response) => {
  const parsed = plannerInputSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message ?? 'Invalid trip preferences.' });
    return;
  }

  try {
    const [kRows, pRows, tRows, fRows] = await Promise.all([
      db.select().from(knowledgeEntries).limit(30),
      db.select().from(places).limit(20),
      db.select().from(temples).limit(15),
      db.select().from(foodPlaces).limit(15),
    ]);

    const records: DbContextRecord[] = [
      ...kRows.map((k) => ({
        id: `kh-${k.id}`,
        name: k.nameEn,
        category: k.category,
        district: k.district,
        village: k.village,
        visitingInfo: k.visitingInfo,
        facilities: k.facilities,
        verificationStatus: k.verificationStatus,
        lat: k.lat,
        lng: k.lng,
      })),
      ...pRows.map((p) => ({
        id: `pl-${p.id}`,
        name: p.titleEn,
        category: p.category,
        district: p.district,
        village: p.village,
        visitingInfo: p.travelTips || 'Information not verified',
        facilities: p.facilities || 'Information not verified',
        verificationStatus: p.isVerified ? 'Verified' : 'Needs Review',
        lat: p.lat,
        lng: p.lng,
      })),
      ...tRows.map((tp) => ({
        id: `tp-${tp.id}`,
        name: tp.nameEn,
        category: 'Temple',
        district: tp.district,
        village: tp.village,
        visitingInfo: tp.timingsNote || 'Information not verified',
        facilities: tp.visitorInfo || 'Information not verified',
        verificationStatus: tp.isVerified ? 'Verified' : 'Needs Review',
        lat: tp.lat,
        lng: tp.lng,
      })),
      ...fRows.map((f) => ({
        id: `fd-${f.id}`,
        name: f.nameEn,
        category: `Food (${f.category})`,
        district: f.district,
        village: f.village,
        visitingInfo: f.priceRangeNote || 'Information not verified',
        facilities: f.contactNote || 'Information not verified',
        verificationStatus: f.isVerified ? 'Verified' : 'Needs Review',
        lat: f.lat,
        lng: f.lng,
      })),
    ];

    const itinerary = await generateSmartItinerary(parsed.data, records);
    res.json({ itinerary, availableRecords: records });
  } catch (err) {
    console.error('Trip planner generation failed:', err);
    const msg = err instanceof Error ? err.message : 'Unable to generate itinerary.';
    res.status(502).json({ error: msg });
  }
});

advancedRouter.post('/planner/trips', requireAuth, async (req: AuthRequest, res: Response) => {
  const parsed = z
    .object({
      title: z.string().trim().min(2).max(160),
      inputs: z.record(z.string(), z.unknown()),
      itinerary: z.record(z.string(), z.unknown()),
    })
    .safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid trip data.' });
    return;
  }
  try {
    const [saved] = await db
      .insert(plannedTrips)
      .values({
        userId: req.dbUser!.id,
        title: parsed.data.title,
        inputsJson: JSON.stringify(parsed.data.inputs),
        itineraryJson: JSON.stringify(parsed.data.itinerary),
      })
      .returning();
    res.status(201).json({ trip: saved });
  } catch (err) {
    console.error('Save trip failed:', err);
    res.status(500).json({ error: 'Unable to save itinerary.' });
  }
});

advancedRouter.get('/planner/trips', requireAuth, async (req: AuthRequest, res: Response) => {
  try {
    const rows = await db
      .select()
      .from(plannedTrips)
      .where(eq(plannedTrips.userId, req.dbUser!.id))
      .orderBy(desc(plannedTrips.createdAt));
    res.json({ trips: rows });
  } catch (err) {
    console.error('Load saved trips failed:', err);
    res.status(500).json({ error: 'Unable to load saved trips.' });
  }
});

// ─────────────────────────────────────────────
// FEATURE 7: TRAVEL INTELLIGENCE (NEARBY BY REAL GEO DISTANCE)
// ─────────────────────────────────────────────
advancedRouter.get('/travel-intelligence/nearby', async (req: Request, res: Response) => {
  const lat = Number(req.query.lat);
  const lng = Number(req.query.lng);
  const excludeName = typeof req.query.excludeName === 'string' ? req.query.excludeName.toLowerCase() : '';
  const district = typeof req.query.district === 'string' ? req.query.district : '';

  try {
    const [plRows, tpRows, fdRows, expRows, phRows] = await Promise.all([
      db.select().from(places),
      db.select().from(temples),
      db.select().from(foodPlaces),
      db.select().from(localExperiences).where(eq(localExperiences.verificationStatus, 'verified')),
      db.select().from(photos).where(eq(photos.status, 'approved')),
    ]);

    const hasCoords = Number.isFinite(lat) && Number.isFinite(lng) && !(lat === 0 && lng === 0);

    type NearbyItem = {
      id: string;
      name: string;
      kind: 'attraction' | 'temple' | 'restaurant' | 'stay' | 'photo';
      district: string;
      village: string;
      distanceKm: number | null;
      imageUrl: string | null;
    };

    const items: NearbyItem[] = [];

    const pushIfValid = (
      id: string,
      name: string,
      kind: NearbyItem['kind'],
      itemDistrict: string,
      village: string,
      itemLat: number | null,
      itemLng: number | null,
      imageUrl: string | null,
    ) => {
      if (excludeName && name.toLowerCase() === excludeName) return;
      if (hasCoords && itemLat != null && itemLng != null) {
        const d = haversineKm(lat, lng, itemLat, itemLng);
        items.push({ id, name, kind, district: itemDistrict, village, distanceKm: d, imageUrl });
      } else if (!hasCoords && district && itemDistrict === district) {
        items.push({ id, name, kind, district: itemDistrict, village, distanceKm: null, imageUrl });
      }
    };

    plRows.forEach((p) => pushIfValid(`pl-${p.id}`, p.titleEn, 'attraction', p.district, p.village, p.lat, p.lng, p.imageUrl));
    tpRows.forEach((tp) => pushIfValid(`tp-${tp.id}`, tp.nameEn, 'temple', tp.district, tp.village, tp.lat, tp.lng, tp.imageUrl));
    fdRows.forEach((f) => pushIfValid(`fd-${f.id}`, f.nameEn, 'restaurant', f.district, f.village, f.lat, f.lng, f.imageUrl));
    expRows
      .filter((e) => e.serviceType === 'homestay')
      .forEach((e) => pushIfValid(`ex-${e.id}`, e.nameEn, 'stay', e.district, e.village, e.lat, e.lng, e.imageUrl));
    phRows.forEach((ph) =>
      pushIfValid(`ph-${ph.id}`, ph.title, 'photo', ph.district, ph.locationName, ph.lat, ph.lng, ph.imageUrl),
    );

    items.sort((a, b) => {
      if (a.distanceKm != null && b.distanceKm != null) return a.distanceKm - b.distanceKm;
      if (a.distanceKm != null) return -1;
      if (b.distanceKm != null) return 1;
      return a.name.localeCompare(b.name);
    });

    res.json({
      hasVerifiedCoords: hasCoords,
      nearby: items.slice(0, 8),
    });
  } catch (err) {
    console.error('Nearby intelligence failed:', err);
    res.status(500).json({ error: 'Unable to calculate nearby suggestions.' });
  }
});

// ─────────────────────────────────────────────
// FEATURE 2: ORIGINAL GODAVARI KNOWLEDGE HUB
// ─────────────────────────────────────────────
advancedRouter.get('/knowledge', async (req: Request, res: Response) => {
  try {
    const district = typeof req.query.district === 'string' ? req.query.district.trim() : '';
    const category = typeof req.query.category === 'string' ? req.query.category.trim() : '';
    const status = typeof req.query.status === 'string' ? req.query.status.trim() : '';
    const hiddenGem = req.query.hiddenGem === 'true';
    const q = typeof req.query.q === 'string' ? req.query.q.trim() : '';
    const page = Math.max(1, Number(req.query.page ?? 1));
    const pageSize = Math.min(50, Math.max(1, Number(req.query.pageSize ?? 24)));

    const conds = [];
    if (district && district !== 'all') conds.push(eq(knowledgeEntries.district, district));
    if (category && category !== 'all') conds.push(eq(knowledgeEntries.category, category));
    if (status && status !== 'all') conds.push(eq(knowledgeEntries.verificationStatus, status));
    if (hiddenGem) conds.push(eq(knowledgeEntries.isHiddenGem, true));
    if (q) {
      conds.push(
        or(
          ilike(knowledgeEntries.nameEn, `%${q}%`),
          ilike(knowledgeEntries.nameTe, `%${q}%`),
          ilike(knowledgeEntries.village, `%${q}%`),
          ilike(knowledgeEntries.mandal, `%${q}%`),
          ilike(knowledgeEntries.descriptionEn, `%${q}%`),
        )!,
      );
    }

    const whereClause = conds.length > 0 ? and(...conds) : undefined;
    const rows = whereClause
      ? await db
          .select()
          .from(knowledgeEntries)
          .where(whereClause)
          .orderBy(desc(knowledgeEntries.verificationStatus), desc(knowledgeEntries.lastUpdatedAt))
          .limit(pageSize)
          .offset((page - 1) * pageSize)
      : await db
          .select()
          .from(knowledgeEntries)
          .orderBy(desc(knowledgeEntries.verificationStatus), desc(knowledgeEntries.lastUpdatedAt))
          .limit(pageSize)
          .offset((page - 1) * pageSize);

    const totalRes = whereClause
      ? await db.select({ value: sql<number>`count(*)` }).from(knowledgeEntries).where(whereClause)
      : await db.select({ value: sql<number>`count(*)` }).from(knowledgeEntries);

    res.json({ entries: rows, total: Number(totalRes[0]?.value ?? 0), page, pageSize });
  } catch (err) {
    console.error('Knowledge query failed:', err);
    res.status(500).json({ error: 'Unable to load Knowledge Hub.' });
  }
});

const suggestionSchema = z.object({
  entryId: z.number().int().positive().nullable().optional(),
  submitterName: z.string().trim().min(2).max(80),
  submitterEmail: z.string().trim().email().optional().or(z.literal('')),
  suggestionType: z.enum(['correction', 'new_entry']),
  note: z.string().trim().min(4).max(1000),
  payload: z.object({
    district: z.enum(['Konaseema', 'East Godavari', 'West Godavari']),
    mandal: z.string().trim().max(100).optional(),
    village: z.string().trim().min(2).max(120),
    nameEn: z.string().trim().min(2).max(160),
    nameTe: z.string().trim().max(160).optional(),
    category: z.string().trim().min(2).max(60),
    descriptionEn: z.string().trim().min(5).max(1500),
    visitingInfo: z.string().trim().max(400).optional(),
    facilities: z.string().trim().max(400).optional(),
    sourceRef: z.string().trim().max(300).optional(),
  }),
});

advancedRouter.post('/knowledge/suggest', optionalAuth, async (req: AuthRequest, res: Response) => {
  const parsed = suggestionSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message ?? 'Invalid suggestion data.' });
    return;
  }
  try {
    const [row] = await db
      .insert(knowledgeSuggestions)
      .values({
        entryId: parsed.data.entryId ?? null,
        submitterUserId: req.dbUser?.id ?? null,
        submitterName: parsed.data.submitterName,
        submitterEmail: parsed.data.submitterEmail || req.dbUser?.email || null,
        suggestionType: parsed.data.suggestionType,
        payloadJson: JSON.stringify(parsed.data.payload),
        note: parsed.data.note,
        status: 'pending',
      })
      .returning();
    res.status(201).json({
      suggestion: row,
      message: 'Thank you. Your contribution has been queued for administrator review.',
    });
  } catch (err) {
    console.error('Knowledge suggestion failed:', err);
    res.status(500).json({ error: 'Unable to submit suggestion.' });
  }
});

// Admin Knowledge Hub CRUD & Bulk Import
const knowledgeAdminSchema = z.object({
  district: z.enum(['Konaseema', 'East Godavari', 'West Godavari']),
  mandal: z.string().trim().max(120).optional(),
  village: z.string().trim().min(1).max(140),
  nameEn: z.string().trim().min(2).max(180),
  nameTe: z.string().trim().max(180).optional(),
  category: z.string().trim().min(2).max(80),
  descriptionEn: z.string().trim().min(2).max(2000),
  descriptionTe: z.string().trim().max(2000).optional(),
  lat: z.number().min(-90).max(90).nullable().optional(),
  lng: z.number().min(-180).max(180).nullable().optional(),
  address: z.string().trim().max(400).optional(),
  history: z.string().trim().max(2000).optional(),
  visitingInfo: z.string().trim().max(600).optional(),
  facilities: z.string().trim().max(600).optional(),
  nearbyPlaces: z.string().trim().max(600).optional(),
  transportDetails: z.string().trim().max(600).optional(),
  sourceRef: z.string().trim().max(400).optional(),
  verificationStatus: z.enum(['Verified', 'Needs Review', 'Community Submitted']).optional(),
  isHiddenGem: z.boolean().optional(),
});

advancedRouter.post('/admin/knowledge', requireAdmin, async (req: AuthRequest, res: Response) => {
  const parsed = knowledgeAdminSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message ?? 'Invalid entry.' });
    return;
  }
  try {
    const [row] = await db
      .insert(knowledgeEntries)
      .values({
        district: parsed.data.district,
        mandal: parsed.data.mandal || 'Pending verification',
        village: parsed.data.village,
        nameEn: parsed.data.nameEn,
        nameTe: parsed.data.nameTe || '',
        category: parsed.data.category,
        descriptionEn: parsed.data.descriptionEn,
        descriptionTe: parsed.data.descriptionTe || '',
        lat: parsed.data.lat ?? null,
        lng: parsed.data.lng ?? null,
        address: parsed.data.address || 'Information not verified',
        history: parsed.data.history || 'Information not verified',
        visitingInfo: parsed.data.visitingInfo || 'Information not verified',
        facilities: parsed.data.facilities || 'Information not verified',
        nearbyPlaces: parsed.data.nearbyPlaces || '',
        transportDetails: parsed.data.transportDetails || 'Information not verified',
        sourceRef: parsed.data.sourceRef || 'Admin entry',
        verificationStatus: parsed.data.verificationStatus || 'Needs Review',
        isHiddenGem: parsed.data.isHiddenGem ?? false,
        lastUpdatedAt: new Date(),
      })
      .returning();
    res.status(201).json({ entry: row });
  } catch (err) {
    console.error('Admin create knowledge entry failed:', err);
    res.status(500).json({ error: 'Unable to create entry.' });
  }
});

advancedRouter.post('/admin/knowledge/bulk-import', requireAdmin, async (req: AuthRequest, res: Response) => {
  const rows = Array.isArray(req.body?.rows) ? req.body.rows : [];
  if (rows.length === 0 || rows.length > 250) {
    res.status(400).json({ error: 'Provide between 1 and 250 rows to import.' });
    return;
  }
  let imported = 0;
  let skipped = 0;
  for (const r of rows) {
    const rawDistrict = String(r.district || r.District || '').trim();
    const district = ['Konaseema', 'East Godavari', 'West Godavari'].includes(rawDistrict)
      ? rawDistrict
      : 'Konaseema';
    const nameEn = String(r.nameEn || r.name_en || r.attraction || r.Name || '').trim();
    const village = String(r.village || r.Village || '').trim();
    const category = String(r.category || r.Category || 'Tourism').trim();
    const descriptionEn = String(r.descriptionEn || r.description || r.Description || '').trim();
    if (!nameEn || !village || !descriptionEn) {
      skipped++;
      continue;
    }
    const latNum = r.lat !== undefined && r.lat !== '' ? Number(r.lat) : null;
    const lngNum = r.lng !== undefined && r.lng !== '' ? Number(r.lng) : null;
    await db.insert(knowledgeEntries).values({
      district,
      mandal: String(r.mandal || r.Mandal || 'Pending verification').trim(),
      village,
      nameEn,
      nameTe: String(r.nameTe || r.name_te || '').trim(),
      category,
      descriptionEn,
      descriptionTe: String(r.descriptionTe || r.description_te || '').trim(),
      lat: latNum != null && Number.isFinite(latNum) ? latNum : null,
      lng: lngNum != null && Number.isFinite(lngNum) ? lngNum : null,
      address: String(r.address || 'Information not verified').trim(),
      history: String(r.history || 'Information not verified').trim(),
      visitingInfo: String(r.visitingInfo || r.visiting_info || 'Information not verified').trim(),
      facilities: String(r.facilities || 'Information not verified').trim(),
      nearbyPlaces: String(r.nearbyPlaces || r.nearby_places || '').trim(),
      transportDetails: String(r.transportDetails || r.transport_details || 'Information not verified').trim(),
      sourceRef: String(r.sourceRef || r.source || 'Bulk CSV/Excel import').trim(),
      verificationStatus: 'Needs Review',
      isHiddenGem: String(r.isHiddenGem || '').toLowerCase() === 'true',
      lastUpdatedAt: new Date(),
    });
    imported++;
  }
  res.json({ imported, skipped });
});

advancedRouter.patch('/admin/knowledge/:id', requireAdmin, async (req: AuthRequest, res: Response) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id <= 0) {
    res.status(400).json({ error: 'Invalid ID.' });
    return;
  }
  const parsed = knowledgeAdminSchema.partial().safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid update payload.' });
    return;
  }
  const [updated] = await db
    .update(knowledgeEntries)
    .set({ ...parsed.data, lastUpdatedAt: new Date() })
    .where(eq(knowledgeEntries.id, id))
    .returning();
  res.json({ entry: updated });
});

advancedRouter.delete('/admin/knowledge/:id', requireAdmin, async (req: AuthRequest, res: Response) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id <= 0) {
    res.status(400).json({ error: 'Invalid ID.' });
    return;
  }
  await db.delete(knowledgeEntries).where(eq(knowledgeEntries.id, id));
  res.json({ ok: true });
});

advancedRouter.get('/admin/knowledge/suggestions', requireAdmin, async (_req: AuthRequest, res: Response) => {
  const rows = await db
    .select()
    .from(knowledgeSuggestions)
    .orderBy(desc(knowledgeSuggestions.createdAt));
  res.json({ suggestions: rows });
});

advancedRouter.patch('/admin/knowledge/suggestions/:id', requireAdmin, async (req: AuthRequest, res: Response) => {
  const id = Number(req.params.id);
  const parsed = z.object({ status: z.enum(['approved', 'rejected']) }).safeParse(req.body);
  if (!Number.isInteger(id) || id <= 0 || !parsed.success) {
    res.status(400).json({ error: 'Invalid suggestion update.' });
    return;
  }
  const [sug] = await db
    .select()
    .from(knowledgeSuggestions)
    .where(eq(knowledgeSuggestions.id, id))
    .limit(1);
  if (!sug) {
    res.status(404).json({ error: 'Suggestion not found.' });
    return;
  }
  await db
    .update(knowledgeSuggestions)
    .set({ status: parsed.data.status })
    .where(eq(knowledgeSuggestions.id, id));

  if (parsed.data.status === 'approved') {
    try {
      const p = JSON.parse(sug.payloadJson);
      if (sug.entryId) {
        await db
          .update(knowledgeEntries)
          .set({
            descriptionEn: p.descriptionEn || undefined,
            visitingInfo: p.visitingInfo || undefined,
            facilities: p.facilities || undefined,
            sourceRef: p.sourceRef || `Community suggestion by ${sug.submitterName}`,
            verificationStatus: 'Community Submitted',
            lastUpdatedAt: new Date(),
          })
          .where(eq(knowledgeEntries.id, sug.entryId));
      } else {
        await db.insert(knowledgeEntries).values({
          district: p.district || 'Konaseema',
          mandal: p.mandal || 'Pending verification',
          village: p.village || 'Pending verification',
          nameEn: p.nameEn || 'Community Entry',
          nameTe: p.nameTe || '',
          category: p.category || 'Tourism',
          descriptionEn: p.descriptionEn || sug.note,
          visitingInfo: p.visitingInfo || 'Information not verified',
          facilities: p.facilities || 'Information not verified',
          sourceRef: p.sourceRef || `Community submission by ${sug.submitterName}`,
          verificationStatus: 'Community Submitted',
          lastUpdatedAt: new Date(),
        });
      }
    } catch (err) {
      console.error('Failed to apply approved suggestion:', err);
    }
  }

  res.json({ ok: true });
});

// ─────────────────────────────────────────────
// FEATURE 3: GODAVARI SITHRALU DIGITAL ARCHIVE (ADMIN-ONLY)
// ─────────────────────────────────────────────
advancedRouter.get('/archive/public', async (req: Request, res: Response) => {
  try {
    const tag = typeof req.query.tag === 'string' ? req.query.tag.trim() : '';
    const district = typeof req.query.district === 'string' ? req.query.district.trim() : '';
    const yearStr = typeof req.query.year === 'string' ? req.query.year.trim() : '';
    const q = typeof req.query.q === 'string' ? req.query.q.trim() : '';

    const rows = await db
      .select()
      .from(archiveItems)
      .where(eq(archiveItems.isPublished, true))
      .orderBy(desc(archiveItems.isFeatured), desc(archiveItems.createdAt));

    const filtered = rows.filter((item) => {
      if (district && district !== 'all' && item.district !== district) return false;
      if (yearStr && yearStr !== 'all' && String(item.year ?? '') !== yearStr) return false;
      if (tag && tag !== 'all') {
        const tags = safeJsonArray(item.tagsJson);
        if (!tags.includes(tag)) return false;
      }
      if (q) {
        const hay = `${item.caption} ${item.descEn} ${item.village} ${item.district}`.toLowerCase();
        if (!hay.includes(q.toLowerCase())) return false;
      }
      return true;
    });

    const albums = await db.select().from(archiveAlbums).orderBy(archiveAlbums.id);
    res.json({ items: filtered, albums });
  } catch (err) {
    console.error('Public archive fetch failed:', err);
    res.status(500).json({ error: 'Unable to load curated collections.' });
  }
});

advancedRouter.get('/admin/archive', requireAdmin, async (_req: AuthRequest, res: Response) => {
  try {
    const [items, albums] = await Promise.all([
      db.select().from(archiveItems).orderBy(desc(archiveItems.createdAt)),
      db.select().from(archiveAlbums).orderBy(archiveAlbums.id),
    ]);
    const counts = {
      imported: items.length,
      reviewed: items.filter((i) => i.reviewStatus === 'reviewed' || i.isPublished).length,
      published: items.filter((i) => i.isPublished).length,
      featured: items.filter((i) => i.isFeatured).length,
    };
    res.json({ items, albums, counts, categories: ARCHIVE_CATEGORIES });
  } catch (err) {
    console.error('Admin archive fetch failed:', err);
    res.status(500).json({ error: 'Unable to load digital archive.' });
  }
});

const bulkMediaSchema = z.object({
  files: z
    .array(
      z.object({
        filename: z.string().min(1).max(200),
        mediaType: z.enum(['image', 'video']),
        dataUrl: z.string().min(10).max(5_000_000),
        caption: z.string().max(1500).optional(),
        takenAt: z.string().max(80).optional(),
        instagramPermalink: z.string().max(400).optional(),
      }),
    )
    .min(1)
    .max(20),
});

advancedRouter.post('/admin/archive/upload', requireAdmin, async (req: AuthRequest, res: Response) => {
  const parsed = bulkMediaSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message ?? 'Invalid media batch.' });
    return;
  }

  let added = 0;
  let duplicates = 0;
  const inserted = [];

  for (const file of parsed.data.files) {
    const hash = sha256(file.dataUrl.slice(0, 20000) + ':' + file.dataUrl.length);
    const existing = await db
      .select({ id: archiveItems.id })
      .from(archiveItems)
      .where(eq(archiveItems.fileHash, hash))
      .limit(1);
    if (existing[0]) {
      duplicates++;
      continue;
    }

    const parsedYear = file.takenAt ? new Date(file.takenAt).getFullYear() : new Date().getFullYear();
    const [row] = await db
      .insert(archiveItems)
      .values({
        sourceMethod: 'bulk_upload',
        mediaType: file.mediaType,
        originalFilename: file.filename,
        fileHash: hash,
        mediaUrl: file.dataUrl,
        thumbnailUrl: file.mediaType === 'image' ? file.dataUrl : null,
        caption: file.caption || '',
        tagsJson: JSON.stringify(file.mediaType === 'video' ? ['Travel Reels'] : ['Uncategorized']),
        takenAt: file.takenAt || null,
        year: Number.isFinite(parsedYear) ? parsedYear : null,
        instagramPermalink: file.instagramPermalink || null,
        isPublished: false,
        reviewStatus: 'imported',
      })
      .returning();
    inserted.push(row);
    added++;
  }

  res.status(201).json({ added, duplicates, items: inserted });
});

// Safe official Instagram data export ZIP parser
advancedRouter.post('/admin/archive/import-zip', requireAdmin, async (req: AuthRequest, res: Response) => {
  const zipBase64 = typeof req.body?.zipBase64 === 'string' ? req.body.zipBase64 : '';
  if (!zipBase64) {
    res.status(400).json({ error: 'ZIP file payload is required.' });
    return;
  }
  try {
    const rawBase64 = zipBase64.includes(',') ? zipBase64.split(',')[1] : zipBase64;
    const buffer = Buffer.from(rawBase64, 'base64');
    if (buffer.length > 25 * 1024 * 1024) {
      res.status(400).json({ error: 'ZIP file exceeds 25 MB limit. Split large exports into smaller ZIPs or use bulk media upload.' });
      return;
    }

    const zip = await JSZip.loadAsync(buffer);
    const metaByFilename: Record<string, { caption: string; takenAt: string | null; permalink: string | null }> = {};

    // Read available Instagram JSON metadata files (posts_1.json, reels.json, etc.)
    const jsonPaths = Object.keys(zip.files).filter((p) => p.toLowerCase().endsWith('.json') && !zip.files[p].dir);
    for (const jp of jsonPaths) {
      try {
        const text = await zip.files[jp].async('text');
        const json = JSON.parse(text);
        const list = Array.isArray(json)
          ? json
          : Array.isArray(json.ig_reels_media)
          ? json.ig_reels_media
          : [];
        for (const post of list) {
          const mediaArr = Array.isArray(post?.media) ? post.media : [];
          for (const m of mediaArr) {
            if (!m?.uri) continue;
            const baseName = String(m.uri).split('/').pop()?.toLowerCase() ?? '';
            const ts = m.creation_timestamp ? new Date(Number(m.creation_timestamp) * 1000).toISOString() : null;
            metaByFilename[baseName] = {
              caption: String(m.title || post.title || '').trim(),
              takenAt: ts,
              permalink: null,
            };
          }
        }
      } catch {
        // Ignore unrelated JSON files in Instagram archive
      }
    }

    const supportedExt = new Map<string, { mime: string; mediaType: 'image' | 'video' }>([
      ['.jpg', { mime: 'image/jpeg', mediaType: 'image' }],
      ['.jpeg', { mime: 'image/jpeg', mediaType: 'image' }],
      ['.png', { mime: 'image/png', mediaType: 'image' }],
      ['.webp', { mime: 'image/webp', mediaType: 'image' }],
      ['.mp4', { mime: 'video/mp4', mediaType: 'video' }],
    ]);

    let added = 0;
    let duplicates = 0;
    let skippedOversize = 0;
    const entries = Object.keys(zip.files).filter((p) => !zip.files[p].dir).slice(0, 40);

    for (const entryPath of entries) {
      const cleanName = entryPath.split('/').pop() ?? entryPath;
      if (cleanName.startsWith('._') || entryPath.includes('__MACOSX')) continue;
      const extMatch = cleanName.toLowerCase().match(/\.[a-z0-9]+$/);
      const spec = extMatch ? supportedExt.get(extMatch[0]) : undefined;
      if (!spec) continue;

      const fileBuf = await zip.files[entryPath].async('nodebuffer');
      if (fileBuf.length > 3.5 * 1024 * 1024) {
        skippedOversize++;
        continue;
      }

      const hash = sha256(fileBuf);
      const exists = await db
        .select({ id: archiveItems.id })
        .from(archiveItems)
        .where(eq(archiveItems.fileHash, hash))
        .limit(1);
      if (exists[0]) {
        duplicates++;
        continue;
      }

      const meta = metaByFilename[cleanName.toLowerCase()];
      const dataUrl = `data:${spec.mime};base64,${fileBuf.toString('base64')}`;
      const yr = meta?.takenAt ? new Date(meta.takenAt).getFullYear() : new Date().getFullYear();

      await db.insert(archiveItems).values({
        sourceMethod: 'zip',
        mediaType: spec.mediaType,
        originalFilename: cleanName,
        fileHash: hash,
        mediaUrl: dataUrl,
        thumbnailUrl: spec.mediaType === 'image' ? dataUrl : null,
        caption: meta?.caption ?? '',
        tagsJson: JSON.stringify(spec.mediaType === 'video' ? ['Travel Reels'] : ['Uncategorized']),
        takenAt: meta?.takenAt ?? null,
        year: Number.isFinite(yr) ? yr : null,
        instagramPermalink: meta?.permalink ?? null,
        isPublished: false,
        reviewStatus: 'imported',
      });
      added++;
    }

    res.json({
      added,
      duplicates,
      skippedOversize,
      metadataMatched: Object.keys(metaByFilename).length,
    });
  } catch (err) {
    console.error('Instagram ZIP import failed:', err);
    res.status(400).json({ error: 'Unable to parse ZIP archive. Confirm it is a valid Instagram data export ZIP.' });
  }
});

// Optional Meta-approved Instagram Graph API sync (requires env token)
advancedRouter.post('/admin/archive/instagram-sync', requireAdmin, async (_req: AuthRequest, res: Response) => {
  const token = process.env['INSTAGRAM_ACCESS_TOKEN'];
  if (!token) {
    res.status(400).json({
      error:
        'Instagram Graph API is not configured. Add INSTAGRAM_ACCESS_TOKEN in server environment secrets (Meta-approved Business/Creator account required). Alternatively, use the official Instagram ZIP upload or Bulk Upload.',
    });
    return;
  }
  try {
    const apiRes = await fetch(
      `https://graph.instagram.com/me/media?fields=id,caption,media_type,media_url,thumbnail_url,permalink,timestamp&limit=25&access_token=${encodeURIComponent(token)}`,
    );
    const json = (await apiRes.json()) as { data?: Array<Record<string, string>>; error?: { message?: string } };
    if (!apiRes.ok || json.error) {
      res.status(502).json({ error: json.error?.message ?? 'Instagram Graph API rejected the request.' });
      return;
    }
    let added = 0;
    let duplicates = 0;
    for (const m of json.data ?? []) {
      const url = m.media_url;
      if (!url) continue;
      const hash = sha256(`ig-${m.id}`);
      const exists = await db
        .select({ id: archiveItems.id })
        .from(archiveItems)
        .where(eq(archiveItems.fileHash, hash))
        .limit(1);
      if (exists[0]) {
        duplicates++;
        continue;
      }
      const mediaType = m.media_type === 'VIDEO' ? 'video' : 'image';
      const yr = m.timestamp ? new Date(m.timestamp).getFullYear() : null;
      await db.insert(archiveItems).values({
        sourceMethod: 'instagram_api',
        mediaType,
        originalFilename: `ig-${m.id}.${mediaType === 'video' ? 'mp4' : 'jpg'}`,
        fileHash: hash,
        mediaUrl: url,
        thumbnailUrl: m.thumbnail_url || (mediaType === 'image' ? url : null),
        caption: m.caption || '',
        tagsJson: JSON.stringify(mediaType === 'video' ? ['Travel Reels'] : ['Uncategorized']),
        takenAt: m.timestamp || null,
        year: yr,
        instagramPermalink: m.permalink || null,
        isPublished: false,
        reviewStatus: 'imported',
      });
      added++;
    }
    res.json({ added, duplicates });
  } catch (err) {
    console.error('Instagram API sync failed:', err);
    res.status(502).json({ error: 'Unable to reach Instagram Graph API.' });
  }
});

// AI Vision Category Classification for archive item
advancedRouter.post('/admin/archive/:id/classify', requireAdmin, async (req: AuthRequest, res: Response) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id <= 0) {
    res.status(400).json({ error: 'Invalid archive ID.' });
    return;
  }
  const [item] = await db.select().from(archiveItems).where(eq(archiveItems.id, id)).limit(1);
  if (!item) {
    res.status(404).json({ error: 'Archive item not found.' });
    return;
  }
  try {
    const result = await classifyArchiveImage(
      item.mediaType === 'image' ? item.mediaUrl : item.thumbnailUrl,
      item.caption,
      item.originalFilename,
    );
    const [updated] = await db
      .update(archiveItems)
      .set({
        aiSuggestedTagsJson: JSON.stringify(result.tags),
        aiSuggestedLocation: result.suggestedLocation || null,
        aiConfidenceNote: result.confidenceNote,
        tagsJson: JSON.stringify(result.tags),
        reviewStatus: 'reviewed',
      })
      .where(eq(archiveItems.id, id))
      .returning();
    res.json({ item: updated, suggestion: result });
  } catch (err) {
    console.error('AI classification failed:', err);
    res.status(502).json({ error: err instanceof Error ? err.message : 'AI classification failed.' });
  }
});

advancedRouter.patch('/admin/archive/bulk', requireAdmin, async (req: AuthRequest, res: Response) => {
  const parsed = z
    .object({
      ids: z.array(z.number().int().positive()).min(1).max(100),
      tags: z.array(z.string().trim()).optional(),
      albumId: z.number().int().positive().nullable().optional(),
      isPublished: z.boolean().optional(),
      isFeatured: z.boolean().optional(),
      reviewStatus: z.enum(['imported', 'reviewed', 'published']).optional(),
    })
    .safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid bulk update request.' });
    return;
  }
  const updateData: Record<string, unknown> = {};
  if (parsed.data.tags) updateData.tagsJson = JSON.stringify(parsed.data.tags);
  if (parsed.data.albumId !== undefined) updateData.albumId = parsed.data.albumId;
  if (parsed.data.isPublished !== undefined) {
    updateData.isPublished = parsed.data.isPublished;
    if (parsed.data.isPublished) updateData.reviewStatus = 'published';
  }
  if (parsed.data.isFeatured !== undefined) updateData.isFeatured = parsed.data.isFeatured;
  if (parsed.data.reviewStatus) updateData.reviewStatus = parsed.data.reviewStatus;

  await db.update(archiveItems).set(updateData).where(inArray(archiveItems.id, parsed.data.ids));
  res.json({ ok: true, count: parsed.data.ids.length });
});

advancedRouter.patch('/admin/archive/:id', requireAdmin, async (req: AuthRequest, res: Response) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id <= 0) {
    res.status(400).json({ error: 'Invalid archive ID.' });
    return;
  }
  const b = req.body ?? {};
  const [updated] = await db
    .update(archiveItems)
    .set({
      caption: typeof b.caption === 'string' ? b.caption : undefined,
      descEn: typeof b.descEn === 'string' ? b.descEn : undefined,
      descTe: typeof b.descTe === 'string' ? b.descTe : undefined,
      village: typeof b.village === 'string' ? b.village : undefined,
      mandal: typeof b.mandal === 'string' ? b.mandal : undefined,
      district: typeof b.district === 'string' ? b.district : undefined,
      lat: b.lat === null || b.lat === '' ? null : Number.isFinite(Number(b.lat)) ? Number(b.lat) : undefined,
      lng: b.lng === null || b.lng === '' ? null : Number.isFinite(Number(b.lng)) ? Number(b.lng) : undefined,
      tagsJson: Array.isArray(b.tags) ? JSON.stringify(b.tags) : undefined,
      albumId: b.albumId === null || b.albumId === '' ? null : Number.isInteger(Number(b.albumId)) ? Number(b.albumId) : undefined,
      isFeatured: typeof b.isFeatured === 'boolean' ? b.isFeatured : undefined,
      isPublished: typeof b.isPublished === 'boolean' ? b.isPublished : undefined,
      reviewStatus:
        b.isPublished === true
          ? 'published'
          : typeof b.reviewStatus === 'string'
          ? b.reviewStatus
          : undefined,
    })
    .where(eq(archiveItems.id, id))
    .returning();
  res.json({ item: updated });
});

advancedRouter.delete('/admin/archive/:id', requireAdmin, async (req: AuthRequest, res: Response) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id <= 0) {
    res.status(400).json({ error: 'Invalid archive ID.' });
    return;
  }
  await db.delete(archiveItems).where(eq(archiveItems.id, id));
  res.json({ ok: true });
});

advancedRouter.post('/admin/archive/albums', requireAdmin, async (req: AuthRequest, res: Response) => {
  const parsed = z
    .object({
      titleEn: z.string().trim().min(2).max(100),
      titleTe: z.string().trim().max(100).optional(),
      description: z.string().trim().max(400).optional(),
    })
    .safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Album title is required.' });
    return;
  }
  const slug = `${parsed.data.titleEn.toLowerCase().replace(/[^a-z0-9]+/g, '-').slice(0, 48)}-${Date.now()}`;
  const [album] = await db
    .insert(archiveAlbums)
    .values({
      slug,
      titleEn: parsed.data.titleEn,
      titleTe: parsed.data.titleTe || '',
      description: parsed.data.description || '',
      isSystem: false,
    })
    .returning();
  res.status(201).json({ album });
});

advancedRouter.get('/admin/archive/export', requireAdmin, async (_req: AuthRequest, res: Response) => {
  const items = await db.select().from(archiveItems).orderBy(desc(archiveItems.createdAt));
  res.json({
    exportedAt: new Date().toISOString(),
    rows: items.map((i) => ({
      id: i.id,
      filename: i.originalFilename,
      mediaType: i.mediaType,
      sourceMethod: i.sourceMethod,
      caption: i.caption,
      descEn: i.descEn,
      descTe: i.descTe,
      tags: safeJsonArray(i.tagsJson).join(', '),
      district: i.district,
      mandal: i.mandal,
      village: i.village,
      lat: i.lat,
      lng: i.lng,
      year: i.year,
      takenAt: i.takenAt,
      instagramPermalink: i.instagramPermalink,
      reviewStatus: i.reviewStatus,
      isPublished: i.isPublished,
      isFeatured: i.isFeatured,
      copyrightOwner: i.copyrightOwner,
    })),
  });
});

// ─────────────────────────────────────────────
// FEATURE 5: GODAVARI PHOTO MAP
// ─────────────────────────────────────────────
advancedRouter.get('/photos/map', async (_req: Request, res: Response) => {
  try {
    const approved = await db
      .select()
      .from(photos)
      .where(eq(photos.status, 'approved'))
      .orderBy(desc(photos.isPhotoOfWeek), desc(photos.createdAt));
    const mapped = approved.filter((p) => p.lat != null && p.lng != null);
    res.json({
      mappedPhotos: mapped,
      totalApproved: approved.length,
      unmappedCount: approved.length - mapped.length,
    });
  } catch (err) {
    console.error('Photo map fetch failed:', err);
    res.status(500).json({ error: 'Unable to load photo map.' });
  }
});

// ─────────────────────────────────────────────
// FEATURE 6: GODAVARI LOCAL EXPERIENCE DIRECTORY
// ─────────────────────────────────────────────
advancedRouter.get('/experiences', async (req: Request, res: Response) => {
  try {
    const serviceType = typeof req.query.serviceType === 'string' ? req.query.serviceType.trim() : '';
    const district = typeof req.query.district === 'string' ? req.query.district.trim() : '';
    const includePending = req.query.includePending === 'true';

    const conds = [];
    if (!includePending) {
      conds.push(eq(localExperiences.verificationStatus, 'verified'));
    }
    if (serviceType && serviceType !== 'all') conds.push(eq(localExperiences.serviceType, serviceType));
    if (district && district !== 'all') conds.push(eq(localExperiences.district, district));

    const rows =
      conds.length > 0
        ? await db.select().from(localExperiences).where(and(...conds)).orderBy(desc(localExperiences.verificationStatus), desc(localExperiences.id))
        : await db.select().from(localExperiences).orderBy(desc(localExperiences.verificationStatus), desc(localExperiences.id));

    res.json({ experiences: rows });
  } catch (err) {
    console.error('Experiences fetch failed:', err);
    res.status(500).json({ error: 'Unable to load local experiences.' });
  }
});

const experienceSubmitSchema = z.object({
  serviceType: z.enum([
    'guide',
    'boat_operator',
    'homestay',
    'restaurant',
    'photographer',
    'travel_service',
    'market',
    'cultural_experience',
  ]),
  nameEn: z.string().trim().min(2).max(140),
  nameTe: z.string().trim().max(140).optional(),
  district: z.enum(['Konaseema', 'East Godavari', 'West Godavari']),
  village: z.string().trim().min(2).max(100),
  description: z.string().trim().min(10).max(1000),
  contactInfo: z.string().trim().min(4).max(200),
  hoursNote: z.string().trim().max(200).optional(),
  priceNote: z.string().trim().max(200).optional(),
});

advancedRouter.post('/experiences/submit', optionalAuth, async (req: AuthRequest, res: Response) => {
  const parsed = experienceSubmitSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message ?? 'Invalid listing submission.' });
    return;
  }
  try {
    const [row] = await db
      .insert(localExperiences)
      .values({
        ...parsed.data,
        nameTe: parsed.data.nameTe || '',
        hoursNote: parsed.data.hoursNote || 'Information not verified',
        priceNote: parsed.data.priceNote || 'Information not verified',
        submittedByUserId: req.dbUser?.id ?? null,
        verificationStatus: 'pending',
        isDemo: false,
      })
      .returning();
    res.status(201).json({
      experience: row,
      message: 'Listing submitted for administrator verification.',
    });
  } catch (err) {
    console.error('Experience submission failed:', err);
    res.status(500).json({ error: 'Unable to submit listing.' });
  }
});

advancedRouter.get('/admin/experiences', requireAdmin, async (_req: AuthRequest, res: Response) => {
  const rows = await db.select().from(localExperiences).orderBy(desc(localExperiences.createdAt));
  res.json({ experiences: rows });
});

advancedRouter.patch('/admin/experiences/:id', requireAdmin, async (req: AuthRequest, res: Response) => {
  const id = Number(req.params.id);
  const parsed = z
    .object({
      verificationStatus: z.enum(['verified', 'pending', 'rejected']),
    })
    .safeParse(req.body);
  if (!Number.isInteger(id) || id <= 0 || !parsed.success) {
    res.status(400).json({ error: 'Invalid status update.' });
    return;
  }
  const [updated] = await db
    .update(localExperiences)
    .set({ verificationStatus: parsed.data.verificationStatus })
    .where(eq(localExperiences.id, id))
    .returning();
  res.json({ experience: updated });
});

advancedRouter.delete('/admin/experiences/:id', requireAdmin, async (req: AuthRequest, res: Response) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id <= 0) {
    res.status(400).json({ error: 'Invalid ID.' });
    return;
  }
  await db.delete(localExperiences).where(eq(localExperiences.id, id));
  res.json({ ok: true });
});
