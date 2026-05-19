import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useSelector } from 'react-redux';
import API from '../../utils/api';
import { FiDroplet, FiHeart, FiAlertCircle, FiPlusCircle, FiClock, FiCreditCard } from 'react-icons/fi';
import toast from 'react-hot-toast';
import DonorCard from '../../components/donor/DonorCard';

const StatCard = ({ icon, label, value, sub, color = 'blood' }) => (
  <div className="bg-white rounded-xl p-5 border border-gray-100 shadow-sm">
    <div className={`w-10 h-10 rounded-lg bg-${color}-50 flex items-center justify-center mb-3`}>
      <span className={`text-${color}-600 text-xl`}>{icon}</span>
    </div>
    <p className="text-2xl font-bold text-gray-900">{value}</p>
    <p className="text-sm font-medium text-gray-600 mt-0.5">{label}</p>
    {sub && <p className="text-xs text-gray-400 mt-1">{sub}</p>}
  </div>
);

const Dashboard = () => {
  const { user } = useSelector((s) => s.auth);
  const [myDonations, setMyDonations] = useState([]);
  const [myRequests, setMyRequests] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const load = async () => {
      try {
        const [d, r] = await Promise.all([
          API.get('/donations/my'),
          API.get('/requests/my'),
        ]);
        setMyDonations(d.data.data);
        setMyRequests(r.data.data);
      } catch { toast.error('Failed to load data'); }
      finally { setLoading(false); }
    };
    load();
  }, []);

  const statusColor = {
    PENDING: 'bg-yellow-100 text-yellow-700',
    APPROVED: 'bg-green-100 text-green-700',
    REJECTED: 'bg-red-100 text-red-700',
    OPEN: 'bg-blue-100 text-blue-700',
    FULFILLED: 'bg-green-100 text-green-700',
    CLOSED: 'bg-gray-100 text-gray-600',
  };

  const urgencyColor = {
    Normal: 'bg-gray-100 text-gray-600',
    Urgent: 'bg-orange-100 text-orange-700',
    Critical: 'bg-red-100 text-red-700',
  };

  if (loading) return (
    <div className="flex justify-center items-center h-64">
      <div className="w-10 h-10 border-4 border-blood-600 border-t-transparent rounded-full animate-spin" />
    </div>
  );

  const approved = myDonations.filter((d) => d.status === 'APPROVED').length;
  const pending = myDonations.filter((d) => d.status === 'PENDING').length;
  const openReqs = myRequests.filter((r) => r.status === 'OPEN').length;
  const livesSaved = myDonations.filter((d) => d.status === 'ISSUED').length;
  const latestMedicalHistory = myDonations[0]?.medicalHistory || 'No medical history reported';

  const getDaysToNextDonation = () => {
    if (!user?.lastDonationDate) return 0;
    const last = new Date(user.lastDonationDate);
    const next = new Date(last);
    next.setMonth(next.getMonth() + 3);
    const today = new Date();
    const diff = next - today;
    return Math.max(0, Math.ceil(diff / (1000 * 60 * 60 * 24)));
  };

  const daysToNext = getDaysToNextDonation();
  const isEligible = daysToNext === 0;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      {/* Welcome */}
      <div className="mb-8">
        <h1 className="font-display text-2xl font-bold text-gray-900">
          Welcome back, {user?.name?.split(' ')[0]}! 👋
        </h1>
        <p className="text-gray-500 mt-1">
          Blood Group: <span className="font-bold text-blood-600">{user?.bloodGroup || 'Not set'}</span>
        </p>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 mb-8">
        <div className="lg:col-span-2 space-y-8">
          <div className="grid grid-cols-2 gap-4">
            <StatCard icon={<FiDroplet />} label="Total Donations" value={myDonations.length} />
            <StatCard icon={<FiHeart />} label="Approved" value={approved} color="green" />
            <StatCard icon={<FiClock />} label="Pending Review" value={pending} color="yellow" />
            <StatCard icon={<FiAlertCircle />} label="Open Requests" value={openReqs} color="blue" />
          </div>

          {/* Eligibility Banner */}
          <div className={`p-6 rounded-2xl border flex items-center justify-between gap-6 ${
            isEligible ? 'bg-green-50 border-green-100' : 'bg-blue-50 border-blue-100'
          }`}>
            <div className="flex items-center gap-4">
              <div className={`w-12 h-12 rounded-2xl flex items-center justify-center ${
                isEligible ? 'bg-green-600 text-white' : 'bg-blue-600 text-white'
              }`}>
                <FiClock size={24} />
              </div>
              <div>
                <h3 className={`font-bold ${isEligible ? 'text-green-900' : 'text-blue-900'}`}>
                  {isEligible ? 'You are eligible to donate!' : 'Next Donation Eligibility'}
                </h3>
                <p className={`text-sm ${isEligible ? 'text-green-700' : 'text-blue-700'}`}>
                  {isEligible 
                    ? 'Thank you for your life-saving contributions.' 
                    : `You can donate again in ${daysToNext} days.`}
                </p>
              </div>
            </div>
            {isEligible && (
              <Link to="/donations/new" className="bg-green-600 text-white px-6 py-2 rounded-xl font-bold hover:bg-green-700 transition-all shadow-lg shadow-green-100">
                Donate Now
              </Link>
            )}
          </div>
        </div>
        
        {/* Digital Donor Card */}
        <div className="flex flex-col gap-4">
          <h2 className="font-bold text-gray-900 flex items-center gap-2 px-1">
            <FiCreditCard className="text-red-600" /> Digital Donor Card
          </h2>
          <DonorCard 
            user={user} 
            totalDonations={myDonations.length} 
            livesSaved={livesSaved} 
            medicalHistory={latestMedicalHistory}
          />
        </div>
      </div>

      {/* Quick Actions */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-8">
        <Link to="/donations/new"
          className="flex items-center gap-4 bg-blood-600 text-white p-5 rounded-xl hover:bg-blood-700 transition-colors shadow-lg shadow-blood-200">
          <FiPlusCircle size={28} />
          <div>
            <p className="font-semibold text-lg">Submit Donation</p>
            <p className="text-blood-100 text-sm">Donate blood and save lives</p>
          </div>
        </Link>
        <Link to="/requests/new"
          className="flex items-center gap-4 bg-white border-2 border-blood-200 text-blood-700 p-5 rounded-xl hover:border-blood-400 hover:bg-blood-50 transition-colors">
          <FiAlertCircle size={28} />
          <div>
            <p className="font-semibold text-lg">Request Blood</p>
            <p className="text-gray-500 text-sm">Find compatible donors near you</p>
          </div>
        </Link>
      </div>

      {/* Recent Donations */}
      <div className="bg-white rounded-xl border border-gray-100 shadow-sm mb-6">
        <div className="flex items-center justify-between px-6 py-4 border-b border-gray-50">
          <h2 className="font-semibold text-gray-900">My Donations</h2>
          <Link to="/donations" className="text-sm text-blood-600 hover:underline">View all</Link>
        </div>
        {myDonations.length === 0 ? (
          <p className="text-center text-gray-400 py-10">No donations yet. Be a hero — donate blood!</p>
        ) : (
          <div className="divide-y divide-gray-50">
            {myDonations.slice(0, 5).map((d) => (
              <div key={d._id} className="flex items-center justify-between px-6 py-4">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-full bg-blood-100 flex items-center justify-center font-bold text-blood-700">
                    {d.bloodGroup}
                  </div>
                  <div>
                    <p className="text-sm font-medium text-gray-800">{d.bloodType} — {d.units} unit(s)</p>
                    <p className="text-xs text-gray-400">{new Date(d.createdAt).toLocaleDateString()}</p>
                  </div>
                </div>
                <span className={`text-xs font-semibold px-2.5 py-1 rounded-full ${statusColor[d.status] || 'bg-gray-100 text-gray-600'}`}>
                  {d.status}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Recent Requests */}
      <div className="bg-white rounded-xl border border-gray-100 shadow-sm">
        <div className="flex items-center justify-between px-6 py-4 border-b border-gray-50">
          <h2 className="font-semibold text-gray-900">My Blood Requests</h2>
          <Link to="/requests" className="text-sm text-blood-600 hover:underline">View all</Link>
        </div>
        {myRequests.length === 0 ? (
          <p className="text-center text-gray-400 py-10">No requests yet.</p>
        ) : (
          <div className="divide-y divide-gray-50">
            {myRequests.slice(0, 5).map((r) => (
              <div key={r._id} className="flex items-center justify-between px-6 py-4">
                <div>
                  <p className="text-sm font-medium text-gray-800">
                    {r.bloodGroup} — {r.unitsRequired} unit(s) — {r.hospitalName}
                  </p>
                  <p className="text-xs text-gray-400">{new Date(r.createdAt).toLocaleDateString()}</p>
                </div>
                <div className="flex gap-2">
                  <span className={`text-xs font-semibold px-2.5 py-1 rounded-full ${urgencyColor[r.urgency]}`}>{r.urgency}</span>
                  <span className={`text-xs font-semibold px-2.5 py-1 rounded-full ${statusColor[r.status] || 'bg-gray-100 text-gray-600'}`}>{r.status}</span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default Dashboard;
