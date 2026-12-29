import { GoogleGenAI } from '@google/genai';

export const ARCHIVE_CATEGORIES = [
  'Konaseema',
  'East Godavari',
  'West Godavari',
  'Famous Temples',
  'Beaches',
  'Godavari River',
  'Backwaters',
  'Nature and Greenery',
  'Coconut Farms',
  'Village Life',
  'Food and Restaurants',
  'Sankranti',
  'Bhogi',
  'Kanuma',
  'Festivals',
  'Cultural Events',
  'Sunrise and Sunsets',
  'Photography Spots',
  'Tourism',
  'Travel Reels',
  'Historical Places',
  'Uncategorized',
] as const;

function getAiClient(): GoogleGenAI {
  const apiKey = process.env['GEMINI_API_KEY'];
  if (!apiKey) {
    throw new Error(
      'GEMINI_API_KEY is not configured. Please attach a Gemini API key in Settings > Secrets.',
    );
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
  });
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
  language?: 'en' | 'te';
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
    stops: Array<{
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
    }>;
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

export async function generateSmartItinerary(
  inputs: TripPlannerInputs,
  records: DbContextRecord[],
): Promise<GeneratedTripPlan> {
  const ai = getAiClient();

  const systemInstruction = `You are a careful tourism itinerary assistant for Godavari Sithralu covering Konaseema, East Godavari, and West Godavari in Andhra Pradesh, India.
STRICT GROUNDING RULES:
1. Build the itinerary ONLY from the verified/catalogued database records provided in the prompt, plus clear notes for the user's starting location.
2. NEVER invent road distances, exact driving minutes, ticket prices, opening hours, phone numbers, hotel room rates, or availability. When a record does not contain verified hours/facilities, output exactly "Information not verified".
3. Do NOT include any km numbers or minute counts inside stop notes because live road routing is computed separately by Google Maps Routes API on the map.
4. For estimatedExpenses, clearly mark EVERY estimate as "Estimated range — verify locally" or "Information not verified" if budget/group details do not support a safe rough note. Never claim prices are exact or verified.
5. Respect the user's number of days (${inputs.days}), transport (${inputs.transport}), group type (${inputs.groupType}), and interests (${inputs.interests.join(', ')}).
6. Output valid JSON matching the requested schema.`;

  const prompt = JSON.stringify({
    request: inputs,
    availableDatabaseRecords: records.slice(0, 45),
    instruction:
      'Generate a structured day-by-day Godavari trip itinerary. Use exact record names, districts, and lat/lng values from availableDatabaseRecords (keep lat/lng null if null in source). Include sunrise/sunset advice where relevant to river/backwater/beach stops.',
  });

  const interaction = await ai.interactions.create({
    model: 'gemini-helium',
    input: prompt,
    system_instruction: systemInstruction,
    generation_config: { thinking_level: 'low' },
    store: false,
    response_format: {
      type: 'text',
      mime_type: 'application/json',
      schema: {
        type: 'object',
        properties: {
          title: { type: 'string' },
          summary: { type: 'string' },
          dailyNote: { type: 'string' },
          verificationNotice: { type: 'string' },
          days: {
            type: 'array',
            items: {
              type: 'object',
              properties: {
                dayNumber: { type: 'integer' },
                theme: { type: 'string' },
                dailySummary: { type: 'string' },
                sunriseTip: { type: 'string' },
                sunsetTip: { type: 'string' },
                stops: {
                  type: 'array',
                  items: {
                    type: 'object',
                    properties: {
                      order: { type: 'integer' },
                      name: { type: 'string' },
                      district: { type: 'string' },
                      category: { type: 'string' },
                      recommendedDuration: { type: 'string' },
                      openingHours: { type: 'string' },
                      facilities: { type: 'string' },
                      notes: { type: 'string' },
                      nearbySuggestion: { type: 'string' },
                      verificationStatus: { type: 'string' },
                      lat: { type: 'number', nullable: true },
                      lng: { type: 'number', nullable: true },
                    },
                    required: [
                      'order',
                      'name',
                      'district',
                      'category',
                      'recommendedDuration',
                      'openingHours',
                      'facilities',
                      'notes',
                      'nearbySuggestion',
                      'verificationStatus',
                    ],
                  },
                },
              },
              required: ['dayNumber', 'theme', 'dailySummary', 'sunriseTip', 'sunsetTip', 'stops'],
            },
          },
          estimatedExpenses: {
            type: 'object',
            properties: {
              disclaimer: { type: 'string' },
              fuelEstimate: { type: 'string' },
              foodEstimate: { type: 'string' },
              accommodationEstimate: { type: 'string' },
              entryEstimate: { type: 'string' },
              totalEstimate: { type: 'string' },
            },
            required: [
              'disclaimer',
              'fuelEstimate',
              'foodEstimate',
              'accommodationEstimate',
              'entryEstimate',
              'totalEstimate',
            ],
          },
          accommodationNotes: { type: 'array', items: { type: 'string' } },
          hiddenGemSuggestions: { type: 'array', items: { type: 'string' } },
        },
        required: [
          'title',
          'summary',
          'dailyNote',
          'verificationNotice',
          'days',
          'estimatedExpenses',
          'accommodationNotes',
          'hiddenGemSuggestions',
        ],
      },
    },
  });

  const text = interaction.output_text?.trim();
  if (!text) {
    throw new Error('Empty response received from itinerary planner model.');
  }
  return JSON.parse(text) as GeneratedTripPlan;
}

