import { LexicalComposer } from '@lexical/react/LexicalComposer';
import { ToolbarContext } from '@/components/editor/context/ToolbarContext';
import Editor from '@/components/editor/Editor';
import { TableContext } from '@/components/editor/plugins/TablePlugin';
import TypingPerfPlugin from '@/components/editor/plugins/TypingPerfPlugin';
import PlaygroundEditorTheme from '@/components/editor/themes/PlaygroundEditorTheme';
import { PlaygroundNodes } from '@/components/editor/nodes';
import { useSettings } from '@/components/editor/context/SettingsContext';
import { CollaborationPlugin } from "@lexical/react/LexicalCollaborationPlugin";
import { HocuspocusProvider } from '@hocuspocus/provider'
import * as Y from "yjs";
import { useRef, useEffect, useCallback, useMemo, useState } from 'react';
import { LexicalCollaboration } from '@lexical/react/LexicalCollaborationContext';
import { type Provider } from "@lexical/yjs";
import { useParams, Navigate } from 'react-router-dom';
import { generateUsername } from "unique-username-generator";
import WEBSOCKET_CONFIG from '@/config/websocket';
import { useAuth } from '@/context/AuthContext';
import '@/styles/editor.css';

// Simple Navbar for the Editor (matches Lumina theme)
function EditorNavbar({ slug, connectedUsers, isOnline }: {
    slug?: string;
    connectedUsers: Array<{ clientId: number, user?: { name: string; color: string } }>;
    isOnline: boolean
}) {
    return (
        <nav className="sticky top-0 z-50 w-full border-b-2 border-[#E4D7B4] bg-[#F9F6EE]/95 backdrop-blur-xl">
            <div className="max-w-7xl mx-auto px-4 py-3 flex items-center justify-between">
                <div className="flex items-center gap-4">
                    <a href="/notes" className="text-xl font-bold bg-gradient-to-r from-[#335441] to-[#6B8F60] bg-clip-text text-transparent">Lumina</a>
                    <span className="text-[#A9B782] text-sm">/</span>
                    <span className="text-sm text-[#335441] font-medium truncate max-w-[200px]">
                        {slug || 'Untitled'}
                    </span>
                </div>
                <div className="flex items-center gap-3">
                    {/* Connection Status */}
                    <div className={`flex items-center gap-2 px-3 py-1 rounded-full text-xs font-medium ${isOnline
                        ? 'bg-[#335441]/10 text-[#335441]'
                        : 'bg-red-500/10 text-red-600'
                        }`}>
                        <span className={`w-2 h-2 rounded-full ${isOnline ? 'bg-[#46704A]' : 'bg-red-500'}`} />
                        {isOnline ? 'Connected' : 'Offline'}
                    </div>
                    {/* Connected Users */}
                    <div className="flex -space-x-2">
                        {connectedUsers.slice(0, 5).map((cu) => (
                            <div
                                key={cu.clientId}
                                className="w-8 h-8 rounded-full border-2 border-[#F9F6EE] flex items-center justify-center text-xs font-bold text-white"
                                style={{ backgroundColor: cu.user?.color || '#46704A' }}
                                title={cu.user?.name || 'Anonymous'}
                            >
                                {(cu.user?.name || 'A').charAt(0).toUpperCase()}
                            </div>
                        ))}
                        {connectedUsers.length > 5 && (
                            <div className="w-8 h-8 rounded-full border-2 border-[#F9F6EE] bg-[#EFE7D4] text-[#335441] flex items-center justify-center text-xs">
                                +{connectedUsers.length - 5}
                            </div>
                        )}
                    </div>
                </div>
            </div>
        </nav>
    );
}

// Wrapper component to handle slug validation
function CollaborationPageWrapper() {
    const { documentId } = useParams<{ documentId: string }>();

    // Validate slug length - redirect to error page if invalid
    if (documentId && (documentId.length < 1 || documentId.length > 50)) {
        return <Navigate to="/" replace />;
    }

    return <CollaborationPage slug={documentId} />;
}

