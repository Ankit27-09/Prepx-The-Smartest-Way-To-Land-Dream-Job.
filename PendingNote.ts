import mongoose, { Schema, Document as MongoDocument } from 'mongoose';

export interface IPendingNote extends MongoDocument {
    documentId: string;       // The document ID for /app/{documentId}
    content: string;          // AI-generated content to pre-populate
    title: string;            // Note title
    sourceType: string;       // 'video' | 'course' | 'manual'
    sourceId?: string;        // Video ID or Course ID if applicable
    userId?: string;          // User who requested the note
    createdAt: Date;
    expiresAt: Date;          // Auto-delete after expiry (cleanup)
}

const pendingNoteSchema = new Schema<IPendingNote>(
    {
        documentId: { type: String, required: true, unique: true, index: true },
        content: { type: String, required: true },
        title: { type: String, required: true },
        sourceType: { type: String, required: true, enum: ['video', 'course', 'manual'] },
        sourceId: { type: String },
        userId: { type: String },
        expiresAt: {
            type: Date,
            default: () => new Date(Date.now() + 24 * 60 * 60 * 1000), // 24 hours
            index: { expireAfterSeconds: 0 } // TTL index for auto-cleanup
        }
    },
    {
        timestamps: true,
    }
);

export const PendingNoteModel = mongoose.model<IPendingNote>('PendingNote', pendingNoteSchema);
