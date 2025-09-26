import { MouvementsService } from './mouvements.service';
import type { Request } from 'express';
export declare class MouvementsController {
    private readonly service;
    constructor(service: MouvementsService);
    list(): Promise<any>;
    create(req: Request, body: Record<string, unknown>, files?: Express.Multer.File[]): Promise<any>;
    update(id: number, req: Request, body: Record<string, unknown>, files?: Express.Multer.File[]): Promise<any>;
    remove(id: number): Promise<{
        id: number;
    }>;
}
