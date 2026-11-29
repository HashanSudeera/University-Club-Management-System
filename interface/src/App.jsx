import { BrowserRouter, Routes, Route } from "react-router-dom";
import { AuthProvider } from "./context/AuthContext";
import { Toaster } from "react-hot-toast";
import { AppAbilityProvider } from "./rbac/AbilityContext";
import "./index.css";

//pages
import Register from "./pages/Register";
import Login from "./pages/Login";
import ClubAdminDashboard from "./pages/clubAdmin/clubAdminDashboard";
import ClubMamberDashboard from "./pages/clubMember/ClubMemberDashboard";
import PrivateRoute from "./components/PrivateRoute";
import PublicRoute from "./components/PublicRoute";
import Home from "./pages/Home";
import UniversityAdminDashboard from "./pages/universityAdmin/UniversityAdminDashboard";
import ClubExplore from "./pages/ClubExplore";
import ClubPage from "./pages/ClubPage";
import Announcement from "./pages/Announcement";
import AboutUs from "./pages/AboutUs";
import UserProfile from "./pages/UserProfile";
import ClubMemberProfile from "./pages/ClubMemberProfile";
import EventCalendar from "./pages/EventCalendar";
import CreateEvent from "./pages/CreateEvent";
import EventList from "./pages/EventList";
import EventDetail from "./pages/EventDetail";
import MyRegistrations from "./pages/MyRegistrations";
import EventParticipants from "./pages/EventParticipants";
import ClubRegister from "./pages/ClubRegister";
import ClubadminRequest from "./pages/universityAdmin/ClubadminRequest";
import ClubManage from "./pages/ClubManage";
import ClubMemberManage from "./pages/ClubMemberManage";
import OTPVerification from "./pages/OTPVerification";
import ResetPassword from "./pages/ResetPassword";
import Ranking from "./pages/Ranking";

