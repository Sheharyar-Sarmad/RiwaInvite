import type { RequestHandler } from "express";

import {
  validateAssistantMessageBody,
} from "../validators/assistant.validator.js";

export const validateAssistantRequest: RequestHandler = (
  req,
  res,
  next,
) => {
  const error = validateAssistantMessageBody(req.body);

  if (error) {
    res.status(400).json({
      success: false,
      message: "Validation failed.",
      error,
    });

    return;
  }

  next();
};