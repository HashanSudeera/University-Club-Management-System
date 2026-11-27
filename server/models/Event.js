import mongoose from "mongoose";
const EventSchema = new mongoose.Schema({
  //

  event_id:{ 
      type: String,
      unique: true 
  },
  
  club_id: {
      type: String,
      required: true
  },
  title:{ 
      type: String,
      required: true 
  },
  date:{ 
      type: Date,
      required: true 
  },
  location:{ 
      type: String 
  },
  poster_path:{ 
      type: String 
  },
  capacity:{ 
      type: Number 
  },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
  },
    custom_fields: [
    {
      label: { type: String, required: true }, // e.g. "T-Shirt Size"
      fieldType: { type: String, default: "text" }, // "text" or "select"
      options: [String], // e.g. ["S", "M", "L", "XL"]
      required: { type: Boolean, default: false }
    }
  ],
  participants:[{ 
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User' 
  }], 
  status:{ 
      type: String, 
      enum: ['Ongoing', 'completed', 'postponed'], //
      default: 'Ongoing'
  },
  type:{ 
      type: String, 
      enum: ['open', 'register'] 
  }
}, { timestamps: true });

export default mongoose.model("Event", EventSchema);