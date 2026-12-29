import React, { useState, useEffect, useMemo } from 'react';
import { Link } from 'react-router-dom';
import {
  Image as ImageIcon,
  Search,
  ChevronDown,
  SlidersHorizontal,
  ChevronLeft,
  ChevronRight,
  Users,
} from "lucide-react";

import TopNavbar from "../components/Dashboard/TopNavbar.jsx";
import SideNavbar from "../components/Dashboard/SideNavbar.jsx";
import ClubTierBadge from "../components/ClubTierBadge.jsx";

const API_BASE_URL = "http://localhost:4000";

const getImageUrl = (path) => {
  if (!path) return "";
  if (
    path.startsWith("http://") ||
    path.startsWith("https://") ||
    path.startsWith("data:") ||
    path.startsWith("blob:")
  ) {
    return path;
  }
  return `${API_BASE_URL}${path.startsWith("/") ? path : `/${path}`}`;
};

const getImagePosition = (path) => {
  const match = String(path || "").match(
    /#pos=(\d+(?:\.\d+)?),(\d+(?:\.\d+)?)$/
  );
  return match ? `${match[1]}% ${match[2]}%` : "50% 50%";
};

const getInitials = (name = "") => {
  const clean = String(name || "").trim();
  if (!clean) return "C";
  return clean
    .split(/\s+/)
    .map((p) => p[0])
    .filter(Boolean)
    .slice(0, 2)
    .join("")
    .toUpperCase();
};

