import React, { useState, useRef, useEffect } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { logoutUser } from '../../store/slices/authSlice';
import { FiDroplet, FiMenu, FiX, FiBell, FiLogOut, FiUser, FiMail, FiMoon, FiSun } from 'react-icons/fi';
import toast from 'react-hot-toast';
import NotificationCenter from './NotificationCenter';

const Navbar = ({ notifications = [], onClearNotifications }) => {
  const [showNotifs, setShowNotifs] = useState(false);
  const { user } = useSelector((state) => state.auth);
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const location = useLocation();
  const [menuOpen, setMenuOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [isDark, setIsDark] = useState(localStorage.getItem('theme') === 'dark');
  const notifRef = useRef(null);

  useEffect(() => {
    if (isDark) {
      document.documentElement.classList.add('dark');
      localStorage.setItem('theme', 'dark');
    } else {
      document.documentElement.classList.remove('dark');
      localStorage.setItem('theme', 'light');
    }
  }, [isDark]);

  // Close notification dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (e) => {
      if (notifRef.current && !notifRef.current.contains(e.target)) {
        setNotifOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleLogout = async () => {
    await dispatch(logoutUser());
    toast.success('Logged out');
    navigate('/login');
  };

  const getDashboardLink = () => {
    if (!user) return '/';
    if (user.role === 'SUPER_ADMIN') return '/admin';
    if (user.role === 'HOSPITAL_ADMIN') return '/hospital';
    if (user.role === 'MANAGER') return '/hospital';
    return '/dashboard';
  };

  // Roles that are admins — hide Donate and Request links
  const isAdmin = user && ['SUPER_ADMIN', 'HOSPITAL_ADMIN', 'MANAGER'].includes(user.role);

  const navLinks = user ? [
    { label: 'Dashboard', to: getDashboardLink() },
    // Only show Donations and Requests for regular users
    ...(!isAdmin ? [
      { label: 'My Donations', to: '/donations' },
      { label: 'My Requests', to: '/requests' },
    ] : []),
    ...((['HOSPITAL_ADMIN', 'MANAGER', 'SUPER_ADMIN'].includes(user.role))
      ? [{ label: 'Hospital Panel', to: '/hospital' }]
      : []),
    ...(user.role === 'SUPER_ADMIN'
      ? [{ label: 'Admin Panel', to: '/admin' }]
      : []),
    { label: 'Messages', to: '/messages' },
    { label: 'Appointments', to: '/appointments' },
    { label: 'Logistics', to: '/logistics' },
  ] : [];

  return (
    <nav className="bg-white dark:bg-gray-900 border-b border-gray-100 dark:border-gray-800 sticky top-0 z-50 shadow-sm transition-colors">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between items-center h-16">

          {/* Logo */}
          <Link to="/" className="flex items-center gap-2 font-bold text-xl text-red-700">
            <FiDroplet className="text-red-600 text-2xl" />
            BloodLink
          </Link>

          {/* Desktop nav */}
          <div className="hidden md:flex items-center gap-6">
            {navLinks.map((link) => (
              <Link
                key={link.to}
                to={link.to}
                className={`text-sm font-medium transition-colors ${
                  location.pathname === link.to
                    ? 'text-red-600 border-b-2 border-red-600 pb-0.5'
                    : 'text-gray-600 dark:text-gray-400 hover:text-red-600 dark:hover:text-red-500'
                }`}
              >
                {link.label}
              </Link>
            ))}
          </div>

          {/* Right side */}
          <div className="flex items-center gap-3">
            {/* Theme Toggle */}
            <button
              onClick={() => setIsDark(!isDark)}
              className="p-2 text-gray-500 dark:text-gray-400 hover:text-red-600 transition-colors"
              title="Toggle Theme"
            >
              {isDark ? <FiSun size={20} /> : <FiMoon size={20} />}
            </button>

            {user ? (
              <>
                {/* Notifications */}
                <div className="relative" ref={notifRef}>
                  <button
                    onClick={() => setNotifOpen(!notifOpen)}
                    className="relative p-2 text-gray-500 dark:text-gray-400 hover:text-red-600 transition-colors"
                  >
                    <FiBell size={20} />
                    {notifications.length > 0 && (
                      <span className="absolute top-0 right-0 bg-red-600 text-white text-[10px] font-bold rounded-full w-4 h-4 flex items-center justify-center">
                        {notifications.length}
                      </span>
                    )}
                  </button>

                  {notifOpen && (
                    <NotificationCenter
                      notifications={notifications}
                      onClear={onClearNotifications}
                      onClose={() => setNotifOpen(false)}
                    />
                  )}
                </div>

                {/* User info */}
                <div className="flex items-center gap-2">
                  <div className="hidden sm:block text-right">
                    <p className="text-sm font-semibold text-gray-800 dark:text-gray-200">{user.name}</p>
                    <p className="text-xs text-red-600 capitalize">
                      {user.role.replace(/_/g, ' ').toLowerCase()}
                    </p>
                  </div>
                  <div className="w-9 h-9 rounded-full bg-red-100 dark:bg-red-900/30 flex items-center justify-center">
                    <FiUser className="text-red-600" />
                  </div>
                </div>

                {/* Logout */}
                <button
                  onClick={handleLogout}
                  title="Logout"
                  className="flex items-center gap-1 text-sm text-gray-500 dark:text-gray-400 hover:text-red-600 transition-colors"
                >
                  <FiLogOut size={18} />
                </button>

                {/* Mobile hamburger */}
                <button className="md:hidden p-2 text-gray-500 dark:text-gray-400" onClick={() => setMenuOpen(!menuOpen)}>
                  {menuOpen ? <FiX size={22} /> : <FiMenu size={22} />}
                </button>
              </>
            ) : (
              <div className="flex items-center gap-3">
                <Link to="/login" className="text-sm font-medium text-gray-600 dark:text-gray-400 hover:text-red-600">
                  Login
                </Link>
                <Link to="/register"
                  className="bg-red-600 text-white text-sm font-medium px-4 py-2 rounded-lg hover:bg-red-700 transition-colors">
                  Register
                </Link>
              </div>
            )}
          </div>
        </div>

        {/* Mobile dropdown */}
        {menuOpen && user && (
          <div className="md:hidden border-t border-gray-100 dark:border-gray-800 py-3 flex flex-col gap-1">
            {navLinks.map((link) => (
              <Link
                key={link.to}
                to={link.to}
                onClick={() => setMenuOpen(false)}
                className={`text-sm py-2.5 px-3 rounded-lg transition-colors ${
                  location.pathname === link.to
                    ? 'text-red-600 bg-red-50 dark:bg-red-900/10 font-semibold'
                    : 'text-gray-700 dark:text-gray-300 hover:text-red-600 hover:bg-gray-50 dark:hover:bg-gray-800'
                }`}
              >
                {link.label}
              </Link>
            ))}
            <button
              onClick={handleLogout}
              className="text-left text-sm py-2.5 px-3 rounded-lg text-gray-500 hover:text-red-600 hover:bg-gray-50 dark:hover:bg-gray-800 flex items-center gap-2 mt-1"
            >
              <FiLogOut size={15} /> Logout
            </button>
          </div>
        )}
      </div>
    </nav>
  );
};

export default Navbar;