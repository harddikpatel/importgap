// UI text in English and Hindi. District names stay in English (LGD names).
export const LANGS = ["en", "hi"] as const;
export type Lang = (typeof LANGS)[number];

export const CROPS = ["tur", "urad", "chana", "masoor", "soybean", "groundnut", "mustard", "sunflower", "cashew", "dates"] as const;
export type Crop = (typeof CROPS)[number];

export const CROP_NAME: Record<Crop, Record<Lang, string>> = {
  tur: { en: "Tur (arhar)", hi: "तुअर (अरहर)" },
  urad: { en: "Urad", hi: "उड़द" },
  chana: { en: "Chana (gram)", hi: "चना" },
  masoor: { en: "Masoor (lentil)", hi: "मसूर" },
  soybean: { en: "Soybean", hi: "सोयाबीन" },
  groundnut: { en: "Groundnut", hi: "मूंगफली" },
  mustard: { en: "Mustard", hi: "सरसों" },
  sunflower: { en: "Sunflower", hi: "सूरजमुखी" },
  cashew: { en: "Cashew", hi: "काजू" },
  dates: { en: "Dates", hi: "खजूर" },
};

export const STATE_NAME: Record<string, Record<Lang, string>> = {
  Gujarat: { en: "Gujarat", hi: "गुजरात" },
  Maharashtra: { en: "Maharashtra", hi: "महाराष्ट्र" },
  "Madhya Pradesh": { en: "Madhya Pradesh", hi: "मध्य प्रदेश" },
};

export const FORM_NAME: Record<string, Record<Lang, string>> = {
  grain: { en: "grain", hi: "दाना" },
  seed: { en: "seed", hi: "बीज" },
  oil: { en: "oil", hi: "तेल" },
  kernel: { en: "kernel", hi: "गिरी" },
  raw_nut: { en: "raw nut", hi: "कच्चा काजू" },
  fruit: { en: "fruit", hi: "फल" },
};

export const FIT: Record<string, Record<Lang, string>> = {
  optimal: { en: "Good fit", hi: "अच्छा मेल" },
  possible: { en: "Possible", hi: "संभव" },
  needs_irrigation: { en: "Needs irrigation", hi: "सिंचाई ज़रूरी" },
  unsuitable: { en: "Not suited", hi: "उपयुक्त नहीं" },
  climate_ok: { en: "Climate fits", hi: "जलवायु अनुकूल" },
  none: { en: "No data", hi: "डेटा नहीं" },
};

