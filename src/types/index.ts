export interface MapLocation {
  name: string;
  address: string;
  location: {
    lat: number;
    lng: number;
  };
  placeId: string;
  rating?: number;
  userRatingsTotal?: number;
  types?: string[];
  openNow?: boolean;
  photos?: string[];
}

export interface ChatMessage {
  role: 'user' | 'assistant' | 'system';
  content: string;
  locations?: MapLocation[];
}

export interface SearchResponse {
  success: boolean;
  results: MapLocation[];
  status: string;
}
