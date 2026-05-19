import React, { useState, useEffect } from 'react';
import { useSelector } from 'react-redux';
import API from '../../utils/api';
import toast from 'react-hot-toast';
import { FiCalendar, FiClock, FiMapPin, FiCheckCircle, FiXCircle, FiPlus, FiInfo } from 'react-icons/fi';

const Appointments = () => {
  const { user } = useSelector((state) => state.auth);
  const [appointments, setAppointments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowSearch] = useState(false);
  const [hospitals, setHospitals] = useState([]);
  const [form, setForm] = useState({
    hospitalId: '',
    scheduledDate: '',
    timeslot: '10:00 AM - 11:00 AM',
    donationType: 'Whole Blood',
  });

  const loadAppointments = async () => {
    try {
      const { data } = await API.get('/appointments');
      setAppointments(data.data || []);
    } catch {
      toast.error('Failed to load appointments');
    } finally {
      setLoading(false);
    }
  };

  const loadHospitals = async () => {
    try {
      const { data } = await API.get('/admin/users?role=HOSPITAL_ADMIN&approvedOnly=true');
      setHospitals(data.data || []);
    } catch {
      console.error('Failed to load hospitals');
    }
  };

  useEffect(() => {
    loadAppointments();
    if (user.role === 'USER') loadHospitals();
  }, [user.role]);

  const handleSchedule = async (e) => {
    e.preventDefault();
    try {
      await API.post('/appointments', form);
      toast.success('Appointment scheduled successfully!');
      setShowSearch(false);
      loadAppointments();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to schedule');
    }
  };

  const updateStatus = async (id, status) => {
    try {
      await API.patch(`/appointments/${id}/status`, { status });
      toast.success(`Appointment ${status.toLowerCase()}`);
      loadAppointments();
    } catch {
      toast.error('Failed to update status');
    }
  };

  const statusColors = {
    PENDING: 'bg-yellow-100 text-yellow-700',
    SCHEDULED: 'bg-blue-100 text-blue-700',
    COMPLETED: 'bg-green-100 text-green-700',
    CANCELLED: 'bg-red-100 text-red-700',
    NO_SHOW: 'bg-gray-100 text-gray-700',
  };

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Appointments</h1>
          <p className="text-sm text-gray-500 mt-1">Manage your donation schedules</p>
        </div>
        {user.role === 'USER' && (
          <button 
            onClick={() => setShowSearch(true)}
            className="flex items-center gap-2 bg-red-600 text-white px-4 py-2.5 rounded-xl font-semibold hover:bg-red-700 transition-all shadow-md shadow-red-100"
          >
            <FiPlus /> Schedule New
          </button>
        )}
      </div>

      {loading ? (
        <div className="flex justify-center py-20">
          <div className="w-10 h-10 border-4 border-red-600 border-t-transparent rounded-full animate-spin" />
        </div>
      ) : appointments.length === 0 ? (
        <div className="text-center py-20 bg-white rounded-2xl border border-dashed border-gray-200">
          <FiCalendar className="mx-auto text-5xl text-gray-200 mb-4" />
          <p className="text-gray-400 font-medium">No appointments found</p>
        </div>
      ) : (
        <div className="grid gap-4">
          {appointments.map((app) => (
            <div key={app._id} className="bg-white p-5 rounded-2xl border border-gray-100 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div className="flex items-start gap-4">
                <div className="w-12 h-12 rounded-xl bg-red-50 flex items-center justify-center flex-shrink-0">
                  <FiCalendar className="text-red-600" size={24} />
                </div>
                <div>
                  <h3 className="font-bold text-gray-900">
                    {user.role === 'USER' ? app.hospital?.hospitalName || app.hospital?.name : app.donor?.name}
                  </h3>
                  <div className="flex flex-wrap gap-x-4 gap-y-1 mt-1 text-sm text-gray-500">
                    <span className="flex items-center gap-1"><FiCalendar size={14} /> {new Date(app.scheduledDate).toLocaleDateString()}</span>
                    <span className="flex items-center gap-1"><FiClock size={14} /> {app.timeslot}</span>
                    <span className="flex items-center gap-1"><FiInfo size={14} /> {app.donationType}</span>
                  </div>
                  {user.role !== 'USER' && <p className="text-xs text-gray-400 mt-1">{app.donor?.phone} • {app.donor?.email}</p>}
                </div>
              </div>
              
              <div className="flex items-center gap-3">
                <span className={`text-xs font-bold px-3 py-1 rounded-full ${statusColors[app.status]}`}>
                  {app.status}
                </span>
                {user.role !== 'USER' && (app.status === 'PENDING' || app.status === 'SCHEDULED') && (
                  <div className="flex gap-2">
                    {app.status === 'PENDING' ? (
                      <button onClick={() => updateStatus(app._id, 'SCHEDULED')} className="p-2 text-blue-600 hover:bg-blue-50 rounded-lg transition-colors" title="Accept/Schedule"><FiCheckCircle size={18} /></button>
                    ) : (
                      <button onClick={() => updateStatus(app._id, 'COMPLETED')} className="p-2 text-green-600 hover:bg-green-50 rounded-lg transition-colors" title="Mark Completed"><FiCheckCircle size={18} /></button>
                    )}
                    <button onClick={() => updateStatus(app._id, 'CANCELLED')} className="p-2 text-red-600 hover:bg-red-50 rounded-lg transition-colors" title="Cancel"><FiXCircle size={18} /></button>
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Schedule Modal */}
      {showModal && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-[60] flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl w-full max-w-md p-6 shadow-2xl animate-in zoom-in-95 duration-200">
            <div className="flex justify-between items-center mb-6">
              <h2 className="text-xl font-bold text-gray-900">Schedule Appointment</h2>
              <button onClick={() => setShowSearch(false)} className="text-gray-400 hover:text-gray-600"><FiXCircle size={24} /></button>
            </div>
            
            <form onSubmit={handleSchedule} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Select Hospital</label>
                <select 
                  required
                  className="w-full px-4 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-sm focus:ring-2 focus:ring-red-500"
                  value={form.hospitalId}
                  onChange={(e) => setForm({...form, hospitalId: e.target.value})}
                >
                  <option value="">Choose a hospital...</option>
                  {hospitals.map(h => <option key={h._id} value={h._id}>{h.hospitalName || h.name}</option>)}
                </select>
              </div>
              
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Date</label>
                  <input 
                    required
                    type="date"
                    min={new Date().toISOString().split('T')[0]}
                    className="w-full px-4 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-sm focus:ring-2 focus:ring-red-500"
                    value={form.scheduledDate}
                    onChange={(e) => setForm({...form, scheduledDate: e.target.value})}
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Timeslot</label>
                  <select 
                    className="w-full px-4 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-sm focus:ring-2 focus:ring-red-500"
                    value={form.timeslot}
                    onChange={(e) => setForm({...form, timeslot: e.target.value})}
                  >
                    <option>09:00 AM - 10:00 AM</option>
                    <option>10:00 AM - 11:00 AM</option>
                    <option>11:00 AM - 12:00 PM</option>
                    <option>02:00 PM - 03:00 PM</option>
                    <option>03:00 PM - 04:00 PM</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Donation Type</label>
                <select 
                  className="w-full px-4 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-sm focus:ring-2 focus:ring-red-500"
                  value={form.donationType}
                  onChange={(e) => setForm({...form, donationType: e.target.value})}
                >
                  <option>Whole Blood</option>
                  <option>Plasma</option>
                  <option>Platelets</option>
                  <option>RBC</option>
                </select>
              </div>

              <button type="submit" className="w-full bg-red-600 text-white py-3 rounded-xl font-bold hover:bg-red-700 transition-all shadow-lg shadow-red-100 mt-4">
                Confirm Appointment
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default Appointments;
