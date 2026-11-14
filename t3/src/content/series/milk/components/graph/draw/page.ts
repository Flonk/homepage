export const searchOf = (figure: HTMLElement) =>
	figure.querySelector<HTMLDivElement>('.milk-search') ?? document.querySelector<HTMLDivElement>('[data-deck-tools] .milk-search');
export const focusOf = (e: Event): string | null | undefined => {
	const p = (e as CustomEvent).detail ?? {};
	return 'focus' in p ? (typeof p.focus === 'string' ? p.focus : null) : undefined;
};
