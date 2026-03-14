import { Server, onListenPayload, onAuthenticatePayload, onLoadDocumentPayload, onConnectPayload, onDisconnectPayload } from '@hocuspocus/server';
import { Database, DatabaseConfiguration } from '@hocuspocus/extension-database';
import jwt from 'jsonwebtoken';
import { prisma } from '../client';
import notesConfig from './notesConfig';
import { Doc } from 'yjs';

interface JWTPayload {
    id: string;
    email?: string;
}

interface ConnectionData {
    documentName: string;
}

export function createHocuspocusServer() {
    const hocuspocusServer = new Server({
        name: 'prepx-collab',
        port: notesConfig.wsPort,
        debounce: notesConfig.hocuspocus.debounce,
        maxDebounce: notesConfig.hocuspocus.maxDebounce,

        // Log when server starts
        async onListen({ port }: onListenPayload) {
            console.log(`✅ Hocuspocus WebSocket server listening on port ${port}`);
        },

        // Authenticate users via JWT
        async onAuthenticate({ token }: onAuthenticatePayload) {
            if (!token) {
                console.log('⚠️ No token provided, allowing anonymous access');
                return { userId: null };
            }

            try {
                const decoded = jwt.verify(token, notesConfig.jwtSecret) as JWTPayload;
                console.log(`🔐 Authenticated user: ${decoded.id}`);
                return { userId: decoded.id };
            } catch (error) {
                console.log('⚠️ Invalid token, allowing anonymous access');
                return { userId: null };
            }
        },

        // Pre-populate document with pending note content
        async onLoadDocument({ documentName, document }: onLoadDocumentPayload) {
            try {
                // Check for pending note
                const pendingNote = await prisma.pendingNote.findUnique({
                    where: { documentId: documentName }
                });

                if (pendingNote && document.share.size === 0) {
                    // Document is empty and we have pending content
                    console.log(`📝 Pre-populating document: ${documentName}`);

                    // Insert pending content as text
                    const text = document.getText('default');
                    text.insert(0, pendingNote.content);

                    // Delete pending note after use
                    await prisma.pendingNote.delete({
                        where: { documentId: documentName }
                    });
                    console.log(`✅ Pre-populated and cleaned up pending note: ${documentName}`);
                }
            } catch (error) {
                console.error(`❌ Error in onLoadDocument for ${documentName}:`, error);
            }

            return document;
        },

        extensions: [
            // Database persistence with Prisma
            new Database({
                fetch: async ({ documentName }: { documentName: string }) => {
                    try {
                        const doc = await prisma.document.findUnique({
                            where: { name: documentName }
                        });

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
                store: async ({ documentName, state, context }: { documentName: string; state: Uint8Array; context: Record<string, unknown> }) => {
                    try {
                        const userId = (context as { userId?: string })?.userId || null;

                        await prisma.document.upsert({
                            where: { name: documentName },
                            create: {
                                name: documentName,
                                data: Buffer.from(state),
                                userId,
                            },
                            update: {
                                data: Buffer.from(state),
                                ...(userId && { userId }),
                            },
                        });

                        console.log(`💾 Saved document: ${documentName} (user: ${userId || 'anonymous'})`);
                    } catch (error) {
                        console.error(`❌ Error saving document ${documentName}:`, error);
                    }
                },
            }),
        ],

        async onConnect(data: onConnectPayload) {
            console.log(`👤 User connected to: ${data.documentName}`);
        },

        async onDisconnect(data: onDisconnectPayload) {
            console.log(`👋 User disconnected from: ${data.documentName}`);
        },
    });

    return hocuspocusServer;
}

export default createHocuspocusServer;
