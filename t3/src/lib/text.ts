export function setText(el: Element, text: string): void {
	const only = el.firstChild;
	if (only && only === el.lastChild && only.nodeType === Node.TEXT_NODE) {
		const node = only as Text;
		if (node.data !== text) node.data = text;
	} else if (el.textContent !== text) {
		el.textContent = text;
	}
}
