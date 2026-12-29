import logoImg from '/clublink.svg';
import { useAuth } from "../context/AuthContext";
import axios from "axios";
import { useNavigate, Link } from "react-router-dom";
import UserAvatar from "./UserAvatar";

const Navbar = () => {
    const { auth, setAuth } = useAuth();
    const navigate = useNavigate();
    const displayName =
        [auth?.user?.firstName, auth?.user?.lastName].filter(Boolean).join(" ") ||
        auth?.name ||
        "Profile";

    const handleLogout = async () => {
        try {
            await axios.post("http://localhost:4000/api/auth/logout", {}, { withCredentials: true });
            setAuth(null); 
            navigate("/login");
        } catch (error) {
            console.error("Logout failed", error);
        }
    };

    return (
        <header className="font-sora flex items-center justify-between px-11 w-full h-15 rounded-b-lg bg-[#021129] shadow-2xl relative">

            {/* Logo Section */}
            <div className='flex items-center gap-0.8 shrink-6 z-10'>
                <img
                    src={logoImg}
                    alt="Club Logo"
                    className="w-8 h-9 md:w-10 mh:11 object-contain"
                />
                <h1 className="hidden lg:block text-ld xl:text-xl ml-4 font-bold text-white/80">Club Link</h1>
                <h1 className="block lg:hidden text-lg font-bold text-white/80 ml-4 uppercase tracking-widest">UCMS</h1>
            </div>

            <nav className="hidden md:flex items-center gap-6 lg:gap-10 absolute left-1/2 transform -translate-x-1/2 z-0">
                <Link 
                    to="/" 
                    className="text-white/70 hover:text-white font-medium transition-colors text-sm lg:text-base tracking-wide"
                >
                    Home
                </Link>
                <Link 
                    to="/dashboard" 
                    className="text-white/70 hover:text-white font-medium transition-colors text-sm lg:text-base tracking-wide"
                >
                    Dashboard
                </Link>
                <Link 
                    to="/AboutUs" 
                    className="text-white/70 hover:text-white font-medium transition-colors text-sm lg:text-base tracking-wide"
                >
                    About Us
                </Link>
            </nav>

            {/* Navigation / Auth Buttons Section */}
            <div className="flex items-center z-10">
                {auth ? (
                    // ----------- WHAT TO SHOW WHEN LOGGED IN -----------
                    <div className="flex items-center gap-6">
                        <Link to="/userprofile">
                        <div className='flex items-center gap-2'>
                            <UserAvatar
                                src={auth?.user?.profilePhoto}
                                name={displayName}
                                sizeClass="w-7 h-7"
                                className="border-2 border-white/30"
                                fallbackClassName="bg-blue-100 text-blue-700 text-[10px] font-bold"
                            />
                            <h1 className="text-white/60 font-bold">{displayName}</h1>
                        </div>
                        </Link>
                        
                        <button 
                            onClick={handleLogout} 
                            className="hover:scale-105 transition-colors hover:bg-blue-800 bg-blue-900 rounded-lg text-white/85 hover:cursor-pointer px-4 py-2 font-medium"
                        >
                            Logout
                        </button>
                    </div>
                ) : (
                    // ----------- WHAT TO SHOW WHEN LOGGED OUT -----------
                    <div className="flex items-center gap-4">
                        <Link 
                            to="/login" 
                            className="hover:scale-105 transition-colors hover:text-white border border-blue-700 text-white/85 rounded-lg hover:cursor-pointer px-5 py-2 font-medium"
                        >
                            Login
                        </Link>
                        <Link 
                            to="/register" 
                            className="hover:scale-105 transition-colors hover:bg-blue-600 bg-blue-700 text-white rounded-lg hover:cursor-pointer px-5 py-2 font-medium shadow-md"
                        >
                            Register
                        </Link>
                    </div>
                )}
            </div>
        </header>
    );
};

export default Navbar;