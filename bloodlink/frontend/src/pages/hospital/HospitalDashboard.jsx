import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import API from '../../utils/api';
import toast from 'react-hot-toast';
import {
  FiDroplet, FiCheckCircle, FiX, FiAlertTriangle,
  FiUsers, FiBell, FiMapPin, FiRefreshCw, FiRadio,
  FiMessageCircle, FiCreditCard,
} from 'react-icons/fi';
import DonorCard from '../../components/donor/DonorCard';

// ─────────────────────────────────────────────────────────────────────────────
// Nearby Donors Panel — select an open request, pick a radius, notify donors
// ─────────────────────────────────────────────────────────────────────────────

const RADIUS_OPTIONS = [
  { value: 5,  label: '5 km',  sub: 'Nearby area' },
  { value: 10, label: '10 km', sub: 'Same city' },
  { value: 25, label: '25 km', sub: 'Wide area' },
];

const NearbyDonorsPanel = () => {
  const [requests, setRequests]           = useState([]);
  const [selected, setSelected]           = useState(null);
  const [radius, setRadius]               = useState(10);
  const [donors, setDonors]               = useState([]);
  const [loadingReqs, setLoadingReqs]     = useState(true);
  const [loadingDonors, setLoadingDonors] = useState(false);
  const [notifying, setNotifying]         = useState(false);

  // Load all open requests when panel mounts
  useEffect(() => {
    API.get('/requests?status=OPEN&limit=50')
      .then(({ data }) => setRequests(data.data || []))
      .catch(() => toast.error('Failed to load open requests'))
      .finally(() => setLoadingReqs(false));
  }, []);

  // Fetch donors within radius for selected request
  const fetchDonors = useCallback(async (requestId, r) => {
    setLoadingDonors(true);
    setDonors([]);
    try {
      const { data } = await API.get(`/requests/${requestId}/nearby-donors?radius=${r}`);
      setDonors(data.data || []);
    } catch {
      toast.error('Failed to fetch nearby donors');
    } finally {
      setLoadingDonors(false);
    }
  }, []);

  const handleSelectRequest = (req) => {
    setSelected(req);
    fetchDonors(req._id, radius);
  };

  const handleRadiusChange = (r) => {
    setRadius(r);
    if (selected) fetchDonors(selected._id, r);
  };

  // Re-notify all donors in current radius via Socket.io
  const handleNotifyAll = async () => {
    if (!selected) return;
    setNotifying(true);
    try {
      const { data } = await API.post(`/requests/${selected._id}/notify-donors`, { radius });
      toast.success(data.message || `${data.notified} donors notified!`);
      fetchDonors(selected._id, radius);
    } catch {
      toast.error('Failed to notify donors');
    } finally {
      setNotifying(false);
    }
  };

  const urgencyBadge = {
    Normal:   'bg-gray-100 text-gray-600',
    Urgent:   'bg-orange-100 text-orange-700',
    Critical: 'bg-red-100 text-red-700',
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">

      {/* ── LEFT: Open requests list ── */}
      <div>
        <h3 className="font-semibold text-gray-800 mb-4 flex items-center gap-2">
          <FiRadio className="text-red-500" />
          Open Blood Requests
          {requests.length > 0 && (
            <span className="bg-red-100 text-red-600 text-xs font-bold px-2 py-0.5 rounded-full">
              {requests.length}
            </span>
          )}
        </h3>

        {loadingReqs ? (
          <div className="flex justify-center py-16">
            <div className="w-8 h-8 border-4 border-red-500 border-t-transparent rounded-full animate-spin" />
          </div>
        ) : requests.length === 0 ? (
          <div className="text-center py-16 border-2 border-dashed border-gray-200 rounded-xl text-gray-400">
            <FiDroplet className="mx-auto text-3xl mb-2 text-gray-300" />
            <p className="text-sm">No open requests right now</p>
          </div>
        ) : (
          <div className="space-y-2 max-h-[540px] overflow-y-auto pr-1">
            {requests.map((r) => (
              <div key={r._id}
                onClick={() => handleSelectRequest(r)}
                className={`border-2 rounded-xl p-4 cursor-pointer transition-all ${
                  selected?._id === r._id
                    ? 'border-red-500 bg-red-50 shadow-sm'
                    : 'border-gray-100 bg-white hover:border-red-200 hover:shadow-sm'
                }`}>
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-start gap-3">
                    <div className="w-10 h-10 rounded-full bg-red-100 text-red-700 font-bold text-sm flex items-center justify-center flex-shrink-0">
                      {r.bloodGroup}
                    </div>
                    <div>
                      <p className="font-semibold text-gray-800 text-sm">{r.patientName}</p>
                      <p className="text-xs text-gray-500 mt-0.5 flex items-center gap-1">
                        <FiMapPin size={10} /> {r.hospitalName}
                      </p>
                      {r.hospitalAddress && (
                        <p className="text-xs text-gray-400 mt-0.5 line-clamp-1">
                          {r.hospitalAddress}
                        </p>
                      )}
                      <p className="text-xs text-gray-400 mt-1">
                        {r.unitsRequired} unit(s) •{' '}
                        <span className="text-blue-600 font-medium">
                          {r.matchedDonors?.length || 0} notified
                        </span>
                      </p>
                    </div>
                  </div>
                  <div className="flex flex-col items-end gap-1 flex-shrink-0">
                    <span className={`text-xs font-semibold px-2 py-0.5 rounded-full ${urgencyBadge[r.urgency]}`}>
                      {r.urgency}
                    </span>
                    {r.urgency === 'Critical' && (
                      <span className="text-xs text-red-500 animate-pulse font-medium">● URGENT</span>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* ── RIGHT: Donor results ── */}
      <div>
        <h3 className="font-semibold text-gray-800 mb-4 flex items-center gap-2">
          <FiUsers className="text-blue-500" />
          Nearby Donors
        </h3>

        {/* Radius selector */}
        <div className="flex gap-2 mb-4">
          {RADIUS_OPTIONS.map((opt) => (
            <button key={opt.value}
              onClick={() => handleRadiusChange(opt.value)}
              className={`flex-1 border-2 rounded-xl py-2.5 px-1 text-center transition-all ${
                radius === opt.value
                  ? 'border-red-500 bg-red-50 text-red-700'
                  : 'border-gray-200 text-gray-500 hover:border-gray-300 bg-white'
              }`}>
              <p className="font-bold text-xs">{opt.label}</p>
              <p className="text-xs opacity-60 mt-0.5">{opt.sub}</p>
            </button>
          ))}
        </div>

        {/* No request selected yet */}
        {!selected ? (
          <div className="text-center py-24 border-2 border-dashed border-gray-200 rounded-xl bg-gray-50">
            <FiRadio className="mx-auto text-4xl text-gray-300 mb-3" />
            <p className="text-sm font-medium text-gray-400">Select a request on the left</p>
            <p className="text-xs text-gray-300 mt-1">to see and notify nearby donors</p>
          </div>

        ) : loadingDonors ? (
          <div className="flex justify-center py-16">
            <div className="w-8 h-8 border-4 border-blue-500 border-t-transparent rounded-full animate-spin" />
          </div>

        ) : (
          <>
            {/* Action bar */}
            <div className="flex items-center justify-between mb-3">
              <div>
                <p className="text-sm text-gray-600">
                  <strong className="text-gray-900">{donors.length}</strong> compatible donor(s)
                </p>
                <p className="text-xs text-gray-400">
                  for <strong>{selected.bloodGroup}</strong> near {selected.hospitalName}
                </p>
              </div>
              <div className="flex gap-2">
                <button
                  onClick={() => fetchDonors(selected._id, radius)}
                  className="flex items-center gap-1 text-xs border border-gray-200 text-gray-500 hover:bg-gray-50 px-2.5 py-1.5 rounded-lg transition-colors">
                  <FiRefreshCw size={11} /> Refresh
                </button>
                {donors.length > 0 && (
                  <button
                    onClick={handleNotifyAll}
                    disabled={notifying}
                    className="flex items-center gap-1.5 text-xs bg-red-600 text-white px-3 py-1.5 rounded-lg hover:bg-red-700 disabled:opacity-60 font-semibold transition-colors">
                    <FiBell size={12} />
                    {notifying ? 'Notifying...' : `Notify All (${donors.length})`}
                  </button>
                )}
              </div>
            </div>

            {/* Empty state */}
            {donors.length === 0 ? (
              <div className="text-center py-14 border-2 border-dashed border-gray-200 rounded-xl">
                <FiUsers className="mx-auto text-4xl text-gray-200 mb-3" />
                <p className="text-sm text-gray-400 font-medium">No donors found within {radius}km</p>
                <p className="text-xs text-gray-300 mt-1">
                  Try increasing the radius above
                </p>
              </div>
            ) : (
              /* Donor cards */
              <div className="space-y-2 max-h-[420px] overflow-y-auto pr-1">
                {donors.map((m, i) => (
                  <div key={i}
                    className="flex items-center justify-between bg-white border border-gray-100 rounded-xl px-4 py-3 hover:shadow-sm transition-shadow">
                    <div className="flex items-center gap-3">
                      <div className="w-9 h-9 rounded-full bg-blue-50 text-blue-700 font-bold text-xs flex items-center justify-center flex-shrink-0">
                        {m.donor.bloodGroup}
                      </div>
                      <div>
                        <p className="text-sm font-semibold text-gray-800">{m.donor.name}</p>
                        {m.donor.address && (
                          <p className="text-xs text-gray-400 flex items-center gap-1 mt-0.5">
                            <FiMapPin size={10} />
                            <span className="line-clamp-1">{m.donor.address}</span>
                          </p>
                        )}
                      </div>
                    </div>
                    <div className="text-right flex-shrink-0 ml-3">
                      <p className="text-sm font-bold text-red-600">{m.distance} km</p>
                      <p className="text-xs text-gray-400">away</p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
};

// ─────────────────────────────────────────────────────────────────────────────
// Main HospitalDashboard
// ─────────────────────────────────────────────────────────────────────────────

const TABS = ['Pending Donations', 'Pending Requests', 'Blood Inventory', 'Nearby Donors', 'Verify Donor'];

const HospitalDashboard = () => {
  const navigate = useNavigate();
  const [tab, setTab]             = useState('Pending Donations');
  const [donations, setDonations] = useState([]);
  const [requests, setRequests]   = useState([]);
  const [expiring, setExpiring]   = useState([]);
  const [inventory, setInventory] = useState([]);
  const [loading, setLoading]     = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [verifiedDonor, setVerifiedDonor] = useState(null);
  const [showCard, setShowCard] = useState(false);

  const loadDonations = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await API.get('/donations?status=PENDING&limit=30');
      setDonations(data.data || []);
    } catch {}
    setLoading(false);
  }, []);

  const loadInventory = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await API.get('/donations?status=APPROVED,COLLECTED,TESTING,STORED&limit=50');
      setInventory(data.data || []);
    } catch {}
    setLoading(false);
  }, []);

  const loadRequests = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await API.get('/requests?status=OPEN&limit=30');
      setRequests(data.data || []);
    } catch {}
    setLoading(false);
  }, []);

  useEffect(() => {
    if (tab === 'Pending Donations') loadDonations();
    if (tab === 'Pending Requests')  loadRequests();
    if (tab === 'Blood Inventory')  loadInventory();
  }, [tab]);

  const updateDonationStatus = async (id, status, comment = '') => {
    try {
      await API.patch(`/donations/${id}/status`, { status, comment });
      toast.success(`Status updated to ${status}`);
      if (tab === 'Blood Inventory') loadInventory();
      else if (tab === 'Pending Donations') loadDonations();
    } catch {
      toast.error('Failed to update status');
    }
  };

   const verifyDonor = async () => {
     if (!searchQuery.trim()) return;
     setLoading(true);
     setVerifiedDonor(null);
     setShowCard(false);
     try {
       // Search by ID or Email
       const isId = /^[0-9a-fA-F]{24}$/.test(searchQuery);
       let donorData;

       if (isId) {
         const { data } = await API.get(`/auth/donors/${searchQuery}`);
         donorData = data.data;
       } else {
         const { data } = await API.get(`/admin/users?search=${searchQuery}&role=USER`);
         if (data.data && data.data.length > 0) {
           const { data: detailData } = await API.get(`/auth/donors/${data.data[0]._id}`);
           donorData = detailData.data;
         }
       }

       if (donorData) {
         setVerifiedDonor(donorData);
         toast.success('Donor verified!');
       } else {
         toast.error('Donor not found');
       }
     } catch (err) {
       toast.error(err.response?.data?.message || 'Verification failed');
     } finally {
       setLoading(false);
     }
   };

 const approveDonation = async (id, action, rejectionReason = '') => {
  try {
    const { data } = await API.patch(
      `/donations/${id}/approval`,
      { action, rejectionReason }
    );

    toast.success(data.message || `Donation ${action.toLowerCase()}d`);

    // 🔥 instantly remove from UI
    setDonations(prev => prev.filter(d => d._id !== id));

  } catch (err) {
    console.error(err.response?.data || err.message);
    toast.error(err.response?.data?.message || 'Action failed');
  }
};

 const updateRequest = async (id, status) => {
  try {
    const { data } = await API.patch(
      `/requests/${id}/status`,
      { status }
    );

    toast.success(data.message);

    // Remove instantly from UI
    setRequests(prev => prev.filter(r => r._id !== id));

  } catch (err) {
    console.error(err.response?.data || err.message);
    toast.error(err.response?.data?.message || 'Action failed');
  }
};

  const urgencyColor = {
    Normal:   'bg-gray-100 text-gray-600',
    Urgent:   'bg-orange-100 text-orange-700',
    Critical: 'bg-red-100 text-red-700',
  };

  // Show count badge on tabs that have items
  const tabBadge = {
    'Pending Donations': donations.length,
    'Pending Requests':  requests.length,
    'Expiring':          expiring.length,
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-gray-900">Hospital Dashboard</h1>
        <p className="text-gray-400 text-sm">Manage donations, requests and find nearby donors</p>
      </div>

      {/* ── Tab bar ── */}
      <div className="flex gap-1 bg-gray-100 p-1 rounded-xl mb-8 w-fit flex-wrap">
        {TABS.map((t) => (
          <button key={t} onClick={() => setTab(t)}
            className={`px-4 py-2 text-sm font-medium rounded-lg transition-all flex items-center gap-1.5 ${
              tab === t
                ? 'bg-white text-red-600 shadow-sm'
                : 'text-gray-500 hover:text-gray-700'
            }`}>
            {t === 'Nearby Donors' && <FiRadio size={13} />}
            {t}
            {tabBadge[t] > 0 && (
              <span className={`text-xs rounded-full px-1.5 py-0.5 font-bold ${
                tab === t ? 'bg-red-100 text-red-600' : 'bg-gray-300 text-gray-600'
              }`}>
                {tabBadge[t]}
              </span>
            )}
          </button>
        ))}
      </div>

      {/* Loading spinner (not shown on Nearby Donors tab — it handles its own) */}
      {loading && tab !== 'Nearby Donors' && (
        <div className="flex justify-center py-12">
          <div className="w-8 h-8 border-4 border-red-600 border-t-transparent rounded-full animate-spin" />
        </div>
      )}

      {/* ── Pending Donations ── */}
      {tab === 'Pending Donations' && !loading && (
        <div className="bg-white rounded-xl border border-gray-100 shadow-sm">
          <div className="px-6 py-4 border-b border-gray-50">
            <h2 className="font-semibold text-gray-900">
              Pending Donation Reviews ({donations.length})
            </h2>
          </div>
          {donations.length === 0 ? (
            <p className="text-center text-gray-400 py-12">No pending donations</p>
          ) : (
            <div className="divide-y divide-gray-50">
              {donations.map((d) => (
                <div key={d._id} className="px-6 py-5">
                  <div className="flex items-start justify-between">
                    <div>
                      <div className="flex items-center gap-2 mb-1">
                        <span className="w-9 h-9 rounded-full bg-red-100 flex items-center justify-center text-xs font-bold text-red-700">
                          {d.bloodGroup}
                        </span>
                        <div>
                          <p className="font-semibold text-gray-900">{d.name}</p>
                          <p className="text-xs text-gray-400">{d.donor?.email}</p>
                        </div>
                      </div>
                      <div className="grid grid-cols-3 gap-x-6 gap-y-1 mt-2 text-sm text-gray-600">
                        <span>Age: <strong>{d.age}</strong></span>
                        <span>Weight: <strong>{d.weight}kg</strong></span>
                        <span>Hb: <strong>{d.hemoglobin} g/dL</strong></span>
                        <span>Type: <strong>{d.bloodType}</strong></span>
                        <span>Units: <strong>{d.units}</strong></span>
                        <span>Gender: <strong>{d.gender}</strong></span>
                      </div>
                      {d.address && (
                        <p className="text-xs text-gray-400 mt-2 flex items-center gap-1">
                          <FiMapPin size={11} /> {d.address}
                        </p>
                      )}
                      {d.medicalHistory && (
                        <p className="text-xs text-gray-400 mt-1 italic">
                          Medical: {d.medicalHistory}
                        </p>
                      )}
                    </div>
                    <div className="flex gap-2 ml-4 flex-shrink-0">
                      <button onClick={() => approveDonation(d._id, 'APPROVE')}
                        className="flex items-center gap-1 bg-green-600 text-white text-sm px-3 py-1.5 rounded-lg hover:bg-green-700 font-medium">
                        <FiCheckCircle size={14} /> Approve
                      </button>
                      <button onClick={() => approveDonation(d._id, 'REJECT', 'Does not meet criteria')}
                        className="flex items-center gap-1 bg-red-100 text-red-700 text-sm px-3 py-1.5 rounded-lg hover:bg-red-200 font-medium">
                        <FiX size={14} /> Reject
                      </button>
                      <button onClick={() => navigate('/messages', { state: { targetUser: d.donor } })}
                        className="flex items-center gap-1 text-blue-600 hover:text-blue-700 text-sm font-medium px-2">
                        <FiMessageCircle size={16} />
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* ── Pending Requests ── */}
      {tab === 'Pending Requests' && !loading && (
        <div className="bg-white rounded-xl border border-gray-100 shadow-sm">
          <div className="px-6 py-4 border-b border-gray-50">
            <h2 className="font-semibold text-gray-900">
              Open Blood Requests ({requests.length})
            </h2>
          </div>
          {requests.length === 0 ? (
            <p className="text-center text-gray-400 py-12">No open requests</p>
          ) : (
            <div className="divide-y divide-gray-50">
              {requests.map((r) => (
                <div key={r._id} className="px-6 py-5 flex items-center justify-between gap-4">
                  <div>
                    <div className="flex items-center gap-2 mb-1">
                      <span className="w-9 h-9 rounded-full bg-red-100 flex items-center justify-center text-xs font-bold text-red-700">
                        {r.bloodGroup}
                      </span>
                      <div>
                        <p className="font-semibold text-gray-900">{r.patientName}</p>
                        <p className="text-xs text-gray-400">{r.hospitalName}</p>
                      </div>
                    </div>
                    {r.hospitalAddress && (
                      <p className="text-xs text-gray-400 flex items-center gap-1 mb-1">
                        <FiMapPin size={10} /> {r.hospitalAddress}
                      </p>
                    )}
                    <p className="text-sm text-gray-600">
                      Units: <strong>{r.unitsRequired}</strong>
                      &nbsp;•&nbsp;
                      Donors notified:{' '}
                      <strong className="text-blue-600">{r.matchedDonors?.length || 0}</strong>
                    </p>
                  </div>
                  <div className="flex gap-2">
                    <button onClick={() => updateRequest(r._id, 'FULFILLED')}
                      className="bg-green-600 text-white text-sm px-4 py-2 rounded-lg hover:bg-green-700 font-medium">
                      Mark Fulfilled
                    </button>
                    <button onClick={() => updateRequest(r._id, 'CLOSED')}
                      className="text-gray-500 hover:text-gray-700 text-sm font-medium px-2">
                      Close
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* ── Blood Inventory (Tracking) ── */}
      {tab === 'Blood Inventory' && !loading && (
        <div className="bg-white rounded-xl border border-gray-100 shadow-sm">
          <div className="px-6 py-4 border-b border-gray-50 flex justify-between items-center">
            <h2 className="font-semibold text-gray-900">Blood Unit Tracking</h2>
            <span className="text-xs text-gray-400">Track bag status from Collection to Issuance</span>
          </div>
          {inventory.length === 0 ? (
            <p className="text-center text-gray-400 py-12">No active blood units in inventory</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left">
                <thead className="bg-gray-50 text-[10px] font-black uppercase tracking-widest text-gray-400">
                  <tr>
                    <th className="px-6 py-4">Group</th>
                    <th className="px-6 py-4">Donor</th>
                    <th className="px-6 py-4">Status</th>
                    <th className="px-6 py-4">Next Step</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-50">
                  {inventory.map((item) => (
                    <tr key={item._id} className="text-sm">
                      <td className="px-6 py-4">
                        <span className="font-black text-red-600 bg-red-50 px-2 py-1 rounded-lg">{item.bloodGroup}</span>
                      </td>
                      <td className="px-6 py-4 font-medium">{item.name}</td>
                      <td className="px-6 py-4">
                        <span className={`text-[10px] font-bold px-2 py-1 rounded-full ${
                          item.status === 'STORED' ? 'bg-indigo-100 text-indigo-700' :
                          item.status === 'TESTING' ? 'bg-purple-100 text-purple-700' :
                          'bg-orange-100 text-orange-700'
                        }`}>
                          {item.status}
                        </span>
                      </td>
                      <td className="px-6 py-4">
                        <div className="flex gap-2">
                          {item.status === 'APPROVED' && (
                            <button onClick={() => updateDonationStatus(item._id, 'COLLECTED')}
                              className="text-xs bg-orange-600 text-white px-3 py-1 rounded-md hover:bg-orange-700">
                              Collect
                            </button>
                          )}
                          {item.status === 'COLLECTED' && (
                            <button onClick={() => updateDonationStatus(item._id, 'TESTING')}
                              className="text-xs bg-purple-600 text-white px-3 py-1 rounded-md hover:bg-purple-700">
                              Start Test
                            </button>
                          )}
                          {item.status === 'TESTING' && (
                            <button onClick={() => updateDonationStatus(item._id, 'STORED')}
                              className="text-xs bg-indigo-600 text-white px-3 py-1 rounded-md hover:bg-indigo-700">
                              Store
                            </button>
                          )}
                          {item.status === 'STORED' && (
                            <button onClick={() => updateDonationStatus(item._id, 'ISSUED')}
                              className="text-xs bg-emerald-600 text-white px-3 py-1 rounded-md hover:bg-emerald-700">
                              Issue
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* ── Verify Donor ── */}
      {tab === 'Verify Donor' && (
        <div className="max-w-xl mx-auto">
          <div className="bg-white rounded-2xl border border-gray-100 shadow-xl overflow-hidden">
            <div className="bg-red-600 p-8 text-white text-center">
              <FiUsers size={48} className="mx-auto mb-4 opacity-80" />
              <h2 className="text-2xl font-black">Donor Verification</h2>
              <p className="text-red-100 text-sm mt-2">Instantly verify donor identity and eligibility</p>
            </div>
            
            <div className="p-8">
              <div className="flex gap-2 mb-8">
                <input 
                  type="text"
                  placeholder="Enter Donor Email or ID"
                  className="flex-1 px-4 py-3 rounded-xl border border-gray-200 focus:ring-2 focus:ring-red-500 outline-none"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                />
                <button 
                  onClick={verifyDonor}
                  disabled={loading}
                  className="bg-red-600 text-white px-6 py-3 rounded-xl font-bold hover:bg-red-700 transition-all disabled:opacity-50"
                >
                  Verify
                </button>
              </div>

              {verifiedDonor ? (
                <div className="bg-gray-50 rounded-2xl p-6 border border-gray-100 animate-in fade-in slide-in-from-bottom-4 duration-500">
                  <div className="flex items-center gap-4 mb-6">
                    <div className="w-16 h-16 rounded-2xl bg-white border border-gray-100 flex items-center justify-center text-gray-400">
                      {verifiedDonor.profilePicture ? <img src={verifiedDonor.profilePicture} className="w-full h-full object-cover rounded-2xl" /> : <FiUsers size={32} />}
                    </div>
                    <div>
                      <h3 className="text-xl font-bold text-gray-900">{verifiedDonor.name}</h3>
                      <p className="text-sm text-gray-500">{verifiedDonor.email}</p>
                    </div>
                    <div className="ml-auto bg-white px-4 py-2 rounded-xl border border-gray-100 shadow-sm">
                      <p className="text-[10px] font-black text-gray-400 uppercase tracking-widest text-center">Blood Group</p>
                      <p className="text-xl font-black text-red-600 text-center">{verifiedDonor.bloodGroup}</p>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-4 mb-6">
                    <div className="bg-white p-4 rounded-xl border border-gray-100">
                      <p className="text-[10px] font-black text-gray-400 uppercase mb-1">Last Donation</p>
                      <p className="font-bold text-gray-700">{verifiedDonor.lastDonationDate ? new Date(verifiedDonor.lastDonationDate).toLocaleDateString() : 'Never'}</p>
                    </div>
                    <div className="bg-white p-4 rounded-xl border border-gray-100">
                      <p className="text-[10px] font-black text-gray-400 uppercase mb-1">Status</p>
                      <p className="font-bold text-green-600 flex items-center gap-1">
                        <FiCheckCircle size={14} /> Eligible
                      </p>
                    </div>
                  </div>

                  <button 
                    onClick={() => setShowCard(!showCard)}
                    className="w-full flex items-center justify-center gap-2 bg-gray-900 text-white py-3 rounded-xl font-bold hover:bg-black transition-all"
                  >
                    <FiCreditCard /> {showCard ? 'Hide Digital Card' : 'View Digital Donor Card'}
                  </button>

                  {showCard && (
                    <div className="mt-8 animate-in zoom-in-95 duration-300">
                      <DonorCard 
                        user={verifiedDonor} 
                        totalDonations={verifiedDonor.stats?.count || 0}
                        livesSaved={verifiedDonor.stats?.count || 0}
                        medicalHistory={verifiedDonor.medicalHistory || 'No critical history'}
                      />
                    </div>
                  )}
                </div>
              ) : (
                <div className="text-center py-8 text-gray-400">
                  <FiAlertTriangle size={32} className="mx-auto mb-2 opacity-20" />
                  <p className="text-sm font-medium">Enter donor details above to start verification</p>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* ── Nearby Donors ── */}
      {tab === 'Nearby Donors' && <NearbyDonorsPanel />}
    </div>
  );
};

export default HospitalDashboard;
