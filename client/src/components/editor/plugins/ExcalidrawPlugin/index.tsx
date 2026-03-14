/**
 * Excalidraw Plugin - handles Excalidraw diagram insertion
 */
import type { LexicalCommand } from 'lexical';

import { useLexicalComposerContext } from '@lexical/react/LexicalComposerContext';
import { $insertNodeToNearestRoot, $wrapNodeInElement } from '@lexical/utils';
import {
    $createParagraphNode,
    $isRootOrShadowRoot,
    $insertNodes,
    COMMAND_PRIORITY_EDITOR,
    createCommand,
} from 'lexical';
import { useEffect, useState } from 'react';

import {
    $createExcalidrawNode,
    ExcalidrawNode,
} from '@/components/editor/nodes/ExcalidrawNode';

export const INSERT_EXCALIDRAW_COMMAND: LexicalCommand<void> =
    createCommand('INSERT_EXCALIDRAW_COMMAND');

export default function ExcalidrawPlugin(): null {
    const [editor] = useLexicalComposerContext();

    useEffect(() => {
        if (!editor.hasNodes([ExcalidrawNode])) {
            throw new Error('ExcalidrawPlugin: ExcalidrawNode not registered on editor');
        }

        return editor.registerCommand(
            INSERT_EXCALIDRAW_COMMAND,
            () => {
                const excalidrawNode = $createExcalidrawNode();
                $insertNodes([excalidrawNode]);
                if ($isRootOrShadowRoot(excalidrawNode.getParentOrThrow())) {
                    $wrapNodeInElement(excalidrawNode, $createParagraphNode).selectEnd();
                }
                return true;
            },
            COMMAND_PRIORITY_EDITOR
        );
    }, [editor]);

    return null;
}

export { ExcalidrawNode };