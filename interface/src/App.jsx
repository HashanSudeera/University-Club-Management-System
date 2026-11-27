import { BrowserRouter, Routes, Route } from "react-router-dom";
import { AuthProvider } from "./context/AuthContext";
import { Toaster } from "react-hot-toast";
import "./index.css";

//pages
import Register from "./pages/Register";
import Login from "./pages/Login";
import ClubAdminDashboard from "./pages/clubAdmin/ClubAdminDashboard";
import ClubMamberDashboard from "./pages/clubMember/ClubMemberDashboard";
import PrivateRoute from "./components/PrivateRoute";
import PublicRoute from "./components/PublicRoute";
import Home from "./pages/Home";
import UniversityAdminDashboard from "./pages/universityAdmin/UniversityAdminDashboard";
import ClubExplore from "./pages/ClubExplore";
import ClubPage from "./pages/ClubPage";
import Announcement from "./pages/Announcement";
import AboutUs from "./pages/AboutUs";
import UserProfile from "./pages/userProfile";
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

          <Route
            path="/userprofile"
            element={
              <PrivateRoute>
                <UserProfile />
              </PrivateRoute>
              }
          />

          <Route
            path="/club"
            element={
              <PrivateRoute>
                <ClubPage />
              </PrivateRoute>
            }
          />
          <Route
            path="/ClubadminRequest"
            element={
              <PrivateRoute>
                <ClubadminRequest />
              </PrivateRoute>
            }
          />
          <Route
            path="/announcements"
            element={
              <PrivateRoute>
                <Announcement />
              </PrivateRoute>
            }
          />
          <Route
            path="/eventcalendar"
            element={
              <PrivateRoute>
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
      </AuthProvider>
    </BrowserRouter>
  );
}

export default App;
