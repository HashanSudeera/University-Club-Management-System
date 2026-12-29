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
} from "lucide-react";

import TopNavbar from "../components/Dashboard/TopNavbar.jsx";
import SideNavbar from "../components/Dashboard/SideNavbar.jsx";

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
                    className="bg-[#f1f5f9] hover:bg-[#e2e8f0] text-gray-700 p-3 rounded-lg transition-colors flex items-center justify-center shrink-0 border border-transparent hover:border-gray-300"
                    title="Filter Options"
                    aria-expanded={isFilterOpen}
                  >
                    <SlidersHorizontal size={18} />
                    <span className="hidden sm:inline">
                      {sortOrder === 'newest' ? 'Newest' : 'A–Z'}
                    </span>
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
                  {paginatedClubs.map((club) => (
                    <Link
                      to="/club"
                      key={club._id}
                      className="rounded-xl overflow-hidden shadow-sm hover:shadow-md transition-shadow flex flex-col bg-white border border-blue-100 group cursor-pointer"
                    >
                      {/* Club Image */}
                      <div className="h-44 bg-[#899bb1] group-hover:bg-[#7a8da5] transition-colors flex items-center justify-center overflow-hidden">
                        {club.logo_path ? (
                          <img
                            src={club.logo_path}
                            alt={club.club_name}
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          <ImageIcon
                            size={60}
                            className="text-[#031428]"
                            strokeWidth={1.5}
                          />
                        )}
                      </div>

                      {/* Club Details */}
                      <div className="bg-[#031428] p-4 flex justify-between items-center min-h-20">
                        <div className="pr-2 min-w-0">
                          <h3 className="text-white text-base md:text-lg font-bold leading-tight group-hover:text-[#f0c05a] transition-colors">
                            {club.club_name}
                          </h3>

                          <p className="text-gray-300 text-xs md:text-sm line-clamp-1 mt-0.5">
                            {club.description || "No description available"}
                          </p>
                        </div>

                        <span className="bg-[#f0c05a] text-[#031428] px-3.5 py-1 rounded text-xs font-bold shrink-0 shadow-sm">
                          {club.category}
                        </span>
                      </div>
                    </Link>
                  ))}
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
