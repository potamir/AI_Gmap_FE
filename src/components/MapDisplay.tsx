'use client';

import { useEffect, useRef, useState } from 'react';
import { Loader } from '@googlemaps/js-api-loader';
import { MapLocation } from '@/types';

interface MapDisplayProps {
  locations: MapLocation[];
  selectedLocation: MapLocation | null;
  userLocation: { lat: number; lng: number } | null;
}

export default function MapDisplay({
  locations,
  selectedLocation,
  userLocation,
}: MapDisplayProps) {
  const mapRef = useRef<HTMLDivElement>(null);
  const mapInstanceRef = useRef<google.maps.Map | null>(null);
  const markersRef = useRef<google.maps.Marker[]>([]);
  const [isLoaded, setIsLoaded] = useState(false);
  const [directionsUrl, setDirectionsUrl] = useState<string>('');

  useEffect(() => {
    const apiKey = process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY;

    if (!apiKey || apiKey === 'your_google_maps_api_key_here') {
      console.error('Google Maps API key not configured');
      return;
    }

    const loader = new Loader({
      apiKey: apiKey,
      version: 'weekly',
      libraries: ['places'],
    });

    loader
      .load()
      .then(() => {
        if (mapRef.current && !mapInstanceRef.current) {
          const map = new google.maps.Map(mapRef.current, {
            center: userLocation || { lat: 37.7749, lng: -122.4194 },
            zoom: 12,
            mapTypeControl: true,
            streetViewControl: true,
            fullscreenControl: true,
          });

          mapInstanceRef.current = map;
          setIsLoaded(true);
        }
      })
      .catch((error) => {
        console.error('Error loading Google Maps:', error);
      });
  }, [userLocation]);

  useEffect(() => {
    if (!isLoaded || !mapInstanceRef.current) return;
    markersRef.current.forEach((marker) => marker.setMap(null));
    markersRef.current = [];

    if (locations.length === 0) return;

    const bounds = new google.maps.LatLngBounds();

    if (userLocation) {
      const userMarker = new google.maps.Marker({
        position: userLocation,
        map: mapInstanceRef.current,
        title: 'Your Location',
        icon: {
          path: google.maps.SymbolPath.CIRCLE,
          scale: 8,
          fillColor: '#4285F4',
          fillOpacity: 1,
          strokeColor: '#ffffff',
          strokeWeight: 2,
        },
      });
      markersRef.current.push(userMarker);
      bounds.extend(userLocation);
    }

    locations.forEach((location, index) => {
      const marker = new google.maps.Marker({
        position: location.location,
        map: mapInstanceRef.current,
        title: location.name,
        label: {
          text: `${index + 1}`,
          color: 'white',
          fontSize: '12px',
          fontWeight: 'bold',
        },
      });

      const infoWindow = new google.maps.InfoWindow({
        content: `
          <div style="padding: 8px;">
            <h3 style="margin: 0 0 8px 0; font-weight: bold;">${location.name}</h3>
            <p style="margin: 4px 0; font-size: 14px;">${location.address}</p>
            ${location.rating ? `<p style="margin: 4px 0; font-size: 14px;">⭐ ${location.rating} (${location.userRatingsTotal} reviews)</p>` : ''}
            ${location.openNow !== null ? `<p style="margin: 4px 0; font-size: 14px;">${location.openNow ? '🟢 Open now' : '🔴 Closed'}</p>` : ''}
          </div>
        `,
      });

      marker.addListener('click', () => {
        infoWindow.open(mapInstanceRef.current, marker);
      });

      markersRef.current.push(marker);
      bounds.extend(location.location);
    });
    if (locations.length > 0 || userLocation) {
      mapInstanceRef.current.fitBounds(bounds);
    
      if (locations.length === 1 && !userLocation) {
        google.maps.event.addListenerOnce(mapInstanceRef.current, 'bounds_changed', () => {
          if (mapInstanceRef.current) {
            const currentZoom = mapInstanceRef.current.getZoom();
            if (currentZoom && currentZoom > 15) {
              mapInstanceRef.current.setZoom(15);
            }
          }
        });
      }
    }
  }, [locations, isLoaded, userLocation]);

  useEffect(() => {
    if (!isLoaded || !mapInstanceRef.current || !selectedLocation) return;

    mapInstanceRef.current.panTo(selectedLocation.location);
    mapInstanceRef.current.setZoom(15);

    if (userLocation) {
      const url = `https://www.google.com/maps/dir/?api=1&origin=${userLocation.lat},${userLocation.lng}&destination=${selectedLocation.location.lat},${selectedLocation.location.lng}`;
      setDirectionsUrl(url);
    } else {
      const url = `https://www.google.com/maps/search/?api=1&query=${selectedLocation.location.lat},${selectedLocation.location.lng}`;
      setDirectionsUrl(url);
    }
  }, [selectedLocation, isLoaded, userLocation]);

  return (
    <div className="relative w-full h-full">
      <div ref={mapRef} className="w-full h-full" />

      {!isLoaded && (
        <div className="absolute inset-0 flex items-center justify-center bg-gray-100 dark:bg-gray-800">
          <div className="text-center">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto mb-4"></div>
            <p className="text-gray-600 dark:text-gray-400">Loading map...</p>
          </div>
        </div>
      )}

      {selectedLocation && directionsUrl && (
        <div className="absolute bottom-4 left-4 right-4 bg-white dark:bg-gray-800 rounded-lg shadow-lg p-4">
          <h3 className="font-bold text-lg mb-2 text-gray-900 dark:text-white">
            {selectedLocation.name}
          </h3>
          <p className="text-sm text-gray-600 dark:text-gray-400 mb-3">
            {selectedLocation.address}
          </p>
          <a
            href={directionsUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-block w-full text-center px-4 py-2 bg-primary text-white rounded-lg hover:bg-blue-600 transition-colors"
          >
            🧭 Get Directions
          </a>
        </div>
      )}
    </div>
  );
}
