'use client';

import { useState, useRef, useEffect } from 'react';
import { ChatMessage, MapLocation } from '@/types';
import { mapsApi, llmApi } from '@/lib/api';

interface ChatInterfaceProps {
  onLocationSelect: (location: MapLocation) => void;
  onSearchResults: (results: MapLocation[]) => void;
  userLocation: { lat: number; lng: number } | null;
}

export default function ChatInterface({
  onLocationSelect,
  onSearchResults,
  userLocation,
}: ChatInterfaceProps) {
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      role: 'assistant',
      content: "Hi! I'm your Maps assistant. Ask me to find restaurants, cafes, attractions, or any place you'd like to visit. For example: 'Find Italian restaurants near me' or 'Show me coffee shops in San Francisco'",
    },
  ]);
  const [inputValue, setInputValue] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!inputValue.trim() || isLoading) return;

    const userMessage: ChatMessage = {
      role: 'user',
      content: inputValue,
    };

    setMessages((prev) => [...prev, userMessage]);
    setInputValue('');
    setIsLoading(true);

    try {
      const searchQuery = inputValue;
      const searchResponse = await mapsApi.searchPlaces(
        searchQuery,
        userLocation || undefined
      );

      if (searchResponse.success && searchResponse.results.length > 0) {
        const locations = searchResponse.results;
        onSearchResults(locations);
        const locationsSummary = locations
          .slice(0, 5)
          .map(
            (loc, idx) =>
              `${idx + 1}. ${loc.name} - ${loc.address}${loc.rating ? ` (Rating: ${loc.rating}⭐)` : ''}`
          )
          .join('\n');
        let assistantContent = `I found ${locations.length} places for you:\n\n${locationsSummary}\n\nClick on any location to view it on the map!`;

        try {
          const llmResponse = await llmApi.chat(
            [
              {
                role: 'system',
                content: `You are a helpful maps assistant. The user asked: "${searchQuery}". Here are the search results:\n${locationsSummary}\n\nProvide a friendly, concise response about these locations. Keep it under 100 words.`,
              },
              { role: 'user', content: searchQuery },
            ],
            'llama3.2'
          );

          if (llmResponse.choices && llmResponse.choices[0]?.message?.content) {
            assistantContent = llmResponse.choices[0].message.content;
          }
        } catch (llmError) {
          console.warn('LLM not available, using fallback response', llmError);
        }

        const assistantMessage: ChatMessage = {
          role: 'assistant',
          content: assistantContent,
          locations: locations,
        };

        setMessages((prev) => [...prev, assistantMessage]);
      } else {
        const assistantMessage: ChatMessage = {
          role: 'assistant',
          content: "I couldn't find any places matching your query. Try being more specific or search for a different location!",
        };
        setMessages((prev) => [...prev, assistantMessage]);
      }
    } catch (error) {
      console.error('Error processing request:', error);
      const errorMessage: ChatMessage = {
        role: 'assistant',
        content: 'Sorry, I encountered an error while searching. Please try again.',
      };
      setMessages((prev) => [...prev, errorMessage]);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="flex flex-col h-full bg-white dark:bg-gray-900">
      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        {messages.map((message, index) => (
          <div
            key={index}
            className={`flex ${message.role === 'user' ? 'justify-end' : 'justify-start'}`}
          >
            <div
              className={`max-w-[80%] rounded-lg p-3 ${
                message.role === 'user'
                  ? 'bg-primary text-white'
                  : 'bg-gray-200 dark:bg-gray-700 text-gray-900 dark:text-white'
              }`}
            >
              <p className="whitespace-pre-wrap">{message.content}</p>
              {message.locations && message.locations.length > 0 && (
                <div className="mt-3 space-y-2">
                  {message.locations.slice(0, 5).map((location, idx) => (
                    <button
                      key={idx}
                      onClick={() => onLocationSelect(location)}
                      className="w-full text-left p-2 bg-white dark:bg-gray-800 rounded border border-gray-300 dark:border-gray-600 hover:border-primary transition-colors"
                    >
                      <div className="font-semibold text-sm text-gray-900 dark:text-white">
                        {location.name}
                      </div>
                      <div className="text-xs text-gray-600 dark:text-gray-400 mt-1">
                        {location.address}
                      </div>
                      {location.rating && (
                        <div className="text-xs text-gray-600 dark:text-gray-400 mt-1">
                          ⭐ {location.rating} ({location.userRatingsTotal} reviews)
                        </div>
                      )}
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>
        ))}

        {isLoading && (
          <div className="flex justify-start">
            <div className="bg-gray-200 dark:bg-gray-700 rounded-lg p-3">
              <div className="flex space-x-2">
                <div className="w-2 h-2 bg-gray-500 rounded-full animate-bounce"></div>
                <div className="w-2 h-2 bg-gray-500 rounded-full animate-bounce delay-100"></div>
                <div className="w-2 h-2 bg-gray-500 rounded-full animate-bounce delay-200"></div>
              </div>
            </div>
          </div>
        )}

        <div ref={messagesEndRef} />
      </div>
      <div className="border-t border-gray-300 dark:border-gray-700 p-4">
        <form onSubmit={handleSubmit} className="flex space-x-2">
          <input
            type="text"
            value={inputValue}
            onChange={(e) => setInputValue(e.target.value)}
            placeholder="Ask me to find places..."
            className="flex-1 px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary dark:bg-gray-800 dark:text-white"
            disabled={isLoading}
          />
          <button
            type="submit"
            disabled={isLoading || !inputValue.trim()}
            className="px-6 py-2 bg-primary text-white rounded-lg hover:bg-blue-600 disabled:bg-gray-400 disabled:cursor-not-allowed transition-colors"
          >
            Send
          </button>
        </form>
      </div>
    </div>
  );
}
