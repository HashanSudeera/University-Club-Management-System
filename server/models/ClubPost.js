import mongoose from "mongoose";

const ClubPostSchema = new mongoose.Schema({
  post_id: {
    type: String,
    unique: true,
  },
  post_title: {
    type: String,
    required: true,
  },
  description: {
    type: String,
  },
  post_image: {
    type: String,
  },
  publish_date: {
    type: Date,
    default: Date.now,
  },
  commentsEnabled: {
    type: Boolean,
    default: true,
  },
  reactions: [
    {
      user_id: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
        required: true,
      },
      type: {
        type: String,
        enum: ["like", "love", "celebrate", "funny", "sad"],
        default: "like",
      },
    },
  ],
  comments: [
    {
      user_id: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
        required: true,
      },
      text: {
        type: String,
        required: true,
        trim: true,
      },
      createdAt: {
        type: Date,
        default: Date.now,
      },
    },
  ],
});

export default mongoose.model("ClubPost", ClubPostSchema);
