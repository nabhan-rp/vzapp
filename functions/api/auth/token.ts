import { handleOidcTokenExchange } from '../../../src/edge/vzAuth';
import type { PagesFunction } from '../../types';

export const onRequestPost: PagesFunction = async (context) => {
  return handleOidcTokenExchange(context.request, context.env);
};
