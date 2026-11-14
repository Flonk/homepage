import built from '../../data/built/graph.json';
import type * as S from './schema';

export const graph = built.graph as unknown as S.Payload;
export const herd = built.herd as S.Beast[];
