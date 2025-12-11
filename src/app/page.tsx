'use client';

import { useState, useRef, useEffect } from 'react';
import ChatInterface from '@/components/ChatInterface';
import MapDisplay from '@/components/MapDisplay';
import { MapLocation } from '@/types';

export default function Home() {
  const [selectedLocation, setSelectedLocation] = useState<MapLocation | null>(null);
  const [searchResults, setSearchResults] = useState<MapLocation[]>([]);
  const [userLocation, setUserLocation] = useState<{ lat: number; lng: number } | null>(null);

  useEffect(() => {
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          setUserLocation({
            lat: position.coords.latitude,
            lng: position.coords.longitude,
          });
        },
        (error) => {
          console.warn('Error getting user location:', error);
          setUserLocation({ lat: 37.7749, lng: -122.4194 });
        }
      );
    } else {
      setUserLocation({ lat: 37.7749, lng: -122.4194 });
    }
  }, []);

  const handleLocationSelect = (location: MapLocation) => {
    setSelectedLocation(location);
  };

  const handleSearchResults = (results: MapLocation[]) => {
    setSearchResults(results);
    if (results.length > 0) {
      setSelectedLocation(results[0]);
    }
  };

  return (
    <main className="flex min-h-screen flex-col">
      <header className="bg-primary text-white p-4 shadow-md">
        <div className="container mx-auto">
          <h1 className="text-2xl font-bold">🗺️ LLM Maps Assistant</h1>
          <p className="text-sm opacity-90">Ask me to find places, restaurants, or anything nearby!</p>
        </div>
      </header>
      <div className="flex-1 flex flex-col lg:flex-row">
        <div className="w-full lg:w-1/2 xl:w-2/5 border-r border-gray-300 dark:border-gray-700">
          <ChatInterface
            onLocationSelect={handleLocationSelect}
            onSearchResults={handleSearchResults}
            userLocation={userLocation}
          />
        </div>
        <div className="w-full lg:w-1/2 xl:w-3/5 h-[400px] lg:h-auto">
          <MapDisplay
            locations={searchResults}
            selectedLocation={selectedLocation}
            userLocation={userLocation}
          />
        </div>
      </div>
    </main>
  );
}
