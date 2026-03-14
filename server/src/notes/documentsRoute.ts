import { Router, Request, Response } from 'express';
import { prisma } from '../client';
import passport from 'passport';

const router = Router();

// Middleware for authenticated routes
const requireAuth = passport.authenticate('jwt', { session: false });

/**
 * List user's documents
 * GET /api/documents
 */
router.get('/', requireAuth, async (req: Request, res: Response) => {
    try {
        const userId = (req.user as { id: string })?.id;

        const docs = await prisma.document.findMany({
            where: { userId },
            select: {
                id: true,
                name: true,
                createdAt: true,
                updatedAt: true,
            },
            orderBy: { updatedAt: 'desc' },
            take: 100,
        });

        res.json(docs);
    } catch (error) {
        res.status(500).json({ error: (error as Error).message });
    }
});

/**
 * Get document metadata by name
 * GET /api/documents/:name
 */
router.get('/:name', requireAuth, async (req: Request, res: Response) => {
    try {
        const userId = (req.user as { id: string })?.id;
        const { name } = req.params;

        const doc = await prisma.document.findFirst({
            where: {
                name: String(name),
                userId
            },
            select: {
                id: true,
                name: true,
                createdAt: true,
                updatedAt: true,
            },
        });

        if (!doc) {
            res.status(404).json({ error: 'Document not found' });
            return;
        }

        res.json(doc);
    } catch (error) {
        res.status(500).json({ error: (error as Error).message });
    }
});

/**
 * Delete document by name
 * DELETE /api/documents/:name
 */
router.delete('/:name', requireAuth, async (req: Request, res: Response) => {
    try {
        const userId = (req.user as { id: string })?.id;
        const { name } = req.params;

        const result = await prisma.document.deleteMany({
            where: {
                name: String(name),
                userId
            },
        });

        if (result.count === 0) {
            res.status(404).json({ error: 'Document not found' });
            return;
        }

        res.json({ message: 'Document deleted' });
    } catch (error) {
        res.status(500).json({ error: (error as Error).message });
    }
});

export default router;
