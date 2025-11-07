import { AnalyticsService } from './analytics.service';
export declare class AnalyticsController {
    private readonly service;
    constructor(service: AnalyticsService);
    summary(period?: string): Promise<{
        entreprises: number;
        revenusTotal: number;
        depensesTotal: number;
        soldeNet: number;
        growthPercent: number;
        depensesGrowthPercent: number;
        taxesDue: number;
    }>;
    monthly(months?: string): Promise<{
        month: string;
        revenus: string;
        depenses: string;
    }[]>;
    sector(): Promise<{
        sector: string;
        revenus: string;
    }[]>;
    taxCompliance(): Promise<{
        name: string;
        statut: string;
    }[]>;
    cashflow(weeks?: string): Promise<{
        week: string;
        total: string;
    }[]>;
    topEnterprises(): Promise<{
        name: string;
        revenus: string;
    }[]>;
    alerts(): Promise<{
        id: string;
        type: string;
        enterprise: string;
        dueDate: Date;
        amount: string;
        priority: string;
        status: string;
        monthsSinceCreated: number;
    }[]>;
}
