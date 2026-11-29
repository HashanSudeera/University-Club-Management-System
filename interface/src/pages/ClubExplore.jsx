import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import axios from 'axios';
import {
  Image as ImageIcon,
  Search,
  ChevronDown,
  SlidersHorizontal,
  ChevronLeft,
  ChevronRight,
  Users,
} from 'lucide-react';

import TopNavbar from '../components/Dashboard/TopNavbar.jsx';
import SideNavbar from '../components/Dashboard/SideNavbar.jsx';
import ClubTierBadge from '../components/ClubTierBadge.jsx';

const API_BASE_URL = 'http://localhost:4000';
const PAGE_SIZE = 6;

const getImageUrl = (path) => {
  if (!path) return '';
  if (
    path.startsWith('http://') ||
    path.startsWith('https://') ||
    path.startsWith('/') ||
    path.startsWith('data:')
  ) {
    return path;
  }
  return `${API_BASE_URL}/${path}`;
};

const getImagePosition = (path) => {
  const match = String(path || '').match(/#pos=(\d+(?:\.\d+)?),(\d+(?:\.\d+)?)$/);
  return match ? `${match[1]}% ${match[2]}%` : '50% 50%';
};

const ClubExplore = () => {
  const [clubs, setClubs] = useState([]);
  const [categories, setCategories] = useState([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('All Categories');
  const [sortOrder, setSortOrder] = useState('newest'); // 'newest' | 'az'
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalClubs, setTotalClubs] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const controller = new AbortController();

    const fetchClubs = async () => {
      try {
        setLoading(true);
        setError('');

        const res = await axios.get(`${API_BASE_URL}/api/clubs`, {
          params: {
            search: searchQuery.trim() || undefined,
            category: selectedCategory !== 'All Categories' ? selectedCategory : undefined,
            sort: sortOrder,
            page: currentPage,
            limit: PAGE_SIZE,
          },
          signal: controller.signal,
        });

        setClubs(res.data?.data || []);
        if (Array.isArray(res.data?.categories)) {
          setCategories(res.data.categories);
        }
        setTotalPages(res.data?.pagination?.totalPages || 1);
        setTotalClubs(res.data?.pagination?.total ?? (res.data?.data?.length || 0));
      } catch (err) {
        if (axios.isCancel(err)) return;
        setError(err.response?.data?.message || 'Failed to load clubs.');
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    };

    fetchClubs();
    return () => controller.abort();
  }, [searchQuery, selectedCategory, sortOrder, currentPage]);

  const handleSearchChange = (e) => {
    setSearchQuery(e.target.value);
    setCurrentPage(1);
  };

  const handleCategoryChange = (e) => {
    setSelectedCategory(e.target.value);
    setCurrentPage(1);
  };

  const handleToggleSort = () => {
    setSortOrder((prev) => (prev === 'newest' ? 'az' : 'newest'));
    setCurrentPage(1);
  };

  const pages = Array.from({ length: totalPages }, (_, i) => i + 1);

  return (
    <div className="min-h-screen bg-blue-50 font-sans flex flex-col">
      <TopNavbar />

      <div className="flex flex-1 flex-col md:flex-row overflow-hidden">
        <SideNavbar />

        {/* Main Content Area */}
        <main className="flex-1 p-4 md:p-6 lg:p-8 overflow-y-auto">
          <div className="max-w-6xl mx-auto">
            {/* Main Outer Container Box */}
            <div className="bg-blue-50/60 border border-blue-200/80 rounded-2xl p-4 md:p-6 lg:p-8 shadow-sm space-y-6">
              {/* Page Title & Header Border */}
              <div className="flex items-center justify-between border-b-2 border-blue-900 pb-3">
                <h1 className="text-2xl md:text-3xl font-bold text-blue-950">Club Explore</h1>
                {!loading && !error && (
                  <span className="text-xs md:text-sm font-semibold text-blue-900/70">
                    {totalClubs} {totalClubs === 1 ? 'Club' : 'Clubs'} Found
                  </span>
                )}
              </div>

              {/* 1. SEARCH & FILTER BAR */}
              <div className="bg-white/80 border border-blue-100 rounded-xl p-3 md:p-4 shadow-sm flex flex-col md:flex-row gap-3 items-center justify-between">
                {/* Search Input Box */}
                <div className="relative flex-1 w-full">
                  <Search size={20} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400" />
                  <input
                    type="text"
                    placeholder="Find by name or keywords..."
                    value={searchQuery}
                    onChange={handleSearchChange}
                    className="w-full bg-[#f1f5f9] hover:bg-[#e2e8f0]/60 focus:bg-white text-sm md:text-base text-gray-800 placeholder-gray-400 pl-11 pr-4 py-3 rounded-lg border border-transparent focus:border-blue-500 focus:outline-none transition-all"
                  />
                </div>

                {/* Category Dropdown & Sort Icon Button */}
                <div className="flex items-center gap-3 w-full md:w-auto">
                  <div className="relative flex-1 md:w-48">
                    <select
                      value={selectedCategory}
                      onChange={handleCategoryChange}
                      className="w-full appearance-none bg-[#f1f5f9] hover:bg-[#e2e8f0]/60 text-sm md:text-base text-gray-600 font-medium px-4 py-3 pr-10 rounded-lg border border-transparent focus:border-blue-500 focus:outline-none cursor-pointer transition-all"
                    >
                      <option value="All Categories">All Categories</option>
                      {categories.map((cat) => (
                        <option key={cat} value={cat}>
                          {cat}
                        </option>
                      ))}
                    </select>
                    <ChevronDown size={18} className="absolute right-3.5 top-1/2 -translate-y-1/2 text-gray-500 pointer-events-none" />
                  </div>

                  <button
                    type="button"
                    onClick={handleToggleSort}
                    className="bg-[#f1f5f9] hover:bg-[#e2e8f0] text-gray-700 px-3 py-3 rounded-lg transition-colors flex items-center gap-1.5 shrink-0 border border-transparent hover:border-gray-300 cursor-pointer text-xs font-semibold"
                    title={`Sort: ${sortOrder === 'newest' ? 'Newest' : 'A–Z'}`}
                  >
                    <SlidersHorizontal size={18} />
                    <span className="hidden sm:inline">
                      {sortOrder === 'newest' ? 'Newest' : 'A–Z'}
                    </span>
                  </button>
                </div>
              </div>

              {/* 2. CLUBS GRID */}
              {loading ? (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 pt-2">
                  {Array.from({ length: 6 }).map((_, idx) => (
                    <div
                      key={idx}
                      className="rounded-xl overflow-hidden bg-white border border-blue-100 animate-pulse"
                    >
                      <div className="h-44 bg-slate-200" />
                      <div className="bg-[#031428]/90 p-4 h-20 space-y-2">
                        <div className="h-4 bg-slate-600 rounded w-1/2" />
                        <div className="h-3 bg-slate-700 rounded w-3/4" />
                      </div>
                    </div>
                  ))}
                </div>
              ) : error ? (
                <div className="bg-white rounded-xl p-10 text-center border border-red-200 text-red-600 text-sm font-semibold">
                  {error}
                </div>
              ) : clubs.length === 0 ? (
                <div className="bg-white rounded-xl p-12 text-center border border-dashed border-blue-200 space-y-2">
                  <p className="text-base font-bold text-blue-950">No clubs found</p>
                  <p className="text-xs md:text-sm text-gray-500">
                    Try adjusting your search keywords or category filter.
                  </p>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 pt-2">
                  {clubs.map((club) => {
                    const cardImage = club.banner_path || club.logo_path;
                    return (
                      <Link key={club._id} to={`/club/${club._id}`}>
                        <div className="rounded-xl overflow-hidden shadow-sm hover:shadow-md transition-shadow flex flex-col bg-white border border-blue-100 group cursor-pointer h-full">
                          {/* Club Cover Image */}
                          <div className="h-44 bg-[#899bb1] group-hover:bg-[#7a8da5] transition-colors flex items-center justify-center overflow-hidden relative">
                            {cardImage ? (
                              <img
                                src={getImageUrl(cardImage)}
                                alt={club.club_name}
                                style={{ objectPosition: getImagePosition(cardImage) }}
                                className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                              />
                            ) : (
                              <ImageIcon size={60} className="text-[#031428]" strokeWidth={1.5} />
                            )}
                            <ClubTierBadge
                              variant="ribbon"
                              clubTier={club.clubTier}
                              score={club.gamificationScore}
                            />
                            <span className="absolute bottom-2.5 right-2.5 bg-[#031428]/80 backdrop-blur-xs text-white text-[11px] font-semibold px-2.5 py-1 rounded-full flex items-center gap-1">
                              <Users size={12} />
                              {club.membership?.length || 0}
                            </span>
                          </div>

                          {/* Club Details Footer */}
                          <div className="bg-[#031428] p-4 flex justify-between items-center min-h-[5rem] flex-1">
                            <div className="pr-2 min-w-0">
                              <h3 className="text-white text-base md:text-lg font-bold leading-tight group-hover:text-[#f0c05a] transition-colors truncate">
                                {club.club_name}
                              </h3>
                              <p className="text-gray-300 text-xs md:text-sm line-clamp-1 mt-0.5">
                                {club.description || 'No description available.'}
                              </p>
                            </div>
                            <span className="bg-[#f0c05a] text-[#031428] px-3.5 py-1 rounded text-xs font-bold shrink-0 shadow-sm">
                              {club.category}
                            </span>
                          </div>
                        </div>
                      </Link>
                    );
                  })}
                </div>
              )}

              {/* 3. PAGINATION FOOTER */}
              {!loading && !error && totalPages > 1 && (
                <div className="flex justify-center pt-6 pb-2">
                  <div className="bg-[#e2e8f0]/80 border border-gray-300/60 rounded-2xl px-2 md:px-4 py-2 flex items-center gap-1 md:gap-2 shadow-inner max-w-full overflow-x-auto">
                    <button
                      type="button"
                      onClick={() => setCurrentPage((prev) => Math.max(prev - 1, 1))}
                      disabled={currentPage === 1}
                      className="p-1.5 md:p-2 rounded-lg hover:bg-white text-gray-600 disabled:opacity-40 disabled:hover:bg-transparent transition-colors cursor-pointer"
                      title="Previous Page"
                    >
                      <ChevronLeft size={18} />
                    </button>

                    <div className="flex items-center gap-1">
                      {pages.map((pageNumber) => (
                        <button
                          type="button"
                          key={pageNumber}
                          onClick={() => setCurrentPage(pageNumber)}
                          className={`w-8 h-8 md:w-9 md:h-9 rounded-full text-xs md:text-sm font-bold flex items-center justify-center transition-all cursor-pointer ${
                            currentPage === pageNumber
                              ? 'bg-[#031428] text-white shadow-md'
                              : 'text-gray-700 hover:bg-white hover:shadow-sm'
                          }`}
                        >
                          {pageNumber}
                        </button>
                      ))}
                    </div>

                    <button
                      type="button"
                      onClick={() => setCurrentPage((prev) => Math.min(prev + 1, totalPages))}
                      disabled={currentPage === totalPages}
                      className="p-1.5 md:p-2 rounded-lg hover:bg-white text-gray-600 disabled:opacity-40 disabled:hover:bg-transparent transition-colors cursor-pointer"
                      title="Next Page"
                    >
                      <ChevronRight size={18} />
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </main>
      </div>
    </div>
  );
};

export default ClubExplore;
