import React from 'react';
import { FiBell, FiAlertCircle, FiCheckCircle, FiInfo, FiClock, FiX } from 'react-icons/fi';

const NotificationCenter = ({ notifications, onClear, onClose }) => {
  const getIcon = (title) => {
    if (title.toLowerCase().includes('critical') || title.toLowerCase().includes('shortage')) 
      return <FiAlertCircle className="text-red-600" />;
    if (title.toLowerCase().includes('approved') || title.toLowerCase().includes('update'))
      return <FiCheckCircle className="text-green-600" />;
    return <FiInfo className="text-blue-600" />;
  };

  return (
    <div className="absolute right-0 mt-2 w-80 sm:w-96 bg-white rounded-2xl shadow-2xl border border-gray-100 z-50 overflow-hidden animate-in fade-in slide-in-from-top-2 duration-200">
      <div className="p-4 border-b border-gray-50 flex items-center justify-between bg-gray-50/50">
        <h3 className="font-bold text-gray-900 flex items-center gap-2">
          <FiBell className="text-red-600" /> Notifications
        </h3>
        <div className="flex items-center gap-3">
          {notifications.length > 0 && (
            <button onClick={onClear} className="text-xs text-red-600 hover:underline font-medium">
              Clear All
            </button>
          )}
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600">
            <FiX size={18} />
          </button>
        </div>
      </div>

      <div className="max-h-[400px] overflow-y-auto">
        {notifications.length === 0 ? (
          <div className="p-10 text-center">
            <div className="w-12 h-12 bg-gray-50 rounded-full flex items-center justify-center mx-auto mb-3">
              <FiBell className="text-gray-300" size={24} />
            </div>
            <p className="text-sm text-gray-400">No new notifications</p>
          </div>
        ) : (
          <div className="divide-y divide-gray-50">
            {notifications.map((n, i) => (
              <div key={i} className={`p-4 hover:bg-gray-50 transition-colors ${n.title.toLowerCase().includes('critical') ? 'bg-red-50/30' : ''}`}>
                <div className="flex gap-3">
                  <div className="mt-0.5">{getIcon(n.title)}</div>
                  <div className="flex-1">
                    <p className="text-sm font-bold text-gray-900 leading-tight">{n.title}</p>
                    <p className="text-xs text-gray-600 mt-1 line-clamp-2">{n.message}</p>
                    <div className="flex items-center gap-1 text-[10px] text-gray-400 mt-2">
                      <FiClock size={10} />
                      {new Date(n.ts).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
      
      {notifications.length > 0 && (
        <div className="p-3 bg-gray-50 text-center border-t border-gray-100">
          <button className="text-xs text-gray-500 hover:text-gray-700 font-medium">
            View All Activity
          </button>
        </div>
      )}
    </div>
  );
};

export default NotificationCenter;
