export type PublicationTopic =
  | 'Teleparallel / f(T)'
  | 'Symmetric Teleparallel / f(Q)'
  | 'Cosmography'
  | 'Cosmological Tensions'
  | 'Dark Energy / VCDM'
  | 'BBN & Baryogenesis'
  | 'Gravitational Waves'
  | 'Modified Gravity & Theory';

export interface Publication {
  id: number;
  title: string;
  authors: string[];
  year: number;
  journal: string;
  journalShort: string;
  quartile: 'Q1' | 'Q2';
  status?: 'Accepted';
  doi: string;
  topics: PublicationTopic[];
}

export interface ProfileLink {
  id: string;
  label: string;
  value: string;
  href: string;
  badge: string;
}

export interface TimelineEntry {
  id: string;
  role: string;
  period: string;
  institution: string;
  location: string;
  category: 'appointment' | 'education' | 'visit' | 'membership';
  details?: string;
}

export interface SkillItem {
  name: string;
  level: number;
  maxLevel: number;
  category: string;
}

export interface AwardItem {
  id: string;
  title: string;
  year: string;
  category: 'fellowship' | 'exam' | 'grant' | 'sponsorship';
  location?: string;
}

export interface InternationalEvent {
  id: string;
  title: string;
  venue: string;
  country: string;
  city: string;
  dates: string;
  year: number;
  lat: number;
  lng: number;
}

export interface TalkItem {
  id: string;
  type: 'Lecture' | 'Invited Talk' | 'Presentation' | 'Poster & Flash Talk';
  title: string;
  event: string;
  venue: string;
  year: number;
}

export interface OtherEventItem {
  id: string;
  title: string;
  venue: string;
  year: number;
  inPerson?: boolean;
}

export interface GlobePin {
  id: string;
  city: string;
  country: string;
  lat: number;
  lng: number;
  kind: 'current' | 'academic' | 'international' | 'domestic';
  title: string;
  subtitle: string;
  date: string;
}
