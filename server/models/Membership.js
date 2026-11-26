import mongoose from "mongoose";

const MembershipSchema = new mongoose.Schema({
  membership_id: {
    type: String,
    unique: true,
  },
  user_id: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "User",
    required: true,
  },
  club_id: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "Club",
    required: true,
  },
  club_role: {
    type: String,
    enum: ["Member", "Secretary", "Treasure", "President"],
    default: "Member",
  },
  xp: {
    type: Number,
    default: 0,
  },
  tier: {
    type: String,
    enum: ["Bronze", "Silver", "Gold"],
    default: "Bronze",
  },
  join_date: {
    type: Date,
    default: Date.now,
  },
});

MembershipSchema.pre("save", function () {
  const safeXp = Math.max(0, Number(this.xp) || 0);
  this.xp = safeXp;
  this.tier = safeXp >= 500 ? "Gold" : safeXp >= 200 ? "Silver" : "Bronze";
});

export default mongoose.model("Membership", MembershipSchema);
