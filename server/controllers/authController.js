//models
import User from "../models/User.js";
import OTP from "../models/OTP.js";
import XpLog from "../models/XpLog.js";
import Membership from "../models/Membership.js";
import Club from "../models/ClubPage.js";

//authentication librarys
import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";
import validator from 'validator';

//env 
import { REFRESH_TOKEN_SECRET, ACCESS_TOKEN_SECRET } from "../config.js";

//utilits
import getNextSequence from "../utils/generateId.js";
import { calculateGlobalTier, getGlobalRankStats, getGlobalLeaderboard } from "../utils/gamification.js";
import otpGenerator from 'otp-generator';


/** POST: http://localhost:4000/api/auth/register
 * @param: {
  "user_id": "USR-0010",
  "firstName": "Sudeera",
  "lastName": "Perera",
  "address": "Bataduwa,Galle",
  "email": "sudeera@gmail.com",
  "password": "Abc12345#",
  "confirmPassword":"Abc12345#",
  "role": "Club Member",
  "academicYear": "1st Year"
}
*/
const register = async (req, res) => {
  try {
    const { firstName, lastName, address, email, password, confirmPassword, role, academicYear } = req.body;

    // 1. All validation moved INSIDE the try block
    if (!firstName || !email || !password || !lastName || !address || !academicYear || !confirmPassword) {
      throw Error("All fields are required ");
    }
    if (!validator.isEmail(email)) {
      throw Error('Email is not valid');
    }
    if (!validator.isStrongPassword(password)) {
      throw Error('Password not strong enough');
    }

    if (password !== confirmPassword) {
      throw Error('Passwords do not match');
    }

    const existingUser = await User.findOne({ email });
    if (existingUser) {
      throw Error('Email already in use');
    }

    const salt = await bcrypt.genSalt();
    const hashedPassword = await bcrypt.hash(password, salt);

    const newUserId = await getNextSequence('user_id', 'USR');

    const user = new User({
      user_id: newUserId,
      firstName,
      lastName,
      address,
      email,
      password: hashedPassword,
      role,
      academicYear
    });

    await user.save();

    res.status(201).json({
      message: "User registered successfully",
      user: {
        id: user._id,
        firstName: user.firstName,
        lastName: user.lastName,
        address: user.address,
        email: user.email,
        role: user.role,
        academicYear: user.academicYear,
        profilePhoto: user.profilePhoto || "",
        xp: user.xp ?? 0,
        tier: user.tier || calculateGlobalTier(user.xp ?? 0),
      },
    });

  } catch (error) {
    console.error("Error registering user:", error.message);
    res.status(400).json({ error: error.message });
  }
};


/** POST: http://localhost:4000/api/auth/login
 * @param: {
  "email": "cm4@gmail.com",
  "password": "Ict@1234567"
}
*/
const login = async (req, res) => {
  try {
    const { email, password } = req.body;

    // 1. Validation moved INSIDE the try block
    if (!email || !password) {
      throw Error('All fields must be filled');
    }

    const user = await User.findOne({ email });
    if (!user) {
      throw Error('Incorrect email');
    }

    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      throw Error("Incorrect password");
    }

    const accessToken = jwt.sign(
      { id: user._id, role: user.role },
      ACCESS_TOKEN_SECRET,
      { expiresIn: "15m" }
    );

    const refreshToken = jwt.sign(
      { id: user._id, role: user.role },
      REFRESH_TOKEN_SECRET,
      { expiresIn: "7d" }
    );

    res.cookie("refreshToken", refreshToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'development',
      sameSite: "strict",
      maxAge: 7 * 24 * 60 * 60 * 1000, // 7 days
    });

    const [execMemberships, managedClubs] = await Promise.all([
      Membership.find({
        user_id: user._id,
        club_role: { $in: ["Secretary", "Treasure"] },
      })
        .populate("club_id", "club_id")
        .lean(),
      user.role === "Club Admin"
        ? Club.find({
            $or: [
              ...(user.user_id ? [{ clubadmin_id: user.user_id }] : []),
              { createdBy: user._id },
            ],
          })
            .select("club_id")
            .lean()
        : Promise.resolve([]),
    ]);

    const managedClubIds = [];
    managedClubs.forEach((c) => {
      if (c.club_id) managedClubIds.push(c.club_id);
      if (c._id) managedClubIds.push(String(c._id));
    });

    //send access token and user data to frontend
    res.status(200).json({
      accessToken,
      user: {
        id: user._id,
        user_id:user.user_id,
        firstName: user.firstName,
        lastName: user.lastName,
        email: user.email,
        role: user.role,
        academicYear: user.academicYear,
        profilePhoto: user.profilePhoto || "",
        xp: user.xp ?? 0,
        tier: user.tier || calculateGlobalTier(user.xp ?? 0),
        managedClubIds,
        memberships: execMemberships.map((m) => ({
          clubMongoId: m.club_id?._id ? String(m.club_id._id) : m.club_id ? String(m.club_id) : undefined,
          clubCustomId: m.club_id?.club_id,
          club_role: m.club_role,
        })),
      },
    });

  } catch (error) {
    // 3. Changed to send back your custom error instead of a generic 500
    console.error("Error logging in user:", error.message);
    res.status(400).json({ error: error.message });
  }
};


