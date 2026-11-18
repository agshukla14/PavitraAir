import React, { useState, useEffect } from 'react';
import { LocationItem } from '../../types';
import { api } from '../../services/api';
import { Search, MapPin, Navigation, X, Loader2, AlertCircle, Check } from 'lucide-react';

interface LocationSearchModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSelectLocation: (loc: LocationItem) => void;
  currentLocationName: string;
}

export const LocationSearchModal: React.FC<LocationSearchModalProps> = ({
  isOpen,
  onClose,
  onSelectLocation,
  currentLocationName,
}) => {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<LocationItem[]>([]);
  const [defaultCities, setDefaultCities] = useState<LocationItem[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [isLocating, setIsLocating] = useState(false);
  const [locationError, setLocationError] = useState<string | null>(null);

  // Load default curated Indian cities once
  useEffect(() => {
    const fetchDefaults = async () => {
      try {
        const res = await api.getDefaultLocations();
        if (res.data) {
          setDefaultCities(res.data);
        }
      } catch (e) {
        console.warn('Could not fetch default locations:', e);
      }
    };
    fetchDefaults();
  }, []);

  // Search effect with 300ms debounce
  useEffect(() => {
    if (!query.trim() || query.trim().length < 2) {
      setResults([]);
      setIsSearching(false);
      return;
    }

    const timer = setTimeout(async () => {
      setIsSearching(true);
      setLocationError(null);
      try {
        const res = await api.searchLocations(query.trim(), 8);
        if (res.data?.results) {
          setResults(res.data.results);
        } else {
          setResults([]);
        }
      } catch (err: any) {
        console.warn('Location search failed:', err);
        setResults([]);
      } finally {
        setIsSearching(false);
      }
    }, 300);

    return () => clearTimeout(timer);
  }, [query]);

  // Handle "Use My Location" browser geolocation
  const handleUseMyLocation = () => {
    setLocationError(null);

    if (!('geolocation' in navigator)) {
      setLocationError('Geolocation is not supported by your browser. Please search manually.');
      return;
    }

    setIsLocating(true);

    navigator.geolocation.getCurrentPosition(
      (position) => {
        setIsLocating(false);
        const { latitude, longitude } = position.coords;
        const myLocation: LocationItem = {
          name: 'My Current Location',
          display_name: `Current Location (${latitude.toFixed(3)}°, ${longitude.toFixed(3)}°)`,
          latitude,
          longitude,
          country: 'Local Device',
        };
        onSelectLocation(myLocation);
        onClose();
      },
      (error) => {
        setIsLocating(false);
        switch (error.code) {
          case error.PERMISSION_DENIED:
            setLocationError(
              'Location permission was denied. You can still search for any city or station manually.'
            );
            break;
          case error.POSITION_UNAVAILABLE:
            setLocationError('Location information is currently unavailable. Please enter a city.');
            break;
          case error.TIMEOUT:
            setLocationError('Location request timed out. Please retry or search your city.');
            break;
          default:
            setLocationError('Unable to detect location. Please search for your city manually.');
        }
      },
      { timeout: 10000, enableHighAccuracy: false }
    );
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-in fade-in duration-150">
      <div
        className="bg-white w-full max-w-lg rounded-2xl shadow-2xl border border-slate-200 overflow-hidden flex flex-col max-h-[85vh] animate-in zoom-in-95 duration-150"
        role="dialog"
        aria-modal="true"
      >
        {/* Modal Header */}
        <div className="p-5 border-b border-slate-100 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-emerald-50 text-emerald-700">
              <MapPin className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-slate-900">Select Monitoring Location</h3>
              <p className="text-xs text-slate-500">
                Search any city or use your device GPS for live environmental data
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors"
            aria-label="Close dialog"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Search Input Box */}
        <div className="p-4 border-b border-slate-100 bg-slate-50/50 space-y-3">
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              autoFocus
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search city (e.g. Ahmedabad, Mumbai, London)..."
              className="w-full pl-10 pr-10 py-2.5 rounded-xl border border-slate-200 bg-white text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-500 shadow-2xs"
            />
            {query && (
              <button
                onClick={() => setQuery('')}
                className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>

          {/* Use My Location Action Button */}
          <button
            type="button"
            onClick={handleUseMyLocation}
            disabled={isLocating}
            className="w-full flex items-center justify-center gap-2 py-2 px-3.5 rounded-xl text-xs font-semibold text-emerald-800 bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 transition-all cursor-pointer disabled:opacity-50"
          >
            {isLocating ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <Navigation className="w-3.5 h-3.5 text-emerald-600" />
            )}
            <span>{isLocating ? 'Acquiring GPS coordinates...' : 'Use My Current Location'}</span>
          </button>

          {locationError && (
            <div className="p-2.5 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 text-xs flex items-start gap-2 animate-in fade-in">
              <AlertCircle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
              <span className="text-[11px] leading-relaxed">{locationError}</span>
            </div>
          )}
        </div>

        {/* Results or Default Cities List */}
        <div className="p-4 overflow-y-auto flex-1 space-y-4">
          {isSearching && (
            <div className="py-8 flex flex-col items-center justify-center text-slate-400 text-xs gap-2">
              <Loader2 className="w-5 h-5 animate-spin text-emerald-600" />
              <span>Querying Open-Meteo Geocoding API...</span>
            </div>
          )}

          {!isSearching && query.trim().length >= 2 && results.length > 0 && (
            <div className="space-y-1.5">
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 px-2">
                Matching Search Results
              </span>
              {results.map((item, idx) => {
                const isSelected = currentLocationName === item.name || currentLocationName === item.display_name;
                return (
                  <button
                    key={`${item.latitude}-${item.longitude}-${idx}`}
                    onClick={() => {
                      onSelectLocation(item);
                      onClose();
                    }}
                    className={`w-full text-left p-3 rounded-xl flex items-center justify-between text-xs transition-colors cursor-pointer ${
                      isSelected
                        ? 'bg-emerald-50 border border-emerald-200 text-emerald-900 font-semibold'
                        : 'hover:bg-slate-50 border border-transparent text-slate-700'
                    }`}
                  >
                    <div>
                      <div className="font-semibold text-slate-900">{item.name}</div>
                      <div className="text-[11px] text-slate-500">
                        {[item.state, item.country].filter(Boolean).join(', ')} • ({item.latitude.toFixed(2)}°, {item.longitude.toFixed(2)}°)
                      </div>
                    </div>
                    {isSelected && <Check className="w-4 h-4 text-emerald-600" />}
                  </button>
                );
              })}
            </div>
          )}

          {!isSearching && query.trim().length >= 2 && results.length === 0 && (
            <div className="py-6 text-center text-slate-500 text-xs">
              No matching locations found for "{query}". Try a broader city name.
            </div>
          )}

          {/* Quick Curated Indian Stations */}
          <div className="space-y-2 pt-1">
            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 px-2 block">
              Popular Indian Urban Centers
            </span>
            <div className="grid grid-cols-2 gap-2">
              {defaultCities.map((city) => {
                const isSelected = currentLocationName.includes(city.name);
                return (
                  <button
                    key={city.name}
                    onClick={() => {
                      onSelectLocation(city);
                      onClose();
                    }}
                    className={`text-left p-2.5 rounded-xl border text-xs transition-all flex items-center justify-between cursor-pointer ${
                      isSelected
                        ? 'bg-emerald-50 border-emerald-300 text-emerald-900 font-bold'
                        : 'bg-white hover:bg-slate-50 border-slate-200 text-slate-700'
                    }`}
                  >
                    <span className="truncate">{city.name}</span>
                    <span className="text-[10px] text-slate-400 font-normal ml-1">
                      {city.state?.slice(0, 3)}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="p-3 bg-slate-50 border-t border-slate-100 flex items-center justify-between text-[11px] text-slate-400 px-5">
          <span>Geocoding powered by Open-Meteo</span>
          <button
            onClick={onClose}
            className="text-xs font-semibold text-slate-600 hover:text-slate-900 cursor-pointer"
          >
            Cancel
          </button>
        </div>
      </div>
    </div>
  );
};