const T = {
  site: { en: "FasalFit", hi: "FasalFit" },
  tagline: {
    en: "Grow what India imports",
    hi: "जो भारत आयात करता है, उसे यहीं उगाएँ",
  },
  shareText: {
    en: "Which of the 10 crops India imports can grow in your district, and does it pay at MSP? 125 districts of Gujarat, Maharashtra and Madhya Pradesh.",
    hi: "भारत जिन 10 फ़सलों का आयात करता है, उनमें से कौन सी आपके ज़िले में उग सकती है, और MSP पर कितना मुनाफ़ा है? गुजरात, महाराष्ट्र और मध्य प्रदेश के 125 ज़िले।",
  },
  heroLead: {
    en: "In the last 12 months India paid this much for imports of 10 crops that farmers in Gujarat, Maharashtra and Madhya Pradesh can grow:",
    hi: "पिछले 12 महीनों में भारत ने उन 10 फ़सलों के आयात पर इतना ख़र्च किया, जिन्हें गुजरात, महाराष्ट्र और मध्य प्रदेश के किसान उगा सकते हैं:",
  },
  crore: { en: "crore", hi: "करोड़" },
  pickDistrict: { en: "Pick your district", hi: "अपना ज़िला चुनें" },
  pickDistrictHint: {
    en: "Tap a district on the map, or choose it from the list below.",
    hi: "नक्शे पर ज़िला दबाएँ, या नीचे की सूची से चुनें।",
  },
  crops: { en: "Crops", hi: "फ़सलें" },
  imports12m: { en: "Imports, last 12 months", hi: "आयात, पिछले 12 महीने" },
  tonnes: { en: "tonnes", hi: "टन" },
  landedPrice: { en: "Landed price (with duty)", hi: "पहुँच कीमत (शुल्क सहित)" },
  msp: { en: "MSP", hi: "एमएसपी" },
  vsMsp: { en: "vs MSP", hi: "एमएसपी की तुलना में" },
  importPrice: { en: "Import price", hi: "आयात कीमत" },
  perDay: { en: "About ₹{v} crore every day, for crops that farmers here can grow.", hi: "यानी रोज़ लगभग ₹{v} करोड़, उन फ़सलों के लिए जो यहाँ के किसान उगा सकते हैं।" },
  moneyTitle: { en: "Where the money goes", hi: "पैसा कहाँ जाता है" },
  moneyLead: {
    en: "Each box is one crop, sized by what India paid for its imports in the last 12 months.",
    hi: "हर खाना एक फ़सल है, जिसका आकार पिछले 12 महीनों में उसके आयात पर भारत के ख़र्च के अनुसार है।",
  },
  groupOil: { en: "Edible oil and oilseeds", hi: "खाद्य तेल और तिलहन" },
  groupPulse: { en: "Pulses", hi: "दालें" },
  groupTree: { en: "Cashew and dates", hi: "काजू और खजूर" },
  goodIn: { en: "Good fit in {n} of {m} districts", hi: "{m} में से {n} ज़िलों में अच्छा मेल" },
  climateIn: { en: "Climate fits in {n} of {m} districts", hi: "{m} में से {n} ज़िलों में जलवायु अनुकूल" },
  yearChange: { en: "{p} on the 12 months before", hi: "पिछले 12 महीनों की तुलना में {p}" },
  mostlyFrom: { en: "Mostly from", hi: "मुख्य रूप से" },
  priceBelow: { en: "Import price {p}% below MSP", hi: "आयात कीमत एमएसपी से {p}% कम" },
  priceAbove: { en: "Import price {p}% above MSP", hi: "आयात कीमत एमएसपी से {p}% ज़्यादा" },
  sparkLabel: { en: "Imports each month, {from} to {to}", hi: "हर महीने का आयात, {from} से {to}" },
  perQuintal: { en: "per quintal", hi: "प्रति क्विंटल" },
  perAcre: { en: "per acre", hi: "प्रति एकड़" },
  topCountries: { en: "Main source countries", hi: "मुख्य स्रोत देश" },
  fit: { en: "Can it grow here?", hi: "क्या यहाँ उग सकती है?" },
  marginMsp: { en: "Profit at MSP", hi: "एमएसपी पर मुनाफ़ा" },
  marginImport: { en: "Profit at import price", hi: "आयात कीमत पर मुनाफ़ा" },
  marginNote: {
    en: "Profit per acre after full cost (CACP cost C2: paid-out costs, family labour, land rent and interest), using the state average yield and cost. The import price is shown only where imports exceed 50,000 tonnes a year.",
    hi: "पूरी लागत (CACP लागत C2: नकद ख़र्च, पारिवारिक श्रम, ज़मीन का किराया और ब्याज) के बाद प्रति एकड़ मुनाफ़ा, राज्य की औसत उपज और लागत पर। आयात कीमत तभी दिखाई गई है जब आयात साल में 50,000 टन से ज़्यादा है।",
  },
  allIndiaCost: { en: "All India cost", hi: "अखिल भारतीय लागत" },
  climateSoil: { en: "Climate and soil", hi: "जलवायु और मिट्टी" },
  rainAnnual: { en: "Rain per year", hi: "सालाना बारिश" },
  rainKharif: { en: "Rain, June to September", hi: "बारिश, जून से सितंबर" },
  tempKharif: { en: "Mean temperature, kharif", hi: "औसत तापमान, ख़रीफ़" },
  tempRabi: { en: "Mean temperature, rabi", hi: "औसत तापमान, रबी" },
  soilPh: { en: "Topsoil pH", hi: "ऊपरी मिट्टी का pH" },
  texture: { en: "Soil texture", hi: "मिट्टी की बनावट" },
  noSoil: { en: "No soil data at the district centre (built-up land)", hi: "ज़िले के केंद्र पर मिट्टी का डेटा नहीं (शहरी ज़मीन)" },
  kvk: {
    en: "This is a first check from long-term averages at one point in the district. Check with your Krishi Vigyan Kendra (KVK) before you decide.",
    hi: "यह ज़िले के एक बिंदु के दीर्घकालीन औसत पर आधारित पहली जाँच है। फ़ैसला लेने से पहले अपने कृषि विज्ञान केंद्र (KVK) से सलाह लें।",
  },
  whereItFits: { en: "Where it can grow", hi: "कहाँ उग सकती है" },
  byState: { en: "Profit per acre by state", hi: "राज्यवार प्रति एकड़ मुनाफ़ा" },
  state: { en: "State", hi: "राज्य" },
  season: { en: "Season", hi: "मौसम" },
  sources: { en: "Sources", hi: "स्रोत" },
  dataAsOf: { en: "Imports up to", hi: "आयात डेटा" },
  backHome: { en: "All districts", hi: "सभी ज़िले" },
  rankOrder: {
    en: "Order: fit first, then profit per acre at MSP (state average), then imports.",
    hi: "क्रम: पहले मेल, फिर एमएसपी पर प्रति एकड़ मुनाफ़ा (राज्य औसत), फिर आयात।",
  },
  officer: { en: "For district officials", hi: "ज़िला अधिकारियों के लिए" },
  officerLead: {
    en: "Which of the 10 crops can grow in each district, for all 3 states on one page. Each district links to its crops in order: fit first, then profit per acre at MSP, then imports.",
    hi: "हर ज़िले में 10 में से कौन सी फ़सलें उग सकती हैं, तीनों राज्यों के लिए एक पेज पर। हर ज़िले के पेज पर फ़सलें इस क्रम में हैं: पहले मेल, फिर एमएसपी पर प्रति एकड़ मुनाफ़ा, फिर आयात।",
  },
  officerCsv: { en: "Download all districts and crops (CSV)", hi: "सभी ज़िले और फ़सलें डाउनलोड करें (CSV)" },
  goodFitCount: { en: "Districts with a good fit", hi: "अच्छे मेल वाले ज़िले" },
  kpiDistricts: { en: "districts", hi: "ज़िले" },
  kpiCrops: { en: "crops", hi: "फ़सलें" },
  kpiRatings: { en: "ratings", hi: "रेटिंग" },
  kpiLittle: { en: "good fit, little grown", hi: "अच्छा मेल, कम बुवाई" },
  mapsTitle: { en: "Where each crop fits", hi: "हर फ़सल का मेल कहाँ है" },
  mapsLead: { en: "One map per crop, each district coloured by fit. Click a map to open the crop page.", hi: "हर फ़सल का एक नक्शा, हर ज़िला मेल के रंग में। फ़सल पेज खोलने के लिए नक्शे पर क्लिक करें।" },
  goodOf: { en: "{n} of {m} districts a good fit", hi: "{m} में से {n} ज़िलों में अच्छा मेल" },
  oppTitle: { en: "Where to start: good fit, little grown", hi: "कहाँ से शुरू करें: अच्छा मेल, कम बुवाई" },
  oppLead: {
    en: "{n} district and crop pairs rate a good fit, but the district grew under 1,000 ha a year ({years}, DES). Crops are sorted by India's import bill.",
    hi: "{n} ज़िला और फ़सल जोड़ियों में अच्छा मेल है, पर ज़िले में साल में 1,000 हेक्टेयर से कम बुवाई हुई ({years}, DES)। फ़सलें भारत के आयात बिल के क्रम में हैं।",
  },
  importsIn12: { en: "₹{v} crore imported in 12 months", hi: "12 महीनों में ₹{v} करोड़ का आयात" },
  boardTitle: { en: "District board", hi: "ज़िला बोर्ड" },
  boardLead: {
    en: "Click a crop to sort the districts by fit. Hover over or tap a square for details.",
    hi: "ज़िलों को मेल के क्रम में लगाने के लिए फ़सल पर क्लिक करें। ब्योरे के लिए किसी खाने पर माउस रखें या टैप करें।",
  },
  allStates: { en: "All states", hi: "सभी राज्य" },
  findDistrict: { en: "Find a district", hi: "ज़िला खोजें" },
  ringNote: { en: "white ring", hi: "सफ़ेद घेरा" },
  district: { en: "District", hi: "ज़िला" },
  officerNote: {
    en: "Fit comes from long-term climate and soil at one point in each district. Profit uses state averages (CACP), so it is the same for every district in a state. The fit rating does not use what is grown today; ○ marks a good fit where the district grows under 1,000 hectares a year (DES). It is a first screen, not advice: check with the KVK and the state agriculture department.",
    hi: "मेल हर ज़िले के एक बिंदु की दीर्घकालीन जलवायु और मिट्टी से है। मुनाफ़ा राज्य औसत (CACP) से है, इसलिए एक राज्य के हर ज़िले में एक जैसा है। मेल की रेटिंग आज की बुवाई पर आधारित नहीं है; ○ उस अच्छे मेल को दिखाता है जहाँ ज़िले में साल में 1,000 हेक्टेयर से कम बुवाई होती है (DES)। यह पहली जाँच है, सलाह नहीं: KVK और राज्य कृषि विभाग से पुष्टि करें।",
  },
  method: { en: "How the fit rating is worked out", hi: "मेल की रेटिंग कैसे तय होती है" },
  provTitle: { en: "Where each figure comes from", hi: "हर आँकड़ा कहाँ से आता है" },
  provFigure: { en: "Figure", hi: "आँकड़ा" },
  provKind: { en: "Type", hi: "प्रकार" },
  provSource: { en: "Source", hi: "स्रोत" },
  provAsOf: { en: "As of", hi: "कब तक" },
  kindOfficial: { en: "Official", hi: "सरकारी" },
  kindFromOfficial: { en: "Calculated by FasalFit from official figures", hi: "सरकारी आँकड़ों से FasalFit की गणना" },
  kindOurs: { en: "Calculated by FasalFit (not an official rating)", hi: "FasalFit की गणना (सरकारी रेटिंग नहीं)" },
  areaGrown: { en: "Area grown", hi: "बुवाई का रकबा" },
  haYear: { en: "ha a year", hi: "हेक्टेयर प्रति वर्ष" },
  noAreaData: {
    en: "–: no DES figure (the district was formed after 2022-23, or DES lists no area for the crop in this state).",
    hi: "–: DES आँकड़ा नहीं (ज़िला 2022-23 के बाद बना, या DES में इस राज्य के लिए इस फ़सल का रकबा नहीं है)।",
  },
  littleGrownTitle: { en: "Good fit, but little grown here", hi: "अच्छा मेल, पर यहाँ कम बोई जाती है" },
  littleGrownLead: {
    en: "These crops are a good fit for the climate and soil, but the district grew less than 1,000 hectares a year of each ({years}, DES). Ask the KVK why: market, water, seed or habit can each be the reason.",
    hi: "ये फ़सलें जलवायु और मिट्टी के लिए अच्छा मेल हैं, पर ज़िले में इनमें से हर एक की बुवाई साल में 1,000 हेक्टेयर से कम हुई ({years}, DES)। KVK से कारण पूछें: बाज़ार, पानी, बीज या आदत, कोई भी कारण हो सकता है।",
  },
  littleGrownMark: { en: "Good fit, under 1,000 ha grown a year", hi: "अच्छा मेल, साल में 1,000 हेक्टेयर से कम बुवाई" },
  noImportPrice: { en: "small imports", hi: "कम आयात" },
  dutyTitle: { en: "What if the import duty changes?", hi: "अगर आयात शुल्क बदले तो?" },
  dutyNow: { en: "Import duty today is about {n}%.", hi: "आज आयात शुल्क लगभग {n}% है।" },
  dutyFreeNow: { en: "Imports are duty-free today.", hi: "आज आयात पर कोई शुल्क नहीं है।" },
  dutyLead: {
    en: "Move the slider to see the import price and your profit per acre at another duty.",
    hi: "दूसरे शुल्क पर आयात कीमत और प्रति एकड़ मुनाफ़ा देखने के लिए स्लाइडर खिसकाएँ।",
  },
  importDuty: { en: "Import duty", hi: "आयात शुल्क" },
  breakEvenDuty: { en: "Pays from duty of", hi: "इतने शुल्क से मुनाफ़ा" },
  paysAtZero: { en: "pays even at 0%", hi: "0% पर भी मुनाफ़ा" },
  dutyNote: {
    en: "Assumes the world price (CIF) stays as it was over the last 12 months. Profit after full cost C2, with the state average yield and cost.",
    hi: "मान लिया गया है कि विश्व कीमत (CIF) पिछले 12 महीनों जैसी रहे। पूरी लागत C2 के बाद मुनाफ़ा, राज्य की औसत उपज और लागत पर।",
  },
  brief: { en: "Brief", hi: "सार" },
  briefTitle: { en: "Opportunity brief", hi: "अवसर सार" },
  briefLead: {
    en: "Make a one-page brief for this crop in this district, from the numbers on this site. You can print it or take it to your bank.",
    hi: "इस ज़िले में इस फ़सल के लिए इस साइट के आँकड़ों से एक पेज का सार बनाएँ। आप इसे प्रिंट कर सकते हैं या बैंक ले जा सकते हैं।",
  },
  briefMake: { en: "Make the brief", hi: "सार बनाएँ" },
  briefPrint: { en: "Print", hi: "प्रिंट करें" },
  farmTitle: { en: "Your farm", hi: "आपका खेत" },
  farmLead: {
    en: "The boxes start with the state averages. Type your FPO's own yield, cost and area to see your profit. Nothing you type leaves this page.",
    hi: "खानों में पहले से राज्य औसत भरे हैं। अपने FPO की उपज, लागत और रकबा लिखें और अपना मुनाफ़ा देखें। आपकी लिखी कोई बात इस पेज से बाहर नहीं जाती।",
  },
  farmYield: { en: "Yield (quintal per acre)", hi: "उपज (क्विंटल प्रति एकड़)" },
  farmCost: { en: "Full cost (₹ per acre)", hi: "पूरी लागत (₹ प्रति एकड़)" },
  farmAcres: { en: "Area (acres)", hi: "रकबा (एकड़)" },
  farmTotal: { en: "Whole area", hi: "पूरा रकबा" },
  farmNote: {
    en: "Profit = yield × price − full cost. Prices are MSP and the import price after duty, from the numbers on this site.",
    hi: "मुनाफ़ा = उपज × कीमत − पूरी लागत। कीमतें एमएसपी और शुल्क सहित आयात कीमत हैं, इस साइट के आँकड़ों से।",
  },
  briefNote: {
    en: "The text is written by an AI model on Amazon Bedrock from the numbers on this site only. Check it with your Krishi Vigyan Kendra (KVK) before you decide.",
    hi: "यह पाठ Amazon Bedrock पर एक AI मॉडल ने केवल इस साइट के आँकड़ों से लिखा है। फ़ैसला लेने से पहले अपने कृषि विज्ञान केंद्र (KVK) से जाँच लें।",
  },
  briefOff: { en: "New briefs are switched off for now. Please try later.", hi: "नए सार अभी बंद हैं। कृपया बाद में कोशिश करें।" },
  briefLimit: {
    en: "Today's limit for new briefs is reached. Please try tomorrow. Briefs made earlier still open.",
    hi: "आज के नए सार की सीमा पूरी हो गई है। कृपया कल कोशिश करें। पहले बने सार खुलते रहेंगे।",
  },
  briefFailed: { en: "The brief could not be made. Please try again.", hi: "सार नहीं बन सका। कृपया फिर से कोशिश करें।" },
  reportLink: { en: "Report a wrong number", hi: "गलत आँकड़े की सूचना दें" },
  reportLead: {
    en: "Tell us which number on this page looks wrong. We check every report against the source and correct the site.",
    hi: "बताएँ कि इस पेज पर कौन सा आँकड़ा गलत लगता है। हम हर सूचना को स्रोत से मिलाकर साइट ठीक करते हैं।",
  },
  reportPage: { en: "Page", hi: "पेज" },
  reportFigure: { en: "Which number (for example: MSP, imports, profit per acre)", hi: "कौन सा आँकड़ा (जैसे: MSP, आयात, प्रति एकड़ लाभ)" },
  reportProblem: { en: "What is wrong (required)", hi: "क्या गलत है (ज़रूरी)" },
  reportCorrect: { en: "The right value, if you know it", hi: "सही आँकड़ा, अगर आपको पता हो" },
  reportSource: { en: "Where it comes from (a website, a document or a mandi)", hi: "यह कहाँ से है (वेबसाइट, दस्तावेज़ या मंडी)" },
  reportPrivacy: {
    en: "Don't write your name, phone number or email. We keep only what you type here, with the date.",
    hi: "अपना नाम, फ़ोन नंबर या ईमेल न लिखें। हम केवल यहाँ लिखी बात और तारीख रखते हैं।",
  },
  reportSend: { en: "Send", hi: "भेजें" },
  reportThanks: { en: "Thank you. We will check this number.", hi: "धन्यवाद। हम इस आँकड़े की जाँच करेंगे।" },
  reportBack: { en: "Back to the page", hi: "पेज पर वापस जाएँ" },
  reportInvalid: {
    en: "Please say what is wrong, in no more than 500 characters per box.",
    hi: "कृपया बताएँ कि क्या गलत है, हर खाने में 500 अक्षरों तक।",
  },
  reportLimit: { en: "Today's limit for reports is reached. Please try tomorrow.", hi: "आज की सूचनाओं की सीमा पूरी हो गई है। कृपया कल कोशिश करें।" },
  reportFailed: { en: "The report could not be sent. Please try again later.", hi: "सूचना नहीं भेजी जा सकी। कृपया बाद में कोशिश करें।" },
  mm: { en: "mm", hi: "मिमी" },
  verdictGood: { en: "{n} crops fit well here.", hi: "यहाँ {n} फ़सलों का अच्छा मेल है।" },
  verdictGoodOne: { en: "1 crop fits well here.", hi: "यहाँ 1 फ़सल का अच्छा मेल है।" },
  verdictNone: { en: "No crop is a good fit here. {n} are possible.", hi: "यहाँ किसी फ़सल का अच्छा मेल नहीं है। {n} संभव हैं।" },
  verdictBest: { en: "Best on profit: {crop}, {money} an acre at MSP.", hi: "लाभ में सबसे आगे: {crop}, MSP पर {money} प्रति एकड़।" },
  locatorLabel: { en: "Map of {state} with {district} marked", hi: "{state} का नक्शा, {district} चिह्नित" },
  pairTitle: { en: "One field, two seasons", hi: "एक खेत, दो मौसम" },
  pairLead: {
    en: "{k} in kharif, then {r} in rabi on the same field: profit per acre in a year at MSP, each crop after its own full cost.",
    hi: "एक ही खेत में ख़रीफ़ में {k}, फिर रबी में {r}: MSP पर साल भर का प्रति एकड़ लाभ, हर फ़सल की पूरी लागत घटाकर।",
  },
  atImport: { en: "At import price", hi: "आयात मूल्य पर" },
  topInState: { en: "Most in {state}: {ha} ha ({district})", hi: "{state} में सबसे ज़्यादा: {ha} हेक्टेयर ({district})" },
  importBill: { en: "India imported {v} in 12 months", hi: "भारत ने 12 महीनों में {v} का आयात किया" },
  opportunity: { en: "Opportunity", hi: "अवसर" },
  tableView: { en: "Show as a table", hi: "तालिका के रूप में देखें" },
  seasonTitle: { en: "When each crop is in the field", hi: "कौन सी फ़सल कब खेत में" },
  seasonNote: {
    en: "Usual months from sowing to harvest, for crops that are a good fit or possible here. Dates vary by district and year.",
    hi: "यहाँ अच्छे मेल या संभव फ़सलों के लिए बुवाई से कटाई तक के सामान्य महीने। तारीखें ज़िले और साल के अनुसार बदलती हैं।",
  },
  months: { en: "Jun Jul Aug Sep Oct Nov Dec Jan Feb Mar Apr May", hi: "जून जुल अग सित अक्टू नव दिस जन फ़र मार्च अप्रै मई" },
  rain: { en: "Rain", hi: "बारिश" },
  perYear: { en: "a year", hi: "सालाना" },
  junSep: { en: "June to September", hi: "जून से सितंबर" },
  meanTemp: { en: "Mean temperature", hi: "औसत तापमान" },
  acidic: { en: "acidic", hi: "अम्लीय" },
  neutral: { en: "neutral", hi: "उदासीन" },
  alkaline: { en: "alkaline", hi: "क्षारीय" },
  claySand: { en: "clay {c}%, sand {s}%", hi: "चिकनी मिट्टी {c}%, रेत {s}%" },
} as const;

export type Key = keyof typeof T;
export const t = (lang: Lang, key: Key): string => T[key][lang];

export const TEXTURE: Record<string, Record<Lang, string>> = {
  heavy: { en: "heavy (clay)", hi: "भारी (चिकनी)" },
  medium: { en: "medium (loam)", hi: "मध्यम (दोमट)" },
  light: { en: "light (sandy)", hi: "हल्की (रेतीली)" },
};

export const SEASON: Record<string, Record<Lang, string>> = {
  kharif: { en: "Kharif", hi: "ख़रीफ़" },
  rabi: { en: "Rabi", hi: "रबी" },
  perennial: { en: "Tree crop", hi: "बहुवर्षीय" },
};

// Indian digit grouping (12,34,567) for both languages.
const nf = new Intl.NumberFormat("en-IN");
export const num = (n: number) => nf.format(Math.round(n));
export const inr = (n: number) => `₹${nf.format(Math.round(n))}`;
export const signedInr = (n: number) => `${n < 0 ? "−" : "+"}₹${nf.format(Math.abs(Math.round(n)))}`;
