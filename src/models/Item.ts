import mongoose, { Schema, type Document, type Model, type Types } from "mongoose";

export interface IVerificationQuestion {
  _id?: Types.ObjectId;
  question: string;
  expectedAnswerHash?: string;
  hint?: string;
}

export interface IDetectedObject {
  label: string;
  confidence: number;
}

export interface IItem extends Document {
  type: "lost" | "found";
  title: string;
  description: string;
  category: string;
  location: string;
  building?: string;
  incidentDate: Date;
  dateReported: Date;
  imageUrl?: string;
  status:
    | "open"
    | "matched"
    | "claim_pending"
    | "verified"
    | "handed_over"
    | "closed"
    | "archived";
  reportedBy: Types.ObjectId;
  custodyHolder: "reporter" | "campus_security" | "student_affairs" | "owner";
  verificationQuestions: IVerificationQuestion[];
  privateIdentifyingNotes?: string;
  color?: string;
  brand?: string;
  serialLast4?: string;
  tags: string[];
  isPublished: boolean;
  // ML fields
  textEmbedding?: number[];
  imageEmbedding?: number[];
  detectedObjects: IDetectedObject[];
  suggestedCategory?: string;
  mlStatus: "pending" | "ready" | "partial" | "failed";
  mlInferenceMs?: number;
  mlProcessedAt?: Date;
  createdAt: Date;
  updatedAt: Date;
}

const VerificationQuestionSchema = new Schema<IVerificationQuestion>(
  {
    question: { type: String, required: true, trim: true, maxlength: 240 },
    expectedAnswerHash: { type: String, select: false },
    hint: { type: String, trim: true, maxlength: 140 },
  },
  { _id: true }
);

const DetectedObjectSchema = new Schema<IDetectedObject>(
  {
    label: { type: String, required: true, trim: true },
    confidence: { type: Number, required: true },
  },
  { _id: false }
);

const ItemSchema = new Schema<IItem>(
  {
    type: {
      type: String,
      enum: ["lost", "found"],
      required: true,
      index: true,
    },
    title: { type: String, required: true, trim: true, maxlength: 140 },
    description: { type: String, required: true, trim: true, maxlength: 2000 },
    category: { type: String, required: true, trim: true, index: true },
    location: { type: String, required: true, trim: true, index: true },
    building: { type: String, trim: true, maxlength: 100 },
    incidentDate: { type: Date, required: true },
    dateReported: { type: Date, default: Date.now },
    imageUrl: { type: String, trim: true },
    status: {
      type: String,
      enum: [
        "open",
        "matched",
        "claim_pending",
        "verified",
        "handed_over",
        "closed",
        "archived",
      ],
      default: "open",
      index: true,
    },
    reportedBy: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    custodyHolder: {
      type: String,
      enum: ["reporter", "campus_security", "student_affairs", "owner"],
      default: "reporter",
    },
    verificationQuestions: {
      type: [VerificationQuestionSchema],
      default: [],
    },
    privateIdentifyingNotes: {
      type: String,
      trim: true,
      maxlength: 1000,
      select: false,
    },
    color: { type: String, trim: true, maxlength: 50 },
    brand: { type: String, trim: true, maxlength: 60 },
    serialLast4: { type: String, trim: true, maxlength: 12, select: false },
    tags: { type: [String], default: [] },
    isPublished: { type: Boolean, default: true },
    // ML embeddings & inference metadata
    textEmbedding: { type: [Number], select: false },
    imageEmbedding: { type: [Number], select: false },
    detectedObjects: { type: [DetectedObjectSchema], default: [] },
    suggestedCategory: { type: String, trim: true },
    mlStatus: {
      type: String,
      enum: ["pending", "ready", "partial", "failed"],
      default: "pending",
    },
    mlInferenceMs: { type: Number },
    mlProcessedAt: { type: Date },
  },
  { timestamps: true }
);

ItemSchema.index({ title: "text", description: "text", location: "text", category: "text" });

const Item: Model<IItem> =
  mongoose.models.Item || mongoose.model<IItem>("Item", ItemSchema);

export default Item;
