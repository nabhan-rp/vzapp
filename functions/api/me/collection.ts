import {
  handleGetUserCollection,
  handlePutUserCollection,
} from '../../../src/edge/userCollection';
import type { PagesFunction } from '../../types';

export const onRequestGet: PagesFunction = async (context) => {
  return handleGetUserCollection(context.request, context.env);
};

export const onRequestPut: PagesFunction = async (context) => {
  return handlePutUserCollection(context.request, context.env);
};
