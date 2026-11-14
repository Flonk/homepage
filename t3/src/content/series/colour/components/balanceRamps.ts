import { lighten } from '../../../../lib/oklch';

export const TEMP_STOPS = ['#3d7bd9', '#9cc2ef', '#f2efe6', '#f3c27a', '#e08a2c'];
export const TINT_STOPS = ['#4f9f5a', '#a6cfa2', '#ece8e1', '#dcaad2', '#b0569f'];

export const ramp = (stops: string[], lift = 0) =>
	`linear-gradient(to right, ${stops.map((c) => (lift ? lighten(c, lift) : c)).join(', ')})`;