//GET : http://localhost:4000/api/auth/refresh
const refreshToken = async (req, res) => {
  const token = req.cookies.refreshToken;

  if (!token) {
    // Standard response format is fine here
    return res.status(401).json({ error: "No refresh token provided" });
  }

  try {
    const decoded = jwt.verify(token, process.env.REFRESH_TOKEN_SECRET);
    const user = await User.findById(decoded.id);

    if (!user) {
      return res.status(404).json({ error: "User not found" });
    }

    const newAccessToken = jwt.sign(
      { id: user._id, role: user.role },
      ACCESS_TOKEN_SECRET,
      { expiresIn: "15m" }
    );

    const [execMemberships, managedClubs] = await Promise.all([
      Membership.find({
        user_id: user._id,
        club_role: { $in: ["Secretary", "Treasure"] },
      })
        .populate("club_id", "club_id")
        .lean(),
      user.role === "Club Admin"
        ? Club.find({
            $or: [
              ...(user.user_id ? [{ clubadmin_id: user.user_id }] : []),
              { createdBy: user._id },
            ],
          })
            .select("club_id")
            .lean()
        : Promise.resolve([]),
    ]);

    const managedClubIds = [];
    managedClubs.forEach((c) => {
      if (c.club_id) managedClubIds.push(c.club_id);
      if (c._id) managedClubIds.push(String(c._id));
    });

    res.status(200).json({
      accessToken: newAccessToken,
      user: {
        id: user._id,
        user_id:user.user_id,
        firstName: user.firstName,
        lastName: user.lastName,
        email: user.email,
        role: user.role,
        academicYear: user.academicYear,
        profilePhoto: user.profilePhoto || "",
        xp: user.xp ?? 0,
        tier: user.tier || calculateGlobalTier(user.xp ?? 0),
        managedClubIds,
        memberships: execMemberships.map((m) => ({
          clubMongoId: m.club_id?._id ? String(m.club_id._id) : m.club_id ? String(m.club_id) : undefined,
          clubCustomId: m.club_id?.club_id,
          club_role: m.club_role,
        })),
      },
    });
  } catch (error) {
    console.error("Error refreshing token:", error.message);
    res.status(400).json({ error: "Invalid or expired token" });
  }
};

//POST : http://localhost:4000/api/auth/logout
const logout = (req, res) => {
  try {
    res.clearCookie("refreshToken", {
      httpOnly: true,
      secure: process.env.NODE_ENV === "development",
      sameSite: "strict",
    });
    res.status(200).json({ message: "Logged out successfully" });
  } catch (error) {
    console.error("Error logging out user:", error.message);
    res.status(500).json({ error: "Server error during logout" });
  }
};


const getProfile = async (req, res) => {
  try {
    const user = await User.findById(req.user.id).select("-password").populate("clubs");
    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }

    const [memberships, rankStats] = await Promise.all([
      Membership.find({ user_id: req.user.id })
        .populate("club_id", "club_id club_name category description banner_path logo_path status")
        .sort({ join_date: -1 }),
      getGlobalRankStats(),
    ]);

    const summedClubXp = memberships.reduce(
      (sum, m) => sum + Math.max(0, Number(m.xp) || 0),
      0
    );
    const resolvedGlobalXp = memberships.length > 0 ? summedClubXp : Math.max(0, Number(user.xp) || 0);
    const resolvedGlobalTier = calculateGlobalTier(resolvedGlobalXp);

    if (user.xp !== resolvedGlobalXp || user.tier !== resolvedGlobalTier) {
      user.xp = resolvedGlobalXp;
      user.tier = resolvedGlobalTier;
      await user.save();
    }

    res.status(200).json({
      ...user.toObject(),
      xp: resolvedGlobalXp,
      tier: resolvedGlobalTier,
      memberships,
      rankStats,
    });
  } catch (error) {
    console.error("Error fetching profile:", error);
    return res.status(500).json({ message: "Server error" });
  }
};

