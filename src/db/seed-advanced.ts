import { count } from 'drizzle-orm';
import { db } from './index.ts';
import { archiveAlbums, knowledgeEntries, localExperiences } from './schema.ts';

const IMG_HERO = '/src/assets/images/hero_konaseema_backwaters_1798562092742.jpg';
const IMG_TEMPLE = '/src/assets/images/temple_godavari_gopuram_1798562092463.jpg';
const IMG_SUNSET = '/src/assets/images/godavari_river_sunset_1798562091983.jpg';
const IMG_VILLAGE = '/src/assets/images/konaseema_village_paddy_1798562095283.jpg';
const IMG_FOOD = '/src/assets/images/godavari_traditional_feast_1798562095058.jpg';
const IMG_SANKRANTI = '/src/assets/images/sankranti_muggu_festival_1798562096291.jpg';

export async function ensureAdvancedSeedData(): Promise<void> {
  const existingAlbums = await db.select({ value: count() }).from(archiveAlbums);
  if (Number(existingAlbums[0]?.value ?? 0) === 0) {
    await db
      .insert(archiveAlbums)
      .values([
        {
          slug: 'my-konaseema-collection',
          titleEn: 'My Konaseema Collection',
          titleTe: 'నా కోనసీమ సేకరణ',
          description: 'Coconut farms, serene canals, and village mornings across Konaseema.',
          coverUrl: IMG_HERO,
          isSystem: true,
        },
        {
          slug: 'famous-temples',
          titleEn: 'Famous Temples',
          titleTe: 'ప్రసిద్ధ దేవాలయాలు',
          description: 'Sacred gopurams, heritage shrines, and festival rituals.',
          coverUrl: IMG_TEMPLE,
          isSystem: true,
        },
        {
          slug: 'beautiful-godavari',
          titleEn: 'Beautiful Godavari',
          titleTe: 'అందమైన గోదావరి',
          description: 'River horizons, arch bridges, boats, and glowing sunsets.',
          coverUrl: IMG_SUNSET,
          isSystem: true,
        },
        {
          slug: 'godavari-food-diaries',
          titleEn: 'Godavari Food Diaries',
          titleTe: 'గోదావరి రుచుల డైరీ',
          description: 'Traditional meals, coastal seafood, and Atreyapuram sweets.',
          coverUrl: IMG_FOOD,
          isSystem: true,
        },
        {
          slug: 'sankranti-memories',
          titleEn: 'Sankranti Memories',
          titleTe: 'సంక్రాంతి జ్ఞాపకాలు',
          description: 'Bhogi, muggu artistry, Haridasu, Gangireddu, and Kanuma Prabhalu.',
          coverUrl: IMG_SANKRANTI,
          isSystem: true,
        },
        {
          slug: 'hidden-places',
          titleEn: 'Hidden Places',
          titleTe: 'అరుదైన అందమైన ప్రదేశాలు',
          description: 'Quiet rural trails, lanka islands, and lesser-known photography spots.',
          coverUrl: IMG_VILLAGE,
          isSystem: true,
        },
      ])
      .onConflictDoNothing();
  }

  const existingKnowledge = await db.select({ value: count() }).from(knowledgeEntries);
  if (Number(existingKnowledge[0]?.value ?? 0) === 0) {
    await db.insert(knowledgeEntries).values([
      {
        district: 'Konaseema',
        mandal: 'Pending verification',
        village: 'Konaseema Delta (Sample Entry)',
        nameEn: 'Konaseema Coconut Backwater Corridor',
        nameTe: 'కోనసీమ కొబ్బరి బ్యాక్‌వాటర్స్',
        category: 'Backwaters',
        descriptionEn:
          'Scenic canal network framed by dense coconut plantations, paddy fields, and traditional village boat crossings.',
        descriptionTe: 'కొబ్బరి తోటలు, వరి పొలాలు మరియు ప్రశాంత కాలువలతో కూడిన పర్యాటక ప్రాంతం.',
        address: 'Information not verified',
        photoUrl: IMG_HERO,
        history: 'Information not verified',
        visitingInfo: 'Information not verified — best light at sunrise and late afternoon.',
        facilities: 'Information not verified',
        nearbyPlaces: 'Regional villages, heritage shrines, and traditional sweet lanes',
        transportDetails: 'Information not verified',
        sourceRef: 'Demo starter record — awaiting admin verification',
        verificationStatus: 'Needs Review',
        isHiddenGem: false,
      },
      {
        district: 'Konaseema',
        mandal: 'Pending verification',
        village: 'Atreyapuram belt (Sample Entry)',
        nameEn: 'Atreyapuram Traditional Pootharekulu Lane',
        nameTe: 'ఆత్రేయపురం పూతరేకుల వీధి',
        category: 'Food & Heritage',
        descriptionEn:
          'Known across Andhra Pradesh for artisan families crafting delicate rice-starch pootharekulu sweets with ghee and jaggery.',
        descriptionTe: 'నెయ్యి, బెల్లంతో చేతితో తయారు చేసే ప్రసిద్ధ పూతరేకుల తయారీ సంప్రదాయం.',
        address: 'Information not verified',
        photoUrl: IMG_FOOD,
        history: 'Generational culinary craft passed down by local artisan households.',
        visitingInfo: 'Information not verified',
        facilities: 'Information not verified',
        nearbyPlaces: 'Canal roads and quiet agricultural villages',
        transportDetails: 'Information not verified',
        sourceRef: 'Demo starter record — awaiting admin verification',
        verificationStatus: 'Needs Review',
        isHiddenGem: true,
      },
      {
        district: 'East Godavari',
        mandal: 'Pending verification',
        village: 'Rajamahendravaram belt (Sample Entry)',
        nameEn: 'Godavari Arch Bridge & Heritage Ghats',
        nameTe: 'గోదావరి ఆర్చ్ బ్రిడ్జి & స్నాన ఘాట్లు',
        category: 'Riverfront',
        descriptionEn:
          'Broad riverfront corridor celebrated for historic arch bridge views, sunset reflections, and cultural Pushkaram ghats.',
        descriptionTe: 'ఆర్చ్ బ్రిడ్జి దృశ్యాలు, సూర్యాస్తమయం మరియు సాంస్కృతిక ఘాట్లకు ప్రసిద్ధి.',
        address: 'Information not verified',
        photoUrl: IMG_SUNSET,
        history: 'Information not verified',
        visitingInfo: 'Information not verified',
        facilities: 'Information not verified',
        nearbyPlaces: 'Local markets, riverfront viewpoints, and nearby temples',
        transportDetails: 'Information not verified',
        sourceRef: 'Demo starter record — awaiting admin verification',
        verificationStatus: 'Needs Review',
        isHiddenGem: false,
      },
      {
        district: 'East Godavari',
        mandal: 'Pending verification',
        village: 'Temple Heritage Corridor (Sample Entry)',
        nameEn: 'East Godavari Morning Temple & Pond Circuit',
        nameTe: 'తూర్పు గోదావరి దేవాలయ & కోనేరు ప్రాంగణం',
        category: 'Temples',
        descriptionEn:
          'Structured knowledge placeholder for documenting verified gopuram architecture, temple history, and darshan guidelines.',
        descriptionTe: 'ఆలయ చరిత్ర, గోపుర శిల్పకళ మరియు దర్శన నియమాల నమోదు కోసం.',
        address: 'Information not verified',
        photoUrl: IMG_TEMPLE,
        history: 'Information not verified',
        visitingInfo: 'Information not verified',
        facilities: 'Information not verified',
        nearbyPlaces: 'River ghats and rural craft villages',
        transportDetails: 'Information not verified',
        sourceRef: 'Demo starter record — awaiting admin verification',
        verificationStatus: 'Needs Review',
        isHiddenGem: false,
      },
      {
        district: 'West Godavari',
        mandal: 'Pending verification',
        village: 'Rural Lanka Island (Sample Entry)',
        nameEn: 'Quiet Lanka Island Sunrise Trail',
        nameTe: 'లంక గ్రామాల ఉదయపు నడక మార్గం',
        category: 'Hidden Gem',
        descriptionEn:
          'Peaceful island trail bordered by calm river branches, birdlife, and misty morning paddy stretches ideal for photographers.',
        descriptionTe: 'ప్రశాంత గోదావరి పాయలు, పక్షుల కిలకిలారావాలు మరియు ఉదయపు పొగమంచు అందాలు.',
        address: 'Information not verified',
        photoUrl: IMG_VILLAGE,
        history: 'Information not verified',
        visitingInfo: 'Information not verified — confirm local ferry safety before crossing.',
        facilities: 'Information not verified',
        nearbyPlaces: 'West Godavari pilgrim shrines and traditional village kitchens',
        transportDetails: 'Information not verified',
        sourceRef: 'Demo starter record — awaiting admin verification',
        verificationStatus: 'Needs Review',
        isHiddenGem: true,
      },
    ]);
  }

  const existingExp = await db.select({ value: count() }).from(localExperiences);
  if (Number(existingExp[0]?.value ?? 0) === 0) {
    await db.insert(localExperiences).values([
      {
        serviceType: 'boat_operator',
        nameEn: 'Konaseema Country Boat Experience (Sample Listing)',
        nameTe: 'కోనసీమ పడవ విహారం (నమూనా నమోదు)',
        district: 'Konaseema',
        village: 'Konaseema Delta',
        description:
          'Placeholder listing for verified local boat operators offering safe sunrise and sunset canal rides.',
        contactInfo: 'Information not verified',
        hoursNote: 'Information not verified',
        priceNote: 'Information not verified',
        imageUrl: IMG_HERO,
        verificationStatus: 'pending',
        isDemo: true,
      },
      {
        serviceType: 'guide',
        nameEn: 'Heritage & Temple Storyteller Guide (Sample Listing)',
        nameTe: 'ఆలయ & వారసత్వ మార్గదర్శి (నమూనా నమోదు)',
        district: 'East Godavari',
        village: 'East Godavari Belt',
        description:
          'Placeholder profile for verified bilingual local guides specializing in Telugu literature, temples, and photography trails.',
        contactInfo: 'Information not verified',
        hoursNote: 'Information not verified',
        priceNote: 'Information not verified',
        imageUrl: IMG_TEMPLE,
        verificationStatus: 'pending',
        isDemo: true,
      },
      {
        serviceType: 'cultural_experience',
        nameEn: 'Village Sankranti & Muggu Hosting (Sample Listing)',
        nameTe: 'పల్లె సంక్రాంతి & ముగ్గుల అనుభవం (నమూనా నమోదు)',
        district: 'West Godavari',
        village: 'West Godavari Village',
        description:
          'Seasonal cultural experience welcoming families to witness traditional hospitality, cooking, and festival crafts.',
        contactInfo: 'Information not verified',
        hoursNote: 'Information not verified',
        priceNote: 'Information not verified',
        imageUrl: IMG_SANKRANTI,
        verificationStatus: 'pending',
        isDemo: true,
      },
      {
        serviceType: 'photographer',
        nameEn: 'Godavari Travel & Portrait Photographer (Sample Listing)',
        nameTe: 'గోదావరి ఫోటోగ్రఫీ సేవలు (నమూనా నమోదు)',
        district: 'Konaseema',
        village: 'Konaseema',
        description:
          'Placeholder listing for local photographers offering sunrise canal shoots, family travel sessions, and festival coverage.',
        contactInfo: 'Information not verified',
        hoursNote: 'Information not verified',
        priceNote: 'Information not verified',
        imageUrl: IMG_SUNSET,
        verificationStatus: 'pending',
        isDemo: true,
      },
    ]);
  }
}
