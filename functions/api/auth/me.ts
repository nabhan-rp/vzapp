import { handleGetAuthMe } from '../../../src/edge/userCollection';
import type { PagesFunction } from '../../types';

export const onRequestGet: PagesFunction = async (context) => {
  return handleGetAuthMe(context.request, context.env);
};
