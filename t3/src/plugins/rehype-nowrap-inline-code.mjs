const MAX_UNBROKEN = 24;

const textOf = (node) =>
	node.type === 'text' ? node.value : (node.children ?? []).map(textOf).join('');

const NBSP = ' ';

const replaceSpacesInText = (node) => {
	if (node.type === 'text' && typeof node.value === 'string') {
		node.value = node.value.replace(/ /g, NBSP);
	}
	for (const child of node.children ?? []) replaceSpacesInText(child);
};

const walk = (node, parent) => {
	if (node.type === 'element' && node.tagName === 'code') {
		const insidePre = parent?.type === 'element' && parent.tagName === 'pre';
		if (!insidePre) {
			if (textOf(node).length <= MAX_UNBROKEN) replaceSpacesInText(node);
			return;
		}
		return;
	}
	for (const child of node.children ?? []) walk(child, node);
};

export default function rehypeNowrapInlineCode() {
	return (tree) => walk(tree, null);
}
