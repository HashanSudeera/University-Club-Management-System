import React from 'react';
import { Link, useParams, useLocation } from 'react-router-dom';
import { Shield, Users, BarChart3 } from 'lucide-react';

function ClubmanageSide({ clubId }) {
  const { id } = useParams();
  const location = useLocation();
  const activeClubId = clubId || id;
  const profilePath = activeClubId ? `/clubmanage/${activeClubId}` : '/clubmanage';
  const statsPath = `${profilePath}?tab=statistics`;
  const membersPath = activeClubId ? `/clubmembermanage/${activeClubId}` : '/clubmembermanage';

  const currentTab = new URLSearchParams(location.search).get('tab');
  const isStatsActive =
    location.pathname.startsWith('/clubmanage') && currentTab === 'statistics';
  const isProfileActive =
    location.pathname.startsWith('/clubmanage') && !isStatsActive;
  const isMembersActive = location.pathname.startsWith('/clubmembermanage');

  const itemClass = (active) =>
    `flex items-center gap-3 w-full px-4 py-3 rounded-md font-semibold text-large-body transition-colors ${
      active ? 'bg-blue-100 text-blue-900' : 'text-grey-400 hover:bg-grey-100'
    }`;

  return (
    <aside className="w-72 flex flex-col py-8 shrink-0">
      <div className="px-6 mb-4">
        <h3 className="text-caption font-bold text-grey-400 tracking-wider uppercase">
          Management Console
        </h3>
      </div>

      <nav className="flex flex-col gap-1 px-4">
        <Link to={profilePath} className={itemClass(isProfileActive)}>
          <Shield size={20} />
          Club Profile
        </Link>

        <Link to={statsPath} className={itemClass(isStatsActive)}>
          <BarChart3 size={20} />
          Club Statistics
        </Link>

        <Link to={membersPath} className={itemClass(isMembersActive)}>
          <Users size={20} />
          Members Management
        </Link>
      </nav>
    </aside>
  );
}

export default ClubmanageSide;
