import type { Severity, RecommendedAction, Language } from '../types';

export interface SeverityConfig {
  label: Record<Language, string>;
  color: string;
  description: Record<Language, string>;
  action: RecommendedAction;
  rescreenDays: number | null;
}

export const SEVERITY_CONFIG: Record<Severity, SeverityConfig> = {
  minimal: {
    label: {
      en: 'Minimal',
      hi: 'Nyunatam',
      te: 'Alpa',
      ta: 'Kuraintapatcham',
    },
    color: '#2EC4B6',
    description: {
      en: 'You seem to be doing well. Keep taking care of yourself.',
      hi: 'Aap achhe lag rahe hain. Apna khayal rakhein.',
      te: 'Meeru baaga unnaru. Meeru meeku jagrathaga undandi.',
      ta: 'Neenga nalla irukkeenga. Ungalai paarunggal.',
    },
    action: 'self_care',
    rescreenDays: 14,
  },
  mild: {
    label: {
      en: 'Mild',
      hi: 'Halka',
      te: 'Swalpam',
      ta: 'Leasaana',
    },
    color: '#F4A261',
    description: {
      en: 'You might be going through a difficult time. Here are some things that could help.',
      hi: 'Aap thoda mushkil daur se guzar rahe hain. Yeh kuch cheezein madad kar sakti hain.',
      te: 'Meeru kashtamga anubhavisthunnaru. Ivi meeku sahayapadavachchu.',
      ta: 'Ungaluku kashtamaa irukkalaam. Ithu ungalukku udaviyaaga irukkalaam.',
    },
    action: 'self_care',
    rescreenDays: 7,
  },
  moderate: {
    label: {
      en: 'Moderate',
      hi: 'Madhyam',
      te: 'Madhyamam',
      ta: 'Mathiyamaana',
    },
    color: '#E76F51',
    description: {
      en: 'It looks like you could use some support. We can connect you with a counselor.',
      hi: 'Lagta hai aapko thodi madad chahiye. Hum aapko ek counselor se jod sakte hain.',
      te: 'Meeku sahayam avasaram. Memu mimmalni oka counselor tho kalapadagalamu.',
      ta: 'Ungalukku udavi thevai. Naangal ungalai oru counselor-udan inaikkalam.',
    },
    action: 'tele_manas',
    rescreenDays: 7,
  },
  moderately_severe: {
    label: {
      en: 'Moderately Severe',
      hi: 'Madhyam Gambhir',
      te: 'Madhyama Tivram',
      ta: 'Mathiyamaana Theeviramaana',
    },
    color: '#E76F51',
    description: {
      en: 'You need support. We are connecting you with professional help right away.',
      hi: 'Aapko madad chahiye. Hum aapko abhi professional madad se jod rahe hain.',
      te: 'Meeku sahayam avasaram. Memu mimmalni ipude professional sahayam tho kalapistunnamu.',
      ta: 'Ungalukku udavi thevai. Naangal ungalai ippothe professional udavi-udan inaikkiraom.',
    },
    action: 'urgent_referral',
    rescreenDays: 3,
  },
  severe: {
    label: {
      en: 'Severe',
      hi: 'Gambhir',
      te: 'Tivram',
      ta: 'Theeviramaana',
    },
    color: '#E63946',
    description: {
      en: 'You need immediate support. We are alerting your care team now.',
      hi: 'Aapko turant madad chahiye. Hum aapki care team ko abhi alert kar rahe hain.',
      te: 'Meeku ventane sahayam avasaram. Memu mee care team ni ipude alert chestunnamu.',
      ta: 'Ungalukku udanadi udavi thevai. Naangal ungal care team-ai ippothe echarikkirom.',
    },
    action: 'emergency',
    rescreenDays: 1,
  },
};
