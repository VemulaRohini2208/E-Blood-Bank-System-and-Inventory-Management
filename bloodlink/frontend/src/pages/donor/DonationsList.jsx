import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import API from '../../utils/api';
import toast from 'react-hot-toast';
import { FiDroplet, FiPlusCircle, FiFilter, FiMessageCircle, FiChevronDown, FiChevronUp, FiCalendar } from 'react-icons/fi';
import DonationTimeline from '../../components/donor/DonationTimeline';
import BookingModal from '../../components/donor/BookingModal';

const BLOOD_GROUPS = ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'];

const statusColor = {
  PENDING:  'bg-yellow-100 text-yellow-700',
  APPROVED: 'bg-green-100 text-green-700',
  REJECTED: 'bg-red-100 text-red-700',
  EXPIRED:  'bg-gray-100 text-gray-500',
  USED:     'bg-blue-100 text-blue-700',
};

const DonationsList = () => {
  const navigate = useNavigate();
  const [donations, setDonations] = useState([]);
  const [loading, setLoading]     = useState(true);
  const [expandedId, setExpandedId] = useState(null);
  const [statusFilter, setStatus] = useState('');
  const [bgFilter, setBg]         = useState('');
  const [bookingDonation, setBookingDonation] = useState(null);

  const load = async () => {
    setLoading(true);
    try {
      const { data } = await API.get('/donations/my');
      setDonations(data.data || []);
    } catch {
      toast.error('Failed to load donations');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, []);

  const filtered = donations.filter(d => {
    if (statusFilter && d.status !== statusFilter) return false;
    if (bgFilter && d.bloodGroup !== bgFilter) return false;
    return true;
  });

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">My Donations</h1>
          <p className="text-gray-500 text-sm mt-1">{filtered.length} donation(s)</p>
        </div>
        <Link to="/donations/new"
          className="flex items-center gap-2 bg-red-600 text-white px-4 py-2.5 rounded-lg font-semibold hover:bg-red-700 transition-colors shadow-md">
          <FiPlusCircle /> New Donation
        </Link>
      </div>

      {/* Filters */}
      <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-4 mb-6 flex flex-wrap gap-3 items-center">
        <FiFilter className="text-gray-400" />
        <select value={statusFilter} onChange={(e) => setStatus(e.target.value)}
          className="border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-red-500">
          <option value="">All Statuses</option>
          {['PENDING','APPROVED','REJECTED','EXPIRED','USED'].map(s => (
            <option key={s} value={s}>{s}</option>
          ))}
        </select>
        <select value={bgFilter} onChange={(e) => setBg(e.target.value)}
          className="border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-red-500">
          <option value="">All Blood Groups</option>
          {BLOOD_GROUPS.map(bg => <option key={bg} value={bg}>{bg}</option>)}
        </select>
        {(statusFilter || bgFilter) && (
          <button onClick={() => { setStatus(''); setBg(''); }}
            className="text-sm text-red-600 hover:underline">Clear</button>
        )}
      </div>

      {loading ? (
        <div className="flex justify-center py-20">
          <div className="w-10 h-10 border-4 border-red-600 border-t-transparent rounded-full animate-spin" />
        </div>
      ) : filtered.length === 0 ? (
        <div className="text-center py-20">
          <FiDroplet className="mx-auto text-5xl text-gray-200 mb-4" />
          <p className="text-gray-400 font-medium">No donations found</p>
          <Link to="/donations/new" className="mt-3 inline-block text-red-600 font-semibold hover:underline">
            Submit your first donation →
          </Link>
        </div>
      ) : (
        <div className="space-y-4">
          {filtered.map((d) => {
            return (
              <div key={d._id} className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden transition-all hover:shadow-md">
                <div 
                  className="p-5 flex flex-col md:flex-row md:items-center justify-between gap-4 cursor-pointer"
                  onClick={() => setExpandedId(expandedId === d._id ? null : d._id)}
                >
                  <div className="flex items-start gap-4">
                    <div className="w-12 h-12 rounded-xl bg-red-50 flex items-center justify-center flex-shrink-0 font-black text-red-600 text-lg">
                      {d.bloodGroup}
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <h3 className="font-bold text-gray-900">{d.bloodType}</h3>
                        <span className="text-gray-300">•</span>
                        <span className="text-sm font-medium text-gray-600">{d.units} unit(s)</span>
                      </div>
                      <p className="text-xs text-gray-400 mt-0.5">{new Date(d.createdAt).toLocaleString()}</p>
                      <div className="flex flex-wrap gap-x-3 gap-y-1 mt-2 text-[10px] text-gray-500 font-medium">
                        <span>Weight: <strong>{d.weight} kg</strong></span>
                        <span>Hb: <strong>{d.hemoglobin} g/dL</strong></span>
                        <span>O2: <strong>{d.oxygenLevel}%</strong></span>
                        <span>BP: <strong>{d.bloodPressure}</strong></span>
                        <span>Sugar: <strong>{d.sugarLevel}</strong></span>
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-col gap-2 items-end">
                    <div className="flex items-center gap-3">
                      <span className={`text-[10px] font-black px-3 py-1 rounded-full uppercase tracking-wider ${statusColor[d.status] || 'bg-gray-100 text-gray-600'}`}>
                        {d.status}
                      </span>
                      {expandedId === d._id ? <FiChevronUp className="text-gray-400" /> : <FiChevronDown className="text-gray-400" />}
                    </div>
                    {d.hospital && (
                      <div className="flex flex-col gap-2 items-end">
                        {d.status === 'APPROVED' && (
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              setBookingDonation(d);
                            }}
                            className="bg-red-600 text-white px-4 py-1.5 rounded-lg text-[10px] font-black uppercase tracking-widest hover:bg-red-700 transition-all flex items-center gap-1 shadow-md shadow-red-100"
                          >
                            <FiCalendar size={12} /> Book Appointment
                          </button>
                        )}
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            navigate('/messages', { state: { targetUser: d.hospital } });
                          }}
                          className="text-[10px] flex items-center gap-1 text-red-600 hover:text-red-700 font-bold uppercase tracking-tighter"
                        >
                          <FiMessageCircle size={14} /> Contact Hospital
                        </button>
                      </div>
                    )}
                  </div>
                </div>

                {expandedId === d._id && (
                  <div className="px-5 pb-5 pt-0 border-t border-gray-50 bg-gray-50/30">
                    <p className="text-[10px] font-black text-gray-400 uppercase tracking-[0.2em] mb-4 mt-4">Donation Journey</p>
                    <DonationTimeline status={d.status} history={d.statusHistory} />
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {bookingDonation && (
        <BookingModal 
          donation={bookingDonation} 
          onClose={() => setBookingDonation(null)} 
          onBooked={load} 
        />
      )}
    </div>
  );
};

export default DonationsList;