function CollaborationPage({ slug }: { slug?: string }) {
    const {
        settings: { measureTypingPerf },
    } = useSettings();
    const { token } = useAuth();

    const providerRef = useRef<HocuspocusProvider | null>(null);
    const currentDocIdRef = useRef<string | null>(null);

    // Awareness state management
    const [connectedUsers, setConnectedUsers] = useState<Array<{ clientId: number, user?: any }>>([]);
    const [isOnline, setIsOnline] = useState<boolean>(true);
    const [currentUser] = useState({
        name: generateUsername("", 2, 15),
        color: `#${Math.floor(Math.random() * 16777215).toString(16).padStart(6, '0')}`,
        id: Math.floor(Math.random() * 1000000)
    });

    // Track current document ID for provider reuse (no cleanup - CollaborationPlugin manages provider)
    useEffect(() => {
        currentDocIdRef.current = slug || 'default';
    }, [slug]);

    const createWebsocketProvider = useCallback(
        (id: string, yjsDocMap: Map<string, Y.Doc>): Provider => {
            const docId = slug || id;

            // Return existing provider if already connected
            if (providerRef.current) {
                return providerRef.current as unknown as Provider;
            }

            // Get or create Yjs document
            let doc = yjsDocMap.get(id);
            if (!doc) {
                doc = new Y.Doc();
                yjsDocMap.set(id, doc);
            }

            // Create a standalone provider with awareness support and authentication
            const provider = new HocuspocusProvider({
                url: WEBSOCKET_CONFIG.url,
                name: docId,
                document: doc,
                token: token || undefined,
                // Listen for awareness updates
                onAwarenessUpdate: ({ states }) => {
                    setConnectedUsers(Array.from(states));
                },
                onAwarenessChange: ({ states }) => {
                    setConnectedUsers(Array.from(states));
                },
                // Connection status handlers
                onConnect: () => {
                    setIsOnline(true);
                },
                onDisconnect: () => {
                    setIsOnline(false);
                },
                onClose: () => {
                    setIsOnline(false);
                },
            });

            // Set initial awareness state for current user
            provider.setAwarenessField('user', {
                name: currentUser.name,
                color: currentUser.color,
                id: currentUser.id,
                timestamp: Date.now()
            });

            // Store provider reference
            providerRef.current = provider;
            currentDocIdRef.current = docId;

            return provider as unknown as Provider;
        },
        [slug, currentUser]
    );

    // Mouse movement tracking for awareness
    useEffect(() => {
        const handleMouseMove = (event: MouseEvent) => {
            if (providerRef.current) {
                providerRef.current.setAwarenessField('user', {
                    name: currentUser.name,
                    color: currentUser.color,
                    id: currentUser.id,
                    mouseX: event.clientX,
                    mouseY: event.clientY,
                    timestamp: Date.now()
                });
            }
        };

        document.addEventListener('mousemove', handleMouseMove);

        if (providerRef.current) {
            providerRef.current.setAwarenessField('user', {
                name: currentUser.name,
                color: currentUser.color,
                id: currentUser.id,
                timestamp: Date.now()
            });
        }

        return () => {
            document.removeEventListener('mousemove', handleMouseMove);
        };
    }, [currentUser]);

    const initialConfig = useMemo(() => ({
        editorState: null,
        namespace: 'Lumina',
        theme: PlaygroundEditorTheme,
        onError: (error: Error) => {
            console.error(error);
        },
        nodes: PlaygroundNodes,
    }), []);

    return (
        <div className="min-h-screen bg-[#F9F6EE]">
            <EditorNavbar slug={slug} connectedUsers={connectedUsers} isOnline={isOnline} />
            <LexicalCollaboration key={slug || 'default'}>
                <LexicalComposer initialConfig={initialConfig}>
                    <TableContext>
                        <ToolbarContext>
                            <div className="editor-shell">
                                <Editor />
                            </div>
                            {measureTypingPerf ? <TypingPerfPlugin /> : null}
                        </ToolbarContext>
                    </TableContext>
                    <CollaborationPlugin
                        id={slug || 'default'}
                        providerFactory={createWebsocketProvider}
                        shouldBootstrap={false}
                        username={currentUser.name}
                    />
                </LexicalComposer>
            </LexicalCollaboration>
        </div>
    );
}

export default CollaborationPageWrapper;
