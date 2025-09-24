import { PrismaService } from '../prisma.service';
export declare class MouvementsService {
    private readonly prisma;
    constructor(prisma: PrismaService);
    list(): Promise<{
        entreprise: {
            name: string;
            id: number;
        };
        description: string | null;
        id: number;
        createdAt: Date;
        entrepriseId: number;
        userId: number | null;
        amount: import("@prisma/client/runtime/library").Decimal;
        type: import("@prisma/client").$Enums.MouvementType;
        reference: string | null;
        estPaiementImpot: boolean;
        attachments: import("@prisma/client/runtime/library").JsonValue;
    }[]>;
    createFromBody(body: any): Promise<any>;
    createFromMultipart(rawBody: any, files: any[]): Promise<any>;
}
