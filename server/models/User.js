import mongoose from "mongoose";
import getNextSequence from "../utils/generateId.js";

const userSchema = new mongoose.Schema(
  {
    user_id: {
      type: String,
      unique: true
    },
    firstName: {
      type: String,
      required: true
    },
    lastName: {
      type: String,
      required: true
    },
    phone: {
      type: String,
      required: false
    },
    universityEmail: {
      type: String,
      required: false
    },
    profilePhoto: {
      type: String,
      required: false
    },
    address: {
      type: String,
      required: true,
      trim: true
    },
    email: {
      type: String,
      required: true,
      unique: true
    },
    password: {
      type: String,
      required: true
    },
    role: {
      type: String,
      enum: ['Club Member', 'Club Admin', 'Uni Admin'],
      default: 'Club Member',
      required: true
    },
    academicYear: {
      type: String,
      required: true,
      enum: ['1st Year', '2nd Year', '3rd Year', '4th Year']
    },
    clubs: [{
      type: mongoose.Schema.Types.ObjectId, //club array
      ref: 'Club'
    }],
    xp: {
      type: Number,
      default: 0
    },
    tier: {
      type: String,
      enum: ['Bronze', 'Silver', 'Gold'],
      default: 'Bronze'
    }
  },
  { timestamps: true }
);

userSchema.pre("save", function () {
  const safeXp = Math.max(0, Number(this.xp) || 0);
  this.xp = safeXp;
  this.tier = safeXp >= 650 ? "Gold" : safeXp >= 350 ? "Silver" : "Bronze";
});

export default mongoose.model("User", userSchema);
