import React from 'react';
import TopNavbar from '../components/Dashboard/TopNavbar';
import SideNavbar from '../components/Dashboard/SideNavbar';

import React, { useState, useEffect } from "react";
import axios from "axios";
import { useAuth } from "../context/AuthContext";
import { useLocation, useNavigate } from "react-router-dom";
import Navbar from "../components/Dashboard/TopNavbar";
import SideNavbar from "../components/Dashboard/SideNavbar";

function ClubRegister() {
  const { auth } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();

  // Club data passed from Dashboard
  const existingClub = location.state?.club || null;
  const isEditMode = Boolean(existingClub?._id);

  const [formData, setFormData] = useState({
    club_name: "",
    category: "",
    description: "",
    logo_path: "",
    banner_path: "",
  });

  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  // Load existing club details when editing
  useEffect(() => {
    if (existingClub) {
      setFormData({
        club_name: existingClub.club_name || "",
        category: existingClub.category || "",
        description: existingClub.description || "",
        logo_path: existingClub.logo_path || "",
        banner_path: existingClub.banner_path || "",
      });
    }
  }, [existingClub]);

  const handleChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value,
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    setMessage("");
    setError("");

    if (!auth?.accessToken) {
      setError("Please login again.");
      return;
    }

    try {
      setLoading(true);

      let response;

      if (isEditMode) {
        // Resubmit rejected club
        response = await axios.patch(
          `http://localhost:4000/api/clubs/${existingClub._id}/resubmit`,
          formData,
          {
            headers: {
              Authorization: `Bearer ${auth.accessToken}`,
            },
            withCredentials: true,
          }
        );
      } else {
        // Create new club
        response = await axios.post(
          "http://localhost:4000/api/clubs/",
          formData,
          {
            headers: {
              Authorization: `Bearer ${auth.accessToken}`,
            },
            withCredentials: true,
          }
        );
      }

      setMessage(response.data.message);

      if (isEditMode) {
        setTimeout(() => {
          navigate("/clubAdminDashboard");
        }, 1500);
      } else {
        setFormData({
          club_name: "",
          category: "",
          description: "",
          logo_path: "",
          banner_path: "",
        });
      }

    } catch (err) {
      setError(
        err.response?.data?.message ||
        "Club registration failed."
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div>
      <TopNavbar />

      <div className="flex flex-1">
        <SideNavbar />

        <main className="flex-1 flex flex-col">
          <div className="relative bg-[#0b1f3d] py-16 flex items-center justify-center overflow-hidden">
            <h1 className="absolute text-[11rem] font-black text-white/5 whitespace-nowrap tracking-widest select-none pointer-events-none">
              New Club
            </h1>

            <h2 className="relative text-5xl md:text-6xl font-bold text-[#f5d061] tracking-wide z-10">
              {isEditMode ? "Update Your Club" : "Build Your Legacy"}
            </h2>
          </div>

          <div className="p-8 flex justify-center">
            <div className="max-w-6xl w-full grid grid-cols-1 lg:grid-cols-3 gap-8 items-start">

              <div className="lg:col-span-2 bg-white p-8 rounded-xl shadow-xl border border-gray-200">

                <h3 className="text-2xl font-bold mb-6">
                  {isEditMode ? "Edit Club Details" : "Register New Club"}
                </h3>

                {message && (
                  <p className="bg-green-100 text-green-700 p-3 rounded mb-5">
                    {message}
                  </p>
                )}

                {error && (
                  <p className="bg-red-100 text-red-700 p-3 rounded mb-5">
                    {error}
                  </p>
                )}

                <form onSubmit={handleSubmit} className="space-y-6">

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Club Name
                    </label>

                    <input
                      type="text"
                      name="club_name"
                      value={formData.club_name}
                      onChange={handleChange}
                      required
                      className="w-full bg-[#e2e4e8] p-3 outline-none focus:ring-2 focus:ring-blue-500 rounded-sm"
                      placeholder="Enter club name"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Club Category
                    </label>

                    <select
                      name="category"
                      value={formData.category}
                      onChange={handleChange}
                      required
                      className="w-full bg-[#e2e4e8] p-3 outline-none focus:ring-2 focus:ring-blue-500 rounded-sm"
                    >
                      <option value="">Select a category</option>
                      <option value="Academic">Academic</option>
                      <option value="Sports & Biking">Sports & Biking</option>
                      <option value="Arts & Photography">
                        Arts & Photography
                      </option>
                      <option value="Cultural">Cultural</option>
                      <option value="Technical">Technical</option>
                      <option value="Other">Other</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Club Description
                    </label>

                    <textarea
                      name="description"
                      value={formData.description}
                      onChange={handleChange}
                      rows="4"
                      placeholder="Describe your club..."
                      className="w-full bg-[#e2e4e8] p-3 outline-none focus:ring-2 focus:ring-blue-500 rounded-sm"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Club Logo URL
                    </label>

                    <input
                      type="url"
                      name="logo_path"
                      value={formData.logo_path}
                      onChange={handleChange}
                      placeholder="https://example.com/logo.png"
                      className="w-full bg-[#e2e4e8] p-3 outline-none focus:ring-2 focus:ring-blue-500 rounded-sm"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Club Banner URL
                    </label>

                    <input
                      type="url"
                      name="banner_path"
                      value={formData.banner_path}
                      onChange={handleChange}
                      placeholder="https://example.com/banner.jpg"
                      className="w-full bg-[#e2e4e8] p-3 outline-none focus:ring-2 focus:ring-blue-500 rounded-sm"
                    />
                  </div>

                  <div className="flex justify-center pt-4">
                    <button
                      type="submit"
                      disabled={loading}
                      className="bg-[#0b1f3d] text-white px-10 py-3 rounded-md font-bold text-sm hover:bg-blue-950 transition disabled:opacity-50"
                    >
                      {loading
                        ? "Submitting..."
                        : isEditMode
                        ? "Resubmit for Approval"
                        : "Submit Registration"}
                    </button>
                  </div>

                </form>
              </div>

              <div className="bg-[#bac1ca] p-8 rounded-xl h-full">
                <h4 className="text-xl font-bold mb-4 text-black">
                  {isEditMode ? "Resubmission Steps" : "Registration Steps"}
                </h4>

                <ol className="list-none space-y-2 mb-8 text-black font-semibold text-sm">
                  <li>1. Fill the form.</li>
                  <li>2. Add club information.</li>
                  <li>3. Submit the form.</li>
                  <li>4. Wait for admin approval.</li>
                </ol>

                <h4 className="text-xl font-bold mb-3 text-black">
                  Registration Info
                </h4>

                <p className="text-black font-semibold text-sm">
                  Your club will be submitted to the University Admin. You can
                  publish it after approval.
                </p>
              </div>

            </div>
          </div>
        </main>
      </div>
    </div>
  );
}

export default ClubRegister;
