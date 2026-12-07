import mongoose, { Schema, type Document, type Model, type Types } from "mongoose";

export interface ICustodyEvent extends Document {
  itemId: Types.ObjectId;
  claimId?: Types.ObjectId;
  stage:
    | "reported"
    | "intake_desk"
    | "security_vault"
    | "verification_approved"
    | "handover_scheduled"
    | "handed_over"
    | "audit_note";
  fromParty: string;
  toParty: string;
  location: string;
  handledBy?: Types.ObjectId;
  handledByName: string;
  notes?: string;
  signatureCode?: string;
  timestamp: Date;
}

const CustodyEventSchema = new Schema<ICustodyEvent>(
  {
    itemId: {
      type: Schema.Types.ObjectId,
      ref: "Item",
      required: true,
      index: true,
    },
    claimId: { type: Schema.Types.ObjectId, ref: "Claim" },
    stage: {
      type: String,
      enum: [
        "reported",
        "intake_desk",
        "security_vault",
        "verification_approved",
        "handover_scheduled",
        "handed_over",
        "audit_note",
      ],
      required: true,
    },
    fromParty: { type: String, required: true, trim: true, maxlength: 120 },
    toParty: { type: String, required: true, trim: true, maxlength: 120 },
    location: { type: String, required: true, trim: true, maxlength: 160 },
    handledBy: { type: Schema.Types.ObjectId, ref: "User" },
    handledByName: { type: String, required: true, trim: true, maxlength: 100 },
    notes: { type: String, trim: true, maxlength: 600 },
    signatureCode: { type: String, trim: true, maxlength: 24 },
    timestamp: { type: Date, default: Date.now },
  },
  { timestamps: false }
);

const CustodyEvent: Model<ICustodyEvent> =
  mongoose.models.CustodyEvent ||
  mongoose.model<ICustodyEvent>("CustodyEvent", CustodyEventSchema);

export default CustodyEvent;