export interface ArchiveClassification {
  tags: string[];
  suggestedLocation: string;
  confidenceNote: string;
}

export async function classifyArchiveImage(
  imageDataUrl: string | null,
  caption: string,
  filename: string,
): Promise<ArchiveClassification> {
  const ai = getAiClient();

  const contentBlocks: Array<
    | { type: 'image'; mime_type: string; data: string }
    | { type: 'text'; text: string }
  > = [];

  if (imageDataUrl && imageDataUrl.startsWith('data:image/')) {
    const match = imageDataUrl.match(/^data:(image\/[a-zA-Z0-9+.-]+);base64,(.+)$/);
    if (match) {
      contentBlocks.push({
        type: 'image',
        mime_type: match[1],
        data: match[2],
      });
    }
  }

  contentBlocks.push({
    type: 'text',
    text: `Analyze this Godavari Sithralu Instagram archive item.
Caption: "${caption || '(none)'}"
Filename: "${filename}"
Allowed categories: ${ARCHIVE_CATEGORIES.join(', ')}

Rules:
1. Select 1 to 5 accurate tags ONLY from the allowed categories list. If unsure, include "Uncategorized".
2. Suggest a specific location ONLY if there is reliable metadata in the caption/filename or unmistakable visual evidence; otherwise set suggestedLocation to "" (empty string).
3. Set confidenceNote to a concise factual sentence reminding admins that AI suggestions require human verification.`,
  });

  const interaction = await ai.interactions.create({
    model: 'gemini-helium',
    input: contentBlocks,
    generation_config: { thinking_level: 'low' },
    store: false,
    response_format: {
      type: 'text',
      mime_type: 'application/json',
      schema: {
        type: 'object',
        properties: {
          tags: { type: 'array', items: { type: 'string' } },
          suggestedLocation: { type: 'string' },
          confidenceNote: { type: 'string' },
        },
        required: ['tags', 'suggestedLocation', 'confidenceNote'],
      },
    },
  });

  const text = interaction.output_text?.trim();
  if (!text) {
    throw new Error('Empty response received from image classification model.');
  }
  const parsed = JSON.parse(text) as ArchiveClassification;
  const allowedSet = new Set<string>(ARCHIVE_CATEGORIES);
  const cleanTags = (parsed.tags ?? []).filter((t) => allowedSet.has(t));
  return {
    tags: cleanTags.length > 0 ? cleanTags : ['Uncategorized'],
    suggestedLocation: parsed.suggestedLocation ?? '',
    confidenceNote: parsed.confidenceNote || 'AI suggestion — requires manual admin verification.',
  };
}
