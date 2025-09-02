
'use client';

import * as React from 'react';
import Map, { Marker, Popup } from 'react-map-gl';
import { useTheme } from '@/context/theme-context';
import { AlertTriangle, MapPin, Users, User, UserCog, UserCheck, PersonStanding } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';

const MAPBOX_TOKEN = process.env.NEXT_PUBLIC_MAPBOX_TOKEN;

//

const districtLocations = [
  { id: 1, name: 'Bahawalnagar', latitude: 29.9983, longitude: 73.2536 },
  { id: 2, name: 'Bahawalpur', latitude: 29.3544, longitude: 71.6911 },
  { id: 3, name: 'Bhakkar', latitude: 31.6333, longitude: 71.0667 },
  { id: 4, name: 'DG Khan(Tribal Area)', latitude: 30.0500, longitude: 70.6333 },
  { id: 5, name: 'Khushab', latitude: 32.2963, longitude: 72.3524 },
  { id: 6, name: 'Layyah', latitude: 30.9571, longitude: 70.9398 },
  { id: 7, name: 'Mianwali', latitude: 32.5742, longitude: 71.5238 },
  { id: 8, name: 'Muzaffargarh', latitude: 30.0703, longitude: 71.1933 },
  { id: 9, name: 'Rahimyar Khan', latitude: 28.4110, longitude: 70.3020 },
  { id: 10, name: 'Rajanpur', latitude: 29.1042, longitude: 70.3250 },
];

// Haversine formula to calculate distance
const getDistance = (lat1: number, lon1: number, lat2: number, lon2: number) => {
    const R = 6371; // Radius of the Earth in km
    const dLat = (lat2 - lat1) * Math.PI / 180;
    const dLon = (lon2 - lon1) * Math.PI / 180;
    const a =
        Math.sin(dLat / 2) * Math.sin(dLat / 2) +
        Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) *
        Math.sin(dLon / 2) * Math.sin(dLon / 2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    return R * c; // Distance in km
};