const ClubExplore = () => {
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("All Categories");
  const [currentPage, setCurrentPage] = useState(1);
  const [sortOption, setSortOption] = useState("newest");

  // Advanced Filter States
  const [isFilterOpen, setIsFilterOpen] = useState(false);
  const [hasLogo, setHasLogo] = useState(false);
  const [hasDescription, setHasDescription] = useState(false);

  const [clubs, setClubs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // Clubs per page
  const itemsPerPage = 6;

  // Fetch approved clubs from backend
  useEffect(() => {
    const fetchClubs = async () => {
      try {
        setLoading(true);
        setError("");

        const response = await fetch(
          "http://localhost:4000/api/clubs/explore"
        );

        const result = await response.json();

        if (!response.ok || !result.success) {
          throw new Error(result.message || "Failed to fetch clubs");
        }

        setClubs(result.data || []);
      } catch (error) {
        console.error("Error fetching clubs:", error);
        setError(error.message || "Unable to load clubs.");
      } finally {
        setLoading(false);
      }
    };

    fetchClubs();
  }, []);

  // Search and Category Filter
  const filteredClubs = useMemo(() => {
    const search = searchQuery.trim().toLowerCase();

    const categoryAliases = {
      Sport: ["sport", "sports"],
      Academic: ["academic", "academics"],
      Cultural: ["cultural", "culture"],
      Technical: ["technical", "technology"],
    };

    return clubs.filter((club) => {
      const clubName = (club.club_name || "").toLowerCase();
      const description = (club.description || "").toLowerCase();
      const category = (club.category || "").trim().toLowerCase();

      // Search condition
      const matchesSearch =
        clubName.includes(search) ||
        description.includes(search);

      // Category condition
      const matchesCategory =
        selectedCategory === "All Categories" ||
        (categoryAliases[selectedCategory] || []).includes(category);

      return matchesSearch && matchesCategory;
    });
  }, [clubs, searchQuery, selectedCategory]);

  // Advanced Filters
  const advancedFilteredClubs = useMemo(() => {
    return filteredClubs.filter((club) => {
      // Logo condition
      const matchesLogo =
        !hasLogo || Boolean(club.logo_path);

      // Description condition
      const matchesDescription =
        !hasDescription || Boolean(club.description?.trim());

      return matchesLogo && matchesDescription;
    });
  }, [filteredClubs, hasLogo, hasDescription]);

  // Sorting
  const sortedClubs = useMemo(() => {
    const sorted = [...advancedFilteredClubs];

    if (sortOption === "name-asc") {
      sorted.sort((a, b) =>
        (a.club_name || "").localeCompare(b.club_name || "")
      );
    } else if (sortOption === "name-desc") {
      sorted.sort((a, b) =>
        (b.club_name || "").localeCompare(a.club_name || "")
      );
    } else if (sortOption === "newest") {
      sorted.sort(
        (a, b) =>
          new Date(b.createdAt || 0) - new Date(a.createdAt || 0)
      );
    }

    return sorted;
  }, [advancedFilteredClubs, sortOption]);

  // Pagination
  const totalPages = Math.ceil(
    sortedClubs.length / itemsPerPage
  );

  const startIndex = (currentPage - 1) * itemsPerPage;

  const paginatedClubs = sortedClubs.slice(
    startIndex,
    startIndex + itemsPerPage
  );

  // Handle Search
  const handleSearch = (value) => {
    setSearchQuery(value);
    setCurrentPage(1);
  };

  // Handle Category Filter
  const handleCategoryChange = (value) => {
    setSelectedCategory(value);
    setCurrentPage(1);
  };

  // Handle Sorting
  const handleSortChange = (value) => {
    setSortOption(value);
    setCurrentPage(1);
  };

  // Handle Previous Page
  const handlePreviousPage = () => {
    setCurrentPage((prev) => Math.max(prev - 1, 1));
  };

  // Handle Next Page
  const handleNextPage = () => {
    setCurrentPage((prev) => Math.min(prev + 1, totalPages));
  };

  // Clear Advanced Filters
  const handleClearFilters = () => {
    setHasLogo(false);
    setHasDescription(false);
    setCurrentPage(1);
  };

  return (
    <div className="min-h-screen bg-blue-50 font-sans flex flex-col">
      <TopNavbar />

      <div className="flex flex-1 flex-col md:flex-row overflow-hidden">
        <SideNavbar />

        <main className="flex-1 p-4 md:p-6 lg:p-8 overflow-y-auto">
          <div className="max-w-6xl mx-auto">
            <div className="bg-blue-50/60 border border-blue-200/80 rounded-2xl p-4 md:p-6 lg:p-8 shadow-sm space-y-6">

              {/* Page Header */}
              <div className="border-b-2 border-blue-900 pb-3">
                <h1 className="text-2xl md:text-3xl font-bold text-blue-950">
                  Club Explore
                </h1>
              </div>

              {/* Search and Filter Bar */}
              <div className="bg-white/80 border border-blue-100 rounded-xl p-3 md:p-4 shadow-sm flex flex-col md:flex-row gap-3 items-center justify-between">

                {/* Search Input */}
                <div className="relative flex-1 w-full">
                  <Search
                    size={20}
                    className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400"
                  />

                  <input
                    type="text"
                    placeholder="Find by name or keywords..."
                    value={searchQuery}
                    onChange={(e) => handleSearch(e.target.value)}
                    className="w-full bg-[#f1f5f9] hover:bg-[#e2e8f0]/60 focus:bg-white text-sm md:text-base text-gray-800 placeholder-gray-400 pl-11 pr-4 py-3 rounded-lg border border-transparent focus:border-blue-500 focus:outline-none transition-all"
                  />
                </div>

                {/* Category and Sorting */}
                <div className="flex flex-wrap items-center gap-3 w-full md:w-auto">

                  {/* Category Dropdown */}
                  <div className="relative flex-1 md:w-40">
                    <select
                      value={selectedCategory}
                      onChange={(e) =>
                        handleCategoryChange(e.target.value)
                      }
                      className="w-full appearance-none bg-[#f1f5f9] hover:bg-[#e2e8f0]/60 text-sm md:text-base text-gray-600 font-medium px-4 py-3 pr-10 rounded-lg border border-transparent focus:border-blue-500 focus:outline-none cursor-pointer transition-all"
                    >
                      <option value="All Categories">
                        All Categories
                      </option>
                      <option value="Sport">Sport</option>
                      <option value="Academic">Academic</option>
                      <option value="Cultural">Cultural</option>
                      <option value="Technical">Technical</option>
                    </select>

                    <ChevronDown
                      size={18}
                      className="absolute right-3.5 top-1/2 -translate-y-1/2 text-gray-500 pointer-events-none"
                    />
                  </div>

                  {/* Sorting Dropdown */}
                  <div className="relative flex-1 md:w-40">
                    <select
                      value={sortOption}
                      onChange={(e) =>
                        handleSortChange(e.target.value)
                      }
                      className="w-full appearance-none bg-[#f1f5f9] hover:bg-[#e2e8f0]/60 text-sm md:text-base text-gray-600 font-medium px-4 py-3 pr-10 rounded-lg border border-transparent focus:border-blue-500 focus:outline-none cursor-pointer transition-all"
                    >
                      <option value="newest">Newest First</option>
                      <option value="name-asc">Name A-Z</option>
                      <option value="name-desc">Name Z-A</option>
                    </select>

                    <ChevronDown
                      size={18}
                      className="absolute right-3.5 top-1/2 -translate-y-1/2 text-gray-500 pointer-events-none"
                    />
                  </div>

                  {/* Filter Button */}
                  <button
                    onClick={() =>
                      setIsFilterOpen((prev) => !prev)
                    }
                    className="bg-[#f1f5f9] hover:bg-[#e2e8f0] text-gray-700 px-3.5 py-3 rounded-lg transition-colors flex items-center gap-2 shrink-0 border border-transparent hover:border-gray-300 cursor-pointer text-sm font-medium"
                    title="Filter Options"
                    aria-expanded={isFilterOpen}
                  >
                    <SlidersHorizontal size={18} />
                    <span className="hidden sm:inline">Filters</span>
                  </button>
                </div>
              </div>

              {/* Advanced Filter Panel */}
              {isFilterOpen && (
                <div className="bg-white border border-blue-100 rounded-xl p-5 shadow-sm space-y-4">

                  <div className="flex justify-between items-center">
                    <h3 className="text-blue-950 font-bold">
                      Advanced Filters
                    </h3>

                    <button
                      onClick={() => setIsFilterOpen(false)}
                      className="text-gray-500 hover:text-gray-800 text-sm"
                    >
                      Close
                    </button>
                  </div>

                  {/* Logo Filter */}
                  <label className="flex items-center gap-3 text-sm text-gray-700 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={hasLogo}
                      onChange={(e) => {
                        setHasLogo(e.target.checked);
                        setCurrentPage(1);
                      }}
                      className="w-4 h-4 accent-blue-900"
                    />
                    Only clubs with logo
                  </label>

                  {/* Description Filter */}
                  <label className="flex items-center gap-3 text-sm text-gray-700 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={hasDescription}
                      onChange={(e) => {
                        setHasDescription(e.target.checked);
                        setCurrentPage(1);
                      }}
                      className="w-4 h-4 accent-blue-900"
                    />
                    Only clubs with description
                  </label>

                  {/* Clear Filters */}
                  <button
                    onClick={handleClearFilters}
                    className="text-sm text-blue-700 font-semibold hover:underline"
                  >
                    Clear Filters
                  </button>
                </div>
              )}

              {/* Clubs Grid */}
              {loading ? (
                <div className="text-center py-16">
                  <p className="text-blue-900 font-semibold">
                    Loading clubs...
                  </p>
                </div>
              ) : error ? (
                <div className="text-center py-16">
                  <p className="text-red-600 font-semibold">
                    {error}
                  </p>
                </div>
              ) : sortedClubs.length === 0 ? (
                <div className="text-center py-16">
                  <ImageIcon
                    size={50}
                    className="mx-auto text-gray-400 mb-3"
                  />

                  <h3 className="text-lg font-bold text-gray-700">
                    No clubs found
                  </h3>

                  <p className="text-gray-500 text-sm mt-1">
                    No clubs match your search or selected filters.
                    Try different filters.
                  </p>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 pt-2">
                  {paginatedClubs.map((club) => {
                    const bannerSrc = club.banner_path || club.logo_path;

                    return (
                      <Link
                        to={`/club/${club.club_id || club._id}`}
                        key={club._id}
                        className="rounded-2xl overflow-hidden shadow-sm hover:shadow-xl transition-all duration-300 hover:-translate-y-1 flex flex-col bg-[#031428] border border-blue-200/80 group cursor-pointer h-full"
                      >
                        {/* Club Banner + Diagonal Tier Ribbon */}
                        <div className="h-40 bg-[#899bb1] relative overflow-hidden flex items-center justify-center shrink-0">
                          {bannerSrc ? (
                            <img
                              src={getImageUrl(bannerSrc)}
                              alt={`${club.club_name} banner`}
                              style={{
                                objectPosition: getImagePosition(bannerSrc),
                              }}
                              className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                            />
                          ) : (
                            <ImageIcon
                              size={48}
                              className="text-[#031428]/40"
                              strokeWidth={1.5}
                            />
                          )}

                          {/* Category Pill (Top-Left) */}
                          {club.category && (
                            <span className="absolute top-3 left-3 bg-[#f0c05a] text-[#031428] px-2.5 py-1 rounded-md text-[11px] font-bold shadow-sm z-10">
                              {club.category}
                            </span>
                          )}

                          {/* Tier Side Ribbon (Top-Right) */}
                          <ClubTierBadge
                            variant="ribbon"
                            clubTier={club.clubTier}
                            score={club.gamificationScore}
                          />
                        </div>

                        {/* Overlapping Club Logo + Dark Navy Body */}
                        <div className="px-4 pb-4 pt-0 flex-1 flex flex-col relative">
                          <div className="flex items-end justify-between -mt-8 mb-3 relative z-10">
                            <div className="w-16 h-16 rounded-full border-[3px] border-[#031428] bg-white shadow-lg overflow-hidden flex items-center justify-center shrink-0 ring-2 ring-[#f0c05a]/40 group-hover:ring-[#f0c05a] transition-all">
                              {club.logo_path ? (
                                <img
                                  src={getImageUrl(club.logo_path)}
                                  alt={`${club.club_name} logo`}
                                  style={{
                                    objectPosition: getImagePosition(
                                      club.logo_path
                                    ),
                                  }}
                                  className="w-full h-full object-cover"
                                />
                              ) : (
                                <span className="text-base font-extrabold text-[#031428]">
                                  {getInitials(club.club_name)}
                                </span>
                              )}
                            </div>

                            <span className="inline-flex items-center gap-1 bg-white/10 backdrop-blur-xs text-slate-200 border border-white/15 text-[11px] font-semibold px-2.5 py-1 rounded-full">
                              <Users size={12} className="text-[#f0c05a]" />
                              {club.membership?.length || 0}
                            </span>
                          </div>

                          <div className="flex items-center gap-1.5 min-w-0">
                            <h3 className="text-white text-base md:text-lg font-bold leading-tight truncate group-hover:text-[#f0c05a] transition-colors">
                              {club.club_name}
                            </h3>
                            <svg
                              viewBox="0 0 24 24"
                              className="w-4 h-4 shrink-0"
                              role="img"
                              aria-label="Verified Club"
                            >
                              <title>Verified Club</title>
                              <path
                                fill="#1D9BF0"
                                d="M22.25 12c0-1.43-.88-2.67-2.19-3.34.46-1.39.2-2.9-.81-3.91s-2.52-1.27-3.91-.81c-.66-1.31-1.91-2.19-3.34-2.19s-2.67.88-3.33 2.19c-1.4-.46-2.91-.2-3.92.81s-1.26 2.52-.8 3.91c-1.31.67-2.2 1.91-2.2 3.34s.89 2.67 2.2 3.34c-.46 1.39-.21 2.9.8 3.91s2.52 1.26 3.91.81c.67 1.31 1.91 2.19 3.34 2.19s2.68-.88 3.34-2.19c1.39.45 2.9.2 3.91-.81s1.27-2.52.81-3.91c1.31-.67 2.19-1.91 2.19-3.34z"
                              />
                              <path
                                fill="#ffffff"
                                d="M10.54 16.2L6.8 12.46l1.41-1.42 2.26 2.26 4.8-5.23 1.47 1.36-6.2 6.77z"
                              />
                            </svg>
                          </div>

                          <p className="text-slate-300 text-xs md:text-sm line-clamp-2 mt-1.5 leading-relaxed">
                            {club.description || "No description available"}
                          </p>
                        </div>
                      </Link>
                    );
                  })}
                </div>
              )}

              {/* Pagination */}
              {!loading && !error && sortedClubs.length > 0 && (
                <div className="flex justify-center pt-6 pb-2">
                  <div className="bg-[#e2e8f0]/80 border border-gray-300/60 rounded-2xl px-2 md:px-4 py-2 flex items-center gap-1 md:gap-2 shadow-inner">

                    {/* Previous Button */}
                    <button
                      onClick={handlePreviousPage}
                      disabled={currentPage === 1}
                      className="p-1.5 md:p-2 rounded-lg hover:bg-white text-gray-600 disabled:opacity-40 disabled:cursor-not-allowed"
                      title="Previous Page"
                    >
                      <ChevronLeft size={18} />
                    </button>

                    {/* Current Page */}
                    <span className="px-3 text-sm font-semibold text-gray-700">
                      Page {currentPage} of {totalPages}
                    </span>

                    {/* Next Button */}
                    <button
                      onClick={handleNextPage}
                      disabled={currentPage >= totalPages}
                      className="p-1.5 md:p-2 rounded-lg hover:bg-white text-gray-600 disabled:opacity-40 disabled:cursor-not-allowed"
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
