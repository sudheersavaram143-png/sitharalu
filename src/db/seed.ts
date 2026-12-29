import { count } from 'drizzle-orm';
import { db } from './index.ts';
import {
  events,
  foodPlaces,
  itineraries,
  photos,
  places,
  siteSettings,
  stories,
  temples,
} from './schema.ts';

const IMG_HERO = '/src/assets/images/hero_konaseema_backwaters_1798562092742.jpg';
const IMG_TEMPLE = '/src/assets/images/temple_godavari_gopuram_1798562092463.jpg';
const IMG_SUNSET = '/src/assets/images/godavari_river_sunset_1798562091983.jpg';
const IMG_VILLAGE = '/src/assets/images/konaseema_village_paddy_1798562095283.jpg';
const IMG_FOOD = '/src/assets/images/godavari_traditional_feast_1798562095058.jpg';
const IMG_SANKRANTI = '/src/assets/images/sankranti_muggu_festival_1798562096291.jpg';

export async function ensureSeedData(): Promise<void> {
  const existingPlaces = await db.select({ value: count() }).from(places);
  if (Number(existingPlaces[0]?.value ?? 0) === 0) {
    await db
      .insert(places)
      .values([
        {
          slug: 'konaseema-backwaters-canals',
          titleEn: 'Konaseema Backwaters & Coconut Canals',
          titleTe: 'కోనసీమ బ్యాక్‌వాటర్స్ & కొబ్బరి కాలువలు',
          category: 'backwaters',
          district: 'Konaseema',
          village: 'Sample listing — Konaseema delta',
          descriptionEn:
            'Lush green coconut palm groves reflecting in serene Godavari canals with traditional country boat routes and quiet village trails.',
          descriptionTe:
            'ప్రశాంతమైన గోదావరి కాలువలలో ప్రతిబింబించే పచ్చని కొబ్బరి తోటలు, పడవ ప్రయాణాలు మరియు గ్రామ మార్గాలు.',
          imageUrl: IMG_HERO,
          facilities: 'Verify local boat jetties, parking, and restrooms on arrival.',
          travelTips: 'Sunrise and late afternoon offer cooler breezes and warm photography light.',
          isVerified: false,
          isDemo: true,
          featured: true,
        },
        {
          slug: 'godavari-riverfront-arch-bridge',
          titleEn: 'Godavari Riverfront & Arch Bridge',
          titleTe: 'గోదావరి నదీ తీరం & ఆర్చ్ బ్రిడ్జి',
          category: 'bridges',
          district: 'East Godavari',
          village: 'Sample listing — Rajamahendravaram belt',
          descriptionEn:
            'Wide riverbanks framed by iconic arch bridges where evening breezes, fishing boats, and golden sunsets create memorable views.',
          descriptionTe:
            'సాయంత్రపు చల్లని గాలులు, మత్స్యకారుల పడవలు మరియు బంగారు సూర్యాస్తమయ దృశ్యాలతో అలరారే గోదావరి తీరం.',
          imageUrl: IMG_SUNSET,
          facilities: 'Public viewing embankments; verify access hours and safety railings locally.',
          travelTips: 'Ideal for sunset photography and riverfront walks with family.',
          isVerified: false,
          isDemo: true,
          featured: true,
        },
        {
          slug: 'konaseema-village-paddy-trails',
          titleEn: 'Emerald Paddy Trails & Rural Villages',
          titleTe: 'పచ్చని వరి పొలాలు & పల్లె అందాలు',
          category: 'villages',
          district: 'Konaseema',
          village: 'Sample listing — Rural Konaseema',
          descriptionEn:
            'Peaceful morning mist rolling across vibrant green rice fields and irrigation canals lined with swaying coconut palms.',
          descriptionTe:
            'ఉదయపు మంచులో మెరిసే పచ్చని వరి పొలాలు, కొబ్బరి చెట్లతో నిండిన పల్లె దారులు.',
          imageUrl: IMG_VILLAGE,
          facilities: 'Rural roads; carry drinking water and respect agricultural fields.',
          travelTips: 'Best experienced on a slow morning drive or bicycle ride.',
          isVerified: false,
          isDemo: true,
          featured: true,
        },
        {
          slug: 'west-godavari-river-islands',
          titleEn: 'Godavari River Islands & Viewpoints',
          titleTe: 'గోదావరి లంకలు & వీక్షణ ప్రదేశాలు',
          category: 'islands',
          district: 'West Godavari',
          village: 'Sample listing — West Godavari bank',
          descriptionEn:
            'Fertile river islands (lankas) surrounded by flowing branches of the Godavari river, known for calm waters and birdlife.',
          descriptionTe:
            'గోదావరి నది పాయల మధ్య ఉన్న సారవంతమైన లంక గ్రామాలు మరియు ప్రశాంత వీక్షణ ప్రదేశాలు.',
          imageUrl: IMG_HERO,
          facilities: 'Verify ferry schedules and seasonal water levels locally before visiting.',
          travelTips: 'Avoid peak monsoon crossing without official local clearance.',
          isVerified: false,
          isDemo: true,
          featured: false,
        },
        {
          slug: 'antarvedi-coastal-confluence',
          titleEn: 'Coastal Beach & River Confluence',
          titleTe: 'సముద్ర తీరం & గోదావరి సంగమం',
          category: 'beaches',
          district: 'Konaseema',
          village: 'Sample listing — Coastal Konaseema',
          descriptionEn:
            'Scenic shoreline where the Vasishta branch of the Godavari meets the Bay of Bengal amid coconut plantations and breezy sands.',
          descriptionTe:
            'వశిష్ఠ గోదావరి బంగాళాఖాతంలో కలిసే సుందరమైన తీరప్రాంతం మరియు కొబ్బరి తోటలు.',
          imageUrl: IMG_SUNSET,
          facilities: 'Verify seasonal beach access and safety notices locally.',
          travelTips: 'Early mornings and evenings are comfortable; check tide advisories.',
          isVerified: false,
          isDemo: true,
          featured: false,
        },
        {
          slug: 'east-godavari-heritage-ghats',
          titleEn: 'Heritage River Ghats & Culture Walk',
          titleTe: 'చారిత్రక స్నాన ఘాట్లు & సాంస్కృతిక నడక',
          category: 'heritage',
          district: 'East Godavari',
          village: 'Sample listing — East Godavari',
          descriptionEn:
            'Traditional riverside steps celebrating centuries of Telugu literature, arts, Pushkaram gatherings, and morning rituals.',
          descriptionTe:
            'తెలుగు సాహిత్యం, కళలు మరియు పుష్కర వైభవానికి ప్రతీకలైన గోదావరి ఘాట్లు.',
          imageUrl: IMG_TEMPLE,
          facilities: 'Verify local parking and pilgrim guidance counters before festival days.',
          travelTips: 'Dress modestly and keep the riverfront clean.',
          isVerified: false,
          isDemo: true,
          featured: false,
        },
      ])
      .onConflictDoNothing();
  }

  const existingTemples = await db.select({ value: count() }).from(temples);
  if (Number(existingTemples[0]?.value ?? 0) === 0) {
    await db
      .insert(temples)
      .values([
        {
          slug: 'demo-konaseema-coastal-temple',
          nameEn: 'Konaseema Coastal Heritage Temple (Demo Entry)',
          nameTe: 'కోనసీమ తీర ప్రాంత దేవాలయం (నమూనా నమోదు)',
          deityEn: 'Traditional Preside Deity (Verify official record)',
          deityTe: 'ప్రధాన దైవం (అధికారిక సమాచారం నిర్ధారించండి)',
          district: 'Konaseema',
          village: 'Pending admin verification',
          historyEn:
            'Placeholder profile for administrators to publish verified temple architecture history, sthalapuranam, and stone inscriptions.',
          historyTe:
            'ఆలయ చరిత్ర, స్థలపురాణం మరియు శిల్పకళా వివరాలను అడ్మిన్ ధృవీకరణ తర్వాత ఇక్కడ ప్రచురించవచ్చు.',
          significanceEn:
            'Known for annual riverfront utsavams, serene coconut-lined courtyards, and heritage South Indian gopuram architecture.',
          significanceTe:
            'వార్షిక ఉత్సవాలు, ప్రశాంతమైన ప్రాంగణం మరియు సాంప్రదాయ గోపుర శిల్పకళకు ప్రసిద్ధి.',
          timingsNote: 'Timings: Pending admin verification — confirm locally before travel.',
          festivals: 'Annual Kalyanotsavam & Sankranti Utsavams (dates announced yearly)',
          visitorInfo: 'Traditional attire encouraged; verify darshan queue details on arrival.',
          imageUrl: IMG_TEMPLE,
          isVerified: false,
          isDemo: true,
        },
        {
          slug: 'demo-east-godavari-hill-temple',
          nameEn: 'East Godavari Hill Shrine (Demo Entry)',
          nameTe: 'తూర్పు గోదావరి కొండ దేవాలయం (నమూనా నమోదు)',
          deityEn: 'Traditional Preside Deity (Verify official record)',
          deityTe: 'ప్రధాన దైవం (అధికారిక సమాచారం నిర్ధారించండి)',
          district: 'East Godavari',
          village: 'Pending admin verification',
          historyEn:
            'Administrators can update this entry with verified temple trust details, step-by-step directions, and seasonal festival calendars.',
          historyTe:
            'ఆలయ ట్రస్ట్ వివరాలు, మార్గ నిర్దేశకాలు మరియు ఉత్సవ తేదీలను అడ్మిన్ నవీకరించవచ్చు.',
          significanceEn:
            'Important pilgrimage destination drawing devotees from across Andhra Pradesh and neighboring states.',
          significanceTe:
            'ఆంధ్రప్రదేశ్ మరియు పొరుగు రాష్ట్రాల నుండి భక్తులను ఆకర్షించే ప్రముఖ పుణ్యక్షేత్రం.',
          timingsNote: 'Timings: Pending admin verification — confirm locally before travel.',
          festivals: 'Brahmotsavam & Karthika Masam specials',
          visitorInfo: 'Verify hilltop transport options, parking, and prasadam counter timings.',
          imageUrl: IMG_TEMPLE,
          isVerified: false,
          isDemo: true,
        },
        {
          slug: 'demo-west-godavari-pilgrim-temple',
          nameEn: 'West Godavari Pilgrim Kshetram (Demo Entry)',
          nameTe: 'పశ్చిమ గోదావరి పుణ్యక్షేత్రం (నమూనా నమోదు)',
          deityEn: 'Traditional Preside Deity (Verify official record)',
          deityTe: 'ప్రధాన దైవం (అధికారిక సమాచారం నిర్ధారించండి)',
          district: 'West Godavari',
          village: 'Pending admin verification',
          historyEn:
            'Ready for verified historical details, heritage restoration updates, and official trustee contact notes.',
          historyTe:
            'ధృవీకరించిన చరిత్ర, పునరుద్ధరణ వివరాల కోసం సిద్ధంగా ఉన్న నమూనా నమోదు.',
          significanceEn:
            'Renowned center of devotion and Vedic traditions across the West Godavari corridor.',
          significanceTe:
            'పశ్చిమ గోదావరి ప్రాంతంలో ప్రసిద్ధి చెందిన ఆధ్యాత్మిక కేంద్రం.',
          timingsNote: 'Timings: Pending admin verification — confirm locally before travel.',
          festivals: 'Annual Tirunalla & Vaikunta Ekadashi',
          visitorInfo: 'Verify accommodation and festival crowd advisories locally.',
          imageUrl: IMG_TEMPLE,
          isVerified: false,
          isDemo: true,
        },
      ])
      .onConflictDoNothing();
  }

  const existingFood = await db.select({ value: count() }).from(foodPlaces);
  if (Number(existingFood[0]?.value ?? 0) === 0) {
    await db
      .insert(foodPlaces)
      .values([
        {
          slug: 'godavari-fish-pulusu-guide',
          nameEn: 'Clay-Pot Fish Pulusu (Regional Specialty)',
          nameTe: 'మట్టికుండ చేపల పులుసు (ప్రాంతీయ ప్రత్యేకత)',
          dishHighlight: 'Fish Pulusu (Chepala Pulusu)',
          category: 'Seafood',
          district: 'Konaseema',
          village: 'Regional dish — Konaseema & Godavari',
          descriptionEn:
            'Slow-simmered river fish cooked in tangy tamarind, roasted spices, raw mango, and curry leaves inside an earthen pot.',
          descriptionTe:
            'చింతపండు పులుసు, మామిడికాయ, కరివేపాకు మరియు మసాలాలతో మట్టికుండలో నెమ్మదిగా వండిన సంప్రదాయ చేపల పులుసు.',
          priceRangeNote: 'Sample guide — verify menu prices locally',
          contactNote: 'Admin can add verified restaurant names & contact details',
          imageUrl: IMG_FOOD,
          isVerified: false,
          isDemo: true,
        },
        {
          slug: 'royalla-iguru-coastal-prawns',
          nameEn: 'Royalla Iguru & Crab Masala Guide',
          nameTe: 'రొయ్యల ఇగురు & పీతల మసాలా',
          dishHighlight: 'Royalla Iguru & Crab Dishes',
          category: 'Seafood',
          district: 'East Godavari',
          village: 'Regional dish — Coastal Godavari',
          descriptionEn:
            'Fresh coastal prawns and local crabs tossed with caramelized onions, crushed garlic, ginger, and aromatic Godavari spices.',
          descriptionTe:
            'ఉల్లిపాయలు, అల్లం వెల్లుల్లి మరియు గోదావరి మసాలాలతో ఘుమఘుమలాడే రొయ్యల ఇగురు మరియు పీతల కూర.',
          priceRangeNote: 'Sample guide — seasonal seafood pricing varies',
          contactNote: 'Admin can add verified dining venues & hours',
          imageUrl: IMG_FOOD,
          isVerified: false,
          isDemo: true,
        },
        {
          slug: 'atreyapuram-pootharekulu-guide',
          nameEn: 'Traditional Pootharekulu Sweet Craft',
          nameTe: 'సంప్రదాయ పూతరేకులు (మిఠాయి కళ)',
          dishHighlight: 'Atreyapuram Pootharekulu',
          category: 'Sweets',
          district: 'Konaseema',
          village: 'Atreyapuram heritage sweet tradition',
          descriptionEn:
            'Paper-thin rice starch wafers delicately hand-folded with pure ghee, powdered jaggery or sugar, and roasted dry fruits.',
          descriptionTe:
            'పలుచని బియ్యం రేకులతో స్వచ్ఛమైన నెయ్యి, బెల్లం లేదా పంచదార, డ్రై ఫ్రూట్స్‌తో చేతితో చుట్టిన ప్రసిద్ధ పూతరేకులు.',
          priceRangeNote: 'Sample guide — verify box rates with local sweet makers',
          contactNote: 'Admin can list verified artisan shops & map pins',
          imageUrl: IMG_FOOD,
          isVerified: false,
          isDemo: true,
        },
        {
          slug: 'godavari-nattu-kodi-snacks',
          nameEn: 'Local Country Chicken & Evening Snacks',
          nameTe: 'నాటుకోడి కూర & సాయంత్రం పిండివంటలు',
          dishHighlight: 'Nattu Kodi Curry & Traditional Snacks',
          category: 'Chicken',
          district: 'West Godavari',
          village: 'Regional dish — West Godavari',
          descriptionEn:
            'Rustic spice-forward country chicken curries paired with hot steamed rice, alongside crisp evening snacks and traditional sweets.',
          descriptionTe:
            'ఘాటైన మసాలాలతో వండిన నాటుకోడి కూర మరియు సాయంత్రం వేడివేడి సంప్రదాయ పిండివంటలు.',
          priceRangeNote: 'Sample guide — verify locally',
          contactNote: 'Pending admin verification',
          imageUrl: IMG_FOOD,
          isVerified: false,
          isDemo: true,
        },
      ])
      .onConflictDoNothing();
  }

  const existingItineraries = await db.select({ value: count() }).from(itineraries);
  if (Number(existingItineraries[0]?.value ?? 0) === 0) {
    await db
      .insert(itineraries)
      .values([
        {
          slug: 'one-day-konaseema-tour',
          titleEn: 'One-Day Konaseema Scenic Loop',
          titleTe: 'ఒక రోజు కోనసీమ విహార యాత్ర',
          tourType: 'one-day',
          districtFocus: 'Konaseema',
          durationLabel: '1 Day (Sample)',
          distanceNote: 'Verify live route distance in Google Maps',
          summaryEn:
            'Morning canal trail, coconut groves, heritage temple stop, traditional banana-leaf lunch, and coastal sunset view.',
          summaryTe: 'ఉదయం కాలువల ప్రయాణం, కొబ్బరి తోటలు, ఆలయ దర్శనం, గోదావరి భోజనం మరియు సాయంత్రం సూర్యాస్తమయం.',
          stopsJson: JSON.stringify([
            { order: 1, placeName: 'Morning Coconut Canal Viewpoint', durationNote: '1.5 hrs (suggested)', note: 'Best at sunrise' },
            { order: 2, placeName: 'Local Konaseema Heritage Temple', durationNote: '1 hr (suggested)', note: 'Verify darshan hours' },
            { order: 3, placeName: 'Traditional Godavari Meal Stop', durationNote: '1 hr (suggested)', note: 'Try regional specialties' },
            { order: 4, placeName: 'Pootharekulu Sweet Artisan Lane', durationNote: '45 mins (suggested)', note: 'Sample & takeaway' },
            { order: 5, placeName: 'Riverbank / Coastal Sunset Point', durationNote: '1.5 hrs (suggested)', note: 'Evening breeze' },
          ]),
          isDemo: true,
        },
        {
          slug: 'two-day-konaseema-explorer',
          titleEn: 'Two-Day Konaseema & Backwaters',
          titleTe: 'రెండు రోజుల కోనసీమ & బ్యాక్‌వాటర్స్',
          tourType: 'two-day',
          districtFocus: 'Konaseema',
          durationLabel: '2 Days (Sample)',
          distanceNote: 'Verify live route distance in Google Maps',
          summaryEn: 'Relaxed two-day journey covering villages, backwaters, temple towns, artisan sweets, and quiet shorelines.',
          summaryTe: 'పల్లె అందాలు, బ్యాక్‌వాటర్స్, ఆలయాలు, మిఠాయి కళాకారులు మరియు తీరప్రాంతాలతో రెండు రోజుల యాత్ర.',
          stopsJson: JSON.stringify([
            { order: 1, placeName: 'Day 1: Paddy Trails & Village Morning Walk', durationNote: '2 hrs (suggested)', note: 'Camera friendly' },
            { order: 2, placeName: 'Day 1: Backwater Country Boat Stretch', durationNote: '2 hrs (suggested)', note: 'Check local operator' },
            { order: 3, placeName: 'Day 2: Coastal Temple & Confluence Beach', durationNote: '3 hrs (suggested)', note: 'Early departure' },
            { order: 4, placeName: 'Day 2: Local Seafood & Sweet Markets', durationNote: '2 hrs (suggested)', note: 'Verify venue hours' },
          ]),
          isDemo: true,
        },
        {
          slug: 'three-day-godavari-grand',
          titleEn: 'Three-Day Godavari Districts Tour',
          titleTe: 'మూడు రోజుల ఉమ్మడి గోదావరి యాత్ర',
          tourType: 'three-day',
          districtFocus: 'East Godavari',
          durationLabel: '3 Days (Sample)',
          distanceNote: 'Verify live route distance in Google Maps',
          summaryEn: 'Sample circuit spanning East Godavari riverfronts, Konaseema green belt, and West Godavari pilgrim centers.',
          summaryTe: 'తూర్పు గోదావరి, కోనసీమ మరియు పశ్చిమ గోదావరి అందాలను కలుపుతూ మూడు రోజుల నమూనా యాత్ర.',
          stopsJson: JSON.stringify([
            { order: 1, placeName: 'Day 1: East Godavari River Ghats & Arch Bridge', durationNote: 'Full Day', note: 'Sunset focus' },
            { order: 2, placeName: 'Day 2: Konaseema Coconut Canals & Coastal Belt', durationNote: 'Full Day', note: 'Village food & culture' },
            { order: 3, placeName: 'Day 3: West Godavari River Islands & Temples', durationNote: 'Full Day', note: 'Confirm ferry & timings' },
          ]),
          isDemo: true,
        },
        {
          slug: 'godavari-temple-pilgrim-circuit',
          titleEn: 'Godavari Temple & Heritage Circuit',
          titleTe: 'గోదావరి పుణ్యక్షేత్రాల యాత్ర',
          tourType: 'temple',
          districtFocus: 'East Godavari',
          durationLabel: '1–2 Days (Sample)',
          distanceNote: 'Verify official temple timings & route distances',
          summaryEn: 'Spiritual itinerary connecting major hill shrines, coastal temples, and traditional river ghats.',
          summaryTe: 'కొండ దేవాలయాలు, తీర ప్రాంత ఆలయాలు మరియు స్నాన ఘాట్లను కలిపే ఆధ్యాత్మిక యాత్ర.',
          stopsJson: JSON.stringify([
            { order: 1, placeName: 'Sunrise River Ghat Abhishekam', durationNote: '1 hr', note: 'Early morning' },
            { order: 2, placeName: 'District Heritage Shrine 1', durationNote: '1.5 hrs', note: 'Verify queue timings' },
            { order: 3, placeName: 'District Heritage Shrine 2', durationNote: '1.5 hrs', note: 'Dress modestly' },
          ]),
          isDemo: true,
        },
        {
          slug: 'photography-sunrise-sunset-tour',
          titleEn: 'Golden Hour Photography Route',
          titleTe: 'ఫోటోగ్రఫీ గోల్డెన్ అవర్ రూట్',
          tourType: 'photography',
          districtFocus: 'Konaseema',
          durationLabel: '1 Day (Sample)',
          distanceNote: 'Verify route timing in Google Maps',
          summaryEn: 'Built for photographers chasing misty paddy dawns, wooden boats, temple reflections, and glowing river bridges.',
          summaryTe: 'పొగమంచు వరి పొలాలు, పడవలు, ఆలయ ప్రతిబింబాలు మరియు వంతెనల సూర్యాస్తమయాల కోసం ప్రత్యేక రూట్.',
          stopsJson: JSON.stringify([
            { order: 1, placeName: 'Misty Paddy Fields & Canal Bend', durationNote: '1.5 hrs', note: 'Arrive before sunrise' },
            { order: 2, placeName: 'Temple Tank Reflections', durationNote: '1 hr', note: 'Soft morning angle' },
            { order: 3, placeName: 'Arch Bridge River Sunset', durationNote: '1.5 hrs', note: 'Tripod recommended' },
          ]),
          isDemo: true,
        },
        {
          slug: 'family-bike-beach-friends-bundle',
          titleEn: 'Friends Bike Ride & Coastal Breezes',
          titleTe: 'మిత్రుల బైక్ రైడ్ & బీచ్ యాత్ర',
          tourType: 'bike',
          districtFocus: 'West Godavari',
          durationLabel: '1 Day (Sample)',
          distanceNote: 'Verify road conditions & distances locally',
          summaryEn: 'Smooth palm-shaded country roads ideal for weekend riders, cafe stops, and coastal beach sunsets.',
          summaryTe: 'కొబ్బరి చెట్ల నీడలో పల్లె రోడ్లపై బైక్ ప్రయాణం మరియు సముద్ర తీర సూర్యాస్తమయం.',
          stopsJson: JSON.stringify([
            { order: 1, placeName: 'Shaded Canal Road Stretch', durationNote: '1.5 hrs', note: 'Wear helmets & ride safely' },
            { order: 2, placeName: 'Local Tiffin & Filter Coffee Stop', durationNote: '45 mins', note: 'Morning break' },
            { order: 3, placeName: 'Coastal Beach & Fishing Harbour View', durationNote: '2 hrs', note: 'Evening sunset' },
          ]),
          isDemo: true,
        },
      ])
      .onConflictDoNothing();
  }

  const existingPhotos = await db.select({ value: count() }).from(photos);
  if (Number(existingPhotos[0]?.value ?? 0) === 0) {
    await db.insert(photos).values([
      {
        photographerName: 'Godavari Sithralu (Demo Showcase)',
        village: 'Konaseema Delta',
        district: 'Konaseema',
        locationName: 'Coconut Palm Backwaters',
        category: 'rivers',
        title: 'First Light Over Konaseema Canals',
        description:
          'Sample showcase photograph capturing a quiet wooden boat drifting past lush coconut palms at golden hour.',
        imageUrl: IMG_HERO,
        copyrightAccepted: true,
        status: 'approved',
        isPhotoOfWeek: true,
        likesCount: 0,
        isDemo: true,
      },
      {
        photographerName: 'Community Archive (Demo)',
        village: 'Riverbank Belt',
        district: 'East Godavari',
        locationName: 'Godavari Arch Bridge Viewpoint',
        category: 'sunsets',
        title: 'Amber Dusk Along the Godavari',
        description:
          'Sample showcase photograph showing wooden fishing boats resting beneath a glowing sunset sky.',
        imageUrl: IMG_SUNSET,
        copyrightAccepted: true,
        status: 'approved',
        isPhotoOfWeek: false,
        likesCount: 0,
        isDemo: true,
      },
      {
        photographerName: 'Community Archive (Demo)',
        village: 'Heritage Town',
        district: 'East Godavari',
        locationName: 'Temple Pond Courtyard',
        category: 'temples',
        title: 'Morning Reflection at the Gopuram',
        description: 'Sample showcase photograph capturing warm sunrise light across traditional temple architecture.',
        imageUrl: IMG_TEMPLE,
        copyrightAccepted: true,
        status: 'approved',
        isPhotoOfWeek: false,
        likesCount: 0,
        isDemo: true,
      },
      {
        photographerName: 'Community Archive (Demo)',
        village: 'Rural Konaseema',
        district: 'Konaseema',
        locationName: 'Irrigation Canal & Paddy Trail',
        category: 'village_life',
        title: 'Dawn Walk Through Emerald Fields',
        description: 'Sample showcase photograph illustrating peaceful morning mist over Konaseema rice paddies.',
        imageUrl: IMG_VILLAGE,
        copyrightAccepted: true,
        status: 'approved',
        isPhotoOfWeek: false,
        likesCount: 0,
        isDemo: true,
      },
      {
        photographerName: 'Community Archive (Demo)',
        village: 'Godavari Kitchen',
        district: 'West Godavari',
        locationName: 'Traditional Banana-Leaf Spread',
        category: 'food',
        title: 'Flavors of the Godavari Table',
        description: 'Sample culinary photograph featuring regional fish pulusu, spiced prawns, and delicate pootharekulu.',
        imageUrl: IMG_FOOD,
        copyrightAccepted: true,
        status: 'approved',
        isPhotoOfWeek: false,
        likesCount: 0,
        isDemo: true,
      },
      {
        photographerName: 'Community Archive (Demo)',
        village: 'Village Courtyard',
        district: 'Konaseema',
        locationName: 'Sankranti Muggu Celebration',
        category: 'sankranti',
        title: 'Marigolds & Muggu at Sunrise',
        description: 'Sample cultural photograph celebrating traditional Sankranti courtyard artistry and brass lamps.',
        imageUrl: IMG_SANKRANTI,
        copyrightAccepted: true,
        status: 'approved',
        isPhotoOfWeek: false,
        likesCount: 0,
        isDemo: true,
      },
    ]);
  }

  const existingStories = await db.select({ value: count() }).from(stories);
  if (Number(existingStories[0]?.value ?? 0) === 0) {
    await db.insert(stories).values([
      {
        authorName: 'Godavari Sithralu Editorial (Demo)',
        title: 'Mornings Along the Coconut Canals of Konaseema',
        village: 'Konaseema Delta',
        district: 'Konaseema',
        category: 'Travel Experience',
        content:
          'Long before traffic wakes along the main roads, the canals of Konaseema come alive with soft mist, coconut gatherers, and rhythmic oars. Traveling slowly lets you hear the temple bells echo across green paddy banks and smell fresh jaggery drifting from village verandas. This sample story demonstrates how community members can share their own authentic Godavari journeys.',
        imageUrl: IMG_VILLAGE,
        status: 'approved',
        isDemo: true,
      },
      {
        authorName: 'Godavari Sithralu Editorial (Demo)',
        title: 'Why Sankranti Feels Like Home in Every Godavari Village',
        village: 'Godavari Belt',
        district: 'East Godavari',
        category: 'Traditions & Culture',
        content:
          'From the warmth of Bhogi bonfires at dawn to colorful muggu artistry, Haridasu chants, decorated Gangireddu bulls, and towering village Prabhalu during Kanuma, Sankranti unites families across Konaseema, East Godavari, and West Godavari. Share your village celebration memories using the story submission form.',
        imageUrl: IMG_SANKRANTI,
        status: 'approved',
        isDemo: true,
      },
    ]);
  }

  const existingEvents = await db.select({ value: count() }).from(events);
  if (Number(existingEvents[0]?.value ?? 0) === 0) {
    await db.insert(events).values([
      {
        titleEn: 'Bhogi Dawn Bonfires & Traditional Gatherings',
        titleTe: 'భోగి మంటలు & సంప్రదాయ వేడుకలు',
        eventType: 'sankranti',
        sankrantiDay: 'Bhogi',
        district: 'Konaseema',
        place: 'Villages across Konaseema & Godavari (Demo Schedule)',
        dateNote: 'Mid-January annually (verify exact calendar date)',
        organizerNote: 'Community / Village Committees (Demo)',
        descriptionEn:
          'Early morning bonfires, Bhogi Pallu blessings for children, and festive house decorations marking the opening day of Sankranti.',
        descriptionTe: 'సంక్రాంతి తొలిరోజున తెల్లవారుజామున భోగి మంటలు, పిల్లలకు భోగి పళ్ళు మరియు గృహాలంకరణ.',
        imageUrl: IMG_SANKRANTI,
        isUpcoming: true,
        isDemo: true,
      },
      {
        titleEn: 'Makar Sankranti Muggu, Haridasu & Gangireddu',
        titleTe: 'మకర సంక్రాంతి ముగ్గుల పోటీలు, హరిదాసు & గంగిరెద్దులు',
        eventType: 'sankranti',
        sankrantiDay: 'Sankranti',
        district: 'East Godavari',
        place: 'Towns & villages across East & West Godavari (Demo)',
        dateNote: 'Mid-January annually (verify local program)',
        organizerNote: 'Admin can publish verified village event notices',
        descriptionEn:
          'Intricate rice-flour muggu competitions, marigold gobbemmalu, devotional Haridasu melodies, and brightly adorned Gangireddu performances.',
        descriptionTe: 'రంగురంగుల ముగ్గుల పోటీలు, గొబ్బెమ్మలు, హరిదాసు కీర్తనలు మరియు గంగిరెద్దుల విన్యాసాలు.',
        imageUrl: IMG_SANKRANTI,
        isUpcoming: true,
        isDemo: true,
      },
      {
        titleEn: 'Kanuma & Iconic Prabhalu Teertham Processions',
        titleTe: 'కనుమ & ప్రభల తీర్థం ఊరేగింపులు',
        eventType: 'sankranti',
        sankrantiDay: 'Kanuma',
        district: 'Konaseema',
        place: 'Konaseema villages (verify official routes locally)',
        dateNote: 'Mid-January annually (verify official schedule)',
        organizerNote: 'Pending admin verification',
        descriptionEn:
          'Honoring cattle and harvest prosperity alongside vibrant bamboo-and-silk Prabhalu processions crossing emerald paddy fields.',
        descriptionTe: 'పశువుల పూజ, పంటల వేడుకలు మరియు పచ్చని పొలాల మధ్య సాగే చారిత్రక ప్రభల తీర్థం ఊరేగింపులు.',
        imageUrl: IMG_VILLAGE,
        isUpcoming: true,
        isDemo: true,
      },
      {
        titleEn: 'Godavari Sunset Photography Meet (Community Demo)',
        titleTe: 'గోదావరి సూర్యాస్తమయ ఫోటోగ్రఫీ సమ్మేళనం (నమూనా)',
        eventType: 'photography',
        sankrantiDay: null,
        district: 'East Godavari',
        place: 'Riverfront Promenade (Exact venue TBD by Admin)',
        dateNote: 'Date to be announced',
        organizerNote: 'Godavari Sithralu Community',
        descriptionEn:
          'An open invitation placeholder for local photographers and visitors to meet, capture sunset reflections, and submit work to the gallery.',
        descriptionTe:
          'స్థానిక ఫోటోగ్రాఫర్లు మరియు పర్యాటకులు కలుసుకుని గోదావరి సూర్యాస్తమయ దృశ్యాలను బంధించే వేదిక.',
        imageUrl: IMG_SUNSET,
        isUpcoming: true,
        isDemo: true,
      },
    ]);
  }

  const defaultSettings = [
    { key: 'instagram_url', value: 'https://www.instagram.com/' },
    { key: 'youtube_url', value: 'https://www.youtube.com/' },
    { key: 'contact_email', value: 'contact@godavarisithralu.example' },
    { key: 'instagram_handle', value: '@godavarisithralu' },
    {
      key: 'announcement',
      value:
        'Welcome to Godavari Sithralu. Seeded entries are clearly marked as demo listings until verified by administrators.',
    },
  ];

  for (const s of defaultSettings) {
    await db
      .insert(siteSettings)
      .values(s)
      .onConflictDoNothing({ target: siteSettings.key });
  }
}
