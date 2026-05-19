import React from 'react';
import { MapContainer, TileLayer, Marker, Popup, Circle } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';

// Fix for default marker icons in Leaflet
delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon-2x.png',
  iconUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon.png',
  shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-shadow.png',
});

const hospitalIcon = new L.Icon({
  iconUrl: 'https://raw.githubusercontent.com/pointhi/leaflet-color-markers/master/img/marker-icon-2x-red.png',
  shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-shadow.png',
  iconSize: [25, 41],
  iconAnchor: [12, 41],
  popupAnchor: [1, -34],
  shadowSize: [41, 41]
});

const donorIcon = new L.Icon({
  iconUrl: 'https://raw.githubusercontent.com/pointhi/leaflet-color-markers/master/img/marker-icon-2x-blue.png',
  shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-shadow.png',
  iconSize: [25, 41],
  iconAnchor: [12, 41],
  popupAnchor: [1, -34],
  shadowSize: [41, 41]
});

const RequestSuccessMap = ({ hospitalLocation, donors, radius }) => {
  const center = [hospitalLocation.lat, hospitalLocation.lng];

  return (
    <div className="h-[400px] w-full rounded-2xl overflow-hidden border-2 border-white shadow-lg mb-6">
      <MapContainer center={center} zoom={13} style={{ height: '100%', width: '100%' }}>
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />
        
        {/* Hospital Marker */}
        <Marker position={center} icon={hospitalIcon}>
          <Popup>
            <div className="font-bold">Hospital Location</div>
            <div className="text-xs">Your request was created here</div>
          </Popup>
        </Marker>

        {/* Radius Circle */}
        <Circle 
          center={center} 
          radius={radius * 1000} 
          pathOptions={{ fillColor: 'red', color: 'red', fillOpacity: 0.1, weight: 1, dashArray: '5, 10' }} 
        />

        {/* Donor Markers */}
        {donors.map((m, idx) => {
          if (!m.donor?.location?.coordinates) return null;
          const [lng, lat] = m.donor.location.coordinates;
          if (!lat || !lng) return null;

          return (
            <Marker key={idx} position={[lat, lng]} icon={donorIcon}>
              <Popup>
                <div className="font-bold">{m.donor.name}</div>
                <div className="text-xs">{m.donor.bloodGroup} Donor</div>
                <div className="text-xs font-bold text-red-600">{m.distance} km away</div>
              </Popup>
            </Marker>
          );
        })}
      </MapContainer>
    </div>
  );
};

export default RequestSuccessMap;
