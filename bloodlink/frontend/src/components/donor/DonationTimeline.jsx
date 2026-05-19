import React from 'react';
import { FiCheck, FiClock, FiSearch, FiArchive, FiTruck, FiActivity, FiXCircle } from 'react-icons/fi';

const DonationTimeline = ({ status, history = [] }) => {
  const steps = [
    { id: 'PENDING', label: 'Registered', icon: <FiClock />, color: 'blue' },
    { id: 'APPROVED', label: 'Approved', icon: <FiCheck />, color: 'green' },
    { id: 'COLLECTED', label: 'Collected', icon: <FiActivity />, color: 'orange' },
    { id: 'TESTING', label: 'In Testing', icon: <FiSearch />, color: 'purple' },
    { id: 'STORED', label: 'Stored', icon: <FiArchive />, color: 'indigo' },
    { id: 'ISSUED', label: 'Issued', icon: <FiTruck />, color: 'emerald' },
  ];

  const currentIdx = steps.findIndex(s => s.id === status);
  const isRejected = status === 'REJECTED';

  return (
    <div className="py-6">
      <div className="relative">
        {/* Progress Line */}
        <div className="absolute top-5 left-0 w-full h-0.5 bg-gray-100 -z-10"></div>
        <div 
          className="absolute top-5 left-0 h-0.5 bg-red-600 transition-all duration-1000 -z-10"
          style={{ width: `${isRejected ? 0 : (currentIdx / (steps.length - 1)) * 100}%` }}
        ></div>

        <div className="flex justify-between items-start">
          {steps.map((step, i) => {
            const isCompleted = !isRejected && i <= currentIdx;
            const isCurrent = !isRejected && i === currentIdx;
            
            return (
              <div key={step.id} className="flex flex-col items-center group">
                <div className={`w-10 h-10 rounded-full flex items-center justify-center transition-all duration-500 border-2 ${
                  isCompleted 
                    ? 'bg-red-600 border-red-600 text-white shadow-lg shadow-red-100' 
                    : 'bg-white border-gray-100 text-gray-300'
                } ${isCurrent ? 'ring-4 ring-red-50' : ''}`}>
                  {step.icon}
                </div>
                <div className="mt-3 text-center">
                  <p className={`text-[10px] font-bold uppercase tracking-wider transition-colors ${
                    isCompleted ? 'text-gray-900' : 'text-gray-300'
                  }`}>
                    {step.label}
                  </p>
                  {isCompleted && history.find(h => h.status === step.id) && (
                    <p className="text-[8px] text-gray-400 mt-0.5">
                      {new Date(history.find(h => h.status === step.id).timestamp).toLocaleDateString([], { month: 'short', day: 'numeric' })}
                    </p>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {isRejected && (
        <div className="mt-8 p-4 bg-red-50 rounded-xl border border-red-100 flex items-center gap-3">
          <div className="w-8 h-8 rounded-full bg-red-600 text-white flex items-center justify-center flex-shrink-0">
            <FiXCircle size={18} />
          </div>
          <div>
            <p className="text-xs font-bold text-red-900">Donation Rejected</p>
            <p className="text-[10px] text-red-700">Please contact the hospital for more details regarding your eligibility.</p>
          </div>
        </div>
      )}
    </div>
  );
};

export default DonationTimeline;
