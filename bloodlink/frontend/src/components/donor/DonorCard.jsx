import React from 'react';
import { QRCodeSVG } from 'qrcode.react';
import { FiDroplet, FiUser, FiMapPin, FiShield, FiHeart } from 'react-icons/fi';

const DonorCard = ({ user, totalDonations = 0, livesSaved = 0, medicalHistory = 'None' }) => {
  const cardData = `BLOODLINK DONOR IDENTITY
-------------------------
NAME: ${user.name}
BLOOD GROUP: ${user.bloodGroup}
DONOR ID: ${user._id}
ADDRESS: ${user.address || 'Not Provided'}
MEDICAL HISTORY: ${medicalHistory}
LAST DONATION: ${user.lastDonationDate ? new Date(user.lastDonationDate).toLocaleDateString() : 'Never'}`;

  return (
    <div className="relative w-full max-w-sm mx-auto overflow-hidden rounded-3xl shadow-2xl transition-all hover:scale-[1.02] duration-300">
      {/* Card Background Decor */}
      <div className="absolute top-0 left-0 w-full h-full bg-gradient-to-br from-red-600 via-red-500 to-red-700"></div>
      <div className="absolute -top-10 -right-10 w-40 h-40 bg-white/10 rounded-full blur-3xl"></div>
      <div className="absolute -bottom-10 -left-10 w-40 h-40 bg-black/10 rounded-full blur-3xl"></div>

      <div className="relative p-6 text-white flex flex-col h-full min-h-[420px]">
        {/* Header */}
        <div className="flex justify-between items-start mb-8">
          <div className="flex items-center gap-2">
            <div className="p-2 bg-white/20 rounded-xl backdrop-blur-md">
              <FiDroplet className="text-white" size={24} />
            </div>
            <span className="font-black text-xl tracking-tighter uppercase">BloodLink</span>
          </div>
          <div className="px-3 py-1 bg-white/20 rounded-full backdrop-blur-md text-[10px] font-bold uppercase tracking-widest">
            Verified Donor
          </div>
        </div>

        {/* Profile Section */}
        <div className="flex gap-4 mb-8">
          <div className="w-20 h-20 rounded-2xl bg-white/20 backdrop-blur-md border border-white/30 flex items-center justify-center overflow-hidden flex-shrink-0">
            {user.profilePicture ? (
              <img src={user.profilePicture} alt="" className="w-full h-full object-cover" />
            ) : (
              <FiUser size={40} className="text-white/60" />
            )}
          </div>
          <div className="flex-1 min-w-0">
            <h2 className="text-2xl font-bold truncate leading-tight">{user.name}</h2>
            <p className="text-red-100 text-sm opacity-80 flex items-center gap-1 mt-1">
              <FiMapPin size={12} /> {user.address || 'Location not set'}
            </p>
            <div className="mt-3 inline-flex items-center gap-2 bg-white text-red-600 px-3 py-1 rounded-xl font-black text-lg shadow-lg">
              {user.bloodGroup || '??'}
            </div>
          </div>
        </div>

        {/* QR Code Section */}
        <div className="mt-auto bg-white p-4 rounded-2xl shadow-xl flex items-center justify-between gap-4">
          <div className="flex-1 text-gray-800">
            <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest mb-1">Donor ID</p>
            <p className="text-xs font-mono font-bold truncate">{user._id.substring(0, 12).toUpperCase()}</p>
            <div className="flex items-center gap-3 mt-3">
              <div className="text-center">
                <p className="text-[8px] text-gray-400 font-bold uppercase">Donations</p>
                <p className="text-sm font-black text-red-600">{String(totalDonations).padStart(2, '0')}</p>
              </div>
              <div className="w-px h-6 bg-gray-100"></div>
              <div className="text-center">
                <p className="text-[8px] text-gray-400 font-bold uppercase">Lives Saved</p>
                <p className="text-sm font-black text-green-600">{String(livesSaved).padStart(2, '0')}</p>
              </div>
            </div>
          </div>
          <div className="p-2 bg-white rounded-xl shadow-inner flex items-center justify-center">
            <QRCodeSVG value={cardData} size={100} level="M" />
          </div>
        </div>

        {/* Footer */}
        <div className="mt-4 flex items-center justify-center gap-2 text-[8px] font-bold uppercase tracking-[0.2em] text-white/40">
          <FiShield size={10} /> Secure Identity • <FiHeart size={10} /> Lifesaver
        </div>
      </div>
    </div>
  );
};

export default DonorCard;
