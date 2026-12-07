import mongoose, { Schema, type Document, type Model, type Types } from "mongoose";

export interface IClaimAnswer {
  questionId?: string;
  question: string;
  answer: string;
  isMatched?: boolean;
}

export interface IClaim extends Document {
  itemId: Types.ObjectId;
  claimantId: Types.ObjectId;
  status:
    | "pending_review"
    | "verification_requested"
    | "verified"
    | "rejected"
    | "handover_scheduled"
    | "completed"
    | "cancelled";
  answers: IClaimAnswer[];
  additionalProof: string;
  proofImageUrl?: string;
  matchScore: number;
  reviewerId?: Types.ObjectId;
  reviewerNotes?: string;
  handoverCode?: string;
  handoverLocation?: string;
  handoverScheduledAt?: Date;
  handoverCompletedAt?: Date;
  supervisorName?: string;
  createdAt: Date;
  updatedAt: Date;
}

const ClaimAnswerSchema = new Schema<IClaimAnswer>(
  {
    questionId: { type: String },
    question: { type: String, required: true },
    answer: { type: String, required: true, maxlength: 500 },
    isMatched: { type: Boolean },
  },
  { _id: false }
);

const ClaimSchema = new Schema<IClaim>(
  {
    itemId: {
      type: Schema.Types.ObjectId,
      ref: "Item",
      required: true,
      index: true,
    },
    claimantId: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    status: {
      type: String,
      enum: [
        "pending_review",
        "verification_requested",
        "verified",
        "rejected",
        "handover_scheduled",
        "completed",
        "cancelled",
      ],
      default: "pending_review",
      index: true,
    },
    answers: { type: [ClaimAnswerSchema], default: [] },
    additionalProof: { type: String, required: true, trim: true, maxlength: 1500 },
    proofImageUrl: { type: String, trim: true },
    matchScore: { type: Number, default: 0, min: 0, max: 100 },
    reviewerId: { type: Schema.Types.ObjectId, ref: "User" },
    reviewerNotes: { type: String, trim: true, maxlength: 1000 },
    handoverCode: { type: String, trim: true, maxlength: 12 },
    handoverLocation: { type: String, trim: true, maxlength: 160 },
    handoverScheduledAt: { type: Date },
    handoverCompletedAt: { type: Date },
    supervisorName: { type: String, trim: true, maxlength: 100 },
  },
  { timestamps: true }
);

const Claim: Model<IClaim> =
  mongoose.models.Claim || mongoose.model<IClaim>("Claim", ClaimSchema);

export default Claim;
