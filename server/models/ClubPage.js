import mongoose from "mongoose";

const ClubSchema = new mongoose.Schema(
  {
    club_id: {
      type: String,
      unique: true,
      required: true
    },

    club_name: {
      type: String,
      required: true
    },
    clubadmin_id: {
        type: String,
        required: true 
    },

    category: {
      type: String,
      required: true
    },

    description: {
      type: String
    },

    logo_path: {
      type: String
    },

    banner_path: {
      type: String
    },

    
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true
    },

    
    status: {
      type: String,
      enum: ["pending", "approved", "rejected"],
      default: "pending"
    },

    isVisible: {
      type: Boolean,
      default: true
    },

    rejectionFeedback: {
      type: String,
      trim: true,
      default: ""
    },

    reviewedAt: {
      type: Date,
      default: null
    },

    membership: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Membership"
      }
    ],

    event: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Event"
      }
    ],

    announcement: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Announcement"
      }
    ],

    club_post: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: "ClubPost"
      }
    ],
    section_order: {
      type: [String],
      default: ["announcements", "events", "activities", "members"]
    },
    gamificationScore: {
      type: Number,
      default: 0
    },
    clubTier: {
      type: String,
      enum: ["Bronze Club", "Silver Club", "Gold Club", "Legend Club"],
      default: "Bronze Club"
    },
    scoreBreakdown: {
      memberPoints: { type: Number, default: 0 },
      eventPoints: { type: Number, default: 0 },
      activityPoints: { type: Number, default: 0 },
      memberRankPoints: { type: Number, default: 0 },
      memberCount: { type: Number, default: 0 },
      eventCount: { type: Number, default: 0 },
      activityCount: { type: Number, default: 0 },
      bronzeMembers: { type: Number, default: 0 },
      silverMembers: { type: Number, default: 0 },
      goldMembers: { type: Number, default: 0 }
    }
  },
  {
    timestamps: true
  }
);

export default mongoose.model("Club", ClubSchema);