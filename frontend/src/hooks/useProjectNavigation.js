/* ──────────────────────────────────────────────────────────
   useProjectNavigation
   Manages the map explorer state: current root node,
   selected node, path stack (breadcrumbs), and project
   loading.
   ────────────────────────────────────────────────────────── */

import { useState, useCallback, useMemo } from 'react';
import mockProjectTree from '../data/mockProjectTree';
import { getWorkspaceTree } from '../services/api';

function findNodeByPath(node, path) {
    if (!node || !path) return null;
    if (node.path === path) return node;
    if (node.children) {
        for (const child of node.children) {
            const match = findNodeByPath(child, path);
            if (match) return match;
        }
    }
    return null;
}

/**
 * @returns {{
 *   tree:          object|null,
 *   currentRoot:   object|null,
 *   selectedNode:  object|null,
 *   pathStack:     object[],
 *   isLoaded:      boolean,
 *   loadProject:   () => void,
 *   selectNode:    (node: object) => void,
 *   drillInto:     (node: object) => void,
 *   navigateTo:    (depth: number) => void,
 * }}
 */
export default function useProjectNavigation() {
    const [tree, setTree] = useState(null);
    const [currentRoot, setCurrentRoot] = useState(null);
    const [selectedNode, setSelectedNode] = useState(null);
    const [pathStack, setPathStack] = useState([]);

    const [workspaceId, setWorkspaceId] = useState(null);

    const isLoaded = tree !== null;

    // ── Load the loaded project tree and workspace id ──
    const loadProject = useCallback((payload) => {
        let loadedTree = null;
        let wsId = null;
        if (payload?.tree) {
            loadedTree = payload.tree;
            wsId = payload.workspaceId;
        } else {
            // fallback for old structure
            loadedTree = payload || mockProjectTree;
        }

        setTree(loadedTree);
        setWorkspaceId(wsId);
        setCurrentRoot(loadedTree);
        setSelectedNode(loadedTree);
        setPathStack([loadedTree]);
    }, []);

    // ── Select a node (show in detail panel) ────────────────────
    const selectNode = useCallback((node) => {
        setSelectedNode(node);
    }, []);

    // ── Drill into a folder (zoom the map to its children) ──────
    const drillInto = useCallback((node) => {
        if (node.type !== 'folder' || !node.children?.length) return;
        setCurrentRoot(node);
        setSelectedNode(node);
        setPathStack((prev) => {
            // If the node is already in the stack, slice to it
            const existingIdx = prev.findIndex((n) => n.id === node.id);
            if (existingIdx >= 0) return prev.slice(0, existingIdx + 1);
            return [...prev, node];
        });
    }, []);

    // ── Navigate to a specific depth in the breadcrumb path ─────
    const navigateTo = useCallback(
        (depth) => {
            setPathStack((prev) => {
                const newStack = prev.slice(0, depth + 1);
                const target = newStack[newStack.length - 1];
                setCurrentRoot(target);
                setSelectedNode(target);
                return newStack;
            });
        },
        [],
    );

    // ── Reload current workspace tree (e.g. after patch/rollback) ──
    const reloadWorkspace = useCallback(async () => {
        if (!workspaceId) return;
        const freshTree = await getWorkspaceTree(workspaceId);
        setTree(freshTree);
        setCurrentRoot((prev) => findNodeByPath(freshTree, prev?.path) || freshTree);
        setSelectedNode((prev) => findNodeByPath(freshTree, prev?.path) || freshTree);
        setPathStack((prev) => {
            const next = prev.map((n) => findNodeByPath(freshTree, n.path)).filter(Boolean);
            return next.length ? next : [freshTree];
        });
    }, [workspaceId]);

    // ── Breadcrumb items ────────────────────────────────────────
    const breadcrumbs = useMemo(
        () => pathStack.map((node, i) => ({ ...node, depth: i })),
        [pathStack],
    );

    return {
        tree,
        currentRoot,
        selectedNode,
        pathStack,
        breadcrumbs,
        isLoaded,
        workspaceId,
        loadProject,
        reloadWorkspace,
        selectNode,
        drillInto,
        navigateTo,
    };
}
