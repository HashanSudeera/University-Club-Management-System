import User from "../models/User.js";
import bcrypt from "bcrypt";
import { defineAbilityFor, toUserProfileSubject } from "../rbac/ability.js";
import {
  CLOUDINARY_FOLDERS,
  uploadMulterFileToCloudinary,
  uploadImageValueToCloudinary,
  deleteReplacedAsset,
} from "../utils/cloudinary.js";

// Update user profile (scoped via CASL UserProfile ability)
export const updateUserProfile = async (req, res) => {
  try {
    const { firstName, lastName, phone, universityEmail, address, password } = req.body || {};
    const targetUserId = req.body?.userId || req.user?.id;

    if (!targetUserId) {
      return res.status(400).json({ message: "User ID is required" });
    }

    const ability = req.ability || defineAbilityFor(req.user);
    if (!ability.can("update", toUserProfileSubject(targetUserId))) {
      return res.status(403).json({ message: "Access denied: you can only update your own profile" });
    }

    const updateData = {};
    if (firstName !== undefined) updateData.firstName = String(firstName).trim();
    if (lastName !== undefined) updateData.lastName = String(lastName).trim();
    if (phone !== undefined) updateData.phone = String(phone).trim();
    if (universityEmail !== undefined) updateData.universityEmail = String(universityEmail).trim();
    if (address !== undefined) updateData.address = String(address).trim();

    if (password && password.trim() !== "") {
      if (password.trim().length < 8) {
        return res.status(400).json({ message: "Password must be at least 8 characters" });
      }
      const salt = await bcrypt.genSalt(10);
      updateData.password = await bcrypt.hash(password.trim(), salt);
    }

    const updatedUser = await User.findByIdAndUpdate(
      targetUserId,
      { $set: updateData },
      { new: true, runValidators: true }
    ).select("-password");

    if (!updatedUser) {
      return res.status(404).json({ message: "User not found" });
    }

    res.status(200).json({
      message: "Profile updated successfully!",
      user: updatedUser,
    });
  } catch (error) {
    console.error("Profile Update Error:", error);
    res.status(500).json({ message: "Server error. Please try again!" });
  }
};

// Get user profile details without password hash (scoped via CASL UserProfile ability)
export const getUserProfile = async (req, res) => {
  try {
    const targetUserId = req.params.userId;

    const ability = req.ability || defineAbilityFor(req.user);
    if (!ability.can("read", toUserProfileSubject(targetUserId))) {
      return res.status(403).json({ message: "Access denied: you can only view your own profile" });
    }

    const user = await User.findById(targetUserId).select("-password");
    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }

    res.status(200).json(user);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// Upload & save user profile photo (scoped via CASL UserProfile ability)
export const uploadProfilePhoto = async (req, res) => {
  try {
    const targetUserId = req.body?.userId || req.user?.id;
    if (!targetUserId) {
      return res.status(400).json({ message: "User ID is required" });
    }

    const ability = req.ability || defineAbilityFor(req.user);
    if (!ability.can("update", toUserProfileSubject(targetUserId))) {
      return res.status(403).json({ message: "Access denied: you can only update your own photo" });
    }

    if (!req.file && !req.body?.profilePhoto && !req.body?.photo) {
      return res.status(400).json({ message: "Please select an image file or provide an image URL" });
    }

    const existingUser = await User.findById(targetUserId).select("profilePhoto").lean();
    if (!existingUser) {
      return res.status(404).json({ message: "User not found" });
    }

    const photoPath = req.file
      ? await uploadMulterFileToCloudinary(req.file, CLOUDINARY_FOLDERS.USER_AVATAR)
      : await uploadImageValueToCloudinary(
          String(req.body.profilePhoto || req.body.photo).trim(),
          CLOUDINARY_FOLDERS.USER_AVATAR
        );

    const updatedUser = await User.findByIdAndUpdate(
      targetUserId,
      { $set: { profilePhoto: photoPath } },
      { new: true }
    ).select("-password");

    if (!updatedUser) {
      return res.status(404).json({ message: "User not found" });
    }

    await deleteReplacedAsset(existingUser.profilePhoto, updatedUser.profilePhoto);

    res.status(200).json({
      message: "Profile photo updated",
      photo: photoPath,
      profilePhoto: photoPath,
      user: updatedUser,
    });
  } catch (error) {
    console.error("Profile Photo Upload Error:", error);
    res.status(500).json({ message: error.message || "Could not upload profile photo" });
  }
};
