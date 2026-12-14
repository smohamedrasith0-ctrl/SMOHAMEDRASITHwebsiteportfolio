export interface Project {
  id: number;
  title: string;
  category: string;
  description: string;
  imageUrl: string;
  projectUrl?: string;
  completionDate: string;
  orderIndex: number;
  published: number;
  created_at: string;
}

export interface VideoItem {
  id: number;
  title: string;
  description: string;
  videoUrl: string;
  thumbnailUrl?: string;
  orderIndex: number;
  published: number;
  created_at: string;
}

export interface Service {
  id: number;
  title: string;
  description: string;
  icon: string;
  orderIndex: number;
}

export interface Testimonial {
  id: number;
  clientName: string;
  clientRole: string;
  clientCompany: string;
  content: string;
  avatarUrl: string;
  rating: number;
  orderIndex: number;
}

export interface SocialLink {
  id: number;
  platform: string;
  url: string;
  icon: string;
  enabled: number;
}

export interface Skill {
  id: number;
  name: string;
  category: string;
  level: number;
  icon: string;
  orderIndex: number;
}

export interface Enquiry {
  id: number;
  name: string;
  email: string;
  phone?: string;
  message: string;
  status: 'pending' | 'completed';
  created_at: string;
}

export interface WebsiteSettings {
  siteName: string;
  logoText: string;
  logoUrl: string;
  ownerPhotoUrl: string;
  heroHeading: string;
  heroSub: string;
  aboutTitle: string;
  aboutText: string;
  emailAddress: string;
  whatsappNumber: string;
  whatsappWelcome: string;
  whatsappSupportEnabled: string;
  contactFormEmail: string;
  seoTitle: string;
  seoDescription: string;
  seoKeywords: string;
  seoCanonicalUrl: string;
  seoLocation: string;
  faviconUrl: string;
  sectionServices: string;
  sectionPortfolio: string;
  sectionVideos: string;
  sectionAbout: string;
  sectionSkills: string;
  sectionTestimonials: string;
  sectionContact: string;
  portfolioPasswordEnabled: string;
  portfolioLockScope: string;
  portfolioPasswordConfigured: string;
  [key: string]: string;
}
