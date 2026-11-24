import Club from "../models/ClubPage.js";
import ClubPost from "../models/ClubPost.js";
import getNextSequence from "../utils/generateId.js";
import mongoose from "mongoose";

export const createClub = async (req, res) => {
  try {

    const {
      club_name,
      category,
      description,
      logo_path,
      banner_path
    } = req.body;

    // 1. Validate required fields
    if (!club_name || !category) {
      return res.status(400).json({
        success: false,
        message: "Club name and category are required"
      });
    }

    // 2. Generate custom club ID
    const clubId = await getNextSequence("club_id", "CLB");

    // 3. Create club
    const club = await Club.create({
      club_id: clubId,
      club_name,
      category,
      description,
      logo_path,
      banner_path,

      // Logged-in user
      createdBy: req.user.id,

      // Default status
      status: "pending"
    });

    // 4. Send response
    res.status(201).json({
      success: true,
      message: "Club created successfully and sent for approval",
      data: club
    });

  } catch (error) {

    console.error("Error creating club:", error);

    res.status(500).json({
      success: false,
      message: "Server error"
    });
  }
};



export const getClubById = async (req, res) => {
  try {
    const { id } = req.params;

    // Supports finding by MongoDB _id OR your custom club_id (e.g., "CLB001")
    const query = mongoose.Types.ObjectId.isValid(id)
      ? { _id: id }
      : { club_id: id };

    const club = await Club.findOne(query)
      .populate("createdBy", "name email")
      .populate("membership")
      .populate("event")
      .populate("announcement")
      .populate("club_post");

    if (!club) {
      return res.status(404).json({ message: "Club not found" });
    }

    res.status(200).json(club);
  } catch (error) {
    res.status(500).json({ message: "Server error", error: error.message });
  }
};


/** POST: http://localhost:4000/api/clubs/CLB-0001/posts
 * @param: {
  "post_title": "Robotics Workshop Highlights",
  "description": "Thank you to everyone who joined our embedded systems and Arduino workshop!",
  "post_image": "https://example.com/posts/robotics-workshop.jpg"
}
*/
export const uploadClubPost = async (req, res) => {
  try {
    const body = req.body || {};
    const clubIdentifier = req.params.id || req.params.clubId || body.club_id;
    const { post_title, description, post_image, publish_date } = body;
    const imagePath = req.file ? req.file.path : post_image;

    // 1. Validate required fields
    if (!clubIdentifier) {
      return res.status(400).json({
        success: false,
        message: "Club ID is required"
      });
    }

    if (!post_title || !post_title.trim()) {
      return res.status(400).json({
        success: false,
        message: "Post title is required"
      });
    }

    // 2. Find the club by MongoDB _id or custom club_id
    const query = mongoose.Types.ObjectId.isValid(clubIdentifier)
      ? { _id: clubIdentifier }
      : { club_id: clubIdentifier };

    const club = await Club.findOne(query);
    if (!club) {
      return res.status(404).json({
        success: false,
        message: "Club not found"
      });
    }

    // 3. Generate custom post ID and create ClubPost
    const postId = await getNextSequence("post_id", "PST");

    const newPost = await ClubPost.create({
      post_id: postId,
      post_title: post_title.trim(),
      description,
      post_image: imagePath,
      ...(publish_date && { publish_date })
    });

    // 4. Link post to the club's club_post array
    club.club_post.push(newPost._id);
    await club.save();

    // 5. Send response
    res.status(201).json({
      success: true,
      message: "Club post uploaded successfully",
      data: newPost
    });
  } catch (error) {
    console.error("Error uploading club post:", error);

    res.status(500).json({
      success: false,
      message: "Server error",
      error: error.message
    });
  }
};