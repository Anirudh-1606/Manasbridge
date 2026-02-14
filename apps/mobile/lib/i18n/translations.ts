import type { Language } from '@manasbridge/shared';

type TranslationMap = Record<string, Record<Language, string>>;

export const translations: TranslationMap = {
  // Common
  'common.next': {
    en: 'Next',
    hi: 'आगे',
    te: 'తదుపరి',
    ta: 'அடுத்தது',
  },
  'common.back': {
    en: 'Back',
    hi: 'पीछे',
    te: 'వెనుకకు',
    ta: 'பின்',
  },
  'common.skip': {
    en: 'Skip',
    hi: 'छोड़ें',
    te: 'దాటవేయి',
    ta: 'தவிர்',
  },
  'common.done': {
    en: 'Done',
    hi: 'हो गया',
    te: 'పూర్తయింది',
    ta: 'முடிந்தது',
  },
  'common.cancel': {
    en: 'Cancel',
    hi: 'रद्द करें',
    te: 'రద్దు చేయండి',
    ta: 'ரத்து செய்',
  },
  'common.save': {
    en: 'Save',
    hi: 'सहेजें',
    te: 'సేవ్ చేయండి',
    ta: 'சேமி',
  },
  'common.loading': {
    en: 'Loading...',
    hi: 'लोड हो रहा है...',
    te: 'లోడ్ అవుతోంది...',
    ta: 'ஏற்றுகிறது...',
  },

  // Onboarding
  'onboarding.language_title': {
    en: 'Choose your language',
    hi: 'अपनी भाषा चुनें',
    te: 'మీ భాషను ఎంచుకోండి',
    ta: 'உங்கள் மொழியைத் தேர்ந்தெடுக்கவும்',
  },
  'onboarding.phone_title': {
    en: 'Enter your phone number',
    hi: 'अपना फोन नंबर दर्ज करें',
    te: 'మీ ఫోన్ నంబర్ నమోదు చేయండి',
    ta: 'உங்கள் தொலைபேசி எண்ணை உள்ளிடவும்',
  },
  'onboarding.phone_subtitle': {
    en: 'We will send you an OTP to verify',
    hi: 'हम आपको सत्यापन के लिए OTP भेजेंगे',
    te: 'ధృవీకరణ కోసం మీకు OTP పంపుతాము',
    ta: 'சரிபார்க்க OTP அனுப்புவோம்',
  },
  'onboarding.enter_otp': {
    en: 'Enter OTP',
    hi: 'OTP दर्ज करें',
    te: 'OTP నమోదు చేయండి',
    ta: 'OTP உள்ளிடவும்',
  },
  'onboarding.verify': {
    en: 'Verify',
    hi: 'सत्यापित करें',
    te: 'ధృవీకరించండి',
    ta: 'சரிபார்க்கவும்',
  },
  'onboarding.send_otp': {
    en: 'Send OTP',
    hi: 'OTP भेजें',
    te: 'OTP పంపండి',
    ta: 'OTP அனுப்பு',
  },
  'onboarding.profile_title': {
    en: 'Tell us about yourself',
    hi: 'अपने बारे में बताएं',
    te: 'మీ గురించి చెప్పండి',
    ta: 'உங்களைப் பற்றி சொல்லுங்கள்',
  },
  'onboarding.name': {
    en: 'Name',
    hi: 'नाम',
    te: 'పేరు',
    ta: 'பெயர்',
  },
  'onboarding.age': {
    en: 'Age',
    hi: 'उम्र',
    te: 'వయస్సు',
    ta: 'வயது',
  },
  'onboarding.gender': {
    en: 'Gender',
    hi: 'लिंग',
    te: 'లింగం',
    ta: 'பாலினம்',
  },
  'onboarding.male': {
    en: 'Male',
    hi: 'पुरुष',
    te: 'పురుషుడు',
    ta: 'ஆண்',
  },
  'onboarding.female': {
    en: 'Female',
    hi: 'महिला',
    te: 'స్త్రీ',
    ta: 'பெண்',
  },
  'onboarding.other': {
    en: 'Other',
    hi: 'अन्य',
    te: 'ఇతర',
    ta: 'மற்றவை',
  },
  'onboarding.district': {
    en: 'District',
    hi: 'जिला',
    te: 'జిల్లా',
    ta: 'மாவட்டம்',
  },
  'onboarding.state': {
    en: 'State',
    hi: 'राज्य',
    te: 'రాష్ట్రం',
    ta: 'மாநிலம்',
  },
  'onboarding.emergency_title': {
    en: 'Emergency Contact',
    hi: 'आपातकालीन संपर्क',
    te: 'అత్యవసర సంప్రదింపు',
    ta: 'அவசரத் தொடர்பு',
  },
  'onboarding.emergency_subtitle': {
    en: 'Someone we can reach if you need immediate help',
    hi: 'कोई जिससे हम संपर्क कर सकें अगर आपको तुरंत मदद चाहिए',
    te: 'మీకు వెంటనే సహాయం అవసరమైతే మేము సంప్రదించగల వ్యక్తి',
    ta: 'உடனடி உதவி தேவைப்பட்டால் நாங்கள் தொடர்பு கொள்ள ஒருவர்',
  },
  'onboarding.asha_title': {
    en: 'ASHA Worker',
    hi: 'आशा कार्यकर्ता',
    te: 'ఆశా కార్యకర్త',
    ta: 'ஆஷா ஊழியர்',
  },
  'onboarding.asha_subtitle': {
    en: 'Link your ASHA worker for better care coordination',
    hi: 'बेहतर देखभाल समन्वय के लिए अपनी आशा कार्यकर्ता को जोड़ें',
    te: 'మెరుగైన సంరక్షణ సమన్వయం కోసం మీ ఆశా కార్యకర్తను లింక్ చేయండి',
    ta: 'சிறந்த பராமரிப்பு ஒருங்கிணைப்புக்கு உங்கள் ஆஷா ஊழியரை இணைக்கவும்',
  },
  'onboarding.consent_title': {
    en: 'Consent',
    hi: 'सहमति',
    te: 'అంగీకారం',
    ta: 'ஒப்புதல்',
  },
  'onboarding.consent_text': {
    en: 'I understand that ManasBridge provides mental health screening, not diagnosis. My responses will be kept confidential and shared only with my care team. I can delete my data at any time. In case of a safety concern, my emergency contact and ASHA worker may be notified.',
    hi: 'मैं समझता/समझती हूं कि ManasBridge मानसिक स्वास्थ्य जांच प्रदान करता है, निदान नहीं। मेरी प्रतिक्रियाएं गोपनीय रखी जाएंगी और केवल मेरी देखभाल टीम के साथ साझा की जाएंगी। मैं किसी भी समय अपना डेटा हटा सकता/सकती हूं। सुरक्षा चिंता की स्थिति में, मेरे आपातकालीन संपर्क और आशा कार्यकर्ता को सूचित किया जा सकता है।',
    te: 'ManasBridge మానసిక ఆరోగ్య పరీక్షను అందిస్తుందని, రోగ నిర్ధారణ కాదని నేను అర్థం చేసుకున్నాను. నా ప్రతిస్పందనలు గోప్యంగా ఉంచబడతాయి మరియు నా సంరక్షణ బృందంతో మాత్రమే భాగస్వామ్యం చేయబడతాయి. నేను ఎప్పుడైనా నా డేటాను తొలగించగలను. భద్రతా ఆందోళన ఉన్న సందర్భంలో, నా అత్యవసర సంప్రదింపు మరియు ఆశా కార్యకర్తకు తెలియజేయవచ్చు.',
    ta: 'ManasBridge மனநல பரிசோதனையை வழங்குகிறது, நோயறிதல் அல்ல என்பதை நான் புரிந்துகொள்கிறேன். எனது பதில்கள் ரகசியமாக வைக்கப்படும் மற்றும் எனது பராமரிப்பு குழுவுடன் மட்டுமே பகிரப்படும். நான் எந்த நேரத்திலும் எனது தரவை நீக்கலாம். பாதுகாப்பு கவலை ஏற்பட்டால், எனது அவசரத் தொடர்பு மற்றும் ஆஷா ஊழியருக்கு தெரிவிக்கப்படலாம்.',
  },
  'onboarding.i_agree': {
    en: 'I Agree',
    hi: 'मैं सहमत हूं',
    te: 'నేను అంగీకరిస్తున్నాను',
    ta: 'நான் ஒப்புக்கொள்கிறேன்',
  },

  // Home
  'home.greeting': {
    en: 'Hello! How are you feeling today?',
    hi: 'नमस्ते! आज आप कैसा महसूस कर रहे हैं?',
    te: 'నమస్కారం! ఈ రోజు మీరు ఎలా అనుభూతి చెందుతున్నారు?',
    ta: 'வணக்கம்! இன்று எப்படி உணர்கிறீர்கள்?',
  },
  'home.tap_to_talk': {
    en: 'Tap to talk',
    hi: 'बात करने के लिए टैप करें',
    te: 'మాట్లాడటానికి ట్యాప్ చేయండి',
    ta: 'பேச தட்டவும்',
  },
  'home.take_first_check': {
    en: 'Take your first check-in',
    hi: 'अपनी पहली जांच करें',
    te: 'మీ మొదటి పరీక్ష చేయండి',
    ta: 'உங்கள் முதல் சோதனையை எடுங்கள்',
  },
  'home.last_screening': {
    en: 'Last screening',
    hi: 'पिछली जांच',
    te: 'చివరి పరీక్ష',
    ta: 'கடைசி பரிசோதனை',
  },
  'home.talk_to_someone': {
    en: 'Talk to Someone',
    hi: 'किसी से बात करें',
    te: 'ఎవరితోనైనా మాట్లాడండి',
    ta: 'யாரிடமாவது பேசுங்கள்',
  },

  // Tabs
  'tabs.home': {
    en: 'Home',
    hi: 'होम',
    te: 'హోమ్',
    ta: 'முகப்பு',
  },
  'tabs.history': {
    en: 'History',
    hi: 'इतिहास',
    te: 'చరిత్ర',
    ta: 'வரலாறு',
  },
  'tabs.self_care': {
    en: 'Self Care',
    hi: 'स्वयं देखभाल',
    te: 'స్వీయ సంరక్షణ',
    ta: 'சுய பராமரிப்பு',
  },
  'tabs.profile': {
    en: 'Profile',
    hi: 'प्रोफाइल',
    te: 'ప్రొఫైల్',
    ta: 'சுயவிவரம்',
  },

  // Screening
  'screening.exit_confirm': {
    en: 'Are you sure you want to exit? Your progress will be lost.',
    hi: 'क्या आप बाहर निकलना चाहते हैं? आपकी प्रगति खो जाएगी।',
    te: 'మీరు నిష్క్రమించాలనుకుంటున్నారా? మీ ప్రగతి కోల్పోతారు.',
    ta: 'வெளியேற விரும்புகிறீர்களா? உங்கள் முன்னேற்றம் இழக்கப்படும்.',
  },
  'screening.connecting': {
    en: 'Connecting...',
    hi: 'कनेक्ट हो रहा है...',
    te: 'కనెక్ట్ అవుతోంది...',
    ta: 'இணைக்கிறது...',
  },
  'screening.listening': {
    en: 'Listening...',
    hi: 'सुन रहा है...',
    te: 'వింటోంది...',
    ta: 'கேட்கிறது...',
  },

  // Results
  'results.title': {
    en: 'Your Results',
    hi: 'आपके परिणाम',
    te: 'మీ ఫలితాలు',
    ta: 'உங்கள் முடிவுகள்',
  },
  'results.asha_notified': {
    en: 'Your ASHA worker has been notified',
    hi: 'आपकी आशा कार्यकर्ता को सूचित किया गया है',
    te: 'మీ ఆశా కార్యకర్తకు తెలియజేయబడింది',
    ta: 'உங்கள் ஆஷா ஊழியருக்கு தெரிவிக்கப்பட்டது',
  },
  'results.rescreen_suggestion': {
    en: 'We suggest checking in again in {days} days',
    hi: '{days} दिनों में फिर से जांच करने का सुझाव है',
    te: '{days} రోజుల్లో మళ్ళీ తనిఖీ చేయమని సూచిస్తాము',
    ta: '{days} நாட்களில் மீண்டும் சோதிக்க பரிந்துரைக்கிறோம்',
  },
  'results.call_helpline': {
    en: 'Call Helpline',
    hi: 'हेल्पलाइन पर कॉल करें',
    te: 'హెల్ప్‌లైన్‌కు కాల్ చేయండి',
    ta: 'உதவி எண்ணை அழைக்கவும்',
  },
  'results.view_self_care': {
    en: 'View Self-Care Tips',
    hi: 'स्वयं-देखभाल सुझाव देखें',
    te: 'స్వీయ సంరక్షణ చిట్కాలు చూడండి',
    ta: 'சுய பராமரிப்பு குறிப்புகளைக் காணவும்',
  },

  // History
  'history.title': {
    en: 'Your History',
    hi: 'आपका इतिहास',
    te: 'మీ చరిత్ర',
    ta: 'உங்கள் வரலாறு',
  },
  'history.empty': {
    en: 'No screenings yet. Take your first check-in!',
    hi: 'अभी तक कोई जांच नहीं। अपनी पहली जांच करें!',
    te: 'ఇంకా పరీక్షలు లేవు. మీ మొదటి పరీక్ష చేయండి!',
    ta: 'இன்னும் பரிசோதனைகள் இல்லை. உங்கள் முதல் சோதனையை எடுங்கள்!',
  },
  'history.mood_trend': {
    en: 'Mood Trend',
    hi: 'मूड ट्रेंड',
    te: 'మూడ్ ట్రెండ్',
    ta: 'மனநிலை போக்கு',
  },

  // Profile
  'profile.title': {
    en: 'Profile',
    hi: 'प्रोफाइल',
    te: 'ప్రొఫైల్',
    ta: 'சுயவிவரம்',
  },
  'profile.language': {
    en: 'Language',
    hi: 'भाषा',
    te: 'భాష',
    ta: 'மொழி',
  },
  'profile.emergency_contact': {
    en: 'Emergency Contact',
    hi: 'आपातकालीन संपर्क',
    te: 'అత్యవసర సంప్రదింపు',
    ta: 'அவசரத் தொடர்பு',
  },
  'profile.asha_worker': {
    en: 'ASHA Worker',
    hi: 'आशा कार्यकर्ता',
    te: 'ఆశా కార్యకర్త',
    ta: 'ஆஷா ஊழியர்',
  },
  'profile.delete_data': {
    en: 'Delete My Data',
    hi: 'मेरा डेटा हटाएं',
    te: 'నా డేటాను తొలగించండి',
    ta: 'எனது தரவை நீக்கு',
  },
  'profile.logout': {
    en: 'Log Out',
    hi: 'लॉग आउट',
    te: 'లాగ్ అవుట్',
    ta: 'வெளியேறு',
  },

  // Self Care
  'self_care.title': {
    en: 'Self Care',
    hi: 'स्वयं देखभाल',
    te: 'స్వీయ సంరక్షణ',
    ta: 'சுய பராமரிப்பு',
  },
  'self_care.breathing_title': {
    en: 'Breathing Exercise',
    hi: 'श्वास व्यायाम',
    te: 'శ్వాస వ్యాయామం',
    ta: 'சுவாசப் பயிற்சி',
  },
  'self_care.breathing_desc': {
    en: 'Take a moment to breathe deeply. Inhale for 4 seconds, hold for 4, exhale for 4.',
    hi: 'गहरी सांस लेने के लिए एक पल रुकें। 4 सेकंड साँस लें, 4 सेकंड रोकें, 4 सेकंड में छोड़ें।',
    te: 'లోతుగా ఊపిరి పీల్చుకోడానికి ఒక క్షణం ఆగండి. 4 సెకన్లు ఊపిరి పీల్చుకోండి, 4 సెకన్లు ఆపండి, 4 సెకన్లలో వదలండి.',
    ta: 'ஆழமாக சுவாசிக்க ஒரு நிமிடம் எடுங்கள். 4 வினாடிகள் உள்ளிழுங்கள், 4 வினாடிகள் நிறுத்துங்கள், 4 வினாடிகளில் வெளியிடுங்கள்.',
  },
  'self_care.helplines_title': {
    en: 'Crisis Helplines',
    hi: 'संकट हेल्पलाइन',
    te: 'సంక్షోభ హెల్ప్‌లైన్‌లు',
    ta: 'நெருக்கடி உதவி எண்கள்',
  },

  // Crisis
  'crisis.title': {
    en: 'You Are Not Alone',
    hi: 'आप अकेले नहीं हैं',
    te: 'మీరు ఒంటరి కాదు',
    ta: 'நீங்கள் தனியாக இல்லை',
  },
  'crisis.message': {
    en: 'If you are in distress, please reach out to one of these helplines. Help is available 24/7.',
    hi: 'अगर आप परेशानी में हैं, तो कृपया इनमें से किसी हेल्पलाइन पर संपर्क करें। सहायता 24/7 उपलब्ध है।',
    te: 'మీరు బాధలో ఉంటే, దయచేసి ఈ హెల్ప్‌లైన్‌లలో ఒకదానికి సంప్రదించండి. సహాయం 24/7 అందుబాటులో ఉంది.',
    ta: 'நீங்கள் துன்பத்தில் இருந்தால், இந்த உதவி எண்களில் ஒன்றை தொடர்பு கொள்ளுங்கள். உதவி 24/7 கிடைக்கும்.',
  },

  // Language names (in native script)
  'lang.en': {
    en: 'English',
    hi: 'English',
    te: 'English',
    ta: 'English',
  },
  'lang.hi': {
    en: 'हिन्दी',
    hi: 'हिन्दी',
    te: 'హిందీ',
    ta: 'ஹிந்தி',
  },
  'lang.te': {
    en: 'తెలుగు',
    hi: 'तेलुगु',
    te: 'తెలుగు',
    ta: 'தெலுங்கு',
  },
  'lang.ta': {
    en: 'தமிழ்',
    hi: 'तमिल',
    te: 'తమిళం',
    ta: 'தமிழ்',
  },
};

export function getTranslation(key: string, language: Language): string {
  const entry = translations[key];
  if (!entry) return key;
  return entry[language] ?? entry['en'] ?? key;
}
