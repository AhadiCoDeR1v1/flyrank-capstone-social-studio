import { Request, Response, NextFunction } from "express";

export function errorHandler(err: any, req: Request, res: Response, next: NextFunction): void {
  console.error(`[Error Boundary] ${req.method} ${req.originalUrl}:`, err);

  const statusCode = err.statusCode || (err.status >= 400 && err.status < 600 ? err.status : 500);
  const message = err.message || "An unexpected internal server error occurred.";

  res.status(statusCode).json({
    error: message,
    details: err.details || undefined
  });
}
