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

export interface ProjectItem {
  id: string;
  title: string;
  period: string;
  status: 'Ongoing' | 'Completed' | 'Preprint' | 'Codebase';
  summary: string;
  tags: string[];
  link?: string;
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

export interface MetricItem {
  id: string;
  value: string;
  numericTarget: number;
  prefix?: string;
  label: string;
  sublabel: string;
}

export interface ResearchHighlight {
  id: string;
  code: string;
  title: string;
  detail: string;
}

export interface ResearchInterest {
  id: string;
  title: string;
  equation: string;
  displayFormula: string;
  description: string;
  filterTopic: PublicationTopic;
}

export interface TeachingGroup {
  id: string;
  institution: string;
  role: string;
  courses: Array<{ code: string; name: string; year: string }>;
}

export interface ProfileData {
  name: string;
  shortName: string;
  title: string;
  heroBadge: string;
  heroTagline: string;
  officeLine1: string;
  officeLine2: string;
  affiliation: string;
  department: string;
  location: string;
  email: string;
  emails: string[];
  phone: string;
  phones: string[];
  doctoralAdvisor: string;
  photoUrl: string;
  cvPdfUrl: string;
  cvFileName: string;
  orcid: string;
  scopusId: string;
  inspireId: string;
  scholarId: string;
  membership: string;
  mastersDissertation: string;
  bioParagraphs: string[];
}

export interface PortfolioData {
  profile: ProfileData;
  metrics: MetricItem[];
  highlights: ResearchHighlight[];
  interests: ResearchInterest[];
  dataStack: string[];
  profileLinks: ProfileLink[];
  publications: Publication[];
  projects: ProjectItem[];
  timeline: TimelineEntry[];
  skills: SkillItem[];
  teaching: TeachingGroup[];
  awards: AwardItem[];
  internationalEvents: InternationalEvent[];
  talks: TalkItem[];
  otherEvents: OtherEventItem[];
  headings: {
    aboutEyebrow: string;
    aboutTitle: string;
    aboutAccent: string;
    aboutDesc: string;
    researchEyebrow: string;
    researchTitle: string;
    researchAccent: string;
    researchDesc: string;
    projectsEyebrow: string;
    projectsTitle: string;
    projectsAccent: string;
    projectsDesc: string;
    publicationsEyebrow: string;
    publicationsTitle: string;
    publicationsAccent: string;
    publicationsDesc: string;
    journeyEyebrow: string;
    journeyTitle: string;
    journeyAccent: string;
    journeyDesc: string;
    globalEyebrow: string;
    globalTitle: string;
    globalAccent: string;
    globalDesc: string;
    awardsEyebrow: string;
    awardsTitle: string;
    awardsAccent: string;
    awardsDesc: string;
    teachingEyebrow: string;
    teachingTitle: string;
    teachingAccent: string;
    teachingDesc: string;
    contactEyebrow: string;
    contactTitle: string;
    contactAccent: string;
    contactDesc: string;
    footerNote: string;
  };
}
