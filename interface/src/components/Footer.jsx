import React from "react";
import { Link } from "react-router-dom";
import { ArrowUpRight } from "lucide-react";
import logoImg from "/clublink.svg";

function Footer() {
  const year = new Date().getFullYear();

  return (
    <footer className="relative bg-[#031428] text-slate-300 border-t border-white/10 overflow-hidden">
      {/* Subtle top gold accent line */}
      <div
        aria-hidden="true"
        className="h-1 w-full bg-gradient-to-r from-[#031428] via-[#f0c05a] to-[#031428]"
      />

      <div className="relative max-w-7xl mx-auto px-6 md:px-12 pt-14 pb-8">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-10 pb-10 border-b border-white/10">
          {/* Brand Column */}
          <div className="md:col-span-6 flex flex-col items-center md:items-start text-center md:text-left">
            <Link to="/" className="inline-flex items-center gap-3.5 group mb-4">
              <img
                src={logoImg}
                alt="Club Link Logo"
                className="w-12 h-12 md:w-14 md:h-14 object-contain drop-shadow-md transition-transform duration-300 group-hover:scale-105"
              />
              <div>
                <h2 className="text-3xl md:text-4xl font-black tracking-tight text-white leading-none">
                  Club <span className="text-[#f0c05a]">Link</span>
                </h2>
                <span className="block text-[11px] font-semibold uppercase tracking-[0.22em] text-slate-400 mt-1.5">
                  University Club Management System
                </span>
              </div>
            </Link>

            <p className="text-sm text-slate-400 leading-relaxed max-w-md mt-1">
              Your campus gateway to discover student clubs, join events, stay updated with announcements, and build lasting university experiences securely.
            </p>
          </div>

          {/* Quick Links */}
          <div className="md:col-span-3 flex flex-col items-center md:items-start text-center md:text-left">
            <h4 className="text-xs font-bold uppercase tracking-[0.18em] text-[#f0c05a] mb-4">
              Quick Links
            </h4>
            <ul className="flex flex-col gap-2.5 text-sm">
              {[
                { to: "/", label: "Home" },
                { to: "/dashboard", label: "Dashboard" },
                { to: "/AboutUs", label: "About Us" },
                { to: "/register", label: "Register" },
              ].map((item) => (
                <li key={item.to}>
                  <Link
                    to={item.to}
                    className="inline-flex items-center gap-1 text-slate-300 hover:text-[#f0c05a] transition-colors"
                  >
                    <span>{item.label}</span>
                    <ArrowUpRight className="w-3.5 h-3.5 opacity-60" />
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Platform Highlights */}
          <div className="md:col-span-3 flex flex-col items-center md:items-start md:text-left text-center">
            <h4 className="text-xs font-bold uppercase tracking-[0.18em] text-[#f0c05a] mb-4">
              Campus Life
            </h4>
            <p className="text-sm text-slate-300 font-semibold tracking-wide">
              Discover • Connect • Grow
            </p>
            <p className="text-xs text-slate-400 leading-relaxed mt-2 max-w-xs">
              Connecting students, club committees, and university administrators in one unified platform.
            </p>
            <Link
              to="/register"
              className="mt-5 inline-flex items-center gap-1.5 bg-[#f0c05a] hover:bg-[#e5b347] text-[#031428] text-xs font-bold px-5 py-2.5 rounded-xl transition-colors shadow-sm"
            >
              Get Started
              <ArrowUpRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        </div>

        {/* Bottom Copyright Bar */}
        <div className="pt-6 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-slate-400">
          <p>
            &copy; {year}{" "}
            <span className="font-semibold text-slate-200">Club Link</span>{" "}
            — University Club Management System.
          </p>
          <p className="text-slate-500">All rights reserved.</p>
        </div>
      </div>
    </footer>
  );
}

export default Footer;
