import express, { Router } from 'express';
import { HTTP_BAD_REQUEST, HTTP_SERVICE_UNAVAILABLE } from '../constants/http.js';
import { OllamaError } from '../lib/ollama.js';
import { requireAuth } from '../middleware/auth.js';
import { requireAdmin } from '../middleware/requireAdmin.js';
import { ApiError } from '../utils/apiError.js';
import { readRecipe } from './ollamaRecipeReader.js';
import { scanRecipeRequestSchema } from './recipeScanSchema.js';

export const recipesRouter = Router();

recipesRouter.post(
  '/scan',
  requireAuth,
  requireAdmin,
  express.json({ limit: '15mb' }),
  async (request, response) => {
    const parsed = scanRecipeRequestSchema.safeParse(request.body);
    if (!parsed.success) {
      throw new ApiError(HTTP_BAD_REQUEST, 'INVALID_REQUEST', 'Invalid request body');
    }

    try {
      response.json(await readRecipe(parsed.data.imageBase64));
    } catch (error) {
      if (error instanceof OllamaError) {
        console.error(error);
        throw new ApiError(
          HTTP_SERVICE_UNAVAILABLE,
          'RECIPE_READER_FAILED',
          'Could not read the recipe',
        );
      }
      throw error;
    }
  },
);
