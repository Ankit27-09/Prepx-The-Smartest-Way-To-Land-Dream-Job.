/**
 * Excalidraw Component for Lexical Editor
 */
import type { NodeKey } from 'lexical';

import { useLexicalComposerContext } from '@lexical/react/LexicalComposerContext';
import { $getNodeByKey } from 'lexical';
import { exportToSvg } from '@excalidraw/excalidraw';
import * as React from 'react';
import { useCallback, useEffect, useRef, useState } from 'react';

// Dynamically import Excalidraw
const ExcalidrawWrapper = React.lazy(() => import('./ExcalidrawWrapper'));

interface ExcalidrawComponentProps {
    data: any;
    nodeKey: NodeKey;
}

export default function ExcalidrawComponent({
    data,
    nodeKey,
}: ExcalidrawComponentProps): JSX.Element {
    const [editor] = useLexicalComposerContext();
    const [isModalOpen, setIsModalOpen] = useState(false);
    const imageContainerRef = useRef<HTMLDivElement | null>(null);
    const [svgContent, setSvgContent] = useState<string | null>(null);

    // Extract elements, appState, and files from the data
    const { elements = [], appState = {}, files = {} } = data || {};

    const hasContent = elements.length > 0 && elements.some((el: any) => !el.isDeleted);

    // Generate SVG preview whenever data changes
    useEffect(() => {
        if (!hasContent) {
            setSvgContent(null);
            return;
        }

        const generateSvg = async () => {
            try {
                const svg = await exportToSvg({
                    elements,
                    appState: {
                        ...appState,
                        exportWithDarkMode: appState?.theme === 'dark',
                    },
                    files,
                });
                // Remove fixed width/height to make it responsive
                svg.removeAttribute('width');
                svg.removeAttribute('height');
                svg.setAttribute('style', 'width: 100%; height: 100%;');
                setSvgContent(svg.outerHTML);
            } catch (error) {
                console.error('Failed to export Excalidraw to SVG:', error);
            }
        };

        generateSvg();
    }, [elements, appState, files, hasContent]);

    const saveData = useCallback(
        (newElements: any, newAppState: any, newFiles: any) => {
            const newData = JSON.stringify({ elements: newElements, appState: newAppState, files: newFiles });
            editor.update(() => {
                const node = $getNodeByKey(nodeKey);
                if (node !== null) {
                    (node as any).setData(newData);
                }
            });
        },
        [editor, nodeKey]
    );

    const handleEditClick = useCallback(() => {
        setIsModalOpen(true);
    }, []);

    const handleClose = useCallback(() => {
        setIsModalOpen(false);
    }, []);

    const handleSave = useCallback(
        (newElements: any, newAppState: any, newFiles: any) => {
            saveData(newElements, newAppState, newFiles);
            setIsModalOpen(false);
        },
        [saveData]
    );

    const handleDelete = useCallback(() => {
        editor.update(() => {
            const node = $getNodeByKey(nodeKey);
            if (node !== null) {
                node.remove();
            }
        });
    }, [editor, nodeKey]);

    return (
        <div className="excalidraw-container" style={{ width: '100%' }}>
            <div
                onClick={handleEditClick}
                style={{
                    width: '100%',
                    minHeight: hasContent ? '300px' : '150px',
                    border: '1px dashed #ccc',
                    borderRadius: '8px',
                    cursor: 'pointer',
                    position: 'relative',
                    overflow: 'hidden',
                    backgroundColor: appState?.viewBackgroundColor || '#ffffff',
                }}
                className="excalidraw-preview"
                title="Click to edit Excalidraw diagram"
            >
                {hasContent && svgContent ? (
                    <div
                        ref={imageContainerRef}
                        style={{
                            width: '100%',
                            height: '100%',
                            minHeight: '300px',
                            padding: '10px',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                        }}
                        dangerouslySetInnerHTML={{ __html: svgContent }}
                    />
                ) : (
                    <div style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        height: '100%',
                        minHeight: '150px',
                    }}>
                        <div style={{ textAlign: 'center' }}>
                            <svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="#999" strokeWidth="1.5" style={{ marginBottom: '8px' }}>
                                <path d="M12 19l7-7 3 3-7 7-3-3z" />
                                <path d="M18 13l-1.5-7.5L2 2l3.5 14.5L13 18l5-5z" />
                                <path d="M2 2l7.586 7.586" />
                                <circle cx="11" cy="11" r="2" />
                            </svg>
                            <div style={{ fontSize: '14px', color: '#666', fontWeight: 500 }}>
                                Click to create Excalidraw diagram
                            </div>
                        </div>
                    </div>
                )}
            </div>

            {isModalOpen && (
                <React.Suspense fallback={<div>Loading editor...</div>}>
                    <ExcalidrawWrapper
                        initialElements={elements}
                        initialAppState={appState}
                        initialFiles={files}
                        isShown={isModalOpen}
                        onClose={handleClose}
                        onDelete={handleDelete}
                        onSave={handleSave}
                    />
                </React.Suspense>
            )}
        </div>
    );
}