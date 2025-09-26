import { ReportsService } from './reports.service';
export declare class ReportsController {
    private readonly service;
    constructor(service: ReportsService);
    list(from?: string, to?: string): Promise<{
        id: number;
        entreprise: string;
        date: Date;
        amount: string;
        description: string | null;
    }[]>;
}
