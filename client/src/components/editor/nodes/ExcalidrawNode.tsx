/**
 * Excalidraw Node for Lexical Editor
 */
import type {
    DOMConversionMap,
    DOMConversionOutput,
    DOMExportOutput,
    EditorConfig,
    LexicalEditor,
    LexicalNode,
    NodeKey,
    SerializedLexicalNode,
    Spread,
} from 'lexical';

import { $applyNodeReplacement, DecoratorNode } from 'lexical';
import * as React from 'react';
import { Suspense } from 'react';

const ExcalidrawComponent = React.lazy(() => import('@/components/editor/nodes/ExcalidrawComponent'));

export interface ExcalidrawPayload {
    data?: string; // JSON string of Excalidraw scene data
    key?: NodeKey;
}

export type SerializedExcalidrawNode = Spread<
    {
        data: string; // JSON string of Excalidraw scene data
    },
    SerializedLexicalNode
>;

function $convertExcalidrawElement(domNode: Node): null | DOMConversionOutput {
    const excalidrawElement = domNode as HTMLElement;
    if (excalidrawElement.tagName === 'DIV' && excalidrawElement.classList.contains('excalidraw')) {
        const data = excalidrawElement.getAttribute('data-json');
        if (data) {
            try {
                const parsedData = JSON.parse(data);
                const node = $createExcalidrawNode({ data });
                return { node };
            } catch (e) {
                console.error('Failed to parse Excalidraw data:', e);
                return null;
            }
        }
    }
    return null;
}

export class ExcalidrawNode extends DecoratorNode<React.JSX.Element> {
    __data: string; // JSON string of Excalidraw scene data

    static getType(): string {
        return 'excalidraw';
    }

    static clone(node: ExcalidrawNode): ExcalidrawNode {
        return new ExcalidrawNode(
            node.__data,
            node.__key
        );
    }

    static importJSON(serializedNode: SerializedExcalidrawNode): ExcalidrawNode {
        const { data } = serializedNode;
        return $createExcalidrawNode({
            data,
        });
    }

    static importDOM(): DOMConversionMap | null {
        return {
            div: (domNode: Node) => {
                if (domNode instanceof HTMLElement && domNode.classList.contains('excalidraw')) {
                    return {
                        conversion: $convertExcalidrawElement,
                        priority: 1,
                    };
                }
                return null;
            },
        };
    }

    constructor(
        data?: string,
        key?: NodeKey
    ) {
        super(key);
        this.__data = data || JSON.stringify({ elements: [], appState: {}, files: {} });
    }

    exportDOM(): DOMExportOutput {
        const element = document.createElement('div');
        element.setAttribute('class', 'excalidraw');
        element.setAttribute('data-json', this.__data);
        return { element };
    }

    exportJSON(): SerializedExcalidrawNode {
        return {
            data: this.getData(),
            type: 'excalidraw',
            version: 1,
        };
    }

    setData(data: string): void {
        const writable = this.getWritable();
        writable.__data = data;
    }

    getData(): string {
        return this.__data;
    }

    getParsedData(): any {
        try {
            return JSON.parse(this.__data);
        } catch (e) {
            console.error('Failed to parse Excalidraw data:', e);
            return { elements: [], appState: {}, files: {} };
        }
    }

    createDOM(config: EditorConfig): HTMLElement {
        const div = document.createElement('div');
        const theme = config.theme;
        const className = theme.excalidraw;
        if (className !== undefined) {
            div.className = className;
        }
        return div;
    }

    updateDOM(): false {
        return false;
    }

    decorate(_editor: LexicalEditor, config: EditorConfig): React.JSX.Element {
        return (
            <Suspense fallback={<div>Loading Excalidraw...</div>}>
                <ExcalidrawComponent
                    data={this.getParsedData()}
                    nodeKey={this.getKey()}
                />
            </Suspense>
        );
    }
}

export function $createExcalidrawNode(
    data?: string,
    key?: NodeKey
): ExcalidrawNode {
    const node = new ExcalidrawNode(data, key);
    return $applyNodeReplacement(node);
}

export function $isExcalidrawNode(
    node: LexicalNode | null | undefined
): node is ExcalidrawNode {
    return node instanceof ExcalidrawNode;
}