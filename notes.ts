import { Router, Request, Response } from 'express';
import { PendingNoteModel } from '../models/index.js';
import crypto from 'crypto';
import { requireAuth, optionalAuth } from '../middleware/auth.js';

const router = Router();

/**
 * Create a pending note that will be pre-populated when opened
 *
 * POST /api/notes/pending
 * Body: { content, title, sourceType, sourceId?, userId? }
 * Returns: { documentId, url }
 */
router.post('/pending', requireAuth, async (req: Request, res: Response) => {
    try {
        const { content, title, sourceType, sourceId } = req.body;
        const userId = (req as any).user._id;

        if (!content || !title || !sourceType) {
            res.status(400).json({
                error: 'Missing required fields: content, title, sourceType'
            });
            return;
        }

        // Generate unique document ID
        const timestamp = Date.now().toString(36);
        const random = crypto.randomBytes(4).toString('hex');
        const documentId = `${sourceType}-note-${timestamp}-${random}`;

        // Create pending note
        const pendingNote = await PendingNoteModel.create({
            documentId,
            content,
            title,
            sourceType,
            sourceId,
            userId,
        });

        console.log(`📝 Created pending note: ${documentId}`);

        res.status(201).json({
            documentId: pendingNote.documentId,
            url: `/app/${pendingNote.documentId}`,
            expiresAt: pendingNote.expiresAt
        });
    } catch (error) {
        console.error('Error creating pending note:', error);
        res.status(500).json({ error: (error as Error).message });
    }
});

/**
 * Get a pending note by document ID (internal use by Hocuspocus)
 *
 * GET /api/notes/pending/:documentId
 */
router.get('/pending/:documentId', optionalAuth, async (req: Request, res: Response) => {
    try {
        const { documentId } = req.params;
        const userId = (req as any).user?._id;

        // If user is authenticated, only allow access to their own notes
        let query: { documentId: string; userId?: string } = { documentId };
        if (userId) {
            query = { documentId, userId };
        }

        const pendingNote = await PendingNoteModel.findOne(query);

        if (!pendingNote) {
            res.status(404).json({ error: 'Pending note not found' });
            return;
        }

        res.json({
            documentId: pendingNote.documentId,
            content: pendingNote.content,
            title: pendingNote.title,
            sourceType: pendingNote.sourceType
        });
    } catch (error) {
        res.status(500).json({ error: (error as Error).message });
    }
});

/**
 * Delete pending note after it's been used (called by Hocuspocus hook)
 *
 * DELETE /api/notes/pending/:documentId
 */
router.delete('/pending/:documentId', requireAuth, async (req: Request, res: Response) => {
    try {
        const { documentId } = req.params;
        const userId = (req as any).user._id;

        const result = await PendingNoteModel.deleteOne({ documentId, userId });

        if (result.deletedCount === 0) {
            res.status(404).json({ error: 'Pending note not found' });
            return;
        }

        console.log(`🗑️ Deleted pending note: ${documentId}`);
        res.json({ message: 'Pending note deleted' });
    } catch (error) {
        res.status(500).json({ error: (error as Error).message });
    }
});

export default router;