const getRankStats = async (req, res) => {
  try {
    const [stats, leaderboard] = await Promise.all([
      getGlobalRankStats(),
      getGlobalLeaderboard(25),
    ]);
    return res.status(200).json({ success: true, data: stats, leaderboard });
  } catch (error) {
    console.error("Error fetching global rank stats:", error);
    return res.status(500).json({ success: false, message: "Server error" });
  }
};

const updateProfile = async (req, res) => {
  try {
    const { firstName, lastName, address, academicYear } = req.body || {};
    const updates = {};
    if (firstName !== undefined) updates.firstName = firstName;
    if (lastName !== undefined) updates.lastName = lastName;
    if (address !== undefined) updates.address = address;
    if (academicYear !== undefined) updates.academicYear = academicYear;

    const updated = await User.findByIdAndUpdate(
      req.user.id,
      { $set: updates },
      { new: true, runValidators: true }
    ).select("-password");

    if (!updated) {
      return res.status(404).json({ message: "User not found" });
    }
    return res.status(200).json({ message: "Profile updated successfully", user: updated });
  } catch (error) {
    console.error("Error updating profile:", error);
    return res.status(500).json({ message: error.message || "Server error" });
  }
};

const getXpHistory = async (req, res) => {
  try {
    const { clubId } = req.query;
    const filter = { userId: req.user.id };
    if (clubId) filter.clubId = clubId;

    const logs = await XpLog.find(filter)
      .populate("clubId", "club_id club_name")
      .sort({ createdAt: -1 })
      .limit(25);
    return res.status(200).json({ success: true, data: logs });
  } catch (error) {
    console.error("Error fetching XP history:", error);
    return res.status(500).json({ message: "Server error" });
  }
};

/** GET: http://localhost:4000/api/auth/generateOTP
 * @param: {
    "email": "cm4@gmail.com"
}
*/
const generate_OTP = async (req, res) => {
  try {
    const { email } = req.body;
    
    // Check if user exists before sending OTP
    const user = await User.findOne({ email });
    if (!user) return res.status(404).json({ error: "User not found" });

    const code = otpGenerator.generate(6, { lowerCaseAlphabets: false, upperCaseAlphabets: false, specialChars: false });
    
    // Store in centralized database instead of app.locals
    await OTP.create({ email, code });

    // TODO: Integrate your Nodemailer transporter here to email the code
    
    res.status(201).json({ message: "OTP generated and saved successfully", code }); // Remove 'code' in production
  } catch (error) {
    res.status(500).json({ error: "Failed to generate OTP" });
  }
};

/** POST: http://localhost:4000/api/auth/verifyOTP
 * @param: {
    "email": "ua@gmail.com",
    "code": "559375"
}
*/
const verifyOTP = async (req, res) => {
  try {
    const { email, code } = req.body;
    
    const validOtp = await OTP.findOne({ email, code });
    if (!validOtp) {
      return res.status(400).json({ error: "Invalid or expired OTP" });
    }

    // Clean up OTP after successful verification
    await OTP.deleteOne({ _id: validOtp._id });
    
    // Return a temporary token or flag to allow the client to proceed to password reset
    res.status(200).json({ message: "Verify Successfully!", canResetPassword: true });
  } catch (error) {
    res.status(500).json({ error: "Verification failed" });
  }
};

/** PUT: http://localhost:4000/api/auth/resetpwd
 * @param: {
  "email": "cm4@gmail.com",
  "password": "Ict@1234567"
}
*/
const resetPassword = async (req, res) => {
  try {
    const { email, password } = req.body;

    const user = await User.findOne({ email });
    if (!user) {
      return res.status(404).json({ error: "Username not Found" });
    }

    if (!validator.isStrongPassword(password)) {
      return res.status(500).json({ error: "Password not strong enough"});
    }

    const salt = await bcrypt.genSalt();
    const hashedPassword = await bcrypt.hash(password, salt);

    await User.updateOne(
      { email: user.email },
      { password: hashedPassword }
    );

    return res.status(201).json({ message: "Record Updated Successfully!" });
  } catch (error) {
    return res.status(500).json({ error: "Unable to reset password" });
  }
};



export { register, login, refreshToken, logout, getProfile, updateProfile, getXpHistory, getRankStats, generate_OTP, verifyOTP, resetPassword };