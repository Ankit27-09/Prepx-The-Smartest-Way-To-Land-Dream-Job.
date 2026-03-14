/**
 * Excalidraw Wrapper Component (Modal-based)
 */
import type { 
    AppState, 
    BinaryFiles, 
    ExcalidrawImperativeAPI, 
    ExcalidrawInitialDataState 
} from '@excalidraw/excalidraw/types';

import { Excalidraw } from '@excalidraw/excalidraw';
import '@excalidraw/excalidraw/index.css';
import { isDOMNode } from 'lexical';
import * as React from 'react';
import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';

interface ExcalidrawWrapperProps {
    initialElements: ExcalidrawInitialDataState['elements'];
    initialAppState: AppState;
    initialFiles: BinaryFiles;
    isShown?: boolean;
    onClose: () => void;
    onDelete: () => void;
    onSave: (
        elements: ExcalidrawInitialDataState['elements'],
        appState: Partial<AppState>,
        files: BinaryFiles,
    ) => void;
}

const ExcalidrawWrapper: React.FC<ExcalidrawWrapperProps> = ({
    initialElements,
    initialAppState,
    initialFiles,
    isShown = false,
    onClose,
    onDelete,
    onSave,
}) => {
    const excaliDrawModelRef = useRef<HTMLDivElement>(null);
    const [excalidrawAPI, setExcalidrawAPI] = useState<ExcalidrawImperativeAPI | null>(null);
    const [elements, setElements] = useState<ExcalidrawInitialDataState['elements']>(initialElements);
    const [files, setFiles] = useState<BinaryFiles>(initialFiles);

    useEffect(() => {
        excaliDrawModelRef.current?.focus();
    }, []);

    useEffect(() => {
        let modalOverlayElement: HTMLElement | null = null;
        const clickOutsideHandler = (event: MouseEvent) => {
            const target = event.target;
            if (
                excaliDrawModelRef.current !== null &&
                isDOMNode(target) &&
                !excaliDrawModelRef.current.contains(target)
            ) {
                onDelete();
            }
        };

        if (excaliDrawModelRef.current !== null) {
            modalOverlayElement = excaliDrawModelRef.current?.parentElement;
            modalOverlayElement?.addEventListener('click', clickOutsideHandler);
        }

        return () => {
            modalOverlayElement?.removeEventListener('click', clickOutsideHandler);
        };
    }, [onDelete]);

    useLayoutEffect(() => {
        const currentModalRef = excaliDrawModelRef.current;
        const onKeyDown = (event: KeyboardEvent) => {
            if (event.key === 'Escape') {
                onDelete();
            }
        };
        currentModalRef?.addEventListener('keydown', onKeyDown);
        return () => {
            currentModalRef?.removeEventListener('keydown', onKeyDown);
        };
    }, [elements, files, onDelete]);

    const save = () => {
        if (elements?.some((el) => !el.isDeleted)) {
            const appState = excalidrawAPI?.getAppState();
            // We only need a subset of the state
            const partialState: Partial<AppState> = {
                exportBackground: appState?.exportBackground,
                exportScale: appState?.exportScale,
                exportWithDarkMode: appState?.theme === 'dark',
                isBindingEnabled: appState?.isBindingEnabled,
                isLoading: appState?.isLoading,
                name: appState?.name,
                theme: appState?.theme,
                viewBackgroundColor: appState?.viewBackgroundColor,
                viewModeEnabled: appState?.viewModeEnabled,
                zenModeEnabled: appState?.zenModeEnabled,
                zoom: appState?.zoom,
            };
            onSave(elements, partialState, files);
        } else {
            // delete node if the scene is clear
            onDelete();
        }
    };

    const onChange = (
        els: ExcalidrawInitialDataState['elements'],
        _: AppState,
        fls: BinaryFiles,
    ) => {
        setElements(els);
        setFiles(fls);
    };

    if (!isShown) {
        return null;
    }

    return createPortal(
        <div
            className="ExcalidrawModal__modalBackground"
            ref={excaliDrawModelRef}
            style={{
                position: 'fixed',
                top: 0,
                left: 0,
                width: '100%',
                height: '100%',
                backgroundColor: 'rgba(0, 0, 0, 0.5)',
                zIndex: 1000,
                display: 'flex',
                flexDirection: 'column',
            }}>
            <div className="ExcalidrawModal__row" style={{ display: 'flex', justifyContent: 'flex-end', padding: '10px' }}>
                <div className="ExcalidrawModal__toolbar" style={{ display: 'flex', gap: '10px' }}>
                    <button
                        className="ExcalidrawModal__icon ExcalidrawModal__discard"
                        onClick={onClose}
                        style={{
                            padding: '8px 16px',
                            backgroundColor: '#f0f0f0',
                            border: '1px solid #ccc',
                            borderRadius: '4px',
                            cursor: 'pointer',
                        }}
                    >
                        Cancel
                    </button>
                    <button
                        className="ExcalidrawModal__icon ExcalidrawModal__save"
                        onClick={save}
                        style={{
                            padding: '8px 16px',
                            backgroundColor: '#4f90ff',
                            color: 'white',
                            border: 'none',
                            borderRadius: '4px',
                            cursor: 'pointer',
                        }}
                    >
                        Save
                    </button>
                </div>
            </div>
            <div style={{ flex: 1, minHeight: 0 }}>
                <Excalidraw
                    onChange={onChange}
                    initialData={{
                        elements: initialElements,
                        appState: initialAppState,
                        files: initialFiles,
                    }}
                    ref={(api: ExcalidrawImperativeAPI) => setExcalidrawAPI(api)}
                />
            </div>
        </div>,
        document.body,
    );
};

export default ExcalidrawWrapper;