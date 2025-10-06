// Interfacce TypeScript per le notizie aziendali

export interface CompanyNews {
  id: string;
  title: string;
  body?: string; // Opzionale - discriminante per mostrare la sidebar
  created_at: string;
  updated_at?: string;
  author?: string;
  priority?: 'low' | 'medium' | 'high';
  category?: string;
  tags?: string[];
  is_active?: boolean;
  video_order?: number; // Per ordinamento video dal database
}

export interface NewsDisplayProps {
  news: CompanyNews[];
  currentNews?: CompanyNews;
  onNewsSelect?: (news: CompanyNews) => void;
  showSidebar: boolean;
  onSidebarToggle?: () => void;
}

export interface NewsSidebarProps {
  news: CompanyNews;
  isVisible: boolean;
  onClose: () => void;
  position?: 'left' | 'right';
}

// Tipo per la risposta API di Supabase
export interface NewsApiResponse {
  data: CompanyNews[];
  error?: string;
  count?: number;
}

// Filtri per le notizie
export interface NewsFilters {
  hasBody?: boolean;
  priority?: CompanyNews['priority'];
  isActive?: boolean;
  dateFrom?: string;
  dateTo?: string;
}

// Interfaccia per il mapping notizia-video
export interface NewsVideoMapping {
  news: CompanyNews;
  videoPath?: string; // Path del video associato (cartella con nome = title)
  hasVideo: boolean;
}

// Interfaccia per il Video
export interface Video {
  name: string;
  folder: string;
  manifestFile: string;
  url: string;
}

// Props per il layout principale con notizie e video
export interface NewsVideoLayoutProps {
  news: CompanyNews[];
  videos: Video[];
  onNewsVideoSelect?: (mapping: NewsVideoMapping) => void;
}