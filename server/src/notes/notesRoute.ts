import { Router, Request, Response, NextFunction } from 'express';
import { prisma } from '../client';
import passport from 'passport';
import crypto from 'crypto';

const router = Router();

// Middleware for authenticated routes
const requireAuth = passport.authenticate('jwt', { session: false });

// Optional auth - doesn't fail if no token
const optionalAuth = (req: Request, res: Response, next: NextFunction) => {
    passport.authenticate('jwt', { session: false }, (err: Error | null, user: Express.User | false) => {
        if (user) {
            req.user = user;
        }
        next();
    })(req, res, next);
};

/**
 * Create a pending note that will be pre-populated when opened
 * POST /api/notes/pending
 */
router.post('/pending', requireAuth, async (req: Request, res: Response) => {
    try {
        const { content, title, sourceType, sourceId } = req.body;
        const userId = (req.user as { id: string })?.id;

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

        // Create pending note with 24-hour expiry
        const expiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000);

        const pendingNote = await prisma.pendingNote.create({
            data: {
                documentId,
                content,
                title,
                sourceType,
                sourceId,
                userId,
                expiresAt,
            },
        });

        console.log(`📝 Created pending note: ${documentId}`);

        res.status(201).json({
            documentId: pendingNote.documentId,
            url: `/notes/${pendingNote.documentId}`,
            expiresAt: pendingNote.expiresAt
        });
    } catch (error) {
        console.error('Error creating pending note:', error);
        res.status(500).json({ error: (error as Error).message });
    }
});

/**
 * Get a pending note by document ID
 * GET /api/notes/pending/:documentId
 */
router.get('/pending/:documentId', optionalAuth, async (req: Request, res: Response) => {
    try {
        const documentId = String(req.params.documentId);
        const userId = (req.user as { id: string })?.id;

        // Build query - if authenticated, check ownership
        const whereClause: { documentId: string; userId?: string } = { documentId };
        if (userId) {
            whereClause.userId = userId;
        }

        const pendingNote = await prisma.pendingNote.findFirst({
            where: whereClause,
        });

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
 * Delete pending note
 * DELETE /api/notes/pending/:documentId
 */
router.delete('/pending/:documentId', requireAuth, async (req: Request, res: Response) => {
    try {
        const documentId = String(req.params.documentId);
        const userId = (req.user as { id: string })?.id;

        const result = await prisma.pendingNote.deleteMany({
            where: { documentId, userId }
        });

        if (result.count === 0) {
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
