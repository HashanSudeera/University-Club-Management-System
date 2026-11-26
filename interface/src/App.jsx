import { BrowserRouter, Routes, Route } from "react-router-dom";
import { AuthProvider } from "./context/AuthContext";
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
              <PrivateRoute>
                <ClubMemberProfile />
              </PrivateRoute>
            }
          />
          <Route
            path="/clubmemberprofile/:clubId"
            element={
              <PrivateRoute>
                <ClubMemberProfile />
              </PrivateRoute>
            }
          />

          <Route
            path="/club/:id"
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
            path="/clubmanage/:id"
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
            path="/clubmembermanage/:id"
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
          <Route
            path="/ranking"
            element={
              <PrivateRoute>
                <Ranking />
              </PrivateRoute>
            }
          />
          
        </Routes>
      </AuthProvider>
    </BrowserRouter>
  );
}

export default App;
