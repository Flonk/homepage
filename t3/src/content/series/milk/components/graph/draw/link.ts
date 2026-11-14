const PARAM = 'node';

export const linked = () => new URLSearchParams(location.search).get(PARAM);
export const keepLinked = (id: string | null) => {
	const url = new URL(location.href);
	if (id) url.searchParams.set(PARAM, id);
	else url.searchParams.delete(PARAM);
	if (url.href !== location.href) history.replaceState(history.state, '', url);
};
