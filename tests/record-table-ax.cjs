// Resolve a unique Chromium date segment from the accessible spinbuttons.
function dateSegment(segments, label) {
    const matches = segments.filter(segment => {
        const words = (segment.name || '').trim().toLowerCase().split(/\s+/);
        return segment.backendDOMNodeId && (words.length === 1 || words.length === 2) && words.every(word => word === label.toLowerCase());
    });
    if (matches.length !== 1) throw new Error(`Expected one ${label} segment; found ${matches.length}: ${JSON.stringify(segments)}`);
    return matches[0];
}
module.exports = { dateSegment };
