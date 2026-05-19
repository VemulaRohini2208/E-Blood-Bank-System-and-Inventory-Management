import React, { useState, useEffect } from 'react';
import { MapContainer, TileLayer, Marker, Popup, Polyline, useMap } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { getTransits, createSampleTransit, getDonations, updateTransitStatus, submitTransitReview } from '../utils/logisticsApi';
import { io } from 'socket.io-client';
import { FiBox, FiThermometer, FiMapPin, FiActivity, FiPlus, FiCheckCircle, FiStar } from 'react-icons/fi';
import toast from 'react-hot-toast';
import { useSelector } from 'react-redux';

// Fix Leaflet icon issue
delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon-2x.png',
  iconUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon.png',
  shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-shadow.png',
});

const RecenterMap = ({ coordinates }) => {
  const map = useMap();
  useEffect(() => {
    if (coordinates) {
      map.setView([coordinates[1], coordinates[0]], 13);
    }
  }, [coordinates, map]);
  return null;
};

const LogisticsTracking = () => {
  const { user } = useSelector(state => state.auth);
  const [transits, setTransits] = useState([]);
  const [selectedTransit, setSelectedTransit] = useState(null);
  const [loading, setLoading] = useState(true);
  const [creating, setCreating] = useState(false);
  const [showModal, setShowModal] = useState(false);
  const [formData, setFormData] = useState({
    boxId: '',
    bloodGroup: 'O+',
    units: 1,
    fromAddress: '',
    toAddress: '',
    fromPerson: '',
    toPerson: '',
    location: 'HYD'
  });
  const [review, setReview] = useState({ rating: 5, comment: '' });

  const locations = {
    HYD: { name: 'Hyderabad', coords: [78.4867, 17.3850] },
    BLR: { name: 'Bihar', coords: [85.1376, 25.5941] }, // Mapped BLR to Bihar
    DEL: { name: 'Delhi', coords: [77.2090, 28.6139] }
  };

  const handleManualAdd = async (e) => {
    e.preventDefault();
    try {
      setCreating(true);
      const loc = locations[formData.location];
      const finalBoxId = `${formData.location}-${formData.boxId || Math.floor(1000 + Math.random() * 9000)}`;

      await createSampleTransit({
        boxId: finalBoxId,
        bloodGroup: formData.bloodGroup,
        units: formData.units,
        fromAddress: formData.fromAddress,
        toAddress: formData.toAddress,
        fromPerson: formData.fromPerson,
        toPerson: formData.toPerson,
        from: loc.coords,
        to: loc.coords // Static for now
      });

      toast.success(`New shipment ${finalBoxId} added in ${loc.name}!`);
      const res = await getTransits();
      setTransits(res.data);
      setShowModal(false);
      setFormData({
        boxId: '',
        bloodGroup: 'O+',
        units: 1,
        fromAddress: '',
        toAddress: '',
        fromPerson: '',
        toPerson: '',
        location: 'HYD'
      });
    } catch (err) {
      toast.error('Failed to add shipment');
    } finally {
      setCreating(false);
    }
  };

  const handleAddSample = async () => {
    setShowModal(true);
  };

  const handleStatusUpdate = async (status) => {
    try {
      await updateTransitStatus(selectedTransit._id, status);
      toast.success(`Shipment marked as ${status}`);
      const res = await getTransits();
      setTransits(res.data);
      setSelectedTransit(prev => ({ ...prev, status }));
    } catch (err) {
      toast.error('Failed to update status');
    }
  };

  const handleReviewSubmit = async (e) => {
    e.preventDefault();
    try {
      await submitTransitReview(selectedTransit._id, review);
      toast.success('Review submitted successfully!');
      const res = await getTransits();
      setTransits(res.data);
      setSelectedTransit(prev => ({ ...prev, review: { ...review, submittedAt: new Date() } }));
    } catch (err) {
      toast.error('Failed to submit review');
    }
  };

  useEffect(() => {
    const fetchTransits = async () => {
      try {
        const res = await getTransits();
        setTransits(res.data);
        if (res.data.length > 0) setSelectedTransit(res.data[0]);
      } catch (err) {
        console.error('Error fetching transits:', err);
      } finally {
        setLoading(false);
      }
    };

    fetchTransits();

    const socket = io(process.env.REACT_APP_SOCKET_URL || 'http://localhost:5000', {
      auth: { token: localStorage.getItem('accessToken') }
    });

    socket.on('transitUpdate', (update) => {
      setTransits(prev => prev.map(t => 
        t.boxId === update.boxId 
          ? { ...t, currentLocation: { coordinates: update.coordinates }, temperature: update.temperature, status: update.status }
          : t
      ));

      if (selectedTransit && selectedTransit.boxId === update.boxId) {
        setSelectedTransit(prev => ({
          ...prev,
          currentLocation: { coordinates: update.coordinates },
          temperature: update.temperature,
          status: update.status
        }));
      }
    });

    return () => socket.disconnect();
  }, [selectedTransit]);

  if (loading) return <div className="p-8 text-center">Loading logistics data...</div>;

  return (
    <div className="max-w-7xl mx-auto px-4 py-8">
      <div className="flex items-center gap-3 mb-8">
        <div className="p-3 bg-red-100 text-red-600 rounded-2xl">
          <FiBox size={24} />
        </div>
        <div>
          <h1 className="text-2xl font-bold">Cold Chain Logistics</h1>
          <p className="text-gray-500">Real-time blood transport monitoring</p>
        </div>
      </div>

      <div className="grid lg:grid-cols-3 gap-8">
        {/* Sidebar: Transit List */}
        <div className="lg:col-span-1 space-y-4">
          <div className="flex justify-between items-center mb-4">
            <h2 className="font-bold text-lg">Active Shipments</h2>
            <button
              onClick={handleAddSample}
              disabled={creating}
              className="p-2 bg-red-600 text-white rounded-xl hover:bg-red-700 transition-colors disabled:opacity-50 flex items-center gap-1 text-xs font-bold"
              title="Add Shipment"
            >
              <FiPlus /> Add Unit
            </button>
          </div>

          {/* Modal Overlay */}
          {showModal && (
            <div className="fixed inset-0 bg-black/60 backdrop-blur-md z-[9999] flex items-center justify-center p-4">
              <div className="bg-white rounded-3xl w-full max-w-md p-6 shadow-2xl overflow-y-auto max-h-[90vh]">
                <div className="flex justify-between items-center mb-6">
                  <h3 className="text-xl font-bold">Add New Shipment</h3>
                  <button onClick={() => setShowModal(false)} className="text-gray-400 hover:text-gray-600">✕</button>
                </div>
                
                <form onSubmit={handleManualAdd} className="space-y-4">
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="text-[10px] font-bold text-gray-400 uppercase">Box ID (Optional)</label>
                      <input 
                        type="text" 
                        value={formData.boxId} 
                        onChange={e => setFormData({...formData, boxId: e.target.value})}
                        className="w-full p-2 bg-gray-50 rounded-xl border-none focus:ring-2 focus:ring-red-500" 
                        placeholder="e.g. 1234"
                      />
                    </div>
                    <div>
                      <label className="text-[10px] font-bold text-gray-400 uppercase">Base Location</label>
                      <select 
                        value={formData.location} 
                        onChange={e => setFormData({...formData, location: e.target.value})}
                        className="w-full p-2 bg-gray-50 rounded-xl border-none focus:ring-2 focus:ring-red-500"
                      >
                        <option value="HYD">Hyderabad</option>
                        <option value="BLR">Bihar (BLR)</option>
                        <option value="DEL">Delhi</option>
                      </select>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="text-[10px] font-bold text-gray-400 uppercase">Blood Group</label>
                      <select 
                        value={formData.bloodGroup} 
                        onChange={e => setFormData({...formData, bloodGroup: e.target.value})}
                        className="w-full p-2 bg-gray-50 rounded-xl border-none focus:ring-2 focus:ring-red-500"
                      >
                        {['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'].map(bg => (
                          <option key={bg} value={bg}>{bg}</option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="text-[10px] font-bold text-gray-400 uppercase">Units</label>
                      <input 
                        type="number" 
                        value={formData.units} 
                        onChange={e => setFormData({...formData, units: e.target.value})}
                        className="w-full p-2 bg-gray-50 rounded-xl border-none focus:ring-2 focus:ring-red-500" 
                        min="1"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="text-[10px] font-bold text-gray-400 uppercase">From Person</label>
                      <input 
                        type="text" 
                        value={formData.fromPerson} 
                        onChange={e => setFormData({...formData, fromPerson: e.target.value})}
                        className="w-full p-2 bg-gray-50 rounded-xl border-none focus:ring-2 focus:ring-red-500" 
                        placeholder="Sender name"
                        required
                      />
                    </div>
                    <div>
                      <label className="text-[10px] font-bold text-gray-400 uppercase">To Person</label>
                      <input 
                        type="text" 
                        value={formData.toPerson} 
                        onChange={e => setFormData({...formData, toPerson: e.target.value})}
                        className="w-full p-2 bg-gray-50 rounded-xl border-none focus:ring-2 focus:ring-red-500" 
                        placeholder="Receiver name"
                        required
                      />
                    </div>
                  </div>

                  <div>
                    <label className="text-[10px] font-bold text-gray-400 uppercase">From Address</label>
                    <input 
                      type="text" 
                      value={formData.fromAddress} 
                      onChange={e => setFormData({...formData, fromAddress: e.target.value})}
                      className="w-full p-2 bg-gray-50 rounded-xl border-none focus:ring-2 focus:ring-red-500" 
                      placeholder="Street, City, Zip"
                      required
                    />
                  </div>

                  <div>
                    <label className="text-[10px] font-bold text-gray-400 uppercase">To Address</label>
                    <input 
                      type="text" 
                      value={formData.toAddress} 
                      onChange={e => setFormData({...formData, toAddress: e.target.value})}
                      className="w-full p-2 bg-gray-50 rounded-xl border-none focus:ring-2 focus:ring-red-500" 
                      placeholder="Hospital/Center Address"
                      required
                    />
                  </div>

                  <button 
                    type="submit" 
                    disabled={creating}
                    className="w-full bg-red-600 text-white font-bold py-3 rounded-2xl hover:bg-red-700 transition disabled:opacity-50 mt-4"
                  >
                    {creating ? 'Creating...' : 'Create Shipment'}
                  </button>
                </form>
              </div>
            </div>
          )}

          {transits.length === 0 ? (
            <p className="text-gray-500 bg-gray-50 p-4 rounded-xl">No active shipments found.</p>
          ) : (
            transits.map(t => (
              <div 
                key={t._id}
                onClick={() => setSelectedTransit(t)}
                className={`p-4 rounded-2xl border-2 cursor-pointer transition-all ${
                  selectedTransit?._id === t._id ? 'border-red-500 bg-red-50' : 'border-gray-100 bg-white hover:border-red-200'
                }`}
              >
                <div className="flex justify-between items-start mb-2">
                  <span className="font-bold text-gray-900">{t.boxId}</span>
                  <span className={`text-[10px] font-bold px-2 py-1 rounded-full ${
                    t.status === 'CRITICAL_TEMP' ? 'bg-red-100 text-red-600' : 'bg-green-100 text-green-600'
                  }`}>
                    {t.status}
                  </span>
                </div>
                <div className="space-y-2 text-sm text-gray-600">
                  <div className="flex items-center gap-2">
                    <FiThermometer className={t.temperature > 8 ? 'text-red-500' : 'text-blue-500'} />
                    <span>{t.temperature}°C</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <FiMapPin />
                    <span className="truncate">{t.donation?.bloodGroup} Blood • {t.donation?.units} Units</span>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>

        {/* Main: Map & Details */}
        <div className="lg:col-span-2 space-y-6">
          {selectedTransit ? (
            <>
              <div className="h-[500px] rounded-3xl overflow-hidden shadow-xl border border-gray-100">
                <MapContainer 
                  key={selectedTransit?._id || 'main-map'}
                  center={selectedTransit ? [selectedTransit.currentLocation.coordinates[1], selectedTransit.currentLocation.coordinates[0]] : [20.5937, 78.9629]} 
                  zoom={selectedTransit ? 13 : 5} 
                  style={{ height: '100%', width: '100%' }}
                >
                  <TileLayer url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />
                  {transits.map(t => (
                    <Marker 
                      key={t._id}
                      position={[t.currentLocation.coordinates[1], t.currentLocation.coordinates[0]]}
                      icon={selectedTransit?._id === t._id ? 
                        new L.Icon({
                          iconUrl: 'https://raw.githubusercontent.com/pointhi/leaflet-color-markers/master/img/marker-icon-2x-red.png',
                          shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/0.7.7/images/marker-shadow.png',
                          iconSize: [25, 41],
                          iconAnchor: [12, 41],
                          popupAnchor: [1, -34],
                          shadowSize: [41, 41]
                        }) : new L.Icon.Default()
                      }
                      eventHandlers={{
                        click: () => setSelectedTransit(t),
                      }}
                    >
                      <Popup>
                        <div className="text-center">
                          <p className="font-bold">{t.boxId}</p>
                          <p className="text-xs text-red-600">{t.temperature}°C</p>
                          <p className="text-[10px] text-gray-500">{t.bloodGroup} • {t.units} Units</p>
                        </div>
                      </Popup>
                    </Marker>
                  ))}
                  {selectedTransit && <RecenterMap coordinates={selectedTransit.currentLocation.coordinates} />}
                </MapContainer>
              </div>

              <div className="bg-white p-6 rounded-3xl border border-gray-100 shadow-sm grid grid-cols-2 md:grid-cols-4 gap-6">
                <DetailCard icon={<FiThermometer />} label="Temperature" value={`${selectedTransit.temperature}°C`} color="text-blue-600" />
                <DetailCard icon={<FiActivity />} label="Humidity" value={`${selectedTransit.humidity}%`} color="text-green-600" />
                <DetailCard icon={<FiBox />} label="Blood Group" value={selectedTransit.bloodGroup || selectedTransit.donation?.bloodGroup} color="text-red-600" />
                <DetailCard icon={<FiMapPin />} label="Status" value={selectedTransit.status} color="text-orange-600" />
              </div>

              {/* Transit Route Details */}
              <div className="bg-white p-6 rounded-3xl border border-gray-100 shadow-sm space-y-4">
                <h3 className="font-bold flex items-center gap-2">
                  <FiMapPin className="text-red-600" /> Transport Route Info
                </h3>
                <div className="grid md:grid-cols-2 gap-8 relative">
                  <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 hidden md:block">
                    <div className="w-8 h-[2px] bg-gray-100"></div>
                  </div>
                  
                  <div className="space-y-3">
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 bg-blue-50 rounded-full flex items-center justify-center text-blue-600 text-xs font-bold">A</div>
                      <div>
                        <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest">Sender</p>
                        <p className="font-bold text-gray-900">{selectedTransit.fromPerson || 'Hospital Admin'}</p>
                      </div>
                    </div>
                    <div className="pl-11">
                      <p className="text-sm text-gray-600">{selectedTransit.fromAddress || 'Blood Donation Center'}</p>
                    </div>
                  </div>

                  <div className="space-y-3">
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 bg-green-50 rounded-full flex items-center justify-center text-green-600 text-xs font-bold">B</div>
                      <div>
                        <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest">Receiver</p>
                        <p className="font-bold text-gray-900">{selectedTransit.toPerson || 'On-duty Surgeon'}</p>
                      </div>
                    </div>
                    <div className="pl-11">
                      <p className="text-sm text-gray-600">{selectedTransit.toAddress || 'Emergency Medical Hospital'}</p>
                    </div>
                  </div>
                </div>
              </div>

              {/* Status Management - Admins & Hospitals */}
              {['SUPER_ADMIN', 'HOSPITAL_ADMIN'].includes(user?.role) && selectedTransit.status !== 'DELIVERED' && (
                <div className="bg-white p-6 rounded-3xl border border-gray-100 shadow-sm">
                  <h3 className="font-bold mb-4 flex items-center gap-2">
                    <FiCheckCircle className="text-green-600" /> Manage Shipment
                  </h3>
                  <div className="flex gap-4">
                    <button 
                      onClick={() => handleStatusUpdate('IN_TRANSIT')}
                      className="flex-1 bg-blue-50 text-blue-600 font-bold py-3 rounded-2xl hover:bg-blue-100 transition"
                    >
                      Set In Transit
                    </button>
                    <button 
                      onClick={() => handleStatusUpdate('DELIVERED')}
                      className="flex-1 bg-green-50 text-green-600 font-bold py-3 rounded-2xl hover:bg-green-100 transition"
                    >
                      Mark Delivered
                    </button>
                  </div>
                </div>
              )}

              {/* Delivery Review - All Users */}
              {selectedTransit.status === 'DELIVERED' && (
                <div className="bg-white p-6 rounded-3xl border border-gray-100 shadow-sm">
                  <h3 className="font-bold mb-4 flex items-center gap-2">
                    <FiStar className="text-yellow-500" /> Delivery Review
                  </h3>
                  {selectedTransit.review?.submittedAt ? (
                    <div className="bg-gray-50 p-4 rounded-2xl">
                      <div className="flex gap-1 mb-2">
                        {[...Array(5)].map((_, i) => (
                          <FiStar key={i} className={i < selectedTransit.review.rating ? 'text-yellow-500 fill-yellow-500' : 'text-gray-300'} />
                        ))}
                      </div>
                      <p className="text-gray-700 italic">"{selectedTransit.review.comment}"</p>
                      <p className="text-[10px] text-gray-400 mt-2 uppercase tracking-widest">
                        Submitted {new Date(selectedTransit.review.submittedAt).toLocaleDateString()}
                      </p>
                    </div>
                  ) : (
                    <form onSubmit={handleReviewSubmit} className="space-y-4">
                      <div className="flex gap-4 items-center">
                        <label className="text-sm font-bold text-gray-500 uppercase tracking-widest">Rating</label>
                        <div className="flex gap-2">
                          {[1, 2, 3, 4, 5].map(num => (
                            <button
                              key={num}
                              type="button"
                              onClick={() => setReview({ ...review, rating: num })}
                              className={`p-2 rounded-lg transition ${review.rating === num ? 'bg-yellow-100 text-yellow-600' : 'bg-gray-50 text-gray-400'}`}
                            >
                              <FiStar className={review.rating >= num ? 'fill-yellow-600' : ''} />
                            </button>
                          ))}
                        </div>
                      </div>
                      <textarea
                        value={review.comment}
                        onChange={(e) => setReview({ ...review, comment: e.target.value })}
                        placeholder="How was the transport experience? (Temperature maintained, speed, etc.)"
                        className="w-full p-4 bg-gray-50 rounded-2xl border-none focus:ring-2 focus:ring-red-500 min-h-[100px]"
                        required
                      />
                      <button
                        type="submit"
                        className="w-full bg-red-600 text-white font-bold py-3 rounded-2xl hover:bg-red-700 transition shadow-lg shadow-red-200"
                      >
                        Submit Review
                      </button>
                    </form>
                  )}
                </div>
              )}
            </>
          ) : (
            <div className="h-full flex items-center justify-center bg-gray-50 rounded-3xl border-2 border-dashed border-gray-200 text-gray-400">
              Select a shipment to track
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

const DetailCard = ({ icon, label, value, color }) => (
  <div className="text-center">
    <div className={`mx-auto w-10 h-10 rounded-xl bg-gray-50 flex items-center justify-center mb-2 ${color}`}>
      {icon}
    </div>
    <p className="text-[10px] font-black text-gray-400 uppercase tracking-widest">{label}</p>
    <p className="font-bold text-gray-900">{value}</p>
  </div>
);

export default LogisticsTracking;
