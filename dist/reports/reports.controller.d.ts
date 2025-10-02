import type { Response } from 'express';
import { ReportsService } from './reports.service';
export declare class ReportsController {
    private readonly service;
    constructor(service: ReportsService);
    list(query: Record<string, string | undefined>): Promise<{
        rows: {
            id: number;
            entrepriseId: number;
            entrepriseName?: string;
            entrepriseNif?: string | null;
            date: string;
            amount: number;
            description?: string | null;
            type?: string | null;
        }[];
        total: number;
        page: number;
        pageSize: number;
    }>;
    exportPdf(query: Record<string, string | undefined>, res: Response): Promise<void>;
}
