import { MouvementsService } from './mouvements.service';
export declare class MouvementsController {
    private readonly service;
    constructor(service: MouvementsService);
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
    create(req: any, body: any, files: any[]): Promise<any>;
}
