import { Server } from '@hocuspocus/server';
import { Redis } from '@hocuspocus/extension-redis';
import { Database } from '@hocuspocus/extension-database';
import jwt from 'jsonwebtoken';
import { Server as HttpServer } from 'http';
import { config } from '../config/index.js';
import { DocumentModel, PendingNoteModel } from '../models/index.js';

export function createHocuspocusServer(options?: { server?: HttpServer }) {
    const { server: httpServer } = options || {};

    const server = new Server({
        name: 'lumina-collab',
        // @ts-ignore - Hocuspocus server option is missing from types but supported
        server: httpServer,
        port: httpServer ? undefined : config.port,
        debounce: config.hocuspocus.debounce,
        maxDebounce: config.hocuspocus.maxDebounce,

        // Verify server starts correctly
        async onListen({ port }) {
            console.log(`✅ Hocuspocus WebSocket server listening on port ${port}`);
        },

        // Authenticate users and extract userId from JWT
        async onAuthenticate({ token }) {
            if (!token) {
                console.log('⚠️ No token provided, allowing anonymous access');
                return { userId: null };
            }

            try {
                const decoded = jwt.verify(token, config.jwtSecret) as { sub: string };
                console.log(`🔐 Authenticated user: ${decoded.sub}`);
                return { userId: decoded.sub };
            } catch (error) {
                console.log('⚠️ Invalid token, allowing anonymous access');
                return { userId: null };
            }
        },

        // Check for pending notes and pre-populate
        async onLoadDocument({ documentName, document }) {
            try {
                // Check if there's a pending note for this document
                const pendingNote = await PendingNoteModel.findOne({ documentId: documentName });

                if (pendingNote && document.share.size === 0) {
                    // Document is empty and we have pending content - pre-populate!
                    console.log(`📝 Pre-populating document: ${documentName}`);

                    // Get the root shared type (for Lexical/Yjs collaboration)
                    const xmlFragment = document.getXmlFragment('root');

                    // Create a simple text structure for Lexical to render
                    // The content will be inserted as a paragraph
                    const text = document.getText('default');
                    text.insert(0, pendingNote.content);

                    // Delete the pending note so it's not used again
                    await PendingNoteModel.deleteOne({ documentId: documentName });
                    console.log(`✅ Pre-populated and cleaned up pending note: ${documentName}`);
                }
            } catch (error) {
                console.error(`❌ Error in onLoadDocument for ${documentName}:`, error);
            }

            return document;
        },

        extensions: [
            // Redis for real-time sync (Hot Layer)
            new Redis({
                host: config.redis.host,
                port: config.redis.port,
                options: config.redis.password ? { password: config.redis.password } : undefined,
                prefix: config.hocuspocus.prefix,
            }),

            // MongoDB for persistence (Cold Layer)
            new Database({
                fetch: async ({ documentName }) => {
                    try {
                        const doc = await DocumentModel.findOne({ name: documentName });
                        if (doc?.data) {
                            console.log(`📖 Fetched document: ${documentName}`);
                            return new Uint8Array(doc.data);
                        }
                        console.log(`📄 New document: ${documentName}`);
                        return null;
                    } catch (error) {
                        console.error(`❌ Error fetching document ${documentName}:`, error);
                        return null;
                    }
                },
                store: async ({ documentName, state, context }) => {
                    try {
                        const userId = (context as any)?.userId || null;
                        await DocumentModel.findOneAndUpdate(
                            { name: documentName },
                            {
                                name: documentName,
                                data: Buffer.from(state),
                                ...(userId && { userId })
                            },
                            { upsert: true, new: true }
                        );
                        console.log(`💾 Saved document: ${documentName} (user: ${userId || 'anonymous'})`);
                    } catch (error) {
                        console.error(`❌ Error saving document ${documentName}:`, error);
                    }
                },
            }),
        ],

        async onConnect(data) {
            console.log(`👤 User connected to: ${data.documentName}`);
        },

        async onDisconnect(data) {
            console.log(`👋 User disconnected from: ${data.documentName}`);
        },
    });

    return server;
}