function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        {/* Global Toast Notification Container */}
        <Toaster 
          position="top-right" 
          reverseOrder={false}
          toastOptions={{
            duration: 4000,
            style: {
              background: '#031428',
              color: '#fff',
              fontSize: '14px',
              borderRadius: '10px',
              padding: '12px 16px',
            },
            success: {
              iconTheme: {
                primary: '#4ade80',
                secondary: '#031428',
              },
            },
            error: {
              iconTheme: {
                primary: '#ef4444',
                secondary: '#031428',
              },
            },
          }}
        />
        <Routes></Routes>
        <Routes>
          <Route
            path="/login"
            element={
              <PublicRoute>
                <Login />
              </PublicRoute>
            }
          />
          <Route
            path="/"
            element={
                <Home />
            }
          />
          <Route
            path="/register"
            element={
              <PublicRoute>
                <Register />
              </PublicRoute>
            }
          />
        <AppAbilityProvider>
          <Routes>
            <Route
              path="/login"
              element={
                <PublicRoute>
                  <Login />
                </PublicRoute>
              }
            />
            <Route path="/" element={<Home />} />
            <Route
              path="/register"
              element={
                <PublicRoute>
                  <Register />
                </PublicRoute>
              }
            />
            <Route
              path="/resetPassword"
              element={
                <PublicRoute>
                  <ResetPassword />
                </PublicRoute>
              }
            />
            <Route
              path="/OTPVerification"
              element={
                <PublicRoute>
                  <OTPVerification />
                </PublicRoute>
              }
            />

            <Route
              path="/userprofile"
              element={
                <PrivateRoute>
                  <UserProfile />
                </PrivateRoute>
              }
            />
            <Route
              path="/clubmemberprofile"
              element={
                <PrivateRoute action="read" subject="ClubMemberProfile">
                  <ClubMemberProfile />
                </PrivateRoute>
              }
            />
            <Route
              path="/clubmemberprofile/:clubId"
              element={
                <PrivateRoute action="read" subject="ClubMemberProfile">
                  <ClubMemberProfile />
                </PrivateRoute>
              }
            />

            <Route
              path="/club/:id"
              element={
                <PrivateRoute action="read" subject="Club">
                  <ClubPage />
                </PrivateRoute>
              }
            />
            <Route
              path="/ClubadminRequest"
              element={
                <PrivateRoute action="manage" subject="ClubAdminRequest">
                  <ClubadminRequest />
                </PrivateRoute>
              }
            />
            <Route
              path="/announcements"
              element={
                <PrivateRoute action="read" subject="Announcement">
                  <Announcement />
                </PrivateRoute>
              }
            />
            <Route
              path="/eventcalendar"
              element={
                <PrivateRoute action="read" subject="Event">
                  <EventCalendar />
                </PrivateRoute>
              }
            />

          <Route
            path="/AddEvent"
            element={
              <PrivateRoute>
                <CreateEvent />
              </PrivateRoute>
            }
          />
                    <Route
            path="/events"
            element={
              <PrivateRoute>
                <EventList />
              </PrivateRoute>
            }
          />
          <Route
            path="/events/:id"
            element={
              <PrivateRoute>
                <EventDetail />
              </PrivateRoute>
            }
          />
           <Route
            path="/events/:id/participants"
            element={
              <PrivateRoute>
                <EventParticipants />
              </PrivateRoute>
            }
          />
          <Route
            path="/my-registrations"
            element={
              <PrivateRoute>
                <MyRegistrations />
              </PrivateRoute>
            }
          />
          <Route
            path="/dashboard"
            element={
              <PrivateRoute>
                {(auth) =>
                  console.log(auth) ||
                  (auth.role === "Uni Admin" ? (
                    <UniversityAdminDashboard />
                  ) : auth.role === "Club Admin" ? (
                    <ClubAdminDashboard />
                  ) : (
                    <ClubMamberDashboard />
                  ))
                }
              </PrivateRoute>
            }
          />
          <Route
            path="/explore"
            element={
              <PrivateRoute>
                <ClubExplore />
              </PrivateRoute>
            }
          />
          <Route
            path="/clubmanage"
            element={
              <PrivateRoute>
                <ClubManage />
              </PrivateRoute>
            }
          />
          <Route
            path="/clubmembermanage"
            element={
              <PrivateRoute>
                <ClubMemberManage />
              </PrivateRoute>
            }
          />
          <Route 
            path="/AboutUs" 
            element={
              <AboutUs />
            } 
          />
          <Route 
            path="/clubRegister" 
            element={
              <PrivateRoute>
              <ClubRegister />
              </PrivateRoute>
            } 
          />
        </Routes>
            <Route
              path="/AddEvent"
              element={
                <PrivateRoute action="create" subject="Event">
                  <CreateEvent />
                </PrivateRoute>
              }
            />
            <Route
              path="/dashboard"
              element={
                <PrivateRoute>
                  {(_auth, ability) =>
                    ability.can("read", "PlatformStats") ? (
                      <UniversityAdminDashboard />
                    ) : ability.can("create", "Club") ? (
                      <ClubAdminDashboard />
                    ) : (
                      <ClubMamberDashboard />
                    )
                  }
                </PrivateRoute>
              }
            />
            <Route
              path="/explore"
              element={
                <PrivateRoute action="read" subject="Club">
                  <ClubExplore />
                </PrivateRoute>
              }
            />
            <Route
              path="/clubmanage"
              element={
                <PrivateRoute action="manage" subject="ClubManagementConsole">
                  <ClubManage />
                </PrivateRoute>
              }
            />
            <Route
              path="/clubmanage/:id"
              element={
                <PrivateRoute action="manage" subject="ClubManagementConsole">
                  <ClubManage />
                </PrivateRoute>
              }
            />
            <Route
              path="/clubmembermanage"
              element={
                <PrivateRoute action="manageMembers" subject="Club">
                  <ClubMemberManage />
                </PrivateRoute>
              }
            />
            <Route
              path="/clubmembermanage/:id"
              element={
                <PrivateRoute action="manageMembers" subject="Club">
                  <ClubMemberManage />
                </PrivateRoute>
              }
            />
            <Route path="/AboutUs" element={<AboutUs />} />
            <Route
              path="/clubRegister"
              element={
                <PrivateRoute action="create" subject="Club">
                  <ClubRegister />
                </PrivateRoute>
              }
            />
            <Route
              path="/ranking"
              element={
                <PrivateRoute action="read" subject="Ranking">
                  <Ranking />
                </PrivateRoute>
              }
            />
          </Routes>
        </AppAbilityProvider>
      </AuthProvider>
    </BrowserRouter>
  );
}

export default App;
