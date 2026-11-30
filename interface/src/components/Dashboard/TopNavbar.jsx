import React, { useState, useRef, useEffect } from 'react';
import { Bell, User, LogOut, ChevronDown } from 'lucide-react';
import axios from 'axios';
import Logo from '/clublink.svg';
import { useAuth } from '../../context/AuthContext';
import { useNavigate, Link } from 'react-router-dom';
import UserAvatar from '../UserAvatar';

const TopNavbar = () => {
  const { auth, setAuth } = useAuth();
  const navigate = useNavigate();

  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const dropdownRef = useRef(null);

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setIsMenuOpen(false);
      }
    };

    const handleKeyDown = (event) => {
      if (event.key === 'Escape') {
        setIsMenuOpen(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, []);

  const handleGoToProfile = () => {
    setIsMenuOpen(false);
    navigate('/userprofile');
  };

  const handleLogout = async () => {
    setIsMenuOpen(false);
    try {
      await axios.post(
        'http://localhost:4000/api/auth/logout',
        {},
        { withCredentials: true }
      );
    } catch (error) {
      console.error('Logout failed', error);
    } finally {
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      setAuth(null);
      navigate('/login');
    }
  };

  const fullName = auth?.user?.firstName
    ? `${auth.user.firstName} ${auth.user.lastName || ''}`.trim()
    : 'User';

  return (
    <header className="h-[64px] md:h-[72px] bg-blue-900 text-white flex items-center justify-between px-4 md:px-6 shrink-0 relative z-30 shadow-md">
      {/* Logo & Brand Name */}
      <Link to="/">
        <div className="flex items-center gap-2 md:gap-3 absolute left-1/2 -translate-x-1/2 md:static md:translate-x-0">
          <img src={Logo} alt="Logo" className="w-7 md:w-9 shrink-0" />
          <div>
            <h1 className="text-yellow-500 text-[20px] md:text-[25px] leading-tight font-bold whitespace-nowrap">
              Club Link
            </h1>
            <p className="text-[9px] md:text-[10px] text-blue-100 hidden sm:block leading-none mt-0.5">
              University Club Management System
            </p>
          </div>
        </div>
      </Link>

      <div className="flex items-center gap-3 md:gap-6 ml-auto">
        <button
          type="button"
          className="relative p-2 bg-blue-800 rounded-full hover:bg-blue-700 transition-colors cursor-pointer"
          aria-label="Notifications"
        >
          <Bell size={18} className="md:w-5 md:h-5" />
          <span className="absolute top-1 right-1.5 w-2 h-2 bg-error rounded-full" />
        </button>

        {/* User Profile Dropdown */}
        <div className="relative pl-2 border-l border-blue-800/80" ref={dropdownRef}>
          <button
            type="button"
            onClick={() => setIsMenuOpen((prev) => !prev)}
            aria-haspopup="menu"
            aria-expanded={isMenuOpen}
            className="flex items-center gap-3 rounded-xl px-1.5 py-1 hover:bg-blue-800/60 transition-colors cursor-pointer focus:outline-none"
          >
            <div className="hidden md:block text-right">
              <p className="font-bold text-large-body leading-tight">
                {auth?.user?.firstName || 'User'}
              </p>
              {auth?.role && (
                <p className="text-regular-body text-blue-200">{auth.role}</p>
              )}
            </div>

            <UserAvatar
              src={auth?.user?.profilePhoto}
              name={fullName}
              sizeClass="w-10 h-10"
              fallbackClassName="bg-blue-100 text-blue-500 shadow-inner"
              fallbackIcon={<User size={22} />}
            />

            <ChevronDown
              size={16}
              className={`hidden sm:block text-blue-200 transition-transform duration-150 ${
                isMenuOpen ? 'rotate-180' : ''
              }`}
            />
          </button>

          {isMenuOpen && (
            <div
              role="menu"
              className="absolute right-0 mt-2 w-56 bg-white rounded-xl shadow-xl border border-blue-100 py-1.5 text-[#0b1b32] z-50"
            >
              <div className="px-4 py-2.5 border-b border-gray-100">
                <p className="text-sm font-bold text-[#0b1b32] truncate">{fullName}</p>
                {auth?.user?.email && (
                  <p className="text-xs text-gray-400 truncate">{auth.user.email}</p>
                )}
              </div>

              <button
                type="button"
                role="menuitem"
                onClick={handleGoToProfile}
                className="w-full flex items-center gap-2.5 px-4 py-2.5 text-sm font-medium text-[#0b1b32] hover:bg-blue-50 transition-colors cursor-pointer text-left"
              >
                <User size={16} className="text-blue-600" />
                User Profile
              </button>

              <button
                type="button"
                role="menuitem"
                onClick={handleLogout}
                className="w-full flex items-center gap-2.5 px-4 py-2.5 text-sm font-semibold text-red-600 hover:bg-red-50 transition-colors cursor-pointer text-left border-t border-gray-100"
              >
                <LogOut size={16} />
                Logout
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
};

export default TopNavbar;
