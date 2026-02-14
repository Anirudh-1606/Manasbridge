import type { Language } from '../types';

export interface Helpline {
  name: string;
  phone: string;
  description: Record<Language, string>;
  available: string;
}

export const HELPLINES: Helpline[] = [
  {
    name: 'Vandrevala Foundation',
    phone: '1860-2662-345',
    description: {
      en: 'Free mental health counseling, 24/7',
      hi: 'Muft mansik swasthya salah, 24/7',
      te: 'Uchita manasika aarogya salaha, 24/7',
      ta: 'Ilvasiya mana nala aalosanai, 24/7',
    },
    available: '24/7',
  },
  {
    name: 'iCall',
    phone: '9152987821',
    description: {
      en: 'Psychosocial helpline by TISS',
      hi: 'TISS dwara mano-samajik helpline',
      te: 'TISS dwara mano-samajika helpline',
      ta: 'TISS vazhangum mana-samooga helpline',
    },
    available: 'Mon-Sat 8am-10pm',
  },
  {
    name: 'Tele-MANAS',
    phone: '14416',
    description: {
      en: 'Government mental health helpline',
      hi: 'Sarkari mansik swasthya helpline',
      te: 'Prabhutvam manasika aarogya helpline',
      ta: 'Arasu mana nala helpline',
    },
    available: '24/7',
  },
];