export function MapCard({ records }: { records: any[] }) {
  const { theme } = useTheme();
  const [userLocation, setUserLocation] = React.useState<{ latitude: number, longitude: number} | null>(null);
  const [selectedMarker, setSelectedMarker] = React.useState<any | null>(null);
  const [mapError, setMapError] = React.useState<string | null>(null);
  const [isMapLoading, setIsMapLoading] = React.useState(true);

  React.useEffect(() => {
    navigator.geolocation.getCurrentPosition(
        (position) => {
            setUserLocation({
                latitude: position.coords.latitude,
                longitude: position.coords.longitude
            });
        },
        () => {
            console.warn("Could not get user location.");
        }
    );
  }, []);

  const locationsToMap = React.useMemo(() => {
    return districtLocations.map(loc => {
        const ongoingData = records.find(r => r.district === loc.name);
        const distance = userLocation 
            ? getDistance(userLocation.latitude, userLocation.longitude, loc.latitude, loc.longitude) 
            : null;

        return {
            ...loc,
            ongoingCount: ongoingData?.events || 0,
            ongoingPax: ongoingData?.pax || 0,
            ongoingMen: ongoingData?.men || 0,
            ongoingWomen: ongoingData?.women || 0,
            distance: distance ? `${distance.toFixed(1)} km` : 'N/A',
        };
    });
  }, [records, userLocation]);


  if (!MAPBOX_TOKEN) {
    console.error('Mapbox Token Error:', {
      token: MAPBOX_TOKEN,
      envVars: Object.keys(process.env).filter(key => key.includes('MAPBOX')),
      nodeEnv: process.env.NODE_ENV
    });
    
    return (
      <div className="h-full w-full flex flex-col items-center justify-center bg-muted rounded-lg p-6">
        <AlertTriangle className="h-10 w-10 text-destructive mb-4" />
        <h3 className="text-destructive font-bold">Map Configuration Error</h3>
        <p className="text-muted-foreground mb-4">Mapbox token is not configured.</p>
        <div className="text-xs text-muted-foreground space-y-1">
          <p>• Check .env.local file exists</p>
          <p>• Verify NEXT_PUBLIC_MAPBOX_TOKEN is set</p>
          <p>• Restart development server</p>
        </div>
      </div>
    );
  }

  return (
    <div className="w-full h-full relative">
        <Map
            initialViewState={{
            longitude: 71.8, 
            latitude: 30.7,
            zoom: 5.8,
            }}
            style={{ width: '100%', height: '100%'}}
            mapStyle={theme === 'vintage' ? "mapbox://styles/mapbox/dark-v11" : "mapbox://styles/mapbox/streets-v12"}
            mapboxAccessToken={MAPBOX_TOKEN}
            scrollZoom={true}
            dragPan={true}
            dragRotate={false}
            boxZoom={false}
            onClick={() => setSelectedMarker(null)}
            onLoad={() => {
              console.log('Map loaded successfully');
              setIsMapLoading(false);
              setMapError(null);
            }}
            onError={(e) => {
              console.error('Map loading error:', e);
              setMapError(e.error?.message || 'Failed to load map');
              setIsMapLoading(false);
            }}
        >
            {locationsToMap.map(loc => {
                const isDGKhan = loc.name === 'DG Khan(Tribal Area)';
                return (
                    <Marker 
                        key={loc.id} 
                        longitude={loc.longitude} 
                        latitude={loc.latitude} 
                        anchor="bottom"
                        onClick={(e) => {
                            e.originalEvent.stopPropagation();
                            setSelectedMarker(loc);
                        }}
                    >
                        <div className="flex items-center cursor-pointer group">
                            <MapPin className="h-6 w-6 text-red-600 drop-shadow-lg group-hover:scale-110 transition-transform" fill="white" />
                            <div className={cn("flex items-center", isDGKhan ? "mr-1" : "ml-1")}>
                                {isDGKhan && loc.ongoingCount > 0 && (
                                     <Badge className="rounded-full h-5 w-5 p-0 -mr-2 z-20 flex items-center justify-center bg-blue-500 text-white animate-pulse">
                                        {loc.ongoingCount}
                                    </Badge>
                                )}
                                <Badge variant="secondary" className="shadow-md text-xs z-10">
                                    {loc.name}
                                </Badge>
                                 {!isDGKhan && loc.ongoingCount > 0 && (
                                    <Badge className="rounded-full h-5 w-5 p-0 -ml-2 z-20 flex items-center justify-center bg-blue-500 text-white animate-pulse">
                                        {loc.ongoingCount}
                                    </Badge>
                                )}
                            </div>
                        </div>
                    </Marker>
                )
            })}

            {selectedMarker && (
                <Popup
                    longitude={selectedMarker.longitude}
                    latitude={selectedMarker.latitude}
                    onClose={() => setSelectedMarker(null)}
                    closeOnClick={true}
                    anchor="bottom"
                    offset={30}
                >
                     <div className="p-1 space-y-2">
                        <h4 className="font-bold text-base text-primary">{selectedMarker.name}</h4>
                        <div className="grid grid-cols-2 gap-x-4 gap-y-1 text-xs">
                           <div className="flex items-center gap-1 font-semibold col-span-2 text-primary border-b mb-1"> Ongoing Details</div>
                           <div className="flex items-center gap-1"><Users className="h-3 w-3" /> Centers:</div><div className="font-semibold">{selectedMarker.ongoingCount}</div>
                           <div className="flex items-center gap-1"><UserCheck className="h-3 w-3" /> Pax:</div><div className="font-semibold">{selectedMarker.ongoingPax.toLocaleString()}</div>
                           
                           <div className="flex items-center gap-1"><User className="h-3 w-3" /> Men Pax:</div><div className="font-semibold">{selectedMarker.ongoingMen}</div>
                           <div className="flex items-center gap-1"><UserCog className="h-3 w-3" /> Women Pax:</div><div className="font-semibold">{selectedMarker.ongoingWomen}</div>

                           <div className="flex items-center gap-1 font-semibold col-span-2 text-primary border-b mt-2 mb-1"> Location</div>
                           <div className="flex items-center gap-1"><MapPin className="h-3 w-3" /> Distance:</div><div className="font-semibold">{selectedMarker.distance}</div>
                        </div>
                    </div>
                </Popup>
            )}
        </Map>
        
        {/* Loading Overlay */}
        {isMapLoading && (
          <div className="absolute inset-0 bg-background/80 flex items-center justify-center z-10">
            <div className="flex flex-col items-center space-y-2">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
              <p className="text-sm text-muted-foreground">Loading map...</p>
            </div>
          </div>
        )}
        
        {/* Error Overlay */}
        {mapError && (
          <div className="absolute inset-0 bg-background/90 flex items-center justify-center z-10">
            <div className="flex flex-col items-center space-y-2 p-4 text-center">
              <AlertTriangle className="h-8 w-8 text-destructive" />
              <p className="text-sm text-destructive font-medium">Map Error</p>
              <p className="text-xs text-muted-foreground">{mapError}</p>
              <button 
                onClick={() => window.location.reload()} 
                className="text-xs text-primary hover:underline"
              >
                Reload Page
              </button>
            </div>
          </div>
        )}
        
        <div className="absolute top-0 left-0 w-full p-4 bg-gradient-to-b from-black/50 to-transparent pointer-events-none">
            <h3 className="font-semibold text-white text-base flex items-center gap-2">
                <MapPin className="h-4 w-4" />
                Training Center Districts
            </h3>
        </div>
        {userLocation && (
            <div className="absolute top-2 right-2 p-1.5 bg-black/60 rounded-md text-white text-[10px] pointer-events-none shadow-lg backdrop-blur-sm">
                <div className="flex items-center gap-2">
                     <PersonStanding className="h-3 w-3" />
                     Your Location: {userLocation.latitude.toFixed(4)}, {userLocation.longitude.toFixed(4)}
                </div>
            </div>
        )}
    </div>
  );
}
