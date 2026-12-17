import type { Request, Response, NextFunction } from "express";
export declare function getWhatsAppStatus(_req: Request, res: Response): void;
export declare function connectWhatsApp(_req: Request, res: Response, next: NextFunction): Promise<void>;
export declare function disconnectWhatsApp(_req: Request, res: Response, next: NextFunction): Promise<void>;
