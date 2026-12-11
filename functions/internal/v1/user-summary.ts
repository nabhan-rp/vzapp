import { handleInternalUserSummary } from '../../../src/edge/userSummary';
import type { PagesFunction } from '../../types';

export const onRequestGet: PagesFunction = async (context) => {
  return handleInternalUserSummary(context.request, context.env);
};
