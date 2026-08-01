import type { Request, Response, NextFunction } from "express";
import type { ZodSchema, ZodError } from "zod";
import { ValidationError } from "../utils/AppError.js";

type Source = "body" | "query" | "params";

export function validate(
  schema: ZodSchema,
  source: Source = "body",
) {
  return (req: Request, _res: Response, next: NextFunction): void => {
    const data = req[source];
    const result = schema.safeParse(data);

    if (!result.success) {
      const zodError = result.error as ZodError;
      const messages = zodError.issues.map(
        (issue) => `${issue.path.join(".")}: ${issue.message}`,
      );
      throw new ValidationError(messages.join("; "));
    }

    // Replace with parsed (and transformed) data
    req[source] = result.data;
    next();
  };
}
