import mongoose from 'mongoose';

const mediaSchema = new mongoose.Schema(
  {
    publicId: { type: String, required: true, trim: true },
    secureUrl: { type: String, required: true, trim: true }
  },
  { _id: false }
);

export default mediaSchema;
