import React, { useState } from 'react';
import API from '../../utils/api';
import toast from 'react-hot-toast';
import { FiCalendar, FiClock, FiX, FiCheckCircle } from 'react-icons/fi';

const BookingModal = ({ donation, onClose, onBooked }) => {
  const [loading, setLoading] = useState(false);
  const [form, setForm] = useState({
    scheduledDate: '',
    timeslot: '',
    notes: ''
  });

  const TIMESLOTS = [
    '09:00 AM - 10:00 AM',
    '10:00 AM - 11:00 AM',
    '11:00 AM - 12:00 PM',
    '12:00 PM - 01:00 PM',
    '02:00 PM - 03:00 PM',
    '03:00 PM - 04:00 PM',
    '04:00 PM - 05:00 PM'
  ];

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.scheduledDate || !form.timeslot) {
      return toast.error('Please select date and time');
    }

    setLoading(true);
    try {
      await API.post('/appointments', {
        hospitalId: donation.hospital._id || donation.hospital,
        scheduledDate: form.scheduledDate,
        timeslot: form.timeslot,
        donationType: donation.bloodType,
        notes: form.notes
      });
      toast.success('Appointment booked successfully!');
      onBooked();
      onClose();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to book appointment');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
      <div className="bg-white rounded-3xl w-full max-w-md overflow-hidden shadow-2xl animate-in fade-in zoom-in duration-300">
        <div className="bg-red-600 p-6 text-white relative">
          <button onClick={onClose} className="absolute top-4 right-4 text-white/80 hover:text-white">
            <FiX size={24} />
          </button>
          <h2 className="text-2xl font-black">Book Appointment</h2>
          <p className="text-red-100 text-sm opacity-80 mt-1">Select a convenient time for your donation</p>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-5">
          <div>
            <label className="block text-sm font-bold text-gray-700 mb-2 flex items-center gap-2">
              <FiCalendar className="text-red-500" /> Preferred Date
            </label>
            <input 
              required
              type="date"
              min={new Date().toISOString().split('T')[0]}
              className="w-full px-4 py-3 rounded-xl border border-gray-200 focus:ring-2 focus:ring-red-500 outline-none transition-all"
              value={form.scheduledDate}
              onChange={(e) => setForm({ ...form, scheduledDate: e.target.value })}
            />
          </div>

          <div>
            <label className="block text-sm font-bold text-gray-700 mb-2 flex items-center gap-2">
              <FiClock className="text-red-500" /> Available Timeslots
            </label>
            <div className="grid grid-cols-1 gap-2 max-h-[200px] overflow-y-auto pr-2 custom-scrollbar">
              {TIMESLOTS.map((slot) => (
                <button
                  key={slot}
                  type="button"
                  onClick={() => setForm({ ...form, timeslot: slot })}
                  className={`px-4 py-3 rounded-xl text-sm font-medium border transition-all text-left ${
                    form.timeslot === slot 
                      ? 'bg-red-50 border-red-500 text-red-700 shadow-sm' 
                      : 'border-gray-100 text-gray-600 hover:border-gray-200 hover:bg-gray-50'
                  }`}
                >
                  {slot}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-sm font-bold text-gray-700 mb-2">Additional Notes</label>
            <textarea
              className="w-full px-4 py-3 rounded-xl border border-gray-200 focus:ring-2 focus:ring-red-500 outline-none transition-all resize-none"
              rows={3}
              placeholder="Any medical conditions or special requests?"
              value={form.notes}
              onChange={(e) => setForm({ ...form, notes: e.target.value })}
            />
          </div>

          <button
            disabled={loading}
            type="submit"
            className="w-full bg-red-600 text-white py-4 rounded-2xl font-black uppercase tracking-widest shadow-lg shadow-red-100 hover:bg-red-700 transition-all disabled:opacity-50 flex items-center justify-center gap-2"
          >
            {loading ? 'Processing...' : (
              <>
                <FiCheckCircle /> Confirm Booking
              </>
            )}
          </button>
        </form>
      </div>
    </div>
  );
};

export default BookingModal;
