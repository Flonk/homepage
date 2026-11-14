import type { How, HowPage, Sourcing } from '../schema';
import { page as processingPage } from './Processing';

export type Told = Omit<How, 'sources'> & { sources?: Sourcing };

export const page = ({ processing, ...rest }: Told): HowPage => ({ ...rest, ...(processing && processingPage(processing)) });
