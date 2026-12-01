// Resolve date segments only within the active input's accessibility subtree.
function dateSegments(tree, backendDOMNodeId) {
    const roots = tree.nodes.filter(node => node.backendDOMNodeId === backendDOMNodeId);
    if (roots.length !== 1) throw new Error(`Expected one date AX root; found ${roots.length}`);
    const nodes = new Map(tree.nodes.map(node => [node.nodeId, node]));
    const pending = [roots[0]], visited = new Set(), segments = [];
    while (pending.length) {
        const node = pending.pop();
        if (visited.has(node.nodeId)) continue;
        visited.add(node.nodeId);
        if (node.role?.value === 'spinbutton') {
            const property = name => node.properties?.find(item => item.name === name)?.value?.value;
            segments.push({ name: node.name?.value, value: node.value?.value, backendDOMNodeId: node.backendDOMNodeId,
                focused: property('focused') ?? false, min: property('valuemin'), max: property('valuemax') });
        }
        for (const id of node.childIds || []) {
            const child = nodes.get(id);
            if (!child) throw new Error(`Missing AX child ${id}`);
            pending.push(child);
        }
    }
    const result = {};
    for (const [label, max] of [['month', 12], ['day', 31], ['year', 275760]]) {
        const matches = segments.filter(segment => segment.min === 1 && segment.max === max && segment.backendDOMNodeId);
        if (matches.length !== 1) throw new Error(`Expected one ${label} segment; found ${matches.length}: ${JSON.stringify(segments)}`);
        result[label] = matches[0];
    }
    if (new Set(Object.values(result).map(segment => segment.backendDOMNodeId)).size !== 3) throw new Error('Date segments do not have distinct DOM IDs');
    return result;
}
module.exports = { dateSegments };
