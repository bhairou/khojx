import mongoose, { Schema, type Document, type Model, type Types } from "mongoose";

export interface IMatchLog extends Document {
  sourceItemId: Types.ObjectId;
  matchedItemId: Types.ObjectId;
  matchScore: number;
  imageSimilarity: number;
  textSimilarity: number;
  categoryMatch: number;
  contextProximity: number;
  usedVectorSearch: boolean;
  createdAt: Date;
}

const MatchLogSchema = new Schema<IMatchLog>(
  {
    sourceItemId: { type: Schema.Types.ObjectId, ref: "Item", required: true, index: true },
    matchedItemId: { type: Schema.Types.ObjectId, ref: "Item", required: true, index: true },
    matchScore: { type: Number, required: true },
    imageSimilarity: { type: Number, required: true },
    textSimilarity: { type: Number, required: true },
    categoryMatch: { type: Number, required: true },
    contextProximity: { type: Number, required: true },
    usedVectorSearch: { type: Boolean, default: false },
  },
  { timestamps: { createdAt: true, updatedAt: false } }
);

const MatchLog: Model<IMatchLog> =
  mongoose.models.MatchLog || mongoose.model<IMatchLog>("MatchLog", MatchLogSchema);

export default MatchLog;
