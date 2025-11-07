import { PrismaService } from '../prisma.service';
export declare class AnalyticsService {
    private readonly prisma;
    constructor(prisma: PrismaService);
    summary(period?: string): Promise<{
        entreprises: number;
        revenusTotal: number;
        depensesTotal: number;
        soldeNet: number;
        growthPercent: number;
        depensesGrowthPercent: number;
        taxesDue: number;
    }>;
    monthly(months?: number): Promise<{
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
    cashflow(weeks?: number): Promise<{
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
